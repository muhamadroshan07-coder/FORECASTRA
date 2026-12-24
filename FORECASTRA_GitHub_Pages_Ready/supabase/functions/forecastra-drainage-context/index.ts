import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { isAllowedOrigin, withOriginCors } from "../_shared/cors.ts";
import { corsHeaders } from "npm:@supabase/supabase-js@2.120.0/cors";
import { createClient } from "npm:@supabase/supabase-js@2";

const HEADERS = {
  ...corsHeaders,
  "Access-Control-Allow-Headers": corsHeaders["Access-Control-Allow-Headers"] + ", x-forecastra-session-token",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Access-Control-Max-Age": "86400",
  "Vary": "Origin",
  "Content-Type": "application/json; charset=utf-8",
  "Cache-Control": "no-store",
};
const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: HEADERS });

function getPublishableKeys(): string[] {
  const raw = Deno.env.get("SUPABASE_PUBLISHABLE_KEYS");
  if (raw) {
    try {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) return parsed.filter((value): value is string => typeof value === "string" && value.length > 0);
      if (parsed && typeof parsed === "object") return Object.values(parsed).filter((value): value is string => typeof value === "string" && value.length > 0);
    } catch {
      console.error("Could not parse SUPABASE_PUBLISHABLE_KEYS.");
    }
  }
  return [Deno.env.get("SUPABASE_PUBLISHABLE_KEY") || "", Deno.env.get("SUPABASE_ANON_KEY") || ""].filter(Boolean);
}

function constantTimeMatch(candidate: string, expected: string): boolean {
  if (!candidate || candidate.length !== expected.length) return false;
  let difference = 0;
  for (let index = 0; index < candidate.length; index++) difference |= candidate.charCodeAt(index) ^ expected.charCodeAt(index);
  return difference === 0;
}

function hasValidPublishableKey(req: Request): boolean {
  const supplied = req.headers.get("apikey") || "";
  return getPublishableKeys().some((key) => constantTimeMatch(supplied, key));
}

async function sha256(value: string): Promise<string> {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(value));
  return Array.from(new Uint8Array(digest)).map((byte) => byte.toString(16).padStart(2, "0")).join("");
}

function finite(value: unknown): number | null {
  if (value === null || value === undefined || value === "") return null;
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : null;
}

function getDb() {
  const url = Deno.env.get("SUPABASE_URL");
  const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  if (!url || !serviceKey) throw new Error("Server database configuration is missing.");
  return createClient(url, serviceKey, { auth: { persistSession: false, autoRefreshToken: false } });
}

async function consumeLimit(db: ReturnType<typeof createClient>, request: Request) {
  const clientIp = request.headers.get("cf-connecting-ip") ||
    request.headers.get("x-real-ip") ||
    request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    "unknown";
  const key = await sha256("drainage-context:" + clientIp);
  const { data, error } = await db.rpc("consume_forecastra_ai_limit", {
    p_ip_hash: key,
    p_limit: 20,
  });
  if (error) throw new Error("Could not verify the drainage-context request limit.");
  return data === true;
}

Deno.serve((request: Request) => withOriginCors(request, async () => {
  const origin = request.headers.get("origin");
  if (request.method === "OPTIONS") {
    if (origin && !isAllowedOrigin(origin)) return new Response("Origin is not allowed.", { status: 403 });
    return new Response(null, { status: 204, headers: HEADERS });
  }
  if (request.method !== "POST") return json({ error: "Use POST for location context requests." }, 405);
  if (!isAllowedOrigin(origin)) return json({ error: "Origin is not allowed." }, 403);
  if (!hasValidPublishableKey(request)) return json({ error: "A valid FORECASTRA publishable API key is required." }, 401);

  let body: Record<string, unknown>;
  try {
    const raw = await request.text();
    if (new TextEncoder().encode(raw).length > 1_500) return json({ error: "Request is too large." }, 413);
    body = raw ? JSON.parse(raw) : {};
    if (!body || typeof body !== "object" || Array.isArray(body)) throw new Error("Expected an object.");
  } catch {
    return json({ error: "The request body must be valid JSON." }, 400);
  }

  const lat = finite(body.lat);
  const lon = finite(body.lon);
  const radius = body.radius_m === undefined ? 1_000 : finite(body.radius_m);
  const districtName = typeof body.district_name === "string" ? body.district_name.trim() : "";
  if (lat === null || lon === null || lat < -90 || lat > 90 || lon < -180 || lon > 180) {
    return json({ error: "Supply valid latitude and longitude coordinates." }, 400);
  }
  if (radius === null || !Number.isInteger(radius) || radius < 100 || radius > 2_000) {
    return json({ error: "Radius must be an integer between 100 and 2,000 metres." }, 400);
  }
  if (districtName && (districtName.length < 2 || districtName.length > 100 || /[<>\u0000-\u001f]/.test(districtName))) {
    return json({ error: "The administrative district name is invalid." }, 400);
  }

  try {
    const db = getDb();
    if (!await consumeLimit(db, request)) return json({ error: "Location-context request limit reached. Try again later." }, 429);
    const { data, error } = await db.rpc("forecastra_location_drainage_context", {
      p_lat: lat,
      p_lon: lon,
      p_radius_m: radius,
    });
    if (error) {
      console.error("Drainage context lookup failed:", error.message);
      return json({ error: "Nearby spatial inventory is temporarily unavailable." }, 502);
    }

    let district = null;
    let districtError: string | null = null;
    if (districtName) {
      const result = await db.rpc("forecastra_district_flood_context", { p_district_name: districtName });
      if (result.error) {
        console.error("District flood context lookup failed:", result.error.message);
        districtError = "District-level historical summary is temporarily unavailable.";
      } else {
        district = result.data;
      }
    }

    return json({
      ok: true,
      checkedAt: new Date().toISOString(),
      data,
      district,
      districtName: districtName || null,
      districtError,
    });
  } catch (error) {
    console.error("forecastra-drainage-context:", error instanceof Error ? error.message : "Unknown error");
    return json({ error: "Location context request could not be completed." }, 502);
  }
}));
