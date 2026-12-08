import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { corsHeaders as supabaseCorsHeaders } from "npm:@supabase/supabase-js@2.120.0/cors";
import { createClient } from "npm:@supabase/supabase-js@2";

const ALLOWED_ORIGIN = "https://muhamadroshan07-coder.github.io";
const SCHEDULED_REFERENCE_POINTS = [
  {
    key: "chennai-city",
    lat: 13.0827,
    lon: 80.2707,
    label: "Chennai, Tamil Nadu, India",
    tolerance: 0.02,
  },
  {
    key: "chennai-airport-ghcnh",
    lat: 12.9944,
    lon: 80.1805,
    label: "Chennai International Airport, Tamil Nadu, India",
    tolerance: 0.005,
  },
  {
    key: "coimbatore-airport-metar",
    lat: 11.0300,
    lon: 77.0434,
    label: "Coimbatore International Airport, Tamil Nadu, India",
    tolerance: 0.005,
  },
  {
    key: "madurai-airport-metar",
    lat: 9.8345,
    lon: 78.0934,
    label: "Madurai Airport, Tamil Nadu, India",
    tolerance: 0.005,
  },
  {
    key: "tiruchirappalli-airport-metar",
    lat: 10.7654,
    lon: 78.7097,
    label: "Tiruchirappalli International Airport, Tamil Nadu, India",
    tolerance: 0.005,
  },
];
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
const HOURS = 60 * 60 * 1000;
const ARCHIVE_BUCKET_MS = 6 * HOURS;
const CORS_HEADERS = {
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
  new Response(JSON.stringify(body), { status, headers: CORS_HEADERS });

async function sha256(value: string): Promise<string> {
  const digest = await crypto.subtle.digest(
    "SHA-256",
    new TextEncoder().encode(value),
  );
  return Array.from(new Uint8Array(digest))
    .map((byte) => byte.toString(16).padStart(2, "0"))
    .join("");
}

function finite(value: unknown): number | null {
  const number = Number(value);
  return value === null || value === undefined || value === "" || !Number.isFinite(number)
    ? null
    : number;
}

function cleanLabel(value: unknown): string {
  const label = String(value || "Selected location").replace(/[\r\n\t]/g, " ").trim();
  return label.slice(0, 120) || "Selected location";
}

async function consumeLimit(db: ReturnType<typeof createClient>, key: string, limit: number) {
  const { data, error } = await db.rpc("consume_forecastra_ai_limit", {
    p_ip_hash: await sha256(key),
    p_limit: limit,
  });
  if (error) throw new Error("Could not verify the forecast archive request limit.");
  return data === true;
}

async function fetchOpenMeteo(lat: number, lon: number) {
  const url = new URL("https://api.open-meteo.com/v1/forecast");
  url.search = new URLSearchParams({
    latitude: String(lat),
    longitude: String(lon),
    hourly: "temperature_2m,relative_humidity_2m,precipitation,precipitation_probability,wind_speed_10m",
    forecast_hours: "49",
    timezone: "UTC",
    timeformat: "unixtime",
    wind_speed_unit: "kmh",
    precipitation_unit: "mm",
  }).toString();

  const response = await fetch(url, {
    headers: { Accept: "application/json" },
    signal: AbortSignal.timeout(15_000),
  });
  const payload = await response.json().catch(() => ({}));
  if (!response.ok) {
    const detail = String(payload?.reason || payload?.message || "").slice(0, 180);
    throw new Error("Open-Meteo returned HTTP " + response.status + (detail ? ": " + detail : ""));
  }

  const hourly = payload?.hourly;
  if (!Array.isArray(hourly?.time) || !Array.isArray(hourly?.temperature_2m)) {
    throw new Error("Open-Meteo returned an incomplete hourly forecast.");
  }
  return { payload, hourly };
}

async function captureWeatherApiObservation(
  db: ReturnType<typeof createClient>,
  lat: number,
  lon: number,
  locationName: string,
  ipKey: string,
) {
  const latestCutoff = new Date(Date.now() - 15 * 60 * 1000).toISOString();
  const { data: recent, error: recentError } = await db
    .from("live_observations")
    .select("id,observed_at")
    .eq("location_name", locationName)
    .eq("provider", "WeatherAPI.com")
    .gte("observed_at", latestCutoff)
    .order("observed_at", { ascending: false })
    .limit(1)
    .maybeSingle();
  if (recentError) throw new Error("Could not inspect recent provider observations.");
  if (recent?.id) return { status: "recent_observation_reused", observationId: recent.id };

  const apiKey = Deno.env.get("WEATHERAPI_KEY");
  if (!apiKey) {
    return {
      status: "not_configured",
      note: "WEATHERAPI_KEY is not configured; forecasts are archived without calling them observed data.",
      observationId: null,
    };
  }

  const allowed = await consumeLimit(db, "weatherapi-observation:" + ipKey, 12);
  if (!allowed) {
    return { status: "rate_limited", note: "Independent provider observation request limit reached.", observationId: null };
  }

  const url = new URL("https://api.weatherapi.com/v1/current.json");
  url.search = new URLSearchParams({
    key: apiKey,
    q: `${lat},${lon}`,
    aqi: "no",
  }).toString();

  const response = await fetch(url, {
    headers: { Accept: "application/json" },
    signal: AbortSignal.timeout(10_000),
  });
  const payload = await response.json().catch(() => ({}));
  if (!response.ok) {
    const detail = String(payload?.error?.message || "").slice(0, 160);
    return {
      status: "unavailable",
      note: "WeatherAPI.com returned HTTP " + response.status + (detail ? ": " + detail : ""),
      observationId: null,
    };
  }

  const current = payload?.current;
  const observedEpoch = finite(current?.last_updated_epoch);
  if (!current || observedEpoch === null) {
    return {
      status: "unavailable",
      note: "WeatherAPI.com did not return a valid observation timestamp.",
      observationId: null,
    };
  }

  const observation = {
    location_name: locationName,
    provider: "WeatherAPI.com",
    observed_at: new Date(observedEpoch * 1000).toISOString(),
    temperature_c: finite(current.temp_c),
    humidity_percent: finite(current.humidity),
    precipitation_mm: finite(current.precip_mm),
    rain_mm: finite(current.precip_mm),
    wind_speed_kmh: finite(current.wind_kph),
    weather_code: null,
    latitude: lat,
    longitude: lon,
    provider_location: [
      payload.location?.name,
      payload.location?.region,
      payload.location?.country,
    ].filter(Boolean).join(", ") || null,
    observation_kind: "provider_current_conditions",
    reference_quality:
      "Independent provider current conditions; station identity and provider interpolation method are not independently verified.",
    raw_data: {
      source: "WeatherAPI.com",
      last_updated: current.last_updated || null,
      weatherapi_condition_code: current.condition?.code ?? null,
      weatherapi_condition_text: current.condition?.text ?? null,
      requested_coordinates: { latitude: lat, longitude: lon },
    },
  };

  const { data, error } = await db
    .from("live_observations")
    .upsert(observation, { onConflict: "location_name,provider,observed_at" })
    .select("id,observed_at")
    .single();
  if (error) throw new Error("Could not save the independent provider observation.");

  return {
    status: "captured_provider_current_conditions",
    note: observation.reference_quality,
    observationId: data.id,
    observedAt: data.observed_at,
  };
}

async function verifyForecasts(
  db: ReturnType<typeof createClient>,
  locationName: string,
  observationId: number | null,
  observedAt: string | null,
) {
  if (!observationId || !observedAt) return { added: 0, status: "waiting_for_reference_observation" };

  const observedMs = new Date(observedAt).getTime();
  const lower = new Date(observedMs - 45 * 60 * 1000).toISOString();
  const upper = new Date(observedMs + 45 * 60 * 1000).toISOString();
  const { data: observations, error: observationError } = await db
    .from("live_observations")
    .select("id,observed_at,temperature_c,precipitation_mm,wind_speed_kmh")
    .eq("id", observationId)
    .limit(1);
  if (observationError || !observations?.length) {
    return { added: 0, status: "reference_observation_unavailable" };
  }
  const observation = observations[0];

  const { data: forecasts, error: forecastError } = await db
    .from("forecast_predictions")
    .select("id,forecast_for,temperature_c,precipitation_mm,wind_speed_kmh")
    .eq("location_name", locationName)
    .eq("provider", "Open-Meteo")
    .gte("forecast_for", lower)
    .lte("forecast_for", upper)
    .limit(20);
  if (forecastError) throw new Error("Could not find forecast records for time matching.");

  if (!forecasts?.length) return { added: 0, status: "no_forecast_within_45_minutes" };

  const ids = forecasts.map((row) => row.id);
  const { data: already, error: alreadyError } = await db
    .from("forecast_verification_results")
    .select("forecast_prediction_id")
    .in("forecast_prediction_id", ids);
  if (alreadyError) throw new Error("Could not check existing verification records.");
  const verifiedIds = new Set((already || []).map((row) => row.forecast_prediction_id));

  const qualityNote =
    "Cross-provider comparison against WeatherAPI.com current conditions. The source may use station observations or interpolation; station identity is not independently audited. This is not a certified ground-truth score.";
  const rows = forecasts.filter((forecast) => !verifiedIds.has(forecast.id)).map((forecast) => {
    const predictedTime = new Date(forecast.forecast_for).getTime();
    const observedTime = new Date(observation.observed_at).getTime();
    const difference = Math.abs(predictedTime - observedTime) / 60_000;
    const tempError = finite(forecast.temperature_c) !== null && finite(observation.temperature_c) !== null
      ? Number(forecast.temperature_c) - Number(observation.temperature_c) : null;
    const rainError = finite(forecast.precipitation_mm) !== null && finite(observation.precipitation_mm) !== null
      ? Number(forecast.precipitation_mm) - Number(observation.precipitation_mm) : null;
    const windError = finite(forecast.wind_speed_kmh) !== null && finite(observation.wind_speed_kmh) !== null
      ? Number(forecast.wind_speed_kmh) - Number(observation.wind_speed_kmh) : null;
    return {
      forecast_prediction_id: forecast.id,
      observation_id: observation.id,
      location_name: locationName,
      reference_provider: "WeatherAPI.com",
      matched_within_minutes: Number(difference.toFixed(2)),
      temperature_error_c: tempError,
      temperature_abs_error_c: tempError === null ? null : Math.abs(tempError),
      precipitation_error_mm: rainError,
      precipitation_abs_error_mm: rainError === null ? null : Math.abs(rainError),
      wind_speed_error_kmh: windError,
      wind_speed_abs_error_kmh: windError === null ? null : Math.abs(windError),
      quality_note: qualityNote,
    };
  }).filter((row) =>
    row.temperature_abs_error_c !== null ||
    row.precipitation_abs_error_mm !== null ||
    row.wind_speed_abs_error_kmh !== null
  );

  if (!rows.length) return { added: 0, status: "no_comparable_variables" };

  const { error: insertError } = await db
    .from("forecast_verification_results")
    .insert(rows);
  if (insertError && insertError.code !== "23505") {
    throw new Error("Could not save forecast verification results.");
  }

  return { added: insertError ? 0 : rows.length, status: "cross_provider_comparison" };
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    const origin = req.headers.get("origin");
    if (origin && origin !== ALLOWED_ORIGIN) return new Response("Origin is not allowed.", { status: 403 });
    return new Response(null, { status: 204, headers: CORS_HEADERS });
  }
  if (req.method !== "POST") return json({ error: "Use POST for forecast archive requests." }, 405);

  const origin = req.headers.get("origin");
  if (origin && origin !== ALLOWED_ORIGIN) return json({ error: "Origin is not allowed." }, 403);
  if (!hasValidPublishableKey(req)) return json({ error: "A valid FORECASTRA publishable API key is required." }, 401);

  let body: Record<string, unknown>;
  try {
    const raw = await req.text();
    if (new TextEncoder().encode(raw).length > 2_000) return json({ error: "Request is too large." }, 413);
    body = JSON.parse(raw);
  } catch {
    return json({ error: "The request body must be valid JSON." }, 400);
  }

  let lat = finite(body.lat);
  let lon = finite(body.lon);
  let locationLabel = cleanLabel(body.locationName);

  // Requests without a browser Origin are restricted to explicit, fixed reference points.
  // Approved fixed reference points include Chennai and selected Tamil Nadu airports.
  let scheduledPointKey: string | null = null;
  if (!origin) {
    const point = SCHEDULED_REFERENCE_POINTS.find((item) =>
      lat !== null && lon !== null &&
      Math.abs(lat - item.lat) <= item.tolerance &&
      Math.abs(lon - item.lon) <= item.tolerance
    );
    if (!point) {
      return json({ error: "Scheduled archive requests are restricted to approved Chennai reference points." }, 403);
    }
    lat = point.lat;
    lon = point.lon;
    locationLabel = point.label;
    scheduledPointKey = point.key;
  }

  if (lat === null || lon === null || lat < -90 || lat > 90 || lon < -180 || lon > 180) {
    return json({ error: "Valid latitude and longitude are required." }, 400);
  }

  const supabaseUrl = Deno.env.get("SUPABASE_URL");
  const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  if (!supabaseUrl || !serviceRoleKey) {
    return json({ error: "Server-side archive database configuration is missing." }, 503);
  }

  const db = createClient(supabaseUrl, serviceRoleKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const now = new Date();
  const bucketMs = Math.floor(now.getTime() / ARCHIVE_BUCKET_MS) * ARCHIVE_BUCKET_MS;
  const bucket = new Date(bucketMs).toISOString();
  const coordinateSuffix = `${lat.toFixed(4)},${lon.toFixed(4)}`;
  const locationName = `${locationLabel} · ${coordinateSuffix}`.slice(0, 170);
  const ip = req.headers.get("cf-connecting-ip") || req.headers.get("x-real-ip") || req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "scheduled-chennai";

  let run: Record<string, unknown> | null = null;
  let recordsWritten = 0;
  let archiveStatus = "already_captured";

  const { data: existingRun, error: existingError } = await db
    .from("forecast_archive_runs")
    .select("id,run_status,records_written,retrieved_at,observation_status,verification_count")
    .eq("location_name", locationName)
    .eq("latitude", lat)
    .eq("longitude", lon)
    .eq("provider", "Open-Meteo")
    .eq("retrieved_bucket", bucket)
    .maybeSingle();
  if (existingError) return json({ error: "Could not inspect the forecast archive status." }, 503);

  if (existingRun?.run_status === "completed" || existingRun?.run_status === "partial") {
    run = existingRun;
    recordsWritten = Number(existingRun.records_written || 0);
  } else {
    const allowed = await consumeLimit(db, "forecast-archive:" + ip, 12)
      .catch(() => false);
    if (!allowed) return json({ error: "Forecast archive request limit reached. Try again later." }, 429);

    const { data: savedRun, error: runError } = await db
      .from("forecast_archive_runs")
      .upsert({
        ...(existingRun?.id ? { id: existingRun.id } : {}),
        location_name: locationName,
        location_label: locationLabel,
        latitude: lat,
        longitude: lon,
        provider: "Open-Meteo",
        model_name: "provider_default_model_selection",
        timezone: "UTC",
        retrieved_at: now.toISOString(),
        retrieved_bucket: bucket,
        horizon_hours: 48,
        run_status: "running",
        error_message: null,
        metadata: {
          request_kind: origin ? "browser_selected_location" : "scheduled_reference_point",
          scheduled_reference_point: scheduledPointKey,
          variables: [
            "temperature_2m",
            "relative_humidity_2m",
            "precipitation",
            "precipitation_probability",
            "wind_speed_10m",
          ],
          time_format: "unix_utc",
        },
      }, { onConflict: "location_name,latitude,longitude,provider,retrieved_bucket" })
      .select("id")
      .single();
    if (runError || !savedRun) return json({ error: "Could not create the forecast archive run." }, 503);
    run = savedRun;
    archiveStatus = "captured";

    try {
      const { payload, hourly } = await fetchOpenMeteo(lat, lon);
      const retrievedAt = new Date().toISOString();
      const retrievedMs = new Date(retrievedAt).getTime();
      const times = hourly.time as unknown[];
      const rows = times.map((value, index) => {
        const epochSeconds = finite(value);
        if (epochSeconds === null) return null;
        const validAt = new Date(epochSeconds * 1000);
        if (!Number.isFinite(validAt.getTime()) || validAt.getTime() <= retrievedMs) return null;
        const temperature = finite(hourly.temperature_2m?.[index]);
        const humidity = finite(hourly.relative_humidity_2m?.[index]);
        const precipitation = finite(hourly.precipitation?.[index]);
        const probability = finite(hourly.precipitation_probability?.[index]);
        const wind = finite(hourly.wind_speed_10m?.[index]);
        if ([temperature, humidity, precipitation, probability, wind].every((item) => item === null)) return null;
        if (probability !== null && (probability < 0 || probability > 100)) return null;
        if (humidity !== null && (humidity < 0 || humidity > 100)) return null;
        return {
          archive_run_id: run?.id,
          location_name: locationName,
          provider: "Open-Meteo",
          forecast_for: validAt.toISOString(),
          retrieved_bucket: bucket,
          temperature_c: temperature,
          relative_humidity_percent: humidity,
          precipitation_probability: probability,
          precipitation_mm: precipitation,
          wind_speed_kmh: wind,
          generated_at: retrievedAt,
          latitude: lat,
          longitude: lon,
          timezone: "UTC",
          model_name: "provider_default_model_selection",
          forecast_lead_hours: Math.max(0, Math.ceil((validAt.getTime() - retrievedMs) / HOURS)),
          raw_data: {
            source: "Open-Meteo Forecast API",
            source_valid_time_unix: epochSeconds,
            source_generationtime_ms: finite(payload?.generationtime_ms),
            source_timezone: payload?.timezone || "UTC",
            units: payload?.hourly_units || {},
          },
        };
      }).filter(Boolean).slice(0, 48);

      if (!rows.length) throw new Error("Open-Meteo returned no valid hourly records to archive.");

      const { error: writeError } = await db
        .from("forecast_predictions")
        .upsert(rows, {
          onConflict: "location_name,provider,forecast_for,retrieved_bucket",
        });
      if (writeError) throw new Error("Could not save forecast vintages: " + writeError.message);

      recordsWritten = rows.length;
      const { error: finishError } = await db
        .from("forecast_archive_runs")
        .update({
          retrieved_at: retrievedAt,
          records_written: recordsWritten,
          run_status: "completed",
          metadata: {
            source: "Open-Meteo Forecast API",
            timezone: payload?.timezone || "UTC",
            utc_offset_seconds: payload?.utc_offset_seconds ?? 0,
            generationtime_ms: finite(payload?.generationtime_ms),
            variables: Object.keys(hourly).filter((key) => key !== "time"),
            units: payload?.hourly_units || {},
            request_kind: origin ? "browser_selected_location" : "scheduled_reference_point",
          },
        })
        .eq("id", run.id);
      if (finishError) throw new Error("Forecast rows saved, but the run status could not be updated.");
    } catch (error) {
      const message = String(error instanceof Error ? error.message : error).slice(0, 500);
      await db.from("forecast_archive_runs")
        .update({ run_status: "failed", error_message: message })
        .eq("id", run.id);
      return json({ error: message, archiveRunId: run.id }, 502);
    }
  }

  let observationResult: Record<string, unknown> = {
    status: "not_checked",
    observationId: null,
  };
  try {
    observationResult = await captureWeatherApiObservation(
      db,
      lat,
      lon,
      locationName,
      origin ? ip : "scheduled-chennai",
    );
  } catch (error) {
    observationResult = {
      status: "unavailable",
      note: String(error instanceof Error ? error.message : error).slice(0, 300),
      observationId: null,
    };
  }

  let verification = { added: 0, status: "waiting_for_reference_observation" };
  try {
    const { data: observation } = observationResult.observationId
      ? await db.from("live_observations").select("observed_at")
          .eq("id", observationResult.observationId).maybeSingle()
      : { data: null };
    verification = await verifyForecasts(
      db,
      locationName,
      observationResult.observationId as number | null,
      observation?.observed_at || null,
    );
  } catch (error) {
    verification = {
      added: 0,
      status: "verification_unavailable",
    };
    console.warn("Forecast verification step unavailable:", String(error));
  }

  if (run?.id) {
    await db.from("forecast_archive_runs")
      .update({
        observation_status: String(observationResult.status || "unknown"),
        verification_count: verification.added,
      })
      .eq("id", run.id);
  }

  return json({
    ok: true,
    archiveStatus,
    archiveRunId: run?.id || null,
    location: locationLabel,
    retrievedAt: now.toISOString(),
    forecastHorizonHours: 48,
    recordsWritten,
    observationStatus: observationResult.status,
    observationNote: observationResult.note || null,
    verifiedPairsAdded: verification.added,
    verificationStatus: verification.status,
    verificationCaution:
      "Cross-provider checks are a preliminary comparison, not a certified station-based accuracy score. Missing reference observations are not treated as zero error.",
  });
});
