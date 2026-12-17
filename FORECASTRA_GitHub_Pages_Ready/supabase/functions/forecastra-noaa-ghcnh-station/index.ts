import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { isAllowedOrigin, withOriginCors } from "../_shared/cors.ts";
import { corsHeaders as supabaseCorsHeaders } from "npm:@supabase/supabase-js@2.120.0/cors";
import { createClient } from "npm:@supabase/supabase-js@2";
const STATION = {
  id: "INI0000VOMM",
  name: "CHENNAI INTL",
  label: "Chennai International Airport, Tamil Nadu, India",
  latitude: 12.9944,
  longitude: 80.1805,
  elevationM: 15.8,
};
const PROVIDER = "NOAA GHCNh";
const LOCATION_NAME = STATION.label + " · " +
  STATION.latitude.toFixed(4) + "," + STATION.longitude.toFixed(4);
const DATA_BUCKET = "https://noaa-ghcnh-pds.s3.amazonaws.com";
const MAX_AGE_DAYS = 10;
const TAIL_BYTES = 500_000;
const HEADER_BYTES = 12_000;
const ACCEPTED_QC_ONE_SOURCES = new Set([
  "220", "221", "222", "223", "347", "348",
  "313", "314", "315", "322", "335", "343", "344", "346",
]);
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
      if (Array.isArray(parsed)) return parsed.filter((value): value is string => typeof value === "string" && value.length > 0);
      if (parsed && typeof parsed === "object") return Object.values(parsed).filter((value): value is string => typeof value === "string" && value.length > 0);
    } catch { console.error("Could not parse SUPABASE_PUBLISHABLE_KEYS."); }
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

function finite(value: unknown): number | null {
  if (value === null || value === undefined) return null;
  const text = String(value).trim();
  if (!text || text === "-9999" || text === "9999" || text.toLowerCase() === "null") return null;
  const n = Number(text);
  return Number.isFinite(n) ? n : null;
}

function digestHex(bytes: Uint8Array): string {
  return Array.from(bytes).map((b) => b.toString(16).padStart(2, "0")).join("");
}

async function sha256(value: string): Promise<string> {
  return digestHex(new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(value))));
}

async function getDb() {
  const url = Deno.env.get("SUPABASE_URL");
  const key = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  if (!url || !key) throw new Error("Server database configuration is missing.");
  return createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
}

async function consumeLimit(db: ReturnType<typeof createClient>, key: string, limit = 8) {
  const { data, error } = await db.rpc("consume_forecastra_ai_limit", {
    p_ip_hash: await sha256(key),
    p_limit: limit,
  });
  if (error) throw new Error("Could not verify the station-ingestion request limit.");
  return data === true;
}

async function getRange(url: string, range: string, maximumBytes: number): Promise<string> {
  const response = await fetch(url, {
    headers: { Accept: "text/plain", Range: range },
    signal: AbortSignal.timeout(30_000),
    redirect: "follow",
  });
  if (!response.ok) throw new Error("NOAA GHCNh returned HTTP " + response.status + ".");
  const body = await response.text();
  if (new TextEncoder().encode(body).length > maximumBytes) {
    throw new Error("NOAA returned more data than the bounded download limit.");
  }
  if (response.status !== 206 && new TextEncoder().encode(body).length > maximumBytes) {
    throw new Error("The NOAA archive did not honour the bounded byte-range request.");
  }
  return body;
}

function qualityAccepted(sourceCode: string, qualityCode: string): boolean {
  // Only source families whose code-1 meaning is documented as "good / passed all checks"
  // are eligible. Unknown sources (including METAR source 413 and source 412) are retained
  // in raw_data but are not promoted into numerical validation fields.
  return ACCEPTED_QC_ONE_SOURCES.has(sourceCode) && qualityCode === "1";
}

function variableRecord(fields: string[], columns: Map<string, number>, name: string) {
  const read = (suffix: string) => {
    const index = columns.get(name + suffix);
    return index === undefined ? "" : (fields[index] ?? "").trim();
  };
  const raw = read("");
  const value = finite(raw);
  const qualityCode = read("_Quality_Code");
  const sourceCode = read("_Source_Code");
  return {
    raw: raw || null,
    value,
    measurementCode: read("_Measurement_Code") || null,
    qualityCode: qualityCode || null,
    reportType: read("_Report_Type") || null,
    sourceCode: sourceCode || null,
    sourceStationId: read("_Source_Station_ID") || null,
    accepted: value !== null && qualityAccepted(sourceCode, qualityCode),
  };
}

async function fetchStationRows(year: number, columns: Map<string, number>) {
  const url = DATA_BUCKET + "/hourly/access/by-year/" + year +
    "/psv/GHCNh_" + STATION.id + "_" + year + ".psv";
  const tail = await getRange(url, "bytes=-" + TAIL_BYTES, TAIL_BYTES + 2_000);
  const lines = tail.split(/\r?\n/);
  const now = Date.now();
  const cutoff = now - MAX_AGE_DAYS * 24 * 60 * 60 * 1000;
  const rows: Record<string, unknown>[] = [];

  for (const line of lines) {
    if (!line.startsWith(STATION.id + "|")) continue;
    const fields = line.replace(/\r$/, "").split("|");
    const read = (name: string) => {
      const index = columns.get(name);
      return index === undefined ? "" : (fields[index] ?? "").trim();
    };
    const dateRaw = read("DATE");
    if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}$/.test(dateRaw)) continue;
    const observedEpoch = Date.parse(dateRaw + "Z");
    if (!Number.isFinite(observedEpoch) || observedEpoch < cutoff || observedEpoch > now + 5 * 60_000) continue;

    const latitude = finite(read("LATITUDE"));
    const longitude = finite(read("LONGITUDE"));
    if (latitude === null || longitude === null ||
        Math.abs(latitude - STATION.latitude) > 0.002 ||
        Math.abs(longitude - STATION.longitude) > 0.002) continue;

    const temperature = variableRecord(fields, columns, "temperature");
    const dewPoint = variableRecord(fields, columns, "dew_point_temperature");
    const humidity = variableRecord(fields, columns, "relative_humidity");
    const wind = variableRecord(fields, columns, "wind_speed");
    const precipitation = variableRecord(fields, columns, "precipitation");
    const windDirection = variableRecord(fields, columns, "wind_direction");

    const temperatureC = temperature.accepted &&
        temperature.value !== null && temperature.value >= -90 && temperature.value <= 60
      ? temperature.value : null;
    const humidityPercent = humidity.accepted &&
        humidity.value !== null && humidity.value >= 0 && humidity.value <= 100
      ? humidity.value : null;
    const windSpeedKmh = wind.accepted &&
        wind.value !== null && wind.value >= 0 && wind.value <= 75
      ? Number((wind.value * 3.6).toFixed(3)) : null;

    const acceptedCount = [temperatureC, humidityPercent, windSpeedKmh]
      .filter((value) => value !== null).length;
    const reportDate = new Date(observedEpoch).toISOString();

    rows.push({
      location_name: LOCATION_NAME,
      provider: PROVIDER,
      observed_at: reportDate,
      temperature_c: temperatureC,
      humidity_percent: humidityPercent,
      precipitation_mm: null,
      rain_mm: null,
      wind_speed_kmh: windSpeedKmh,
      weather_code: null,
      latitude: STATION.latitude,
      longitude: STATION.longitude,
      provider_location: "Chennai International Airport (VOMM), Meenambakkam, Tamil Nadu, India",
      observation_kind: "fixed_weather_station_measurement",
      reference_quality: acceptedCount > 0
        ? "GHCNh source-specific QC applied per variable; only documented quality code 1 is score-eligible. Raw source values and flags retained."
        : "GHCNh raw station report retained; no variable in this row met the configured documented source-specific QC acceptance rule. Not score-eligible.",
      raw_data: {
        dataset: "NOAA NCEI Global Historical Climatology Network-hourly, version 1",
        station_id: STATION.id,
        station_name: read("Station_name"),
        station_latitude: latitude,
        station_longitude: longitude,
        station_elevation_m: finite(read("ELEVATION")),
        source_timestamp_utc: dateRaw,
        source_file: url,
        report_type: read("Report_Type") || null,
        variables: {
          temperature,
          dew_point_temperature: dewPoint,
          relative_humidity: humidity,
          wind_speed: wind,
          wind_direction: windDirection,
          precipitation,
        },
        accepted_quality_policy:
          "Only quality code 1 from documented source groups 220/221/222/223/347/348 and 313/314/315/322/335/343/344/346 is used in numeric validation columns. Other source flags remain raw and are not interpreted.",
        precipitation_note:
          "Raw precipitation retained only. It is not used in hourly score calculations because the report/source can represent different accumulation periods.",
        ingest_retrieved_at: new Date().toISOString(),
      },
    });
  }

  return rows;
}

async function matchStationForecasts(db: ReturnType<typeof createClient>) {
  const cutoff = new Date(Date.now() - MAX_AGE_DAYS * 24 * 60 * 60 * 1000).toISOString();
  const { data: observations, error: observationError } = await db
    .from("live_observations")
    .select("id,observed_at,temperature_c,wind_speed_kmh,raw_data")
    .eq("location_name", LOCATION_NAME)
    .eq("provider", PROVIDER)
    .gte("observed_at", cutoff)
    .order("observed_at", { ascending: true })
    .limit(2_000);
  if (observationError) throw new Error("Could not read the stored NOAA station observations.");

  let matched = 0;
  for (const observation of observations ?? []) {
    const observedAt = new Date(observation.observed_at);
    // Exact UTC-hour matches only. Sub-hour records are still stored but not time-shifted
    // into an hourly forecast score.
    if (observedAt.getUTCMinutes() !== 0 || observedAt.getUTCSeconds() !== 0) continue;
    if (observation.temperature_c === null && observation.wind_speed_kmh === null) continue;

    const validAt = observedAt.toISOString();
    const { data: forecasts, error: forecastError } = await db
      .from("forecast_predictions")
      .select("id,forecast_for,generated_at,forecast_lead_hours,temperature_c,wind_speed_kmh")
      .eq("location_name", LOCATION_NAME)
      .eq("provider", "Open-Meteo")
      .eq("forecast_for", validAt)
      .lt("generated_at", validAt)
      .limit(100);
    if (forecastError) throw new Error("Could not retrieve archived forecast vintages for station verification.");
    if (!forecasts?.length) continue;

    const forecastIds = forecasts.map((item) => item.id);
    const { data: existing, error: existingError } = await db
      .from("forecast_verification_results")
      .select("forecast_prediction_id")
      .in("forecast_prediction_id", forecastIds);
    if (existingError) throw new Error("Could not inspect existing station verification records.");
    const alreadyVerified = new Set((existing ?? []).map((item) => item.forecast_prediction_id));
    const variables = observation.raw_data?.variables ?? {};
    const qualityDescriptions: string[] = [];
    if (observation.temperature_c !== null) {
      qualityDescriptions.push(
        "temperature source=" + String(variables.temperature?.sourceCode ?? "unknown") +
        " QC=" + String(variables.temperature?.qualityCode ?? "unknown"),
      );
    }
    if (observation.wind_speed_kmh !== null) {
      qualityDescriptions.push(
        "wind source=" + String(variables.wind_speed?.sourceCode ?? "unknown") +
        " QC=" + String(variables.wind_speed?.qualityCode ?? "unknown"),
      );
    }

    const rows = forecasts.filter((forecast) => !alreadyVerified.has(forecast.id)).map((forecast) => {
      const temperatureError =
        forecast.temperature_c !== null && observation.temperature_c !== null
          ? Number(forecast.temperature_c) - Number(observation.temperature_c) : null;
      const windError =
        forecast.wind_speed_kmh !== null && observation.wind_speed_kmh !== null
          ? Number(forecast.wind_speed_kmh) - Number(observation.wind_speed_kmh) : null;
      return {
        forecast_prediction_id: forecast.id,
        observation_id: observation.id,
        location_name: LOCATION_NAME,
        reference_provider: "NOAA GHCNh station " + STATION.id,
        matched_within_minutes: 0,
        temperature_error_c: temperatureError,
        temperature_abs_error_c: temperatureError === null ? null : Math.abs(temperatureError),
        precipitation_error_mm: null,
        precipitation_abs_error_mm: null,
        wind_speed_error_kmh: windError,
        wind_speed_abs_error_kmh: windError === null ? null : Math.abs(windError),
        forecast_lead_hours: finite(forecast.forecast_lead_hours) ??
          Math.max(0, Math.round((new Date(forecast.forecast_for).getTime() - new Date(forecast.generated_at).getTime()) / 3_600_000)),
        forecast_generated_at: forecast.generated_at,
        forecast_valid_at: forecast.forecast_for,
        quality_note:
          "Fixed station at the same coordinates as the archived forecast. Exact UTC-hour match only. " +
          "Variable values are included only when the GHCNh source-specific QC policy accepts quality code 1. " +
          qualityDescriptions.join("; ") +
          ". Weather-variable verification only; this is not a flood-event label or a Model A/Model B result.",
      };
    }).filter((row) =>
      row.temperature_abs_error_c !== null || row.wind_speed_abs_error_kmh !== null
    );

    for (let offset = 0; offset < rows.length; offset += 200) {
      const batch = rows.slice(offset, offset + 200);
      const { error: insertError } = await db
        .from("forecast_verification_results")
        .insert(batch);
      if (insertError && insertError.code !== "23505") {
        throw new Error("Could not store the NOAA station forecast comparison.");
      }
      if (!insertError) matched += batch.length;
    }
  }
  return matched;
}

async function exactCount(query: any): Promise<number> {
  const { count, error } = await query;
  if (error) throw new Error("Could not load scientific evaluation readiness counts.");
  return Number(count ?? 0);
}

async function rawStationReportSeries(db: ReturnType<typeof createClient>) {
  const since = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString();
  const { data, error } = await db
    .from("live_observations")
    .select("observed_at,raw_data")
    .eq("location_name", LOCATION_NAME)
    .eq("provider", PROVIDER)
    .gte("observed_at", since)
    .order("observed_at", { ascending: true })
    .limit(240);
  if (error) {
    return { records: [], error: "The protected NOAA archive query failed." };
  }
  const bounded = (value: unknown, minimum: number, maximum: number): number | null => {
    const parsed = finite(value);
    return parsed !== null && parsed >= minimum && parsed <= maximum ? parsed : null;
  };
  const records = (data ?? []).map((row: any) => {
    const variables = row.raw_data?.variables ?? {};
    const temperature = variables.temperature ?? {};
    const wind = variables.wind_speed ?? {};
    const humidity = variables.relative_humidity ?? {};
    return {
      observedAt: row.observed_at,
      temperatureC: bounded(temperature.raw, -90, 65),
      windSpeedMs: bounded(wind.raw, 0, 100),
      relativeHumidityPercent: bounded(humidity.raw, 0, 100),
      sourceCode: temperature.sourceCode ?? wind.sourceCode ?? humidity.sourceCode ?? null,
      qualityCode: temperature.qualityCode ?? wind.qualityCode ?? humidity.qualityCode ?? null,
      reportType: temperature.reportType ?? wind.reportType ?? humidity.reportType ?? null,
    };
  }).filter((row: any) => row.observedAt);
  return { records, error: null };
}

async function readinessStatus(db: ReturnType<typeof createClient>) {
  const count = (table: string, configure?: (query: any) => any) => {
    let query = db.from(table).select("*", { count: "exact", head: true });
    if (configure) query = configure(query);
    return exactCount(query);
  };
  const rawSeries = await rawStationReportSeries(db);
  const [
    stationRows,
    eligibleStationRows,
    airportArchiveRuns,
    airportForecastRows,
    stationVerificationRows,
    floodEvents,
    datedFloodEvents,
    geocodedFloodEvents,
    modelRuns,
    modelEventScores,
  ] = await Promise.all([
    count("live_observations", q => q.eq("location_name", LOCATION_NAME).eq("provider", PROVIDER)),
    count("live_observations", q => q.eq("location_name", LOCATION_NAME).eq("provider", PROVIDER)
      .or("temperature_c.not.is.null,wind_speed_kmh.not.is.null,humidity_percent.not.is.null")),
    count("forecast_archive_runs", q => q.eq("location_name", LOCATION_NAME).eq("provider", "Open-Meteo")),
    count("forecast_predictions", q => q.eq("location_name", LOCATION_NAME).eq("provider", "Open-Meteo")),
    count("forecast_verification_results", q => q.like("reference_provider", "NOAA GHCNh%")),
    count("india_flood_inventory"),
    count("india_flood_inventory", q => q.like("start_date", "____-__-__%")),
    count("india_flood_inventory", q => q.not("latitude", "is", null).not("longitude", "is", null)),
    count("model_comparison_runs"),
    count("model_comparison_event_scores"),
  ]);

  const { data: verificationRows, error: verificationError } = await db
    .from("forecast_verification_results")
    .select("observation_id,reference_provider,temperature_error_c,wind_speed_error_kmh,precipitation_error_mm,verified_at,quality_note,forecast_lead_hours")
    .order("verified_at", { ascending: false })
    .limit(10_000);
  if (verificationError) throw new Error("Could not load matched forecast-verification records.");

  const summarizeError = (rows: any[], field: string) => {
    const values = rows.map((row) => finite(row[field])).filter((value): value is number => value !== null);
    if (!values.length) return { samples: 0, bias: null, mae: null, rmse: null };
    const bias = values.reduce((sum, value) => sum + value, 0) / values.length;
    const mae = values.reduce((sum, value) => sum + Math.abs(value), 0) / values.length;
    const rmse = Math.sqrt(values.reduce((sum, value) => sum + value * value, 0) / values.length);
    return {
      samples: values.length,
      bias: Number(bias.toFixed(4)),
      mae: Number(mae.toFixed(4)),
      rmse: Number(rmse.toFixed(4)),
    };
  };
  const groups = new Map<string, any[]>();
  for (const row of verificationRows ?? []) {
    const provider = String(row.reference_provider || "Unknown reference");
    const group = groups.get(provider) ?? [];
    group.push(row);
    groups.set(provider, group);
  }
  const providerMetrics = Array.from(groups.entries()).map(([provider, rows]) => {
    const leadGroups = new Map<string, any[]>();
    for (const row of rows) {
      const leadKey = row.forecast_lead_hours === null || row.forecast_lead_hours === undefined
        ? "unknown" : String(row.forecast_lead_hours);
      const leadRows = leadGroups.get(leadKey) ?? [];
      leadRows.push(row);
      leadGroups.set(leadKey, leadRows);
    }
    return {
      provider,
      matchedForecastRows: rows.length,
      uniqueReferenceObservations: new Set(rows.map((row) => row.observation_id).filter((id) => id !== null && id !== undefined)).size,
      temperature: summarizeError(rows, "temperature_error_c"),
      precipitation: summarizeError(rows, "precipitation_error_mm"),
      wind: summarizeError(rows, "wind_speed_error_kmh"),
      byLeadHours: Array.from(leadGroups.entries()).map(([lead, leadRows]) => ({
        leadHours: lead === "unknown" ? null : Number(lead),
        matchedForecastRows: leadRows.length,
        temperature: summarizeError(leadRows, "temperature_error_c"),
        precipitation: summarizeError(leadRows, "precipitation_error_mm"),
        wind: summarizeError(leadRows, "wind_speed_error_kmh"),
      })).sort((a, b) => (a.leadHours ?? Number.MAX_SAFE_INTEGER) - (b.leadHours ?? Number.MAX_SAFE_INTEGER)),
      latestVerifiedAt: rows.map((row) => row.verified_at).filter(Boolean).sort().at(-1) ?? null,
      qualityNote: String(rows.find((row) => row.quality_note)?.quality_note || "").slice(0, 420),
    };
  }).sort((a, b) => b.matchedForecastRows - a.matchedForecastRows);
  const totalVerificationRows = await count("forecast_verification_results");
  const latestVerificationAt = (verificationRows ?? [])
    .map((row) => row.verified_at)
    .filter(Boolean)
    .sort()
    .at(-1) ?? null;

  return {
    checkedAt: new Date().toISOString(),
    station: {
      provider: PROVIDER,
      stationId: STATION.id,
      label: STATION.label,
      observationsStored: stationRows,
      qualityEligibleRows: eligibleStationRows,
      forecastVintageRows: airportForecastRows,
      forecastArchiveRuns: airportArchiveRuns,
      weatherVerificationMatches: stationVerificationRows,
      qualityPolicy: "Source-specific QC code 1 only; unknown source codes are retained but excluded.",
      rawReportSeries: rawSeries.records,
      rawReportSeriesError: rawSeries.error,
      rawReportRowsReturned: rawSeries.records.length,
    },
    floodDataset: {
      totalEvents: floodEvents,
      dateParseableEvents: datedFloodEvents,
      geocodedEvents: geocodedFloodEvents,
      missingCoordinates: Math.max(0, floodEvents - geocodedFloodEvents),
    },
    modelComparison: {
      runs: modelRuns,
      eventScores: modelEventScores,
      result: modelRuns > 0 && modelEventScores > 0
        ? "records_exist_review_required"
        : "not_evaluated",
      explanation: "Weather-station forecast checks are not flood-event validation. A fair flood comparison still needs spatially resolved event labels and predictions from both models on the same held-out events.",
    },
    forecastValidation: {
      totalMatchedForecastRows: totalVerificationRows,
      rowsReadForMetrics: (verificationRows ?? []).length,
      uniqueReferenceObservations: new Set((verificationRows ?? []).map((row) => row.observation_id).filter((id) => id !== null && id !== undefined)).size,
      latestVerifiedAt: latestVerificationAt,
      metricsByReferenceProvider: providerMetrics,
      note: "Bias, MAE and RMSE are computed only from stored time-matched forecast/observation error rows. They describe weather variables, not flood predictions.",
    },
    floodValidation: {
      status: geocodedFloodEvents > 0 && modelRuns > 0 && modelEventScores > 0
        ? "records_exist_review_required" : "not_evaluated",
      inventoryEvents: floodEvents,
      dateParseableEvents: datedFloodEvents,
      geocodedEvents: geocodedFloodEvents,
      comparisonRuns: modelRuns,
      eventScoreRows: modelEventScores,
      blockers: [
        ...(geocodedFloodEvents === 0 ? ["No flood-event records have verified coordinates; location-matched event scoring cannot run."] : []),
        ...(modelRuns === 0 ? ["No flood-model comparison runs are registered."] : []),
        ...(modelEventScores === 0 ? ["No event-level Model A / Model B scores are stored."] : []),
        "Weather-station forecast verification is not a substitute for flood-event validation.",
      ],
      note: "No flood accuracy, precision, recall, false-alarm rate or lead-time result is published until independently labelled, spatially resolved held-out events are available.",
    },
  };
}

Deno.serve((req: Request) => withOriginCors(req, async () => {
  const origin = req.headers.get("origin");
  if (req.method === "OPTIONS") {
    if (origin && !isAllowedOrigin(origin)) return new Response("Origin is not allowed.", { status: 403 });
    return new Response(null, { status: 204, headers: CORS_HEADERS });
  }
  if (origin && !isAllowedOrigin(origin)) return json({ error: "Origin is not allowed." }, 403);
  if (req.method !== "POST") return json({ error: "Use POST for station data requests." }, 405);
  if (!hasValidPublishableKey(req)) return json({ error: "A valid FORECASTRA publishable API key is required." }, 401);

  let body: Record<string, unknown>;
  try {
    const raw = await req.text();
    if (new TextEncoder().encode(raw).length > 2_000) return json({ error: "Request is too large." }, 413);
    body = raw ? JSON.parse(raw) : {};
  } catch {
    return json({ error: "The request body must be valid JSON." }, 400);
  }

  try {
    const db = await getDb();
    const ip = req.headers.get("cf-connecting-ip") ||
      req.headers.get("x-real-ip") ||
      req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
      "scheduled-noaa-chennai";
    if (body.action === "status") {
      if (!await consumeLimit(db, "noaa-ghcnh-status:" + ip, 60)) {
        return json({ error: "Scientific readiness request limit reached. Try again later." }, 429);
      }
      return json(await readinessStatus(db));
    }

    
    if (!await consumeLimit(db, "noaa-ghcnh-chennai:" + ip)) {
      return json({ error: "NOAA station collection limit reached." }, 429);
    }

    const now = new Date();
    const year = now.getUTCFullYear();
    const years = [year];
    if (now.getUTCMonth() === 0 && now.getUTCDate() <= MAX_AGE_DAYS) years.push(year - 1);

    const firstUrl = DATA_BUCKET + "/hourly/access/by-year/" + year +
      "/psv/GHCNh_" + STATION.id + "_" + year + ".psv";
    const headerText = await getRange(firstUrl, "bytes=0-" + HEADER_BYTES, HEADER_BYTES + 2_000);
    const headerLine = headerText.split(/\r?\n/, 1)[0].trim();
    const names = headerLine.split("|");
    const columns = new Map<string, number>();
    names.forEach((name, index) => columns.set(name, index));
    for (const required of ["STATION", "Station_name", "DATE", "LATITUDE", "LONGITUDE",
      "temperature", "temperature_Quality_Code", "temperature_Source_Code",
      "wind_speed", "wind_speed_Quality_Code", "wind_speed_Source_Code"]) {
      if (!columns.has(required)) throw new Error("NOAA GHCNh file schema is missing " + required + ".");
    }

    const parsed: Record<string, unknown>[] = [];
    for (const fileYear of years) {
      const rows = await fetchStationRows(fileYear, columns);
      parsed.push(...rows);
    }
    if (!parsed.length) {
      return json({
        status: "no_recent_station_records",
        stationId: STATION.id,
        note: "No complete station reports were found in the bounded recent-record window. No rows were written.",
        checkedAt: now.toISOString(),
      });
    }

    let upserted = 0;
    for (let offset = 0; offset < parsed.length; offset += 200) {
      const batch = parsed.slice(offset, offset + 200);
      const { error } = await db
        .from("live_observations")
        .upsert(batch, { onConflict: "location_name,provider,observed_at" });
      if (error) throw new Error("Could not save NOAA GHCNh station observations: " + error.message);
      upserted += batch.length;
    }

    const latestObservation = parsed
      .map((row) => String(row.observed_at))
      .sort()
      .at(-1) ?? null;
    const qualityEligibleRows = parsed.filter((row) =>
      row.temperature_c !== null || row.wind_speed_kmh !== null || row.humidity_percent !== null
    ).length;
    const matchedForecastVintages = await matchStationForecasts(db);

    return json({
      status: "station_records_archived",
      provider: PROVIDER,
      stationId: STATION.id,
      station: STATION.name,
      rowsRead: parsed.length,
      rowsUpserted: upserted,
      qualityEligibleRows,
      matchedForecastVintages,
      latestObservation,
      sourceLagNote: "GHCNh is an archived station dataset updated on NOAA's schedule, not a real-time emergency feed.",
      qualityNote: "Only source-specific documented QC code 1 is used in numerical comparison fields. Other source values and all flags are preserved in raw_data but excluded from scores.",
      sourceFile: firstUrl,
      retrievedAt: now.toISOString(),
    });
  } catch (error) {
    return json({
      error: error instanceof Error ? error.message : String(error),
      provider: PROVIDER,
      stationId: STATION.id,
    }, 502);
  }
}));
