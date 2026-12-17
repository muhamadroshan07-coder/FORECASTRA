import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { isAllowedOrigin, withOriginCors } from "../_shared/cors.ts";
import { corsHeaders as supabaseCorsHeaders } from "npm:@supabase/supabase-js@2.120.0/cors";
import { createClient } from "npm:@supabase/supabase-js@2";
const STATIONS: Record<string, { id: string; name: string; latitude: number; longitude: number }> = {
  VOMM: { id: "VOMM", name: "Chennai International Airport", latitude: 12.9944, longitude: 80.1805 },
  VOCB: { id: "VOCB", name: "Coimbatore International Airport", latitude: 11.0300, longitude: 77.0434 },
  VOMD: { id: "VOMD", name: "Madurai Airport", latitude: 9.8345, longitude: 78.0934 },
  VOTR: { id: "VOTR", name: "Tiruchirappalli International Airport", latitude: 10.7654, longitude: 78.7097 },
};
const DEFAULT_STATION = STATIONS.VOMM;
const PROVIDER = "AviationWeather.gov METAR";
function stationLocationName(station: typeof DEFAULT_STATION): string {
  return station.name + " · " + station.latitude.toFixed(4) + "," + station.longitude.toFixed(4);
}
const CORS_HEADERS = {
  ...supabaseCorsHeaders,
  "Access-Control-Allow-Headers": supabaseCorsHeaders["Access-Control-Allow-Headers"] + ", x-forecastra-session-token",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Access-Control-Max-Age": "86400",
  "Vary": "Origin",
  "Content-Type": "application/json; charset=utf-8",
  "Cache-Control": "no-store",
};
const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: CORS_HEADERS });

function getPublishableKeys(): string[] {
  const raw = Deno.env.get("SUPABASE_PUBLISHABLE_KEYS");
  if (raw) {
    try {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) {
        return parsed.filter((value): value is string => typeof value === "string" && value.length > 0);
      }
      if (parsed && typeof parsed === "object") {
        return Object.values(parsed).filter((value): value is string =>
          typeof value === "string" && value.length > 0
        );
      }
    } catch {
      console.error("Could not parse SUPABASE_PUBLISHABLE_KEYS.");
    }
  }
  return [
    Deno.env.get("SUPABASE_PUBLISHABLE_KEY") || "",
    Deno.env.get("SUPABASE_ANON_KEY") || "",
  ].filter(Boolean);
}

function constantTimeMatch(candidate: string, expected: string): boolean {
  if (!candidate || candidate.length !== expected.length) return false;
  let difference = 0;
  for (let index = 0; index < candidate.length; index++) {
    difference |= candidate.charCodeAt(index) ^ expected.charCodeAt(index);
  }
  return difference === 0;
}

function hasValidPublishableKey(req: Request): boolean {
  const supplied = req.headers.get("apikey") || "";
  return getPublishableKeys().some((key) => constantTimeMatch(supplied, key));
}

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

async function checkRateLimit(db: ReturnType<typeof createClient>, ip: string, stationId: string) {
  const digest = await crypto.subtle.digest(
    "SHA-256",
    new TextEncoder().encode("forecastra-live-metar:" + ip + ":" + stationId),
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

async function verifyMetarForecasts(
  db: ReturnType<typeof createClient>,
  observationId: number,
  observedAt: string,
  temperatureC: number | null,
  windSpeedKmh: number | null,
  station: typeof DEFAULT_STATION,
) {
  if (temperatureC === null && windSpeedKmh === null) {
    return { added: 0, status: "no_comparable_station_variables" };
  }
  const observedMs = new Date(observedAt).getTime();
  if (!Number.isFinite(observedMs)) return { added: 0, status: "invalid_observation_time" };

  // Match only hourly forecasts from the same fixed station coordinates and
  // only vintages generated before the station reported the observation.
  const lower = new Date(observedMs - 30 * 60 * 1000).toISOString();
  const upper = new Date(observedMs + 30 * 60 * 1000).toISOString();
  const { data: candidates, error: forecastError } = await db
    .from("forecast_predictions")
    .select("id,location_name,forecast_for,generated_at,forecast_lead_hours,archive_run_id,temperature_c,wind_speed_kmh")
    .eq("provider", "Open-Meteo")
    .eq("latitude", station.latitude)
    .eq("longitude", station.longitude)
    .gte("forecast_for", lower)
    .lte("forecast_for", upper)
    .lt("generated_at", observedAt)
    .order("generated_at", { ascending: true })
    .limit(500);
  if (forecastError) throw new Error("Could not find same-station hourly forecast vintages for METAR verification.");

  // At most one nearest valid hour per archived forecast run; this avoids scoring
  // the same METAR twice against two adjacent hours when both are exactly 30 min away.
  const nearestByRun = new Map<string, any>();
  for (const forecast of candidates ?? []) {
    const runKey = String(forecast.archive_run_id || forecast.generated_at);
    const delta = Math.abs(new Date(forecast.forecast_for).getTime() - observedMs);
    const current = nearestByRun.get(runKey);
    const currentDelta = current
      ? Math.abs(new Date(current.forecast_for).getTime() - observedMs)
      : Number.POSITIVE_INFINITY;
    if (!current || delta < currentDelta ||
        (delta === currentDelta && forecast.forecast_for < current.forecast_for)) {
      nearestByRun.set(runKey, forecast);
    }
  }
  const forecasts = Array.from(nearestByRun.values());
  if (!forecasts.length) return { added: 0, status: "no_same_station_forecast_within_30_minutes" };

  const forecastIds = forecasts.map((row) => row.id);
  const { data: already, error: alreadyError } = await db
    .from("forecast_verification_results")
    .select("forecast_prediction_id")
    .in("forecast_prediction_id", forecastIds);
  if (alreadyError) throw new Error("Could not check prior METAR verification records.");
  const verifiedIds = new Set((already ?? []).map((row) => row.forecast_prediction_id));

  const rows = forecasts.filter((forecast) => !verifiedIds.has(forecast.id)).map((forecast) => {
    const temperatureError = temperatureC !== null && finite(forecast.temperature_c) !== null
      ? Number(forecast.temperature_c) - temperatureC : null;
    const windError = windSpeedKmh !== null && finite(forecast.wind_speed_kmh) !== null
      ? Number(forecast.wind_speed_kmh) - windSpeedKmh : null;
    const generatedMs = new Date(forecast.generated_at).getTime();
    const leadHours = finite(forecast.forecast_lead_hours) ??
      (Number.isFinite(generatedMs) ? Math.max(0, Math.round((new Date(forecast.forecast_for).getTime() - generatedMs) / 3_600_000)) : null);
    const minutes = Math.abs(new Date(forecast.forecast_for).getTime() - observedMs) / 60_000;
    return {
      forecast_prediction_id: forecast.id,
      observation_id: observationId,
      location_name: forecast.location_name,
      reference_provider: "AviationWeather.gov METAR · " + station.id,
      matched_within_minutes: Number(minutes.toFixed(2)),
      temperature_error_c: temperatureError,
      temperature_abs_error_c: temperatureError === null ? null : Math.abs(temperatureError),
      precipitation_error_mm: null,
      precipitation_abs_error_mm: null,
      wind_speed_error_kmh: windError,
      wind_speed_abs_error_kmh: windError === null ? null : Math.abs(windError),
      forecast_lead_hours: leadHours,
      forecast_generated_at: forecast.generated_at,
      forecast_valid_at: forecast.forecast_for,
      quality_note: "Fixed ICAO station " + station.id + " decoded METAR from AviationWeather.gov. The nearest hourly Open-Meteo valid time is within 30 minutes; only temperature and wind explicitly reported by the station are compared. METAR station verification is weather-model evidence, not flood-event validation or certified ground truth.",
    };
  }).filter((row) =>
    row.temperature_abs_error_c !== null || row.wind_speed_abs_error_kmh !== null
  );

  if (!rows.length) return { added: 0, status: "no_comparable_forecast_variables" };
  const { error: insertError } = await db.from("forecast_verification_results").insert(rows);
  if (insertError && insertError.code !== "23505") {
    throw new Error("Could not save METAR forecast verification records.");
  }
  return {
    added: insertError ? 0 : rows.length,
    status: insertError ? "duplicate_verification_already_exists" : "same_station_metar_comparison",
  };
}

function toClientReport(row: Record<string, unknown>, station: typeof DEFAULT_STATION = DEFAULT_STATION) {
  const obsTime = finite(row.obsTime);
  const visibility = row.visib === "10+" ? 10 : finite(row.visib);
  const windKnots = finite(row.wspd);
  return {
    stationId: String(row.icaoId || station.id),
    stationName: String(row.name || station.name),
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

Deno.serve((req: Request) => withOriginCors(req, async () => {
  const origin = req.headers.get("origin");
  if (req.method === "OPTIONS") {
    if (!isAllowedOrigin(origin)) return new Response("Origin is not allowed.", { status: 403 });
    return new Response(null, { status: 204, headers: CORS_HEADERS });
  }
  if (req.method !== "POST") return json({ error: "Use POST for live METAR requests." }, 405);
  if (!isAllowedOrigin(origin)) return json({ error: "Origin is not allowed." }, 403);
  if (!hasValidPublishableKey(req)) return json({ error: "A valid FORECASTRA publishable API key is required." }, 401);

  let body: Record<string, unknown>;
  try {
    const raw = await req.text();
    if (new TextEncoder().encode(raw).length > 1_000) return json({ error: "Request is too large." }, 413);
    body = raw ? JSON.parse(raw) : {};
  } catch {
    return json({ error: "The request body must be valid JSON." }, 400);
  }
  if (body.action !== "latest") return json({ error: "Unsupported METAR action." }, 400);
  const stationId = String(body.stationId || DEFAULT_STATION.id).trim().toUpperCase();
  const station = STATIONS[stationId];
  if (!station) return json({ error: "Unsupported station ID. Choose an approved Tamil Nadu airport station." }, 400);
  const locationName = stationLocationName(station);

  try {
    const db = await getDb();
    const ip = req.headers.get("cf-connecting-ip") ||
      req.headers.get("x-real-ip") ||
      req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
      "unknown";
    // The upstream METAR service is queried server-side because it does not permit browser CORS.
    // Reuse a recent stored report to avoid repeated upstream requests from the same page session.
    const cacheCutoff = new Date(Date.now() - 5 * 60 * 1000).toISOString();
    const { data: cached, error: cacheError } = await db
      .from("live_observations")
      .select("id,observed_at,temperature_c,wind_speed_kmh,raw_data,provider_location")
      .eq("location_name", locationName)
      .eq("provider", PROVIDER)
      .gte("created_at", cacheCutoff)
      .order("observed_at", { ascending: false })
      .limit(1)
      .maybeSingle();
    if (cacheError) throw new Error("Could not read the recent station cache.");
    if (cached) {
      const raw = (cached.raw_data || {}) as Record<string, unknown>;
      const report = raw.report && typeof raw.report === "object"
        ? toClientReport(raw.report as Record<string, unknown>, station)
        : null;
      if (report) {
        let verification = { added: 0, status: "cached_report_without_new_matches" };
        if (cached.id && cached.observed_at) {
          verification = await verifyMetarForecasts(
            db, Number(cached.id), String(cached.observed_at),
            finite(cached.temperature_c), finite(cached.wind_speed_kmh), station,
          );
        }
        return json({
          ok: true,
          cached: true,
          stored: true,
          checkedAt: new Date().toISOString(),
          report,
          verificationMatchesAdded: verification.added,
          verificationStatus: verification.status,
        });
      }
    }

    if (!await checkRateLimit(db, ip, station.id)) {
      return json({ error: "Live station request limit reached. Try again later." }, 429);
    }

    const url = new URL("https://aviationweather.gov/api/data/metar");
    url.search = new URLSearchParams({
      ids: station.id,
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
        note: "AviationWeather.gov returned no " + station.id + " report in the requested two-hour window.",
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
      .filter((item: any) => String(item?.icaoId || "").toUpperCase() === station.id)
      .sort((a: any, b: any) => Number(b?.obsTime || 0) - Number(a?.obsTime || 0))[0];
    if (!report) {
      return json({
        ok: true,
        cached: false,
        stored: false,
        report: null,
        note: "No valid " + station.id + " report was present in the AviationWeather.gov response.",
        checkedAt: new Date().toISOString(),
      });
    }

    const obsTime = finite(report.obsTime);
    if (obsTime === null) throw new Error("The " + station.id + " METAR did not contain a valid observation timestamp.");
    const observedAt = new Date(obsTime * 1000).toISOString();
    const ageMinutes = (Date.now() - obsTime * 1000) / 60000;
    if (ageMinutes < -5 || ageMinutes > 150) {
      return json({
        ok: true,
        cached: false,
        stored: false,
        report: null,
        note: "The latest returned " + station.id + " report is outside the 150-minute freshness window and was not displayed as live.",
        checkedAt: new Date().toISOString(),
      });
    }

    const latitude = finite(report.lat);
    const longitude = finite(report.lon);
    if (latitude !== null && Math.abs(latitude - station.latitude) > 0.20) {
      throw new Error("The METAR station coordinates do not match " + station.id + ".");
    }
    if (longitude !== null && Math.abs(longitude - station.longitude) > 0.20) {
      throw new Error("The METAR station coordinates do not match " + station.id + ".");
    }

    const windKnots = finite(report.wspd);
    const observation = {
      location_name: locationName,
      provider: PROVIDER,
      observed_at: observedAt,
      temperature_c: finite(report.temp),
      humidity_percent: null,
      precipitation_mm: null,
      rain_mm: null,
      wind_speed_kmh: windKnots === null ? null : windKnots * 1.852,
      weather_code: null,
      latitude: station.latitude,
      longitude: station.longitude,
      provider_location: String(report.name || station.name),
      observation_kind: "fixed_weather_station_metar",
      reference_quality: "Decoded AviationWeather.gov METAR from fixed ICAO station " + station.id + ". Only values explicitly reported by the station are stored; humidity and precipitation are not inferred. Automated forecast-verification acceptance is handled separately.",
      raw_data: {
        source: "AviationWeather.gov Data API",
        station_id: station.id,
        report_time: report.reportTime || null,
        metar_type: report.metarType || null,
        qc_field: finite(report.qcField),
        raw_observation: String(report.rawOb || ""),
        report,
      },
    };
    const { data: savedObservation, error: writeError } = await db
      .from("live_observations")
      .upsert(observation, { onConflict: "location_name,provider,observed_at" })
      .select("id,observed_at")
      .single();
    if (writeError || !savedObservation) throw new Error("Could not save the live " + station.id + " METAR.");

    const verification = await verifyMetarForecasts(
      db,
      Number(savedObservation.id),
      String(savedObservation.observed_at),
      observation.temperature_c,
      observation.wind_speed_kmh,
      station,
    );

    return json({
      ok: true,
      cached: false,
      stored: true,
      checkedAt: new Date().toISOString(),
      report: toClientReport(report, station),
      stationId: station.id,
      source: "AviationWeather.gov Data API · METAR · " + station.id,
      freshnessMinutes: Math.max(0, Math.round(ageMinutes)),
      referenceQuality: observation.reference_quality,
      verificationMatchesAdded: verification.added,
      verificationStatus: verification.status,
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Live station request failed.";
    console.error("forecastra-live-metar:", message);
    return json({ error: message.slice(0, 260) }, 502);
  }
}));
