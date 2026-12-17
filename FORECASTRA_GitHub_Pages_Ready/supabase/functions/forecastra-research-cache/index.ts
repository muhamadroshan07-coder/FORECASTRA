import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { isAllowedOrigin, withOriginCors } from "../_shared/cors.ts";
import { corsHeaders } from "npm:@supabase/supabase-js@2.120.0/cors";
import { createClient } from "npm:@supabase/supabase-js@2.120.0";
const headers = {
  ...corsHeaders,
  "Access-Control-Allow-Headers": corsHeaders["Access-Control-Allow-Headers"] + ", x-forecastra-session-token",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Vary": "Origin",
  "Content-Type": "application/json",
  "Cache-Control": "no-store"
};
const json = (value: unknown, status = 200) =>
  new Response(JSON.stringify(value), { status, headers });
const finite = (value: unknown): number | null => {
  const n = Number(value);
  return value === null || value === undefined || value === "" || !Number.isFinite(n) ? null : n;
};
async function dbClient() {
  const url = Deno.env.get("SUPABASE_URL");
  const key = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  if (!url || !key) throw new Error("Server database configuration is missing.");
  return createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
}
async function sha256(value: string): Promise<string> {
  const bytes = new TextEncoder().encode(value);
  const digest = await crypto.subtle.digest("SHA-256", bytes);
  return Array.from(new Uint8Array(digest)).map((byte) => byte.toString(16).padStart(2, "0")).join("");
}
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
  return getPublishableKeys().some((key) => {
    if (!supplied || supplied.length !== key.length) return false;
    let difference = 0;
    for (let index = 0; index < key.length; index++) difference |= supplied.charCodeAt(index) ^ key.charCodeAt(index);
    return difference === 0;
  });
}
async function radar(db: ReturnType<typeof createClient>) {
  const response = await fetch("https://api.rainviewer.com/public/weather-maps.json", {
    headers: { Accept: "application/json" },
    signal: AbortSignal.timeout(12000)
  });
  if (!response.ok) throw new Error("RainViewer returned HTTP " + response.status);
  const payload = await response.json();
  const host = String(payload?.host || "").replace(/\/+$/, "");
  let parsedHost: URL;
  try { parsedHost = new URL(host); } catch { throw new Error("RainViewer returned an invalid tile host."); }
  if (parsedHost.protocol !== "https:" || !/(^|\.)rainviewer\.com$/i.test(parsedHost.hostname)) {
    throw new Error("RainViewer returned an untrusted tile host.");
  }
  const frames = (Array.isArray(payload?.radar?.past) ? payload.radar.past : [])
    .map((frame: any) => ({ ...frame, path: String(frame?.path || "").trim().replace(/\/+$/, "") }))
    .filter((frame: any) => Number.isFinite(Number(frame?.time)) && /^\/v\d+\/radar\/[a-z0-9_-]{4,80}$/i.test(String(frame?.path || "")))
    .slice(-48);
  if (!frames.length) throw new Error("No valid past radar frames are available.");
  const fetchedAt = new Date().toISOString();
  const rows = frames.map((frame: any) => ({
    provider: "RainViewer",
    frame_kind: "past",
    frame_time: new Date(Number(frame.time) * 1000).toISOString(),
    tile_host: host,
    tile_path: String(frame.path),
    fetched_at: fetchedAt,
    raw_frame: frame
  }));
  const { error } = await db.from("weather_radar_frames")
    .upsert(rows, { onConflict: "provider,tile_path" });
  if (error) throw new Error("Radar frame archive write failed: " + error.message);
  return { host, radar: { past: frames }, persistence: { status: "saved", frames: rows.length }, fetchedAt };
}
const models = [
  { id: "ecmwf_ifs025_ensemble", name: "ECMWF IFS Ensemble" },
  { id: "ncep_gefs025", name: "NCEP GEFS 0.25°" },
  { id: "dwd_icon_global_eps", name: "DWD ICON Global EPS" }
];
function summarize(members: number[][], times: string[]) {
  return times.map((time, index) => {
    const values = members.map(member => finite(member?.[index])).filter((v): v is number => v !== null).sort((a,b)=>a-b);
    const q = (p: number) => values.length ? values[Math.min(values.length - 1, Math.max(0, Math.ceil(p * values.length) - 1))] : null;
    return {
      time,
      mean: values.length ? values.reduce((sum, v) => sum + v, 0) / values.length : null,
      p10: q(0.1), p50: q(0.5), p90: q(0.9), count: values.length
    };
  });
}
async function ensemble(db: ReturnType<typeof createClient>, body: any) {
  const lat = finite(body.lat), lon = finite(body.lon);
  if (lat === null || lon === null || lat < -90 || lat > 90 || lon < -180 || lon > 180) {
    throw new Error("Valid latitude and longitude are required.");
  }
  const locationName = String(body.locationName || "Selected location").slice(0, 160);
  const requestId = crypto.randomUUID();
  const retrievedAt = new Date().toISOString();
  const results = await Promise.allSettled(models.map(async model => {
    const params = new URLSearchParams({
      latitude: String(lat), longitude: String(lon), models: model.id,
      hourly: "temperature_2m,precipitation,wind_speed_10m",
      forecast_hours: "48", timezone: "Asia/Kolkata",
      wind_speed_unit: "kmh", precipitation_unit: "mm"
    });
    const response = await fetch("https://ensemble-api.open-meteo.com/v1/ensemble?" + params.toString(), {
      headers: { Accept: "application/json" }, signal: AbortSignal.timeout(20000)
    });
    const payload = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(String(payload?.reason || payload?.message || "HTTP " + response.status));
    const hourly = payload?.hourly;
    const times = Array.isArray(hourly?.time) ? hourly.time : [];
    if (!times.length) throw new Error("Hourly ensemble time axis missing");
    const collect = (field: string) => Object.keys(hourly)
      .filter(key => new RegExp("^" + field + "_member\\d+$").test(key))
      .sort()
      .map(key => Array.isArray(hourly[key]) ? hourly[key].map((v: unknown) => finite(v)) : []);
    const t = collect("temperature_2m"), p = collect("precipitation"), w = collect("wind_speed_10m");
    if (!t.length) throw new Error("No temperature ensemble members were returned");
    const temperature = summarize(t, times);
    const precipitation = summarize(p, times);
    const wind = summarize(w, times);
    const memberCounts = { temperature: t.length, precipitation: p.length, wind: w.length };
    const hourlySummary = times.map((time: string, index: number) => ({
      time, temperature: temperature[index], precipitation: precipitation[index], wind: wind[index]
    }));
    return {
      ...model, payload: { hourly: { time: times } }, members: memberCounts,
      temperature, precipitation, wind, hourlySummary,
      timezone: payload.timezone || "Asia/Kolkata",
      forecastStart: times[0], forecastEnd: times[times.length - 1],
      sourceMetadata: {
        source: "Open-Meteo Ensemble API", model_id: model.id,
        generationtime_ms: finite(payload.generationtime_ms),
        hourly_units: payload.hourly_units || {}, retrieved_at: retrievedAt
      }
    };
  }));
  const success = results.flatMap((result, index) => result.status === "fulfilled" ? [result.value] : []);
  const failures = results.map((result, index) => result.status === "rejected"
    ? models[index].name + ": " + String(result.reason instanceof Error ? result.reason.message : result.reason).slice(0,180)
    : null).filter(Boolean);
  if (success.length) {
    const rows = success.map(item => ({
      request_id: requestId, location_name: locationName, latitude: lat, longitude: lon,
      provider: "Open-Meteo Ensemble API", model_id: item.id, model_name: item.name,
      retrieved_at: retrievedAt,
      forecast_start: item.forecastStart ? new Date(item.forecastStart).toISOString() : null,
      forecast_end: item.forecastEnd ? new Date(item.forecastEnd).toISOString() : null,
      timezone: item.timezone, member_counts: item.members,
      hourly_summary: item.hourlySummary, source_metadata: item.sourceMetadata
    }));
    const { error } = await db.from("ensemble_forecast_runs").insert(rows);
    if (error) throw new Error("Ensemble archive write failed: " + error.message);
  }
  return { models: success, failures, requestId, retrievedAt, persistence: { status: success.length ? "saved" : "no_models_returned", modelsSaved: success.length } };
}
Deno.serve((request: Request) => withOriginCors(request, async () => {
  if (request.method === "OPTIONS") return new Response("ok", { headers });
  if (request.method !== "POST") return json({ error: "Use POST." }, 405);
  if (!isAllowedOrigin(request.headers.get("origin"))) return json({ error: "Origin not allowed." }, 403);
  if (!hasValidPublishableKey(request)) return json({ error: "A valid FORECASTRA publishable API key is required." }, 401);
  let body: any;
  try {
    const raw = await request.text();
    if (raw.length > 4000) return json({ error: "Request too large." }, 413);
    body = JSON.parse(raw || "{}");
  } catch { return json({ error: "Invalid JSON." }, 400); }
  try {
    const db = await dbClient();
    const clientIp = request.headers.get("cf-connecting-ip") ||
      request.headers.get("x-real-ip") ||
      request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";
    const { data: allowed, error: limitError } = await db.rpc("consume_forecastra_ai_limit", {
      p_ip_hash: await sha256("research-cache:" + clientIp),
      p_limit: 12,
    });
    if (limitError) return json({ error: "Could not verify the archive request limit." }, 503);
    if (allowed !== true) return json({ error: "Research archive request limit reached. Try again later." }, 429);
    if (body.action === "radar") return json(await radar(db));
    if (body.action === "ensemble") return json(await ensemble(db, body));
    return json({ error: "Unknown archive action." }, 400);
  } catch (error) {
    return json({ error: String(error instanceof Error ? error.message : error).slice(0, 300) }, 502);
  }
}));
