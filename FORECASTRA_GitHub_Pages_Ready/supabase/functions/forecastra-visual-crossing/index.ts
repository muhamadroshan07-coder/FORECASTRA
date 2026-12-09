import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { corsHeaders as supabaseCorsHeaders } from "npm:@supabase/supabase-js@2.120.0/cors";
import { createClient } from "npm:@supabase/supabase-js@2";

const ALLOWED_ORIGIN = "https://muhamadroshan07-coder.github.io";
const corsHeaders = {
  ...supabaseCorsHeaders,
  "Access-Control-Allow-Origin": ALLOWED_ORIGIN,
  "Access-Control-Allow-Headers": supabaseCorsHeaders["Access-Control-Allow-Headers"] + ", x-forecastra-session-token",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Access-Control-Max-Age": "86400",
  "Vary": "Origin",
  "Content-Type": "application/json; charset=utf-8",
  "Cache-Control": "no-store",
};
const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: corsHeaders });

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
    for (let i = 0; i < expected.length; i++) difference |= supplied.charCodeAt(i) ^ expected.charCodeAt(i);
    return difference === 0;
  });
}
async function sha256(value: string): Promise<string> {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(value));
  return Array.from(new Uint8Array(digest)).map((b) => b.toString(16).padStart(2, "0")).join("");
}

// Per-isolate guardrail. This is deliberately conservative; it is not a substitute
// for a durable shared rate limiter across Edge Function instances.
const windows = new Map<string, { started: number; count: number }>();
function allowRequest(ip: string): boolean {
  const now = Date.now();
  const current = windows.get(ip);
  if (!current || now - current.started >= 60_000) {
    windows.set(ip, { started: now, count: 1 });
    return true;
  }
  if (current.count >= 12) return false;
  current.count += 1;
  return true;
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (req.method !== "POST") return json({ error: "Use POST for historical weather requests." }, 405);
  if (req.headers.get("origin") !== ALLOWED_ORIGIN) return json({ error: "Origin is not allowed." }, 403);
  if (!hasValidPublishableKey(req)) return json({ error: "A valid FORECASTRA publishable API key is required." }, 401);

  const apiKey = Deno.env.get("VISUAL_CROSSING_KEY");
  if (!apiKey) return json({ error: "Visual Crossing is not configured. Add VISUAL_CROSSING_KEY to Supabase Edge Function secrets." }, 503);

  const ip = req.headers.get("cf-connecting-ip") || req.headers.get("x-real-ip") ||
    req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";
  if (!allowRequest(ip)) return json({ error: "Historical weather request limit reached. Please wait a minute." }, 429);
  const supabaseUrl = Deno.env.get("SUPABASE_URL");
  const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  if (!supabaseUrl || !serviceRoleKey) return json({ error: "The historical request-limit service is not configured." }, 503);
  const db = createClient(supabaseUrl, serviceRoleKey, { auth: { persistSession: false, autoRefreshToken: false } });
  const { data: allowed, error: limitError } = await db.rpc("consume_forecastra_ai_limit", {
    p_ip_hash: await sha256("visual-crossing:" + ip),
    p_limit: 12,
  });
  if (limitError) return json({ error: "Could not verify the historical weather request limit." }, 503);
  if (allowed !== true) return json({ error: "Historical weather request limit reached. Try again later." }, 429);

  let body: Record<string, unknown>;
  try {
    const raw = await req.text();
    if (new TextEncoder().encode(raw).length > 2_000) return json({ error: "Request is too large." }, 413);
    body = JSON.parse(raw);
  } catch {
    return json({ error: "Request body must be valid JSON." }, 400);
  }

  const lat = Number(body.lat);
  const lon = Number(body.lon);
  if (!Number.isFinite(lat) || Math.abs(lat) > 90 || !Number.isFinite(lon) || Math.abs(lon) > 180) {
    return json({ error: "Valid latitude and longitude are required." }, 400);
  }
  const start = typeof body.start === "string" ? body.start : "last30days";
  const end = typeof body.end === "string" ? body.end : "";
  const validDate = (value: string) => value === "last30days" || /^\d{4}-\d{2}-\d{2}$/.test(value);
  if (!validDate(start) || (end && !/^\d{4}-\d{2}-\d{2}$/.test(end))) {
    return json({ error: "Use last30days or YYYY-MM-DD dates." }, 400);
  }
  if (end && start > end) return json({ error: "Start date must not be after end date." }, 400);

  const range = end ? `${start}/${end}` : start;
  const upstream = new URL(`https://weather.visualcrossing.com/VisualCrossingWebServices/rest/services/timeline/${lat},${lon}/${range}`);
  upstream.search = new URLSearchParams({
    unitGroup: "metric",
    include: "days",
    elements: "datetime,tempmax,tempmin,temp,precip,precipprob,windspeed,winddir,conditions",
    contentType: "json",
    key: apiKey,
  }).toString();

  try {
    const response = await fetch(upstream, { headers: { "User-Agent": "FORECASTRA-QuantumMinds/2.0" } });
    const data = await response.json().catch(() => ({}));
    if (!response.ok) {
      const message = typeof data?.message === "string" ? data.message : `Visual Crossing returned HTTP ${response.status}.`;
      return json({ error: message }, response.status === 429 ? 429 : 502);
    }
    if (!Array.isArray(data?.days)) return json({ error: "Visual Crossing returned no daily history records." }, 502);
    return json({ days: data.days, resolvedAddress: data.resolvedAddress, timezone: data.timezone, source: "Visual Crossing" });
  } catch {
    return json({ error: "Could not reach Visual Crossing. Check the connection and try again." }, 502);
  }
});
