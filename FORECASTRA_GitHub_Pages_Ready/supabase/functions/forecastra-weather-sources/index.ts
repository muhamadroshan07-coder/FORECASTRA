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

async function sha256(value: string): Promise<string> {
  const bytes = new TextEncoder().encode(value);
  const digest = await crypto.subtle.digest("SHA-256", bytes);
  return Array.from(new Uint8Array(digest))
    .map((byte) => byte.toString(16).padStart(2, "0"))
    .join("");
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
function constantTimeMatch(candidate: string, expected: string): boolean {
  if (!candidate || candidate.length !== expected.length) return false;
  let difference = 0;
  for (let i = 0; i < candidate.length; i++) difference |= candidate.charCodeAt(i) ^ expected.charCodeAt(i);
  return difference === 0;
}
function hasValidPublishableKey(req: Request): boolean {
  const supplied = req.headers.get("apikey") || "";
  return getPublishableKeys().some((key) => constantTimeMatch(supplied, key));
}

async function fetchWeatherApi(lat: number, lon: number, key: string) {
  const url = new URL("https://api.weatherapi.com/v1/current.json");
  url.search = new URLSearchParams({
    key,
    q: `${lat},${lon}`,
    aqi: "no",
  }).toString();

  const response = await fetch(url, {
    headers: { Accept: "application/json" },
    signal: AbortSignal.timeout(12_000),
  });
  const payload = await response.json().catch(() => ({}));
  if (!response.ok) {
    const detail = String(payload?.error?.message || "").slice(0, 180);
    throw new Error(
      "WeatherAPI.com returned HTTP " + response.status +
      (detail ? ": " + detail : ""),
    );
  }

  const current = payload?.current;
  if (!current || !Number.isFinite(Number(current.temp_c))) {
    throw new Error("WeatherAPI.com returned an incomplete current-conditions record.");
  }

  return {
    configured: true,
    temperature: Number(current.temp_c),
    condition: String(current.condition?.text || "Condition unavailable"),
    humidity: Number.isFinite(Number(current.humidity)) ? Number(current.humidity) : null,
    windKph: Number.isFinite(Number(current.wind_kph)) ? Number(current.wind_kph) : null,
    observedAt: current.last_updated || null,
    location: [payload.location?.name, payload.location?.region, payload.location?.country]
      .filter(Boolean).join(", ") || null,
  };
}

async function fetchOpenWeather(lat: number, lon: number, key: string) {
  const url = new URL("https://api.openweathermap.org/data/2.5/weather");
  url.search = new URLSearchParams({
    lat: String(lat),
    lon: String(lon),
    appid: key,
    units: "metric",
    lang: "en",
  }).toString();

  const response = await fetch(url, {
    headers: { Accept: "application/json" },
    signal: AbortSignal.timeout(12_000),
  });
  const payload = await response.json().catch(() => ({}));
  if (!response.ok) {
    const detail = String(payload?.message || "").slice(0, 160);
    throw new Error(
      "OpenWeather returned HTTP " + response.status +
      (detail ? ": " + detail : ""),
    );
  }

  const current = payload?.main;
  if (!current || !Number.isFinite(Number(current.temp))) {
    throw new Error("OpenWeather returned an incomplete current-conditions record.");
  }

  const windSpeed = Number(payload?.wind?.speed);
  const observedAt = Number(payload?.dt);
  return {
    configured: true,
    temperature: Number(current.temp),
    condition: String(payload?.weather?.[0]?.description || "Condition unavailable"),
    humidity: Number.isFinite(Number(current.humidity)) ? Number(current.humidity) : null,
    windKph: Number.isFinite(windSpeed) ? windSpeed * 3.6 : null,
    pressureHpa: Number.isFinite(Number(current.pressure)) ? Number(current.pressure) : null,
    cloudCoverPct: Number.isFinite(Number(payload?.clouds?.all)) ? Number(payload.clouds.all) : null,
    observedAt: Number.isFinite(observedAt) ? new Date(observedAt * 1000).toISOString() : null,
    location: [payload?.name, payload?.sys?.country].filter(Boolean).join(", ") || null,
  };
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    if (req.headers.get("origin") !== ALLOWED_ORIGIN) {
      return new Response("Origin is not allowed.", { status: 403, headers: corsHeaders });
    }
    return new Response(null, { status: 204, headers: corsHeaders });
  }

  if (req.method !== "POST") return json({ error: "Use POST for weather source requests." }, 405);
  if (req.headers.get("origin") !== ALLOWED_ORIGIN) return json({ error: "Origin is not allowed." }, 403);
  if (!hasValidPublishableKey(req)) return json({ error: "A valid FORECASTRA publishable API key is required." }, 401);

  let body: Record<string, unknown>;
  try {
    const raw = await req.text();
    if (new TextEncoder().encode(raw).length > 2_000) {
      return json({ error: "Request is too large." }, 413);
    }
    body = JSON.parse(raw);
  } catch {
    return json({ error: "The request body must be valid JSON." }, 400);
  }

  const lat = Number(body.lat);
  const lon = Number(body.lon);
  if (!Number.isFinite(lat) || !Number.isFinite(lon) ||
      lat < -90 || lat > 90 || lon < -180 || lon > 180) {
    return json({ error: "A valid latitude and longitude are required." }, 400);
  }

  const supabaseUrl = Deno.env.get("SUPABASE_URL");
  const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  if (!supabaseUrl || !serviceRoleKey) {
    return json({ error: "The server-side request-limit service is not configured." }, 503);
  }

  const forwardedIp = req.headers.get("cf-connecting-ip") || req.headers.get("x-real-ip") || req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";
  const db = createClient(supabaseUrl, serviceRoleKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const { data: allowed, error: limitError } = await db.rpc("consume_forecastra_ai_limit", {
    p_ip_hash: await sha256("weather-sources:" + forwardedIp),
    p_limit: 12,
  });
  if (limitError) {
    console.error("Weather cross-check rate limit could not be checked:", limitError.message);
    return json({ error: "Could not verify the weather cross-check request limit." }, 503);
  }
  if (allowed !== true) {
    return json({ error: "Weather cross-check request limit reached. Try again later." }, 429);
  }

  const weatherApiKey = Deno.env.get("WEATHERAPI_KEY");
  const openWeatherKey = Deno.env.get("OPENWEATHER_API_KEY");

  const weatherapiPromise = weatherApiKey
    ? fetchWeatherApi(lat, lon, weatherApiKey).catch((error) => {
      console.warn("WeatherAPI.com cross-check unavailable:", String(error));
      return {
        configured: true,
        error: String(error instanceof Error ? error.message : "WeatherAPI.com is unavailable.").slice(0, 240),
      };
    })
    : Promise.resolve({
      configured: false,
      error: "WeatherAPI.com is optional; add WEATHERAPI_KEY to Supabase Edge Function secrets to enable it.",
    });

  const openWeatherPromise = openWeatherKey
    ? fetchOpenWeather(lat, lon, openWeatherKey).catch((error) => {
      console.warn("OpenWeather cross-check unavailable:", String(error));
      return {
        configured: true,
        error: String(error instanceof Error ? error.message : "OpenWeather is unavailable.").slice(0, 240),
      };
    })
    : Promise.resolve({
      configured: false,
      error: "OpenWeather is optional; add OPENWEATHER_API_KEY to Supabase Edge Function secrets to enable it.",
    });

  const [weatherapi, openweather] = await Promise.all([
    weatherapiPromise,
    openWeatherPromise,
  ]);

  return json({
    weatherapi,
    openweather,
    source: "Independent current-condition cross-checks",
    requestedCoordinates: { lat, lon },
    retrievedAt: new Date().toISOString(),
  });
});
