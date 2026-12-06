import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { corsHeaders as supabaseCorsHeaders } from "npm:@supabase/supabase-js@2.120.0/cors";
import { createClient } from "npm:@supabase/supabase-js@2";

const ORIGIN = "https://muhamadroshan07-coder.github.io";
const STATION = {
  id: "VOMM",
  name: "Chennai International Airport",
  latitude: 12.9944,
  longitude: 80.1805,
};
const PROVIDER = "AviationWeather.gov METAR";
const LOCATION_NAME = STATION.name + " · " +
  STATION.latitude.toFixed(4) + "," + STATION.longitude.toFixed(4);
const CORS_HEADERS = {
  ...supabaseCorsHeaders,
  "Access-Control-Allow-Origin": ORIGIN,
  "Access-Control-Allow-Headers": supabaseCorsHeaders["Access-Control-Allow-Headers"] + ", x-forecastra-session-token",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Access-Control-Max-Age": "86400",
  "Vary": "Origin",
  "Content-Type": "application/json; charset=utf-8",
  "Cache-Control": "no-store",
};
const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: CORS_HEADERS });

function finite(value: unknown): number | null {
  if (value === null || value === undefined || value === "") return null;
  const number = Number(value);
  return Number.isFinite(number) ? number : null;
}

async function getDb() {
  const url = Deno.env.get("SUPABASE_URL");
  const key = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  if (!url || !key) throw new Error("Server database configuration is missing.");
  return createClient(url, key, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

async function checkRateLimit(db: ReturnType<typeof createClient>, ip: string) {
  const digest = await crypto.subtle.digest(
    "SHA-256",
    new TextEncoder().encode("forecastra-live-metar:" + ip),
  );
  const hash = Array.from(new Uint8Array(digest))
    .map((byte) => byte.toString(16).padStart(2, "0"))
    .join("");
  const { data, error } = await db.rpc("consume_forecastra_ai_limit", {
    p_ip_hash: hash,
    p_limit: 8,
  });
  if (error) throw new Error("Could not verify the station request limit.");
  return data === true;
}

function toClientReport(row: Record<string, unknown>) {
  const obsTime = finite(row.obsTime);
  const visibility = row.visib === "10+" ? 10 : finite(row.visib);
  const windKnots = finite(row.wspd);
  return {
    stationId: String(row.icaoId || STATION.id),
    stationName: String(row.name || STATION.name),
    observedAt: obsTime === null ? null : new Date(obsTime * 1000).toISOString(),
    temperatureC: finite(row.temp),
    dewpointC: finite(row.dewp),
    windSpeedKph: windKnots === null ? null : windKnots * 1.852,
    windDirectionDeg: finite(row.wdir),
    windGustKph: finite(row.wgst) === null ? null : Number(row.wgst) * 1.852,
    visibilityKm: visibility === null ? null : visibility * 1.609344,
    pressureHpa: finite(row.altim),
    presentWeather: row.wxString ? String(row.wxString) : null,
    cloudCover: row.cover ? String(row.cover) : null,
    flightCategory: row.fltCat ? String(row.fltCat) : null,
    rawText: String(row.rawOb || ""),
  };
}

Deno.serve(async (req: Request) => {
  const origin = req.headers.get("origin");
  if (req.method === "OPTIONS") {
    if (origin !== ORIGIN) return new Response("Origin is not allowed.", { status: 403 });
    return new Response(null, { status: 204, headers: CORS_HEADERS });
  }
  if (req.method !== "POST") return json({ error: "Use POST for live METAR requests." }, 405);
  if (origin !== ORIGIN) return json({ error: "Origin is not allowed." }, 403);

  let body: Record<string, unknown>;
  try {
    const raw = await req.text();
    if (new TextEncoder().encode(raw).length > 1_000) return json({ error: "Request is too large." }, 413);
    body = raw ? JSON.parse(raw) : {};
  } catch {
    return json({ error: "The request body must be valid JSON." }, 400);
  }
  if (body.action !== "latest") return json({ error: "Unsupported METAR action." }, 400);

  try {
    const db = await getDb();
    const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";
    // The upstream METAR service is queried server-side because it does not permit browser CORS.
    // Reuse a recent stored report to avoid repeated upstream requests from the same page session.
    const cacheCutoff = new Date(Date.now() - 5 * 60 * 1000).toISOString();
    const { data: cached, error: cacheError } = await db
      .from("live_observations")
      .select("id,observed_at,temperature_c,wind_speed_kmh,raw_data,provider_location")
      .eq("location_name", LOCATION_NAME)
      .eq("provider", PROVIDER)
      .gte("created_at", cacheCutoff)
      .order("observed_at", { ascending: false })
      .limit(1)
      .maybeSingle();
    if (cacheError) throw new Error("Could not read the recent station cache.");
    if (cached) {
      const raw = (cached.raw_data || {}) as Record<string, unknown>;
      const report = raw.report && typeof raw.report === "object"
        ? toClientReport(raw.report as Record<string, unknown>)
        : null;
      if (report) return json({
        ok: true,
        cached: true,
        stored: true,
        checkedAt: new Date().toISOString(),
        report,
      });
    }

    if (!await checkRateLimit(db, ip)) {
      return json({ error: "Live station request limit reached. Try again later." }, 429);
    }

    const url = new URL("https://aviationweather.gov/api/data/metar");
    url.search = new URLSearchParams({
      ids: STATION.id,
      format: "json",
      hours: "2",
    }).toString();
    const response = await fetch(url, {
      headers: {
        Accept: "application/json",
        "User-Agent": "FORECASTRA/1.0 (environmental research application)",
      },
      signal: AbortSignal.timeout(12_000),
    });
    if (response.status === 204) {
      return json({
        ok: true,
        cached: false,
        stored: false,
        report: null,
        note: "AviationWeather.gov returned no VOMM report in the requested two-hour window.",
        checkedAt: new Date().toISOString(),
      });
    }
    if (!response.ok) {
      const detail = (await response.text().catch(() => "")).slice(0, 180);
      return json({
        error: "AviationWeather.gov returned HTTP " + response.status +
          (detail ? ": " + detail : ""),
      }, 502);
    }

    const payload = await response.json().catch(() => null);
    const reports = Array.isArray(payload) ? payload : payload ? [payload] : [];
    const report = reports
      .filter((item: any) => String(item?.icaoId || "").toUpperCase() === STATION.id)
      .sort((a: any, b: any) => Number(b?.obsTime || 0) - Number(a?.obsTime || 0))[0];
    if (!report) {
      return json({
        ok: true,
        cached: false,
        stored: false,
        report: null,
        note: "No valid VOMM report was present in the AviationWeather.gov response.",
        checkedAt: new Date().toISOString(),
      });
    }

    const obsTime = finite(report.obsTime);
    if (obsTime === null) throw new Error("The VOMM METAR did not contain a valid observation timestamp.");
    const observedAt = new Date(obsTime * 1000).toISOString();
    const ageMinutes = (Date.now() - obsTime * 1000) / 60000;
    if (ageMinutes < -5 || ageMinutes > 150) {
      return json({
        ok: true,
        cached: false,
        stored: false,
        report: null,
        note: "The latest returned VOMM report is outside the 150-minute freshness window and was not displayed as live.",
        checkedAt: new Date().toISOString(),
      });
    }

    const latitude = finite(report.lat);
    const longitude = finite(report.lon);
    if (latitude !== null && Math.abs(latitude - STATION.latitude) > 0.20) {
      throw new Error("The METAR station coordinates do not match VOMM.");
    }
    if (longitude !== null && Math.abs(longitude - STATION.longitude) > 0.20) {
      throw new Error("The METAR station coordinates do not match VOMM.");
    }

    const windKnots = finite(report.wspd);
    const observation = {
      location_name: LOCATION_NAME,
      provider: PROVIDER,
      observed_at: observedAt,
      temperature_c: finite(report.temp),
      humidity_percent: null,
      precipitation_mm: null,
      rain_mm: null,
      wind_speed_kmh: windKnots === null ? null : windKnots * 1.852,
      weather_code: null,
      latitude: latitude ?? STATION.latitude,
      longitude: longitude ?? STATION.longitude,
      provider_location: String(report.name || STATION.name),
      observation_kind: "fixed_weather_station_metar",
      reference_quality: "Decoded AviationWeather.gov METAR from fixed ICAO station VOMM. Only values explicitly reported by the station are stored; humidity and precipitation are not inferred. Automated forecast-verification acceptance is handled separately.",
      raw_data: {
        source: "AviationWeather.gov Data API",
        station_id: STATION.id,
        report_time: report.reportTime || null,
        metar_type: report.metarType || null,
        qc_field: finite(report.qcField),
        raw_observation: String(report.rawOb || ""),
        report,
      },
    };
    const { error: writeError } = await db
      .from("live_observations")
      .upsert(observation, { onConflict: "location_name,provider,observed_at" });
    if (writeError) throw new Error("Could not save the live VOMM METAR.");

    return json({
      ok: true,
      cached: false,
      stored: true,
      checkedAt: new Date().toISOString(),
      report: toClientReport(report),
      source: "AviationWeather.gov Data API · METAR",
      freshnessMinutes: Math.max(0, Math.round(ageMinutes)),
      referenceQuality: observation.reference_quality,
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Live station request failed.";
    console.error("forecastra-live-metar:", message);
    return json({ error: message.slice(0, 260) }, 502);
  }
});
