import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "npm:@supabase/supabase-js@2";

const MAIN_ORIGIN = "https://muhamadroshan07-coder.github.io";
const ALLOWED_ORIGINS = new Set([MAIN_ORIGIN, "http://localhost:8000", "http://127.0.0.1:8000"]);
const json = (body: unknown, status = 200, origin = MAIN_ORIGIN) =>
  new Response(JSON.stringify(body), {
    status,
    headers: {
      "Access-Control-Allow-Origin": origin,
      "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type, x-forecastra-session-token",
      "Access-Control-Allow-Methods": "POST, OPTIONS",
      "Access-Control-Max-Age": "86400",
      "Vary": "Origin",
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "no-store",
    },
  });

function getPublishableKeys(): string[] {
  const raw = Deno.env.get("SUPABASE_PUBLISHABLE_KEYS");
  if (raw) {
    try {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) return parsed.filter((value): value is string => typeof value === "string" && value.length > 0);
      if (parsed && typeof parsed === "object") return Object.values(parsed).filter((value): value is string => typeof value === "string" && value.length > 0);
    } catch { console.error("Could not parse SUPABASE_PUBLISHABLE_KEYS."); }
  }
  return [Deno.env.get("SUPABASE_PUBLISHABLE_KEY") || "", Deno.env.get("SUPABASE_ANON_KEY") || ""].filter(Boolean);
}
function hasValidPublishableKey(req: Request): boolean {
  const supplied = req.headers.get("apikey") || "";
  return getPublishableKeys().some((expected) => {
    if (!supplied || supplied.length !== expected.length) return false;
    let difference = 0;
    for (let index = 0; index < expected.length; index++) difference |= supplied.charCodeAt(index) ^ expected.charCodeAt(index);
    return difference === 0;
  });
}
function parseDuration(value: unknown): number | null {
  if (typeof value !== "string" || !/^\d+(?:\.\d+)?s$/.test(value)) return null;
  const seconds = Number(value.slice(0, -1));
  return Number.isFinite(seconds) && seconds >= 0 ? seconds : null;
}

async function enforceRateLimit(ip: string): Promise<boolean> {
  const url = Deno.env.get("SUPABASE_URL");
  const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  if (!url || !serviceKey) throw new Error("Traffic request rate-limit configuration is unavailable.");
  const db = createClient(url, serviceKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const digest = await crypto.subtle.digest(
    "SHA-256",
    new TextEncoder().encode("forecastra-google-traffic:" + ip),
  );
  const hash = Array.from(new Uint8Array(digest))
    .map((byte) => byte.toString(16).padStart(2, "0"))
    .join("");
  const { data, error } = await db.rpc("consume_forecastra_ai_limit", {
    p_ip_hash: hash,
    p_limit: 12,
  });
  if (error) throw new Error("Could not verify the traffic request limit.");
  return data === true;
}

function waypoint(value: string): Record<string, unknown> {
  const coordinates = value.match(/^\s*(-?\d+(?:\.\d+)?)\s*,\s*(-?\d+(?:\.\d+)?)\s*$/);
  if (coordinates) {
    const latitude = Number(coordinates[1]);
    const longitude = Number(coordinates[2]);
    if (Number.isFinite(latitude) && Number.isFinite(longitude) &&
        latitude >= -90 && latitude <= 90 && longitude >= -180 && longitude <= 180) {
      return { location: { latLng: { latitude, longitude } } };
    }
  }
  return { address: value };
}

Deno.serve(async (req: Request) => {
  const requestOrigin = req.headers.get("origin") || "";
  const corsOrigin = ALLOWED_ORIGINS.has(requestOrigin) ? requestOrigin : MAIN_ORIGIN;
  if (req.method === "OPTIONS") {
    if (!ALLOWED_ORIGINS.has(requestOrigin)) return new Response("Origin is not allowed.", { status: 403 });
    return new Response(null, {
      status: 204,
      headers: {
        "Access-Control-Allow-Origin": corsOrigin,
        "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type, x-forecastra-session-token",
        "Access-Control-Allow-Methods": "POST, OPTIONS",
        "Access-Control-Max-Age": "86400",
        "Vary": "Origin",
      },
    });
  }
  if (requestOrigin !== MAIN_ORIGIN && !ALLOWED_ORIGINS.has(requestOrigin)) {
    return json({ ok: false, error: "Origin is not allowed." }, 403, corsOrigin);
  }
  if (!hasValidPublishableKey(req)) return json({ ok: false, error: "A valid FORECASTRA publishable API key is required." }, 401, corsOrigin);
  if (req.method !== "POST") return json({ ok: false, error: "Use POST for traffic route requests." }, 405, corsOrigin);

  let body: Record<string, unknown>;
  try {
    const raw = await req.text();
    if (new TextEncoder().encode(raw).length > 2_000) return json({ ok: false, error: "Request is too large." }, 413, corsOrigin);
    body = raw ? JSON.parse(raw) : {};
  } catch {
    return json({ ok: false, error: "The request body must be valid JSON." }, 400, corsOrigin);
  }

  const origin = typeof body.origin === "string" ? body.origin.trim() : "";
  const destination = typeof body.destination === "string" ? body.destination.trim() : "";
  if (!origin || !destination || origin.length > 180 || destination.length > 180 ||
      /[\u0000-\u001f]/.test(origin + destination)) {
    return json({ ok: false, error: "Enter a valid starting point and destination (maximum 180 characters each)." }, 400, corsOrigin);
  }

  const apiKey = Deno.env.get("GOOGLE_MAPS_API_KEY") || Deno.env.get("GOOGLE_ROUTES_API_KEY");
  if (!apiKey) {
    return json({
      ok: false,
      configurationRequired: true,
      error: "Google Routes API is not configured. Add GOOGLE_MAPS_API_KEY as a Supabase Edge Function secret and enable the Routes API in Google Cloud. Google Maps directions can still be opened separately.",
    }, 503, corsOrigin);
  }

  try {
    const ip = req.headers.get("cf-connecting-ip") || req.headers.get("x-real-ip") ||
      req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";
    if (!await enforceRateLimit(ip)) {
      return json({ ok: false, error: "Traffic route request limit reached for this IP. Try again later." }, 429, corsOrigin);
    }

    const upstream = await fetch("https://routes.googleapis.com/directions/v2:computeRoutes", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "X-Goog-Api-Key": apiKey,
        "X-Goog-FieldMask": "routes.duration,routes.staticDuration,routes.distanceMeters",
      },
      body: JSON.stringify({
        origin: waypoint(origin),
        destination: waypoint(destination),
        travelMode: "DRIVE",
        routingPreference: "TRAFFIC_AWARE_OPTIMAL",
        departureTime: new Date().toISOString(),
        languageCode: "en",
        units: "METRIC",
        computeAlternativeRoutes: false,
      }),
      signal: AbortSignal.timeout(15_000),
    });
    if (!upstream.ok) {
      const detail = (await upstream.text().catch(() => "")).slice(0, 260);
      return json({ ok: false, error: "Google Routes API returned HTTP " + upstream.status + (detail ? ": " + detail : "") }, 502, corsOrigin);
    }
    const payload = await upstream.json().catch(() => null);
    const route = Array.isArray(payload?.routes) ? payload.routes[0] : null;
    if (!route) return json({ ok: false, error: "Google Routes did not return a route for these locations." }, 404, corsOrigin);
    const trafficDurationSeconds = parseDuration(route.duration);
    const noTrafficDurationSeconds = parseDuration(route.staticDuration);
    const distanceMeters = Number(route.distanceMeters);
    if (trafficDurationSeconds === null || noTrafficDurationSeconds === null ||
        !Number.isFinite(distanceMeters) || distanceMeters <= 0) {
      return json({ ok: false, error: "Google Routes returned incomplete duration or distance fields." }, 502, corsOrigin);
    }
    return json({
      ok: true,
      provider: "Google Maps Routes API",
      checkedAt: new Date().toISOString(),
      trafficDurationSeconds,
      noTrafficDurationSeconds,
      delaySeconds: trafficDurationSeconds - noTrafficDurationSeconds,
      distanceMeters,
      note: "The current traffic-aware duration is compared with Google's without-live-traffic estimate for this same route. It is not a past event replay.",
    }, 200, corsOrigin);
  } catch (error) {
    const message = error instanceof Error ? error.message : "Traffic route service failed.";
    return json({ ok: false, error: message.slice(0, 280) }, 502, corsOrigin);
  }
});
