import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { isAllowedOrigin, withOriginCors } from "../_shared/cors.ts";
import { corsHeaders as supabaseCorsHeaders } from "npm:@supabase/supabase-js@2.120.0/cors";
import { createClient } from "npm:@supabase/supabase-js@2";
const HEADERS = {
  ...supabaseCorsHeaders,
  "Access-Control-Allow-Headers": supabaseCorsHeaders["Access-Control-Allow-Headers"] + ", x-forecastra-session-token",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Access-Control-Max-Age": "86400",
  "Vary": "Origin",
  "Content-Type": "application/json; charset=utf-8",
  "Cache-Control": "no-store",
};
const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: HEADERS });

const POWER_LAT = 13.082;
const POWER_LON = 80.271;
const POWER_SOURCE = "NASA POWER native daily CSV";
const PSMSL_SOURCE = "PSMSL RLR monthly data · station 205";
const GISTEMP_SOURCE = "NASA GISTEMP v4 global L-OTI monthly CSV";

async function allowIngestRequest(db: ReturnType<typeof createClient>, req: Request) {
  const ip = req.headers.get("cf-connecting-ip") ||
    req.headers.get("x-real-ip") ||
    req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    "unknown";
  const digest = await crypto.subtle.digest(
    "SHA-256",
    new TextEncoder().encode("forecastra-open-climate-ingest:" + ip),
  );
  const key = Array.from(new Uint8Array(digest))
    .map((byte) => byte.toString(16).padStart(2, "0"))
    .join("");
  const { data, error } = await db.rpc("consume_forecastra_ai_limit", {
    p_ip_hash: key,
    p_limit: 2,
  });
  if (error) throw new Error("Could not verify the public ingestion request limit.");
  return data === true;
}

function safeNumber(value: unknown): number | null {
  if (value === null || value === undefined || value === "") return null;
  const result = Number(value);
  return Number.isFinite(result) && result > -900 ? result : null;
}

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

function getDb() {
  const url = Deno.env.get("SUPABASE_URL");
  const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  if (!url || !serviceKey) throw new Error("Server database configuration is missing.");
  return createClient(url, serviceKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

async function fetchText(url: string, maximumBytes: number, accept: string, timeoutMs = 90_000): Promise<string> {
  const response = await fetch(url, {
    headers: { Accept: accept, "User-Agent": "FORECASTRA/1.0 (public environmental research)" },
    signal: AbortSignal.timeout(timeoutMs),
    redirect: "follow",
  });
  if (!response.ok) throw new Error("Source returned HTTP " + response.status + ".");
  const text = await response.text();
  if (new TextEncoder().encode(text).length > maximumBytes) {
    throw new Error("Source response exceeded the configured import limit.");
  }
  return text;
}

async function shouldSkipRecent(db: ReturnType<typeof createClient>, datasetKey: string, days: number) {
  const { data, error } = await db
    .from("historical_dataset_catalog")
    .select("last_ingested_at")
    .eq("dataset_key", datasetKey)
    .maybeSingle();
  if (error) throw new Error("Could not check the previous ingestion timestamp for " + datasetKey + ".");
  if (!data?.last_ingested_at) return false;
  const last = new Date(data.last_ingested_at).getTime();
  return Number.isFinite(last) && Date.now() - last < days * 24 * 60 * 60 * 1000;
}

async function upsertBatches(
  db: ReturnType<typeof createClient>,
  table: string,
  rows: Record<string, unknown>[],
  onConflict: string,
  batchSize = 400,
) {
  let written = 0;
  for (let offset = 0; offset < rows.length; offset += batchSize) {
    const batch = rows.slice(offset, offset + batchSize);
    const { error } = await db.from(table).upsert(batch, { onConflict });
    if (error) {
      throw new Error("Could not upsert " + table + " rows " + offset + "–" +
        (offset + batch.length - 1) + ": " + error.message);
    }
    written += batch.length;
  }
  return written;
}

async function updateCatalog(
  db: ReturnType<typeof createClient>,
  datasetKey: string,
  update: Record<string, unknown>,
) {
  const { error } = await db.from("historical_dataset_catalog")
    .update({ ...update, last_ingested_at: new Date().toISOString(), updated_at: new Date().toISOString() })
    .eq("dataset_key", datasetKey);
  if (error) throw new Error("Could not update dataset provenance for " + datasetKey + ".");
}

async function ingestNasaPower(db: ReturnType<typeof createClient>) {
  const datasetKey = "nasa-power-chennai-daily";
  if (await shouldSkipRecent(db, datasetKey, 30)) {
    return { dataset: datasetKey, status: "skipped_recently_ingested", inserted_or_updated: 0 };
  }
  // NASA POWER has a publication lag; stop four UTC days before now and
  // import the full daily archive so the recent years stay refreshed too.
  const latestAvailableDay = new Date(Date.now() - 4 * 24 * 60 * 60 * 1000);
  const endDate = latestAvailableDay.toISOString().slice(0, 10).replaceAll("-", "");
  const params = new URLSearchParams({
    parameters: "T2M,T2M_MAX,T2M_MIN,PRECTOTCORR,RH2M,WS10M",
    community: "AG",
    longitude: String(POWER_LON),
    latitude: String(POWER_LAT),
    start: "19810101",
    end: endDate,
    format: "JSON",
    "time-standard": "UTC",
  });
  const raw = await fetchText(
    "https://power.larc.nasa.gov/api/temporal/daily/point?" + params.toString(),
    15_000_000,
    "application/json",
  );
  const payload = JSON.parse(raw);
  const parameters = payload?.properties?.parameter || {};
  const dateKeys = Object.keys(parameters.T2M || {}).filter((key) => /^\d{8}$/.test(key)).sort();
  if (!dateKeys.length) throw new Error("NASA POWER returned no daily temperature date keys.");
  const rows = dateKeys.map((key) => {
    const at = (name: string) => safeNumber(parameters[name]?.[key]);
    return {
      observation_date: key.slice(0, 4) + "-" + key.slice(4, 6) + "-" + key.slice(6, 8),
      precipitation_mm_day: at("PRECTOTCORR"),
      temperature_mean_c: at("T2M"),
      temperature_max_c: at("T2M_MAX"),
      temperature_min_c: at("T2M_MIN"),
      relative_humidity_percent: at("RH2M"),
      wind_speed_m_s: at("WS10M"),
      latitude: POWER_LAT,
      longitude: POWER_LON,
      elevation_m: null,
      source_dataset: POWER_SOURCE,
    };
  }).filter((row) =>
    row.precipitation_mm_day !== null ||
    row.temperature_mean_c !== null ||
    row.temperature_max_c !== null ||
    row.temperature_min_c !== null ||
    row.relative_humidity_percent !== null ||
    row.wind_speed_m_s !== null
  );
  const written = await upsertBatches(
    db,
    "historical_weather",
    rows,
    "observation_date,source_dataset,latitude,longitude",
  );
  const lastDate = rows[rows.length - 1]?.observation_date || "2019-12-31";
  await updateCatalog(db, datasetKey, {
    status: "available",
    temporal_start: rows[0]?.observation_date || "1981-01-01",
    metadata: {
      latitude: POWER_LAT,
      longitude: POWER_LON,
      data_kind: "NASA POWER gridded/derived daily data; not ground-station measurements",
      source_dataset: POWER_SOURCE,
      source_api: "NASA POWER Daily Point API",
      source_update_policy: "Full 1981-present daily series re-upserted weekly; latest request date is four UTC days behind request time to allow for provider latency.",
      source_time_standard: "UTC",
      parameter_units: {
        T2M: "°C",
        T2M_MAX: "°C",
        T2M_MIN: "°C",
        PRECTOTCORR: "mm/day",
        RH2M: "%",
        WS10M: "m/s",
      },
      historical_backfill_start: rows[0]?.observation_date || "1981-01-01",
      requested_archive_end: endDate.slice(0,4) + "-" + endDate.slice(4,6) + "-" + endDate.slice(6,8),
      historical_backfill_end: lastDate,
      backfill_rows: written,
      record_count: written,
      note: "Historical extension of the existing fixed Chennai reference-point series. Data are gridded/derived and are not airport station observations.",
    },
  });
  return {
    dataset: datasetKey,
    status: "ingested",
    inserted_or_updated: written,
    start: rows[0]?.observation_date,
    end: lastDate,
    reference_point: { latitude: POWER_LAT, longitude: POWER_LON },
  };
}

async function ingestNasaPowerExtendedYear(
  db: ReturnType<typeof createClient>,
  requestedYear: number,
  skipIfRecentlyIngested = false,
) {
  const datasetKey = "nasa-power-chennai-extended-daily";
  if (skipIfRecentlyIngested && await shouldSkipRecent(db, datasetKey, 7)) {
    return { dataset: datasetKey, status: "skipped_recently_ingested", inserted_or_updated: 0 };
  }
  if (!Number.isInteger(requestedYear) || requestedYear < 1981 || requestedYear > 2026) {
    throw new Error("NASA POWER extended archive year must be from 1981 to 2026.");
  }

  const latestAvailableDate = new Date(Date.now() - 4 * 24 * 60 * 60 * 1000)
    .toISOString().slice(0, 10);
  const yearStart = String(requestedYear) + "-01-01";
  const calendarYearEnd = String(requestedYear) + "-12-31";
  const endDate = calendarYearEnd < latestAvailableDate ? calendarYearEnd : latestAvailableDate;
  if (endDate < yearStart) {
    throw new Error("NASA POWER has not yet published daily values for the requested year.");
  }
  const parameterInfo = [
    ["T2MDEW", "dew_point_2m", "°C", "Dew/frost point at 2 metres"],
    ["PS", "surface_pressure", "kPa", "Surface pressure"],
    ["WS10M_MAX", "wind_speed_10m_max", "m/s", "Daily maximum wind speed at 10 metres"],
    ["WS10M_MIN", "wind_speed_10m_min", "m/s", "Daily minimum wind speed at 10 metres"],
    ["WD10M", "wind_direction_10m", "degrees", "Wind direction at 10 metres"],
    ["ALLSKY_SFC_SW_DWN", "shortwave_radiation_downward", "MJ/m²/day", "All-sky surface shortwave downward irradiance"],
    ["ALLSKY_SFC_LW_DWN", "longwave_radiation_downward", "MJ/m²/day", "All-sky surface longwave downward irradiance"],
    ["EVPTRNS", "evapotranspiration_energy_flux", "MJ/m²/day", "Evapotranspiration energy flux"],
    ["EVLAND", "land_evaporation", "mm/day", "Land evaporation"],
    ["GWETTOP", "surface_soil_wetness", "1", "Surface soil wetness fraction"],
    ["GWETROOT", "root_zone_soil_wetness", "1", "Root-zone soil wetness fraction"],
    ["GWETPROF", "profile_soil_wetness", "1", "Profile soil wetness fraction"],
    ["QV2M", "specific_humidity_2m", "g/kg", "Specific humidity at 2 metres"],
  ] as const;

  const params = new URLSearchParams({
    parameters: parameterInfo.map(([code]) => code).join(","),
    community: "AG",
    longitude: String(POWER_LON),
    latitude: String(POWER_LAT),
    start: yearStart.replaceAll("-", ""),
    end: endDate.replaceAll("-", ""),
    format: "JSON",
    "time-standard": "UTC",
  });
  const sourceUrl = "https://power.larc.nasa.gov/api/temporal/daily/point?" + params.toString();
  const raw = await fetchText(sourceUrl, 4_500_000, "application/json");
  const payload = JSON.parse(raw);
  const parameters = payload?.properties?.parameter || {};
  const dateSet = new Set<string>();
  for (const [code] of parameterInfo) {
    Object.keys(parameters[code] || {}).forEach(date => {
      if (/^\d{8}$/.test(date)) dateSet.add(date);
    });
  }
  const dateKeys = [...dateSet].sort();
  if (!dateKeys.length) {
    throw new Error("NASA POWER extended parameter response contained no daily values for " + requestedYear + ".");
  }

  const rows: Record<string, unknown>[] = [];
  let missingVariableDays = 0;
  for (const key of dateKeys) {
    const date = key.slice(0,4) + "-" + key.slice(4,6) + "-" + key.slice(6,8);
    for (const [code, variable, unit, longName] of parameterInfo) {
      const value = safeNumber(parameters[code]?.[key]);
      if (value === null) {
        missingVariableDays++;
        continue;
      }
      rows.push({
        dataset_key: datasetKey,
        region_key: "chennai_reference_13.082_80.271",
        variable,
        observed_at: date + "T00:00:00.000Z",
        value,
        unit,
        data_kind: "NASA POWER native-resolution daily meteorological / solar / land-surface estimate",
        source_version: String(payload?.header?.api?.version || "NASA POWER Daily API"),
        source_record_id: date + "-" + code,
        raw_row: {
          provider: "NASA POWER",
          parameter_code: code,
          parameter_name: longName,
          parameter_unit: unit,
          latitude: Number(payload?.geometry?.coordinates?.[1] ?? POWER_LAT),
          longitude: Number(payload?.geometry?.coordinates?.[0] ?? POWER_LON),
          source_elevation_m: payload?.geometry?.coordinates?.[2] ?? null,
          source_time_standard: "UTC",
          community: "AG",
          valid_date: date,
          source_endpoint: sourceUrl,
          note: "Gridded/derived NASA POWER estimate. Soil wetness is a model fraction, not volumetric soil-water content or a soil-probe observation.",
        },
      });
    }
  }
  if (!rows.length) throw new Error("NASA POWER returned no numeric extended daily values for " + requestedYear + ".");
  const written = await upsertBatches(
    db,
    "historical_climate_observations",
    rows,
    "dataset_key,region_key,variable,observed_at",
    400,
  );

  const catalogUpdate = await db.from("historical_dataset_catalog")
    .update({
      status: "available",
      last_ingested_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    })
    .eq("dataset_key", datasetKey);
  if (catalogUpdate.error) {
    throw new Error("Could not update NASA POWER extended archive refresh timestamp: " + catalogUpdate.error.message);
  }

  return {
    dataset: datasetKey,
    status: "ingested",
    year: requestedYear,
    inserted_or_updated: written,
    daily_dates: dateKeys.length,
    variables: parameterInfo.length,
    missing_variable_days: missingVariableDays,
    archive_rows: "recount_after_backfill",
    year_start: yearStart,
    year_end: endDate,
  };
}

async function ingestEra5Daily(db: ReturnType<typeof createClient>) {
  const datasetKey = "open-meteo-era5-chennai-daily";
  if (await shouldSkipRecent(db, datasetKey, 7)) {
    return { dataset: datasetKey, status: "skipped_recently_ingested", inserted_or_updated: 0 };
  }
  // ERA5 is updated daily with an approximately five-day publication delay.
  const latestAvailableDay = new Date(Date.now() - 6 * 24 * 60 * 60 * 1000);
  const requestedEndDate = latestAvailableDay.toISOString().slice(0, 10);
  const startDate = "2020-01-01";
  const params = new URLSearchParams({
    latitude: String(POWER_LAT),
    longitude: String(POWER_LON),
    start_date: startDate,
    end_date: requestedEndDate,
    daily: "temperature_2m_mean,temperature_2m_max,temperature_2m_min,precipitation_sum,wind_speed_10m_max",
    timezone: "UTC",
    models: "era5",
    wind_speed_unit: "kmh",
    precipitation_unit: "mm",
  });
  const response = await fetch("https://archive-api.open-meteo.com/v1/archive?" + params.toString(), {
    headers: { Accept: "application/json" },
    signal: AbortSignal.timeout(45_000),
  });
  const payload = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error("Open-Meteo ERA5 archive returned HTTP " + response.status + ": " +
      String(payload?.reason || payload?.message || "").slice(0, 160));
  }
  const daily = payload?.daily;
  if (!Array.isArray(daily?.time) || !daily.time.length) {
    throw new Error("Open-Meteo ERA5 returned no daily time axis.");
  }
  const variableInfo = [
    ["temperature_2m_mean", "temperature_2m_mean", "°C"],
    ["temperature_2m_max", "temperature_2m_max", "°C"],
    ["temperature_2m_min", "temperature_2m_min", "°C"],
    ["precipitation_sum", "precipitation_sum", "mm"],
    ["wind_speed_10m_max", "wind_speed_10m_max", "km/h"],
  ] as const;
  const rows: Record<string, unknown>[] = [];
  let missingVariableDays = 0;
  for (let index = 0; index < daily.time.length; index++) {
    const date = String(daily.time[index] || "");
    if (!isIsoDate(date)) continue;
    for (const [variable, field, unit] of variableInfo) {
      const value = safeNumber(daily[field]?.[index]);
      if (value === null) {
        missingVariableDays++;
        continue;
      }
      rows.push({
        dataset_key: datasetKey,
        region_key: "chennai_reference_13.082_80.271",
        variable,
        observed_at: date + "T00:00:00.000Z",
        value,
        unit,
        data_kind: "ECMWF ERA5 daily reanalysis from Open-Meteo Historical Weather API",
        source_version: "ERA5",
        source_record_id: date + "-" + variable,
        raw_row: {
          provider: "Open-Meteo Historical Weather API",
          model: "ERA5",
          latitude: POWER_LAT,
          longitude: POWER_LON,
          valid_date: date,
          note: "Reanalysis grid estimate, not a ground-station measurement.",
        },
      });
    }
  }
  if (!rows.length) throw new Error("Open-Meteo ERA5 returned no numeric daily values.");
  const written = await upsertBatches(
    db,
    "historical_climate_observations",
    rows,
    "dataset_key,region_key,variable,observed_at",
  );
  const availableDates = [...new Set(rows.map((row) => String(row.observed_at).slice(0, 10)))].sort();
  const firstDate = availableDates[0];
  const lastDate = availableDates[availableDates.length - 1];
  await updateCatalog(db, datasetKey, {
    status: "available",
    temporal_start: firstDate,
    temporal_end: lastDate,
    spatial_coverage: "ERA5 grid cell nearest Chennai reference point (13.082 N, 80.271 E)",
    metadata: {
      record_count: written,
      numeric_variable_days: written,
      missing_variable_days: missingVariableDays,
      requested_start_date: startDate,
      requested_end_date: requestedEndDate,
      first_available_date: firstDate,
      last_available_date: lastDate,
      model: "ERA5",
      spatial_resolution: "0.25 degree (~25 km)",
      temporal_resolution: "daily aggregates",
      variables: variableInfo.map(([variable]) => variable),
      variables_not_returned_by_selected_product: [
        "precipitation_sum", "wind_speed_10m_max",
        "wind_gusts_10m_max", "et0_fao_evapotranspiration"
      ],
      source: "Open-Meteo Historical Weather API",
      update_policy: "Weekly refresh; request end date is six UTC days behind run date to respect provider latency.",
      note: "ERA5 is a global atmospheric reanalysis. Missing variable-days are omitted because the destination value column is NOT NULL; their total is recorded here. Values are gridded estimates, not station measurements. Keep ERA5 separate from NASA POWER.",
    },
  });
  return {
    dataset: datasetKey,
    status: "ingested",
    inserted_or_updated: written,
    missing_variable_days: missingVariableDays,
    start: firstDate,
    end: lastDate,
    requested_end: requestedEndDate,
    model: "ERA5",
  };
}

async function ingestEra5Land(db: ReturnType<typeof createClient>) {
  const datasetKey = "open-meteo-era5-land-chennai-daily";
  if (await shouldSkipRecent(db, datasetKey, 7)) {
    return { dataset: datasetKey, status: "skipped_recently_ingested", inserted_or_updated: 0 };
  }
  const latestAvailableDay = new Date(Date.now() - 6 * 24 * 60 * 60 * 1000);
  const requestedEndDate = latestAvailableDay.toISOString().slice(0, 10);
  const startDate = "1991-01-01";
  const variableInfo = [
    ["temperature_2m_mean", "temperature_2m_mean", "°C"],
    ["temperature_2m_max", "temperature_2m_max", "°C"],
    ["temperature_2m_min", "temperature_2m_min", "°C"],
    ["soil_moisture_0_to_7cm_mean", "soil_moisture_0_to_7cm_mean", "m³/m³"],
    ["soil_moisture_7_to_28cm_mean", "soil_moisture_7_to_28cm_mean", "m³/m³"],
    ["soil_moisture_28_to_100cm_mean", "soil_moisture_28_to_100cm_mean", "m³/m³"],
    ["soil_moisture_0_to_100cm_mean", "soil_moisture_0_to_100cm_mean", "m³/m³"],
    ["soil_temperature_0_to_7cm_mean", "soil_temperature_0_to_7cm_mean", "°C"],
  ] as const;
  const params = new URLSearchParams({
    latitude: String(POWER_LAT),
    longitude: String(POWER_LON),
    start_date: startDate,
    end_date: requestedEndDate,
    daily: variableInfo.map(([variable]) => variable).join(","),
    timezone: "UTC",
    models: "era5_land",
    wind_speed_unit: "kmh",
    precipitation_unit: "mm",
  });
  const raw = await fetchText(
    "https://archive-api.open-meteo.com/v1/archive?" + params.toString(),
    35_000_000,
    "application/json",
  );
  const payload = JSON.parse(raw);
  const daily = payload?.daily;
  if (!Array.isArray(daily?.time) || !daily.time.length) {
    throw new Error("Open-Meteo ERA5-Land returned no daily date axis.");
  }
  const rows: Record<string, unknown>[] = [];
  let missingVariableDays = 0;
  for (let index = 0; index < daily.time.length; index++) {
    const date = String(daily.time[index] || "");
    if (!isIsoDate(date)) continue;
    for (const [variable, field, unit] of variableInfo) {
      const value = safeNumber(daily[field]?.[index]);
      if (value === null) {
        missingVariableDays++;
        continue;
      }
      rows.push({
        dataset_key: datasetKey,
        region_key: "chennai_reference_13.082_80.271",
        variable,
        observed_at: date + "T00:00:00.000Z",
        value,
        unit,
        data_kind: "ECMWF ERA5-Land daily land reanalysis through Open-Meteo Historical Weather API",
        source_version: "ERA5-Land",
        source_record_id: date + "-" + variable,
        raw_row: {
          provider: "Open-Meteo Historical Weather API",
          model: "ERA5-Land",
          latitude: Number(payload.latitude ?? POWER_LAT),
          longitude: Number(payload.longitude ?? POWER_LON),
          valid_date: date,
          note: "Approximately 0.1-degree land reanalysis grid; not a ground weather station, soil probe or direct local measurement.",
        },
      });
    }
  }
  if (!rows.length) throw new Error("Open-Meteo ERA5-Land returned no numeric daily values.");
  const written = await upsertBatches(
    db,
    "historical_climate_observations",
    rows,
    "dataset_key,region_key,variable,observed_at",
    1000,
  );
  const availableDates = [...new Set(rows.map((row) => String(row.observed_at).slice(0, 10)))].sort();
  const firstDate = availableDates[0];
  const lastDate = availableDates[availableDates.length - 1];
  await updateCatalog(db, datasetKey, {
    status: "available",
    temporal_start: firstDate,
    temporal_end: lastDate,
    spatial_coverage: "ERA5-Land grid cell nearest Chennai reference point (13.082 N, 80.271 E)",
    metadata: {
      record_count: written,
      numeric_variable_days: written,
      missing_variable_days: missingVariableDays,
      requested_start_date: startDate,
      requested_end_date: requestedEndDate,
      first_available_date: firstDate,
      last_available_date: lastDate,
      model: "ERA5-Land",
      spatial_resolution: "0.1 degree (~11 km)",
      temporal_resolution: "daily aggregates",
      variables: variableInfo.map(([variable]) => variable),
      source: "Open-Meteo Historical Weather API",
      update_policy: "Weekly refresh; request end date is six UTC days behind run time to respect provider latency.",
      note: "ERA5-Land is gridded land reanalysis, not local station or soil-probe data. The stored fields are daily temperature and soil moisture/temperature; precipitation, wind and ET0 were not returned by the selected API product request and are not claimed here. Soil moisture is a model estimate, not a direct assessment of a field or property.",
    },
  });
  return {
    dataset: datasetKey,
    status: "ingested",
    inserted_or_updated: written,
    daily_dates: daily.time.length,
    variables: variableInfo.length,
    missing_variable_days: missingVariableDays,
    start: firstDate,
    end: lastDate,
    requested_end: requestedEndDate,
    model: "ERA5-Land",
  };
}

async function ingestMarineModel(db: ReturnType<typeof createClient>) {
  const datasetKey = "open-meteo-marine-chennai-hourly";
  if (await shouldSkipRecent(db, datasetKey, 1)) {
    return { dataset: datasetKey, status: "skipped_recently_ingested", inserted_or_updated: 0 };
  }
  const retrievedAt = new Date();
  const params = new URLSearchParams({
    latitude: String(POWER_LAT),
    longitude: String(POWER_LON),
    hourly: "wave_height,wave_period,wave_direction,sea_surface_temperature,wind_wave_height,swell_wave_height",
    past_days: "7",
    forecast_days: "7",
    timezone: "UTC",
    timeformat: "iso8601",
    cell_selection: "sea",
    models: "best_match",
  });
  const raw = await fetchText(
    "https://marine-api.open-meteo.com/v1/marine?" + params.toString(),
    5_000_000,
    "application/json",
  );
  const payload = JSON.parse(raw);
  const hourly = payload?.hourly;
  if (!Array.isArray(hourly?.time) || !hourly.time.length) {
    throw new Error("Open-Meteo Marine API returned no hourly time axis.");
  }
  const variableInfo = [
    ["wave_height", "m"],
    ["wave_period", "s"],
    ["wave_direction", "°"],
    ["sea_surface_temperature", "°C"],
    ["wind_wave_height", "m"],
    ["swell_wave_height", "m"],
  ] as const;
  const rows: Record<string, unknown>[] = [];
  let missingValues = 0;
  for (let index = 0; index < hourly.time.length; index++) {
    const validAtRaw = String(hourly.time[index] || "");
    const validAt = new Date(validAtRaw);
    if (!Number.isFinite(validAt.getTime())) continue;
    for (const [variable, unit] of variableInfo) {
      const value = safeNumber(hourly[variable]?.[index]);
      if (value === null) {
        missingValues++;
        continue;
      }
      rows.push({
        dataset_key: datasetKey,
        region_key: "chennai_nearshore_sea_grid",
        model_name: String(payload?.model || "best_match"),
        variable,
        valid_at: validAt.toISOString(),
        value,
        unit,
        record_kind: validAt.getTime() <= retrievedAt.getTime() ? "recent_model_archive" : "forecast",
        latitude: Number(payload.latitude ?? POWER_LAT),
        longitude: Number(payload.longitude ?? POWER_LON),
        source_run_at: retrievedAt.toISOString(),
        raw_data: {
          provider: "Open-Meteo Marine API",
          model_selection: "best_match",
          returned_grid_latitude: payload.latitude ?? null,
          returned_grid_longitude: payload.longitude ?? null,
          generationtime_ms: payload.generationtime_ms ?? null,
          utc_offset_seconds: payload.utc_offset_seconds ?? 0,
          note: "Model output. Recent archive is not a direct buoy observation; forward hours are forecasts. Coastal resolution and variable coverage depend on the underlying model.",
        },
      });
    }
  }
  if (!rows.length) throw new Error("Open-Meteo Marine API returned no numeric marine values for the selected cell.");
  const written = await upsertBatches(
    db,
    "marine_model_observations",
    rows,
    "dataset_key,region_key,model_name,variable,valid_at",
    800,
  );
  const validTimes = [...new Set(rows.map((row) => String(row.valid_at)))].sort();
  await updateCatalog(db, datasetKey, {
    status: "available",
    temporal_start: validTimes[0],
    temporal_end: validTimes[validTimes.length - 1],
    spatial_coverage: "Open-Meteo marine sea-grid cell selected near Chennai (provider-returned coordinates stored per row)",
    metadata: {
      record_count: written,
      numeric_values: written,
      missing_variable_values: missingValues,
      latest_source_run_at: retrievedAt.toISOString(),
      first_valid_time: validTimes[0],
      last_valid_time: validTimes[validTimes.length - 1],
      record_kinds: ["recent_model_archive", "forecast"],
      model_selection: "best_match",
      variables: variableInfo.map(([variable]) => variable),
      source: "Open-Meteo Marine API",
      note: "Past hours are archived model output and future hours are forecast output. Neither is a direct buoy measurement, tide-gauge observation or tsunami warning.",
    },
  });
  return {
    dataset: datasetKey,
    status: "ingested",
    inserted_or_updated: written,
    missing_variable_values: missingValues,
    valid_times: validTimes.length,
    first_valid_time: validTimes[0],
    last_valid_time: validTimes[validTimes.length - 1],
    returned_grid: { latitude: payload.latitude ?? null, longitude: payload.longitude ?? null },
    model: "best_match",
  };
}

async function ingestGistemp(db: ReturnType<typeof createClient>) {
  const datasetKey = "nasa-gistemp-v4";
  if (await shouldSkipRecent(db, datasetKey, 7)) {
    return { dataset: datasetKey, status: "skipped_recently_ingested", inserted_or_updated: 0 };
  }
  const csv = await fetchText(
    "https://data.giss.nasa.gov/gistemp/tabledata_v4/GLB.Ts+dSST.csv",
    2_000_000,
    "text/csv,text/plain",
  );
  const lines = csv.replace(/^\uFEFF/, "").split(/\r?\n/);
  const headerIndex = lines.findIndex((line) => /^\s*Year\s*,/i.test(line));
  if (headerIndex < 0) throw new Error("NASA GISTEMP CSV header was not recognised.");
  const rows: Record<string, unknown>[] = [];
  const monthNames = ["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"];
  for (const line of lines.slice(headerIndex + 1)) {
    if (!line.trim()) continue;
    const fields = line.split(",").map((field) => field.trim());
    const year = Number(fields[0]);
    if (!Number.isInteger(year) || year < 1880) continue;
    for (let monthIndex = 0; monthIndex < 12; monthIndex++) {
      const sourceValue = fields[monthIndex + 1];
      if (!sourceValue || sourceValue === "***") continue;
      const value = Number(sourceValue);
      if (!Number.isFinite(value)) continue;
      const month = String(monthIndex + 1).padStart(2, "0");
      rows.push({
        dataset_key: datasetKey,
        region_key: "global",
        variable: "global_mean_surface_temperature_anomaly",
        observed_at: year + "-" + month + "-01T00:00:00.000Z",
        value,
        unit: "°C",
        data_kind: "NASA GISTEMP v4 estimated global land-ocean temperature anomaly",
        anomaly_baseline: "1951-1980",
        source_version: "GISTEMP v4",
        source_record_id: year + "-" + month,
        raw_row: { year, month, month_name: monthNames[monthIndex], source_value: sourceValue },
      });
    }
  }
  if (!rows.length) throw new Error("NASA GISTEMP contained no valid monthly anomaly rows.");
  const written = await upsertBatches(
    db,
    "historical_climate_observations",
    rows,
    "dataset_key,region_key,variable,observed_at",
  );
  const last = String(rows[rows.length - 1].observed_at).slice(0, 10);
  await updateCatalog(db, datasetKey, {
    status: "available",
    temporal_start: "1880-01-01",
    temporal_end: last,
    metadata: {
      version: "GISTEMP v4",
      baseline: "1951-1980",
      spatial_support: "global land-ocean aggregate",
      source_kind: "monthly global temperature anomaly estimate",
      unit: "°C anomaly",
      source_csv: "GLB.Ts+dSST.csv",
      rows_imported: written,
      record_count: written,
      latest_month: last,
      note: "This is a global anomaly index, not a local Chennai temperature series or a ground-station observation.",
    },
  });
  return {
    dataset: datasetKey,
    status: "ingested",
    inserted_or_updated: written,
    start: String(rows[0].observed_at).slice(0, 10),
    end: last,
  };
}

function isIsoDate(value: string): boolean {
  if (value.length !== 10 || value[4] !== "-" || value[7] !== "-") return false;
  for (let index = 0; index < value.length; index++) {
    if (index === 4 || index === 7) continue;
    const code = value.charCodeAt(index);
    if (code < 48 || code > 57) return false;
  }
  return true;
}

function findIsoDate(value: string): string | null {
  for (let index = 0; index <= value.length - 10; index++) {
    const candidate = value.slice(index, index + 10);
    if (isIsoDate(candidate)) return candidate;
  }
  return null;
}

function parseErddapPointCsv(csv: string) {
  const rows: { date: string; value: number | null }[] = [];
  for (const line of csv.split(String.fromCharCode(10))) {
    const trimmed = line.trim();
    if (!trimmed) continue;
    const fields = trimmed.split(",").map((field) => field.trim().replaceAll('"', ""));
    if (fields.length < 5) continue;
    const date = findIsoDate(fields[0]);
    if (!date) continue;
    rows.push({ date, value: safeNumber(fields[fields.length - 1]) });
  }
  return rows;
}

async function ingestNoaaOisst(db: ReturnType<typeof createClient>) {
  const datasetKey = "noaa-oisst-v2-1";
  if (await shouldSkipRecent(db, datasetKey, 7)) {
    return { dataset: datasetKey, status: "skipped_recently_ingested", inserted_or_updated: 0 };
  }
  // Read the provider's published coverage end so a delayed ERDDAP mirror
  // is not queried for dates that it has not published yet.
  const infoJson = await fetchText(
    "https://upwell.pfeg.noaa.gov/erddap/info/oisst_rclone/index.json",
    500_000,
    "application/json",
    12_000,
  );
  const parsedInfo = JSON.parse(infoJson);
  const metadataText = typeof parsedInfo === "string" ? parsedInfo : infoJson;
  const coverageIndex = metadataText.indexOf("time_coverage_end");
  const coverageSnippet = coverageIndex >= 0 ? metadataText.slice(coverageIndex, coverageIndex + 700) : "";
  const endDate = findIsoDate(coverageSnippet);
  if (!endDate) {
    throw new Error("NOAA OISST time_coverage_end was not found in structured metadata. " +
      coverageSnippet.slice(0, 180));
  }
  // Start with the recent daily archive to keep the first backfill bounded.
  // Earlier OISST years can be added later in smaller year-by-year batches.
  const startDate = "2020-01-01";
  // OISST is daily at 12Z and the gridded sst variable has a depth dimension.
  // The nearest documented 0.25-degree ocean cell east of Chennai is selected.
  const cellLatitude = 13.125;
  const cellLongitude = 80.375;
  const constraint =
    "sst[(" + startDate + "T12:00:00Z):1:(" + endDate +
    "T12:00:00Z)][(0.0)][(" + cellLatitude + ")][(" + cellLongitude + ")]";
  const url = "https://upwell.pfeg.noaa.gov/erddap/griddap/oisst_rclone.csv?" +
    encodeURIComponent(constraint);
  const csv = await fetchText(url, 8_000_000, "text/csv,text/plain", 12_000);
  const points = parseErddapPointCsv(csv);
  if (!points.length) {
    throw new Error("NOAA ERDDAP returned no parsable OISST point records for the selected Chennai grid cell.");
  }
  const rows = points.map((point) => ({
    dataset_key: datasetKey,
    region_key: "chennai_nearshore_cell_13.125_80.375",
    variable: "sea_surface_temperature",
    observed_at: point.date + "T00:00:00.000Z",
    value: point.value,
    unit: "°C",
    data_kind: "NOAA OISST v2.1 daily 0.25-degree gridded sea-surface temperature analysis",
    source_version: "NOAA/NCEI OISST v2.1",
    source_record_id: point.date,
    raw_row: {
      source_dataset_id: "oisst_rclone",
      source_endpoint: "NOAA ERDDAP griddap",
      latitude: cellLatitude,
      longitude: cellLongitude,
      reference_location: "Chennai",
      requested_start: startDate,
      requested_end: endDate,
      value_is_missing: point.value === null,
    },
  }));
  const written = await upsertBatches(
    db,
    "historical_climate_observations",
    rows,
    "dataset_key,region_key,variable,observed_at",
  );
  const numericDays = points.filter((point) => point.value !== null).length;
  const firstDate = points[0].date;
  const lastDate = points[points.length - 1].date;
  await updateCatalog(db, datasetKey, {
    status: "available",
    temporal_start: firstDate,
    temporal_end: lastDate,
    spatial_coverage: "Nearest 0.25-degree ocean analysis cell east of Chennai (13.125 N, 80.375 E)",
    metadata: {
      record_count: written,
      numeric_days: numericDays,
      missing_days: points.length - numericDays,
      time_start: firstDate,
      time_end: lastDate,
      version: "v2.1",
      source_dataset_id: "oisst_rclone",
      source_endpoint: url,
      cell_latitude: cellLatitude,
      cell_longitude: cellLongitude,
      spatial_resolution: "0.25 degree",
      variable: "daily sea surface temperature",
      unit: "degree_C",
      source_product: "NOAA/NCEI Optimum Interpolation Sea Surface Temperature v2.1, final daily analysis",
      note: "Interpolated daily ocean analysis blending satellite, ship, buoy and Argo observations. This is a gridded ocean cell, not a coastal tide gauge or a direct thermometer at the selected user coordinate. It is not a tsunami indicator.",
    },
  });
  return {
    dataset: datasetKey,
    status: "ingested",
    inserted_or_updated: written,
    numeric_days: numericDays,
    missing_days: points.length - numericDays,
    start: firstDate,
    end: lastDate,
    grid_cell: { latitude: cellLatitude, longitude: cellLongitude },
  };
}

function monthFromDecimalYear(decimal: number) {
  const year = Math.floor(decimal);
  const month = Math.round((decimal - year) * 12 + 0.5);
  if (month < 1 || month > 12) return null;
  return { year, month };
}

async function ingestPsmslChennai(db: ReturnType<typeof createClient>) {
  const datasetKey = "psmsl-chennai-205";
  if (await shouldSkipRecent(db, datasetKey, 30)) {
    return { dataset: datasetKey, status: "skipped_recently_ingested", inserted_or_updated: 0 };
  }
  const textBody = await fetchText(
    "https://psmsl.org/data/obtaining/rlr.monthly.data/205.rlrdata",
    500_000,
    "text/plain",
  );
  const rows: Record<string, unknown>[] = [];
  let missingMonths = 0;
  let attentionRows = 0;
  for (const line of textBody.split(/\r?\n/)) {
    if (!line.trim()) continue;
    const parts = line.split(";").map((value) => value.trim());
    if (parts.length < 4) continue;
    const decimalYear = Number(parts[0]);
    const level = Number(parts[1]);
    const missingDays = Number(parts[2]);
    const attentionFlag = parts[3];
    if (!Number.isFinite(decimalYear) || decimalYear < 1800 || !Number.isFinite(level)) continue;
    const monthParts = monthFromDecimalYear(decimalYear);
    if (!monthParts) continue;
    const month = String(monthParts.month).padStart(2, "0");
    const observationMonth = monthParts.year + "-" + month;
    const hasValue = level !== -99999;
    if (!hasValue) missingMonths++;
    if (attentionFlag && attentionFlag !== "000") attentionRows++;
    rows.push({
      decimal_year: decimalYear,
      observation_month: observationMonth,
      relative_sea_level_mm: hasValue ? level : null,
      missing_days: Number.isFinite(missingDays) ? missingDays : null,
      attention_flag: attentionFlag || null,
      station_id: "205",
      station_identity_status: "verified_psmsl_station_205",
      source_dataset: PSMSL_SOURCE,
    });
  }
  if (!rows.length) throw new Error("PSMSL returned no parsable monthly station rows.");
  const written = await upsertBatches(
    db,
    "psmsl_observations",
    rows,
    "station_id,observation_month",
  );
  const numericRows = rows.filter((row) => row.relative_sea_level_mm !== null).length;
  const first = String(rows[0].observation_month);
  const last = String(rows[rows.length - 1].observation_month);
  await updateCatalog(db, datasetKey, {
    status: "available",
    temporal_start: first + "-01",
    temporal_end: last + "-01",
    spatial_coverage: "Chennai tide gauge (PSMSL station 205; 13.1 N, 80.3 E)",
    metadata: {
      station_id: "205",
      station_name: "CHENNAI",
      latitude: 13.1,
      longitude: 80.3,
      source_series: "RLR monthly",
      unit: "mm relative to PSMSL Revised Local Reference (RLR)",
      reported_completeness_percent: 63,
      total_month_rows: written,
      record_count: written,
      numeric_month_rows: numericRows,
      missing_month_rows: missingMonths,
      attention_flag_rows: attentionRows,
      time_start: first,
      time_end: last,
      source_dataset_url: "https://psmsl.org/data/obtaining/rlr.monthly.data/205.rlrdata",
      station_page: "https://psmsl.org/data/obtaining/stations/205.php",
      note: "This is a historical monthly tide-gauge series. RLR is a station reference datum, not absolute sea-surface height. Missing months and attention flags must remain visible. Not a real-time tsunami warning source.",
    },
  });
  return {
    dataset: datasetKey,
    status: "ingested",
    inserted_or_updated: written,
    numeric_months: numericRows,
    missing_months: missingMonths,
    attention_flag_rows: attentionRows,
    start: first,
    end: last,
  };
}

async function ingestNoaaGhcnDaily(
  db: ReturnType<typeof createClient>,
  requestedStartYear = 2024,
  requestedEndYear: number | null = null,
  skipIfRecentlyIngested = true,
) {
  const datasetKey = "noaa-ghcnd-madras-minambakkam";
  if (skipIfRecentlyIngested && await shouldSkipRecent(db, datasetKey, 7)) {
    return { dataset: datasetKey, status: "skipped_recently_ingested", inserted_or_updated: 0 };
  }
  const stationId = "IN020040900";
  const stationName = "MADRAS MINAMBAKKAM";
  const latitude = 13.0;
  const longitude = 80.183;
  const latestAllowedDay = new Date(Date.now() - 45 * 24 * 60 * 60 * 1000);
  const providerRequestEnd = latestAllowedDay.toISOString().slice(0, 10);
  const startYear = Math.max(1901, Math.min(2026, Number(requestedStartYear)));
  const endYear = Math.max(startYear, Math.min(2026, Number(requestedEndYear ?? Number(providerRequestEnd.slice(0, 4)))));
  if (!Number.isInteger(startYear) || !Number.isInteger(endYear) || endYear - startYear > 10) {
    throw new Error("NOAA GHCNd windows must be valid years from 1901 to 2026 and no longer than 11 calendar years.");
  }

  const numericCounts: Record<string, number> = { PRCP: 0, TAVG: 0, TMAX: 0, TMIN: 0 };
  const qualityExcludedCounts: Record<string, number> = { PRCP: 0, TAVG: 0, TMAX: 0, TMIN: 0 };
  const firstDateByElement: Record<string, string> = {};
  const lastDateByElement: Record<string, string> = {};
  let dailyDatesWritten = 0;
  let totalWritten = 0;
  let missingElementSlots = 0;
  let tracePrecipitationRows = 0;
  let firstAvailableDate = "";
  let lastAvailableDate = "";

  for (let windowYear = startYear; windowYear <= endYear; windowYear += 10) {
    const windowStart = String(windowYear) + "-01-01";
    const calendarEnd = new Date(Date.UTC(windowYear + 10, 0, 1) - 24 * 60 * 60 * 1000)
      .toISOString().slice(0, 10);
    const requestedWindowEnd = calendarEnd < providerRequestEnd ? calendarEnd : providerRequestEnd;
    const windowEnd = endYear < Number(providerRequestEnd.slice(0, 4)) && windowYear + 9 >= endYear
      ? String(endYear) + "-12-31"
      : requestedWindowEnd;
    const params = new URLSearchParams({
      dataset: "daily-summaries",
      stations: stationId,
      startDate: windowStart,
      endDate: windowEnd,
      dataTypes: "PRCP,TAVG,TMAX,TMIN",
      format: "json",
      includeAttributes: "true",
    });
    const sourceUrl = "https://www.ncei.noaa.gov/access/services/data/v1?" + params.toString();
    const responseText = await fetchText(sourceUrl, 2_000_000, "application/json");
    const parsed = JSON.parse(responseText);
    const providerRows = Array.isArray(parsed) ? parsed : [];
    if (!providerRows.length) continue;

    const rows: Record<string, unknown>[] = [];
    for (const raw of providerRows) {
      const record = raw as Record<string, unknown>;
      const date = String(record.DATE || "");
      if (!isIsoDate(date) || String(record.STATION || "") !== stationId) continue;
      const elements = ["PRCP", "TAVG", "TMAX", "TMIN"] as const;
      const measurements: Record<string, number | null> = {};
      const measurementFlags: Record<string, string> = {};
      const qualityFlags: Record<string, string> = {};
      const sourceFlags: Record<string, string> = {};
      let hasNumericMeasurement = false;

      for (const element of elements) {
        const rawValue = safeNumber(record[element]);
        const flagParts = String(record[element + "_ATTRIBUTES"] || "").split(",");
        const measurementFlag = String(flagParts[0] || "").trim();
        const qualityFlag = String(flagParts[1] || "").trim();
        const sourceFlag = String(flagParts[2] || "").trim();
        if (measurementFlag) measurementFlags[element] = measurementFlag;
        if (qualityFlag) qualityFlags[element] = qualityFlag;
        if (sourceFlag) sourceFlags[element] = sourceFlag;

        let convertedValue: number | null = null;
        if (rawValue !== null && qualityFlag === "") {
          if (element === "PRCP" && measurementFlag === "T") {
            tracePrecipitationRows++;
          } else {
            convertedValue = rawValue / 10;
          }
        } else if (rawValue !== null && qualityFlag !== "") {
          qualityExcludedCounts[element]++;
        }
        if (convertedValue !== null) {
          numericCounts[element]++;
          hasNumericMeasurement = true;
          if (!firstDateByElement[element]) firstDateByElement[element] = date;
          lastDateByElement[element] = date;
        } else {
          missingElementSlots++;
        }
        measurements[element] = convertedValue;
      }
      if (!hasNumericMeasurement) continue;

      rows.push({
        station_id: stationId,
        station_name: stationName,
        observation_date: date,
        latitude,
        longitude,
        elevation_m: null,
        tmax_c: measurements.TMAX,
        tmin_c: measurements.TMIN,
        tavg_c: measurements.TAVG,
        precipitation_mm: measurements.PRCP,
        measurement_flags: measurementFlags,
        quality_flags: qualityFlags,
        source_flags: sourceFlags,
        raw_record: record,
        provider: "NOAA NCEI",
        source_dataset: "GHCN-Daily v3",
        retrieved_at: new Date().toISOString(),
      });
    }

    if (rows.length) {
      const written = await upsertBatches(
        db,
        "ghcnd_daily_observations",
        rows,
        "station_id,observation_date",
        5000,
      );
      totalWritten += written;
      dailyDatesWritten += rows.length;
      const windowFirst = rows.map(row => String(row.observation_date)).sort()[0];
      const windowLast = rows.map(row => String(row.observation_date)).sort().at(-1) || windowEnd;
      if (!firstAvailableDate || windowFirst < firstAvailableDate) firstAvailableDate = windowFirst;
      if (!lastAvailableDate || windowLast > lastAvailableDate) lastAvailableDate = windowLast;
    }
  }

  if (!totalWritten) {
    throw new Error("NOAA NCEI returned no valid station-date measurements in " + startYear + "–" + endYear + ".");
  }
  // Refresh counts from the complete station table. A recent-window refresh
  // must never replace the full historical archive count with this batch count.
  const countForColumn = async (column: string) => {
    const { count, error } = await db.from("ghcnd_daily_observations")
      .select("id", { count: "exact", head: true })
      .eq("station_id", stationId)
      .not(column, "is", null);
    if (error) throw new Error("Could not count NOAA station " + column + " values: " + error.message);
    return count || 0;
  };
  const [
    allStationRows, prcpCount, tavgCount, tmaxCount, tminCount, firstStored, lastStored
  ] = await Promise.all([
    db.from("ghcnd_daily_observations").select("id", { count: "exact", head: true }).eq("station_id", stationId),
    countForColumn("precipitation_mm"),
    countForColumn("tavg_c"),
    countForColumn("tmax_c"),
    countForColumn("tmin_c"),
    db.from("ghcnd_daily_observations").select("observation_date").eq("station_id", stationId).order("observation_date", { ascending: true }).limit(1),
    db.from("ghcnd_daily_observations").select("observation_date").eq("station_id", stationId).order("observation_date", { ascending: false }).limit(1)
  ]);
  if (allStationRows.error || firstStored.error || lastStored.error) {
    throw new Error("Could not verify the full NOAA GHCN-Daily archive counts and coverage.");
  }
  const fullFirstDate = firstStored.data?.[0]?.observation_date || firstAvailableDate;
  const fullLastDate = lastStored.data?.[0]?.observation_date || lastAvailableDate;
  await updateCatalog(db, datasetKey, {
    status: "available",
    temporal_start: fullFirstDate,
    temporal_end: fullLastDate,
    spatial_coverage: "MADRAS MINAMBAKKAM station IN020040900 (13.000 N, 80.183 E)",
    metadata: {
      record_count: allStationRows.count || 0,
      daily_station_dates: allStationRows.count || 0,
      refreshed_window_start_year: startYear,
      refreshed_window_end_year: endYear,
      full_archive_record_count: allStationRows.count || 0,
      full_archive_numeric_value_counts: {
        PRCP: prcpCount,
        TAVG: tavgCount,
        TMAX: tmaxCount,
        TMIN: tminCount,
      },
      station_id: stationId,
      station_name: stationName,
      latitude,
      longitude,
      provider: "NOAA NCEI Global Historical Climatology Network - Daily v3",
      window_start_year: startYear,
      window_end_year: endYear,
      requested_end_date: providerRequestEnd,
      first_available_date: firstAvailableDate,
      last_available_date: lastAvailableDate,
      numeric_value_counts: numericCounts,
      quality_flag_excluded_counts: qualityExcludedCounts,
      trace_precipitation_rows: tracePrecipitationRows,
      missing_element_slots: missingElementSlots,
      element_periods_in_download: {
        PRCP: { start: firstDateByElement.PRCP || null, end: lastDateByElement.PRCP || null },
        TAVG: { start: firstDateByElement.TAVG || null, end: lastDateByElement.TAVG || null },
        TMAX: { start: firstDateByElement.TMAX || null, end: lastDateByElement.TMAX || null },
        TMIN: { start: firstDateByElement.TMIN || null, end: lastDateByElement.TMIN || null },
      },
      units: { PRCP: "mm/day", TAVG: "°C", TMAX: "°C", TMIN: "°C" },
      source_value_scaling: "NOAA source values divided by 10 for tenths-of-units elements",
      quality_policy: "Values with non-empty NCEI Q_FLAG are not placed in numeric columns. Measurement, quality and source flags and original station records are retained. Trace precipitation is preserved as a flag/raw record and not converted to a numeric zero.",
      source_url: "https://www.ncei.noaa.gov/access/services/data/v1",
      ingest_window_years: 10,
      note: "Daily station observations for Madras Minambakkam, not gridded NASA POWER or ERA5 estimates. Element coverage differs by date; missing values are not interpolated.",
    },
  });
  return {
    dataset: datasetKey,
    status: "ingested",
    inserted_or_updated: totalWritten,
    daily_station_dates: dailyDatesWritten,
    numeric_value_counts: numericCounts,
    quality_flag_excluded_counts: qualityExcludedCounts,
    trace_precipitation_rows: tracePrecipitationRows,
    first_date: firstAvailableDate,
    last_date: lastAvailableDate,
    station_id: stationId,
    station_name: stationName,
    window: { start_year: startYear, end_year: endYear },
  };
}


const WORLDPOP_POINTS = [
  { id: "chennai", name: "Chennai", lon: 80.2707, lat: 13.0827 },
  { id: "coimbatore", name: "Coimbatore", lon: 76.9558, lat: 11.0168 },
  { id: "madurai", name: "Madurai", lon: 78.1198, lat: 9.9252 },
  { id: "tiruchirappalli", name: "Tiruchirappalli", lon: 78.7047, lat: 10.7905 },
  { id: "salem", name: "Salem", lon: 78.1460, lat: 11.6643 },
  { id: "tirunelveli", name: "Tirunelveli", lon: 77.7567, lat: 8.7139 },
  { id: "thoothukudi", name: "Thoothukudi", lon: 78.1348, lat: 8.7642 },
  { id: "thanjavur", name: "Thanjavur", lon: 79.1378, lat: 10.7870 },
  { id: "erode", name: "Erode", lon: 77.7172, lat: 11.3410 },
  { id: "tiruppur", name: "Tiruppur", lon: 77.3411, lat: 11.1085 },
  { id: "vellore", name: "Vellore", lon: 79.1325, lat: 12.9165 },
  { id: "cuddalore", name: "Cuddalore", lon: 79.7680, lat: 11.7447 },
  { id: "nagapattinam", name: "Nagapattinam", lon: 79.8449, lat: 10.7672 },
  { id: "dindigul", name: "Dindigul", lon: 77.9803, lat: 10.3673 },
  { id: "kanchipuram", name: "Kanchipuram", lon: 79.7036, lat: 12.8342 },
  { id: "hosur", name: "Hosur", lon: 77.8253, lat: 12.7409 },
  { id: "karur", name: "Karur", lon: 78.0766, lat: 10.9601 },
  { id: "ramanathapuram", name: "Ramanathapuram", lon: 78.8395, lat: 9.3639 },
  { id: "nagercoil", name: "Nagercoil", lon: 77.4270, lat: 8.1780 },
  { id: "krishnagiri", name: "Krishnagiri", lon: 78.2137, lat: 12.5186 },
] as const;

async function ingestWorldPopTamilNaduExposure(db: ReturnType<typeof createClient>) {
  const datasetKey = "worldpop-global2-tn-catchment";
  const sourceVersion = "WorldPop Global2 R2025A v1";
  const sourceUrl = "https://api.worldpop.org/v3/catchment";
  if (await shouldSkipRecent(db, datasetKey, 7)) {
    return { dataset: datasetKey, status: "skipped_recently_ingested", inserted_or_updated: 0 };
  }

  const startedAt = new Date().toISOString();
  const years = Array.from({ length: 16 }, (_, index) => 2015 + index);
  const radiiKm = [1, 3, 5, 10];
  let rowsWritten = 0;
  const successfulYears: number[] = [];
  const failedYears: Array<{ year: number; reason: string }> = [];
  let missingPointCount = 0;
  let missingRingCount = 0;

  // WorldPop's public API permits up to 16 years and 100 points per request.
  // One annual request at a time remains comfortably below the public rate limit.
  for (const year of years) {
    try {
      const response = await fetch(sourceUrl, {
        method: "POST",
        headers: { "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify({
          points: WORLDPOP_POINTS.map((point) => ({ id: point.id, lon: point.lon, lat: point.lat })),
          radii_km: radiiKm,
          year,
        }),
        signal: AbortSignal.timeout(45_000),
      });
      const payload = await response.json().catch(() => ({}));
      if (!response.ok) {
        throw new Error("WorldPop API HTTP " + response.status + ": " +
          String(payload?.detail || payload?.message || payload?.error || "").slice(0, 180));
      }
      if (!Array.isArray(payload?.points)) {
        throw new Error("WorldPop response did not include the documented points array.");
      }
      const pointMap = new Map<string, typeof WORLDPOP_POINTS[number]>(
        WORLDPOP_POINTS.map((point) => [point.id, point]),
      );
      const rows: Record<string, unknown>[] = [];
      for (const result of payload.points as Array<Record<string, unknown>>) {
        const referenceId = String(result?.id || "");
        const point = pointMap.get(referenceId);
        if (!point) continue;
        const rings = Array.isArray(result.rings) ? result.rings as Array<Record<string, unknown>> : [];
        if (!rings.length) {
          missingPointCount++;
          continue;
        }
        for (const ring of rings) {
          const fromKm = safeNumber(ring.from_km);
          const toKm = safeNumber(ring.to_km);
          const population = safeNumber(ring.population);
          const cumulative = safeNumber(ring.cumulative);
          if (fromKm === null || toKm === null || population === null || toKm <= fromKm) {
            missingRingCount++;
            continue;
          }
          rows.push({
            dataset_key: datasetKey,
            reference_id: point.id,
            reference_name: point.name,
            reference_type: "reference_city_centre",
            latitude: point.lat,
            longitude: point.lon,
            data_year: year,
            estimate_kind: year <= 2026 ? "estimate" : "projection",
            radius_from_km: fromKm,
            radius_to_km: toKm,
            population_estimate: population,
            cumulative_population_estimate: cumulative,
            area_km2: null,
            population_density_per_km2: null,
            grid_resolution_m: 100,
            source_version: sourceVersion,
            source_url: sourceUrl,
            license_name: "CC BY 4.0",
            raw_record: {
              provider: "WorldPop",
              release: "Global2 R2025A",
              data_year: year,
              point: { id: point.id, name: point.name, lon: point.lon, lat: point.lat },
              ring,
              note: "100 m gridded population aggregate around a reference-city centre; not an administrative population total.",
            },
            retrieved_at: new Date().toISOString(),
          });
        }
      }
      if (!rows.length) {
        throw new Error("No valid population catchment rings were returned for " + year + ".");
      }
      const written = await upsertBatches(
        db,
        "population_exposure_context",
        rows,
        "dataset_key,reference_id,data_year,radius_from_km,radius_to_km,source_version",
        400,
      );
      rowsWritten += written;
      successfulYears.push(year);
    } catch (error) {
      failedYears.push({
        year,
        reason: error instanceof Error ? error.message.slice(0, 220) : "WorldPop year import failed.",
      });
    }
  }

  if (!rowsWritten) {
    const reason = failedYears.length
      ? failedYears.map((item) => item.year + ": " + item.reason).join(" | ").slice(0, 500)
      : "WorldPop returned no population-ring rows.";
    throw new Error("WorldPop population import wrote no rows. " + reason);
  }

  const countResult = await db.from("population_exposure_context")
    .select("id", { count: "exact", head: true })
    .eq("dataset_key", datasetKey);
  if (countResult.error) throw new Error("WorldPop rows were written but archive count verification failed.");

  const finishedAt = new Date().toISOString();
  const failed = failedYears.length > 0;
  await updateCatalog(db, datasetKey, {
    status: "available",
    temporal_start: "2015-01-01",
    temporal_end: "2030-12-31",
    integration_status: failed ? "partially_ingested" : "live_ingested",
    metadata: {
      provider: "WorldPop API v3",
      release: "Global2 R2025A",
      source_version: sourceVersion,
      record_count: countResult.count || 0,
      rows_upserted_last_run: rowsWritten,
      reference_points: WORLDPOP_POINTS.length,
      reference_point_type: "Approximate named city-centre coordinates; radial catchments are not city/district administrative boundaries.",
      radii_km: radiiKm,
      successful_years: successfulYears,
      failed_years: failedYears,
      estimate_years: "2015–2026",
      projection_years: "2027–2030",
      spatial_resolution_m: 100,
      license_name: "CC BY 4.0",
      source_url: sourceUrl,
      citation_doi: "10.5258/SOTON/WP00839",
      missing_point_count: missingPointCount,
      missing_ring_count: missingRingCount,
      latest_run_started_at: startedAt,
      latest_run_completed_at: finishedAt,
      note: "Annual population counts in 0–1, 1–3, 3–5 and 5–10 km rings around reference city centres. Estimates and projections are separate. These are exposure-context measures, not flood-risk probabilities.",
    },
  });


  return {
    dataset: datasetKey,
    status: failed ? "partial" : "ingested",
    inserted_or_updated: rowsWritten,
    archive_record_count: countResult.count || 0,
    reference_points: WORLDPOP_POINTS.length,
    years_succeeded: successfulYears,
    years_failed: failedYears,
    radii_km: radiiKm,
    estimate_years: "2015–2026",
    projection_years: "2027–2030",
  };
}


const SOILGRIDS_REFERENCE_POINTS = [
  { id: "chennai", name: "Chennai", lon: 80.2707, lat: 13.0827 },
  { id: "coimbatore", name: "Coimbatore", lon: 76.9558, lat: 11.0168 },
  { id: "madurai", name: "Madurai", lon: 78.1198, lat: 9.9252 },
  { id: "tiruchirappalli", name: "Tiruchirappalli", lon: 78.7047, lat: 10.7905 },
  { id: "cuddalore", name: "Cuddalore", lon: 79.7680, lat: 11.7447 },
] as const;
async function ingestSoilGridsTamilNaduSamples(db: ReturnType<typeof createClient>) {
  const datasetKey = "isric-soilgrids-v2";
  const sourceUrl = "https://rest.isric.org/soilgrids/v2.0/properties/query";
  const sourceVersion = "SoilGrids v2.0 · 250 m";
  if (await shouldSkipRecent(db, datasetKey, 30)) {
    return { dataset: datasetKey, status: "skipped_recently_ingested", inserted_or_updated: 0 };
  }
  const startedAt = new Date().toISOString();
  const properties = [
    "bdod","cec","cfvo","clay","nitrogen","phh2o","sand","silt","soc","ocd","wv0010","wv0033","wv1500"
  ];
  const depths = ["0-5cm","5-15cm","15-30cm","30-60cm","60-100cm","100-200cm"];
  const statistics = ["Q0.5","mean","uncertainty"];
  const rows: Record<string, unknown>[] = [];
  const failedPoints: Array<{ id: string; reason: string }> = [];
  for (let index = 0; index < SOILGRIDS_REFERENCE_POINTS.length; index++) {
    // ISRIC asks users to keep the REST API to five calls per minute.
    // A 15.1-second interval keeps the five point queries below that rate.
    if (index > 0) await new Promise((resolve) => setTimeout(resolve, 15_100));
    const point = SOILGRIDS_REFERENCE_POINTS[index];
    try {
      const params = new URLSearchParams({ lon: String(point.lon), lat: String(point.lat) });
      for (const property of properties) params.append("property", property);
      for (const depth of depths) params.append("depth", depth);
      for (const statistic of statistics) params.append("value", statistic);
      const response = await fetch(sourceUrl + "?" + params.toString(), {
        headers: { Accept: "application/json", "User-Agent": "FORECASTRA/1.0 (environmental research)" },
        signal: AbortSignal.timeout(50_000),
      });
      const payload = await response.json().catch(() => ({}));
      if (!response.ok) {
        throw new Error("SoilGrids API HTTP " + response.status + ": " +
          String(payload?.detail || payload?.message || "").slice(0, 180));
      }
      const layers = payload?.properties?.layers;
      if (!Array.isArray(layers) || !layers.length) {
        throw new Error("SoilGrids response did not include property layers.");
      }
      for (const layer of layers as Array<Record<string, unknown>>) {
        const propertyCode = String(layer.name || "");
        if (!properties.includes(propertyCode)) continue;
        const propertyDepths = Array.isArray(layer.depths) ? layer.depths as Array<Record<string, unknown>> : [];
        for (const depth of propertyDepths) {
          const depthLabel = String(depth.label || "");
          if (!depths.includes(depthLabel)) continue;
          const values = depth.values && typeof depth.values === "object"
            ? depth.values as Record<string, unknown> : {};
          for (const statistic of statistics) {
            const value = safeNumber(values[statistic]);
            if (value === null) continue;
            const unitInfo = layer.unit_measure && typeof layer.unit_measure === "object"
              ? layer.unit_measure as Record<string, unknown> : {};
            rows.push({
              dataset_key: datasetKey,
              reference_id: point.id,
              reference_name: point.name,
              reference_type: "reference_city_centre",
              latitude: point.lat,
              longitude: point.lon,
              property_code: propertyCode,
              depth_label: depthLabel,
              statistic,
              value,
              mapped_unit: String(unitInfo.mapped_units || ""),
              conventional_unit: String(unitInfo.target_units || unitInfo.conventional_units || ""),
              source_version: sourceVersion,
              source_url: sourceUrl,
              license_name: "ISRIC data policy",
              raw_record: {
                provider: "ISRIC SoilGrids",
                model_resolution_m: 250,
                property: layer,
                depth,
                statistic,
                note: "Modelled SoilGrids 250 m property estimate; not a field sample or laboratory soil test.",
              },
              retrieved_at: new Date().toISOString(),
            });
          }
        }
      }
      if (!rows.some((row) => row.reference_id === point.id)) {
        throw new Error("No numeric property values were returned for this coordinate.");
      }
    } catch (error) {
      failedPoints.push({
        id: point.id,
        reason: error instanceof Error ? error.message.slice(0, 220) : "SoilGrids query failed.",
      });
    }
  }
  if (!rows.length) {
    throw new Error("SoilGrids returned no usable reference-point samples. " +
      failedPoints.map((item) => item.id + ": " + item.reason).join(" | ").slice(0, 400));
  }
  const written = await upsertBatches(
    db,
    "soilgrids_reference_samples",
    rows,
    "dataset_key,reference_id,property_code,depth_label,statistic,source_version",
    400,
  );
  const countResult = await db.from("soilgrids_reference_samples")
    .select("id", { count: "exact", head: true })
    .eq("dataset_key", datasetKey);
  if (countResult.error) throw new Error("SoilGrids rows were written but archive count verification failed.");
  const completedAt = new Date().toISOString();
  const failed = failedPoints.length > 0;
  await updateCatalog(db, datasetKey, {
    status: "available",
    spatial_coverage: "Five named Tamil Nadu reference-city coordinates; 250 m SoilGrids pixel samples",
    integration_status: failed ? "partially_ingested" : "partially_ingested",
    metadata: {
      provider: "ISRIC SoilGrids v2.0",
      source_version: sourceVersion,
      model_resolution_m: 250,
      reference_points: SOILGRIDS_REFERENCE_POINTS.length - failedPoints.length,
      requested_reference_points: SOILGRIDS_REFERENCE_POINTS.length,
      property_codes: properties,
      depth_intervals: depths,
      statistics: statistics,
      records_upserted_last_run: written,
      record_count: countResult.count || 0,
      failed_points: failedPoints,
      api_rate_limit: "5 calls per minute; sequential requests spaced 15.1 seconds apart",
      note: "Point samples are spatially representative of a 250 m model grid cell, not measured soil profiles. This is a reference subset, not a complete Tamil Nadu raster ingest.",
    },
  });
  return {
    dataset: datasetKey,
    status: failed ? "partial" : "ingested",
    inserted_or_updated: written,
    archive_record_count: countResult.count || 0,
    reference_points_completed: SOILGRIDS_REFERENCE_POINTS.length - failedPoints.length,
    failed_points: failedPoints,
    properties: properties.length,
    depths: depths.length,
    statistics,
  };
}


type IngestionJobSpec = {
  datasetKey: string;
  provider: string;
  run: () => Promise<Record<string, unknown>>;
};
function countValue(value: unknown): number {
  const numeric = Number(value ?? 0);
  return Number.isFinite(numeric) ? Math.max(0, Math.floor(numeric)) : 0;
}
function dateValue(...values: unknown[]): string | null {
  for (const value of values) {
    const match = String(value ?? "").match(/^\d{4}-\d{2}-\d{2}/);
    if (match) return match[0];
  }
  return null;
}
async function runAuditedIngestion(
  db: ReturnType<typeof createClient>,
  job: IngestionJobSpec,
  action: string,
): Promise<Record<string, unknown>> {
  const startedAt = new Date().toISOString();
  let result: Record<string, unknown>;
  try {
    result = await job.run();
  } catch (error) {
    result = {
      dataset: job.datasetKey,
      status: "error",
      message: error instanceof Error ? error.message.slice(0, 400) : "Dataset ingestion failed.",
    };
  }
  const completedAt = new Date().toISOString();
  const resultStatus = String(result.status || "ingested");
  const auditStatus = resultStatus === "partial" ? "partial"
    : resultStatus === "skipped_recently_ingested" ? "skipped"
    : resultStatus === "error" ? "failed" : "success";
  const failedItems = [
    result.failed_years, result.failed_points, result.failed_stations,
    result.errors, result.rejected_records,
  ].reduce((total, value) => total + (Array.isArray(value) ? value.length : 0), 0);
  const upserted = countValue(
    result.inserted_or_updated ?? result.records_upserted ?? result.records_written ??
    result.rows_upserted ?? result.inserted ?? 0,
  );
  const notes = resultStatus === "error"
    ? String(result.message || "Dataset ingestion failed.").slice(0, 700)
    : resultStatus === "skipped_recently_ingested"
      ? "Skipped because the source was ingested within its configured freshness window."
      : resultStatus === "partial"
        ? "Importer completed with partial source coverage; inspect run_metadata for failed subsets."
        : "Importer completed. Source-specific coverage and limitations remain in run_metadata.";
  const { error: auditError } = await db.from("dataset_ingestion_runs").insert({
    dataset_key: job.datasetKey,
    provider: job.provider,
    run_started_at: startedAt,
    run_completed_at: completedAt,
    status: auditStatus,
    records_upserted: upserted,
    records_failed: Math.max(failedItems, countValue(result.records_failed)),
    coverage_start: dateValue(result.start, result.first_available_date, result.year_start),
    coverage_end: dateValue(result.end, result.last_available_date, result.year_end),
    source_version: String(result.source_version || result.model || "").slice(0, 160) || null,
    notes,
    run_metadata: { action, result, audit_recorded_at: completedAt },
  });
  if (auditError) console.error("Dataset ingestion audit insert failed for " + job.datasetKey + ":", auditError.message);
  return { ...result, ingestion_audit: auditError ? "not_recorded" : "recorded" };
}

Deno.serve((req: Request) => withOriginCors(req, async () => {
  const origin = req.headers.get("origin");
  if (req.method === "OPTIONS") {
    if (origin && !isAllowedOrigin(origin)) return new Response("Origin is not allowed.", { status: 403 });
    return new Response(null, { status: 204, headers: HEADERS });
  }
  if (req.method !== "POST") return json({ error: "Use POST for fixed public-data ingestion." }, 405);
  if (origin && !isAllowedOrigin(origin)) return json({ error: "Origin is not allowed." }, 403);
  if (!hasValidPublishableKey(req)) return json({ error: "A valid FORECASTRA publishable API key is required." }, 401);

  let body: Record<string, unknown>;
  try {
    const raw = await req.text();
    if (new TextEncoder().encode(raw).length > 1_000) return json({ error: "Request is too large." }, 413);
    body = raw ? JSON.parse(raw) : {};
  } catch {
    return json({ error: "The request body must be valid JSON." }, 400);
  }
  const allowedActions = new Set(["ingest_all", "ingest_era5_land", "ingest_marine_model", "ingest_noaa_oisst", "ingest_noaa_ghcnd_chennai", "ingest_noaa_ghcnd_window", "ingest_nasa_power_extended_year", "ingest_worldpop_exposure"]);
  if (typeof body.action !== "string" || !allowedActions.has(body.action)) {
    return json({ error: "Unsupported ingestion action." }, 400);
  }

  try {
    const db = getDb();
    if (!await allowIngestRequest(db, req)) {
      return json({ error: "Public ingestion rate limit reached. Try again after the hourly window resets." }, 429);
    }
    const results: Record<string, unknown>[] = [];
    let jobs: IngestionJobSpec[] = [];
    if (body.action === "ingest_all") {
      jobs = [
        { datasetKey: "nasa-power-chennai-daily", provider: "NASA POWER", run: async () => await ingestNasaPower(db) },
        { datasetKey: "nasa-power-chennai-extended-daily", provider: "NASA POWER", run: async () => await ingestNasaPowerExtendedYear(db, Number(new Date(Date.now() - 4 * 24 * 60 * 60 * 1000).getUTCFullYear()), true) },
        { datasetKey: "nasa-gistemp-v4", provider: "NASA GISS", run: async () => await ingestGistemp(db) },
        { datasetKey: "psmsl-chennai-205", provider: "PSMSL", run: async () => await ingestPsmslChennai(db) },
        { datasetKey: "open-meteo-era5-chennai-daily", provider: "Open-Meteo / ECMWF ERA5", run: async () => await ingestEra5Daily(db) },
        { datasetKey: "open-meteo-era5-land-chennai-daily", provider: "Open-Meteo / ECMWF ERA5-Land", run: async () => await ingestEra5Land(db) },
        { datasetKey: "open-meteo-marine-chennai-hourly", provider: "Open-Meteo Marine", run: async () => await ingestMarineModel(db) },
        { datasetKey: "noaa-ghcnd-madras-minambakkam", provider: "NOAA NCEI GHCN-Daily", run: async () => await ingestNoaaGhcnDaily(db) },
        { datasetKey: "worldpop-global2-tn-catchment", provider: "WorldPop Global2 R2025A", run: async () => await ingestWorldPopTamilNaduExposure(db) },
      ];
    } else if (body.action === "ingest_nasa_power_extended_year") {
      const year = Number(body.year);
      if (!Number.isInteger(year) || year < 1981 || year > 2026) {
        return json({ error: "Supply a NASA POWER extended archive year from 1981 to 2026." }, 400);
      }
      jobs = [{
        datasetKey: "nasa-power-chennai-extended-daily",
        provider: "NASA POWER",
        run: async () => await ingestNasaPowerExtendedYear(db, year, false),
      }];
    } else if (body.action === "ingest_era5_land") {
      jobs = [{ datasetKey: "open-meteo-era5-land-chennai-daily", provider: "Open-Meteo / ECMWF ERA5-Land", run: async () => await ingestEra5Land(db) }];
    } else if (body.action === "ingest_marine_model") {
      jobs = [{ datasetKey: "open-meteo-marine-chennai-hourly", provider: "Open-Meteo Marine", run: async () => await ingestMarineModel(db) }];
    } else if (body.action === "ingest_noaa_oisst") {
      jobs = [{ datasetKey: "noaa-oisst-v2-1", provider: "NOAA/NCEI OISST v2.1", run: async () => await ingestNoaaOisst(db) }];
    } else if (body.action === "ingest_noaa_ghcnd_chennai") {
      jobs = [{ datasetKey: "noaa-ghcnd-madras-minambakkam", provider: "NOAA NCEI GHCN-Daily", run: async () => await ingestNoaaGhcnDaily(db) }];
    } else if (body.action === "ingest_worldpop_exposure") {
      jobs = [{ datasetKey: "worldpop-global2-tn-catchment", provider: "WorldPop Global2 R2025A", run: async () => await ingestWorldPopTamilNaduExposure(db) }];
    } else if (body.action === "ingest_noaa_ghcnd_window") {
      const startYear = Number(body.start_year);
      const endYear = Number(body.end_year);
      if (!Number.isInteger(startYear) || !Number.isInteger(endYear) ||
          startYear < 1901 || endYear > 2026 || endYear < startYear || endYear - startYear > 10) {
        return json({ error: "Supply a valid NOAA GHCNd year window (1901–2026, up to 11 calendar years)." }, 400);
      }
      jobs = [{
        datasetKey: "noaa-ghcnd-madras-minambakkam",
        provider: "NOAA NCEI GHCN-Daily",
        run: async () => await ingestNoaaGhcnDaily(db, startYear, endYear, false),
      }];
    }
    for (const job of jobs) {
      results.push(await runAuditedIngestion(db, job, String(body.action)));
    }
    const failures = results.filter((item) => item.status === "error").length;
    const partials = results.filter((item) => item.status === "partial").length;
    return json({
      ok: failures === 0 && partials === 0,
      partial: partials > 0,
      action: body.action,
      checkedAt: new Date().toISOString(),
      results,
      note: "All imports are idempotent. Global, local gridded and tide-gauge datasets remain separate; no missing values are interpolated.",
    }, failures === results.length ? 502 : 200);
  } catch (error) {
    const message = error instanceof Error ? error.message : "Public data ingestion failed.";
    console.error("forecastra-open-climate-ingest:", message);
    return json({ error: message.slice(0, 260) }, 500);
  }
}));
