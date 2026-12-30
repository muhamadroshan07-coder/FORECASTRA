import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "npm:@supabase/supabase-js@2";
import { fromUrl, fromArrayBuffer } from "npm:geotiff@2.1.3";

const ALLOWED_ORIGINS = new Set([
  "https://forecastra.pages.dev",
  "https://ux-redesign.forecastra.pages.dev",
  "https://forecastra.onrender.com",
  "https://muhamadroshan07-coder.github.io",
]);

const HEADERS = {
  "Access-Control-Allow-Headers": "apikey,authorization,content-type,x-forecastra-session-token",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Access-Control-Max-Age": "86400",
  "Vary": "Origin",
  "Content-Type": "application/json; charset=utf-8",
  "Cache-Control": "no-store",
};

const REFERENCE_POINTS = [
  { id: "chennai-city", name: "Chennai, Tamil Nadu, India", lat: 13.0827, lon: 80.2707 },
  { id: "chennai-airport", name: "Chennai International Airport, Tamil Nadu, India", lat: 12.9944, lon: 80.1805 },
  { id: "erode-city", name: "Erode, Tamil Nadu, India", lat: 11.3410, lon: 77.7172 },
  { id: "coimbatore-airport", name: "Coimbatore International Airport, Tamil Nadu, India", lat: 11.0300, lon: 77.0434 },
  { id: "madurai-airport", name: "Madurai Airport, Tamil Nadu, India", lat: 9.8345, lon: 78.0934 },
  { id: "tiruchirappalli-airport", name: "Tiruchirappalli International Airport, Tamil Nadu, India", lat: 10.7654, lon: 78.7097 },
];

const CHIRPS_LAST_VERIFIED_FINAL_DATE = "2026-11-30";
const CHIRPS_ROOT = "https://data.chc.ucsb.edu/products/CHIRPS/v3.0/daily/final/rnl/cogs";
const MODIS_ROOT = "https://modis.ornl.gov/rst/api/v1/MOD13Q1";
const SOILGRIDS_ROOT = "https://maps.isric.org/mapserv";
const DFSI_QUERY_URL = "https://livingatlas.esri.in/server1/rest/services/Water/IFI/MapServer/0/query";

function json(body: unknown, status = 200, origin: string | null = null) {
  const headers = new Headers(HEADERS);
  if (origin && ALLOWED_ORIGINS.has(origin)) headers.set("Access-Control-Allow-Origin", origin);
  return new Response(JSON.stringify(body), { status, headers });
}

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
  for (let i = 0; i < candidate.length; i++) difference |= candidate.charCodeAt(i) ^ expected.charCodeAt(i);
  return difference === 0;
}

function hasValidPublishableKey(req: Request): boolean {
  const supplied = req.headers.get("apikey") || "";
  return getPublishableKeys().some((expected) => constantTimeMatch(supplied, expected));
}

function getDb() {
  const url = Deno.env.get("SUPABASE_URL");
  const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  if (!url || !serviceKey) throw new Error("Server database configuration is missing.");
  return createClient(url, serviceKey, { auth: { persistSession: false, autoRefreshToken: false } });
}

async function sha256(value: string): Promise<string> {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(value));
  return Array.from(new Uint8Array(digest)).map((b) => b.toString(16).padStart(2, "0")).join("");
}

async function allowAction(db: ReturnType<typeof createClient>, req: Request, action: string) {
  const ip = req.headers.get("cf-connecting-ip") ||
    req.headers.get("x-real-ip") ||
    req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    "server-to-server";
  const key = await sha256("hydroclimate:" + action + ":" + ip);
  const { data, error } = await db.rpc("consume_forecastra_ai_limit", {
    p_ip_hash: key,
    p_limit: 4,
  });
  if (error) throw new Error("Could not verify the hydroclimate ingestion request limit.");
  return data === true;
}

async function fetchText(url: string, maxBytes: number, timeoutMs = 20000, accept = "*/*"): Promise<string> {
  const response = await fetch(url, {
    headers: { "Accept": accept, "User-Agent": "FORECASTRA-Hydroclimate/1.0" },
    signal: AbortSignal.timeout(timeoutMs),
    redirect: "follow",
  });
  if (!response.ok) throw new Error("Source returned HTTP " + response.status + ": " + url);
  const text = await response.text();
  const bytes = new TextEncoder().encode(text).length;
  if (bytes > maxBytes) throw new Error("Source response exceeded the " + maxBytes + " byte limit.");
  return text;
}

async function fetchJson(url: string, maxBytes = 2_000_000, timeoutMs = 20000): Promise<any> {
  const text = await fetchText(url, maxBytes, timeoutMs, "application/json");
  try {
    return JSON.parse(text);
  } catch {
    throw new Error("Source returned malformed JSON: " + url);
  }
}

function safeNumber(value: unknown): number | null {
  if (value === null || value === undefined || value === "" || value === "F") return null;
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : null;
}

function csvCells(line: string): string[] {
  const cells: string[] = [];
  let current = "";
  let quoted = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (ch === '"') {
      if (quoted && line[i + 1] === '"') {
        current += '"';
        i++;
      } else {
        quoted = !quoted;
      }
    } else if (ch === "," && !quoted) {
      cells.push(current.trim());
      current = "";
    } else {
      current += ch;
    }
  }
  cells.push(current.trim());
  return cells;
}

async function upsertInBatches(db: ReturnType<typeof createClient>, table: string, rows: Record<string, unknown>[], onConflict: string, batchSize = 200) {
  let written = 0;
  for (let offset = 0; offset < rows.length; offset += batchSize) {
    const batch = rows.slice(offset, offset + batchSize);
    const { error } = await db.from(table).upsert(batch, { onConflict });
    if (error) throw new Error("Could not upsert " + table + ": " + error.message);
    written += batch.length;
  }
  return written;
}

async function updateCatalog(db: ReturnType<typeof createClient>, datasetKey: string, patch: Record<string, unknown>) {
  const { data, error } = await db.from("historical_dataset_catalog").select("metadata").eq("dataset_key", datasetKey).maybeSingle();
  if (error) throw new Error("Could not read the catalogue row for " + datasetKey + ".");
  if (!data) return;
  const currentMetadata = data.metadata && typeof data.metadata === "object" ? data.metadata : {};
  const { error: updateError } = await db.from("historical_dataset_catalog").update({
    ...patch,
    metadata: { ...currentMetadata, ...(patch.metadata as Record<string, unknown> || {}) },
    updated_at: new Date().toISOString(),
  }).eq("dataset_key", datasetKey);
  if (updateError) throw new Error("Could not update the catalogue for " + datasetKey + ": " + updateError.message);
}

async function ensureCatalog(db: ReturnType<typeof createClient>, row: Record<string, unknown>) {
  const { error } = await db.from("historical_dataset_catalog").upsert(row, { onConflict: "dataset_key", ignoreDuplicates: true });
  if (error) throw new Error("Could not register dataset provenance: " + error.message);
}

async function auditRun(
  db: ReturnType<typeof createClient>,
  datasetKey: string,
  provider: string,
  startedAt: string,
  rowsWritten: number,
  failed: number,
  coverageStart: string | null,
  coverageEnd: string | null,
  sourceVersion: string,
  details: Record<string, unknown>,
) {
  const completedAt = new Date().toISOString();
  const status = rowsWritten === 0 ? "failed" : failed > 0 ? "partial" : "success";
  const { error } = await db.from("dataset_ingestion_runs").insert({
    dataset_key: datasetKey,
    provider,
    run_started_at: startedAt,
    run_completed_at: completedAt,
    status,
    records_inserted: 0,
    records_updated: 0,
    records_failed: failed,
    records_upserted: rowsWritten,
    coverage_start: coverageStart,
    coverage_end: coverageEnd,
    source_version: sourceVersion,
    notes: "Records upserted are verified source-derived observations. See run_metadata for spatial and temporal semantics.",
    run_metadata: { ...details, rows_upserted: rowsWritten, failed_items: failed, audited_at: completedAt },
  });
  if (error) console.error("Dataset audit insert failed for " + datasetKey + ":", error.message);
  return { status, rowsUpserted: rowsWritten, failedItems: failed, completedAt, auditRecorded: !error };
}

function dateList(start: string, end: string, maxDays: number): string[] {
  const startMs = Date.parse(start + "T00:00:00Z");
  const endMs = Date.parse(end + "T00:00:00Z");
  if (!Number.isFinite(startMs) || !Number.isFinite(endMs) || endMs < startMs) throw new Error("Invalid date range.");
  const days = Math.floor((endMs - startMs) / 86400000) + 1;
  if (days > maxDays) throw new Error("This ingestion action is limited to " + maxDays + " dates per run.");
  const out: string[] = [];
  for (let i = 0; i < days; i++) out.push(new Date(startMs + i * 86400000).toISOString().slice(0, 10));
  return out;
}

function modisDayNumber(date: string): number {
  const match = /^A(\d{4})(\d{3})$/.exec(date);
  return match ? Number(match[2]) : 0;
}

function modisCalendarDate(value: string): string | null {
  const match = /^A(\d{4})(\d{3})$/.exec(value);
  if (!match) return null;
  const day = Number(match[2]);
  const date = new Date(Date.UTC(Number(match[1]), 0, day));
  return Number.isFinite(date.getTime()) ? date.toISOString().slice(0, 10) : null;
}

async function ingestChirps(db: ReturnType<typeof createClient>, body: Record<string, unknown>) {
  const startedAt = new Date().toISOString();
  const end = typeof body.endDate === "string" ? body.endDate : CHIRPS_LAST_VERIFIED_FINAL_DATE;
  const start = typeof body.startDate === "string" ? body.startDate : "2026-11-28";
  if (end > CHIRPS_LAST_VERIFIED_FINAL_DATE) {
    throw new Error("The most recent final CHIRPS rnl COG verified by this importer is " + CHIRPS_LAST_VERIFIED_FINAL_DATE + ". Preliminary data are a separate product and are not silently substituted.");
  }
  const dates = dateList(start, end, 7);
  const rows: Record<string, unknown>[] = [];
  const failures: Array<Record<string, unknown>> = [];
  const sourceUrls: string[] = [];

  for (const day of dates) {
    const parts = day.split("-");
    const url = CHIRPS_ROOT + "/" + parts[0] + "/chirps-v3.0.rnl." + parts[0] + "." + parts[1] + "." + parts[2] + ".cog";
    sourceUrls.push(url);
    try {
      const tiff = await fromUrl(url);
      const image = await tiff.getImage();
      const bbox = image.getBoundingBox();
      const width = image.getWidth();
      const height = image.getHeight();
      if (!bbox || bbox.length !== 4 || !(bbox[2] > bbox[0]) || !(bbox[3] > bbox[1])) {
        throw new Error("CHIRPS COG has an unsupported or missing geographic extent.");
      }
      const noDataRaw = image.getGDALNoData ? image.getGDALNoData() : null;
      const noData = safeNumber(noDataRaw);
      for (const point of REFERENCE_POINTS) {
        if (point.lon < bbox[0] || point.lon > bbox[2] || point.lat < bbox[1] || point.lat > bbox[3]) continue;
        const x = Math.max(0, Math.min(width - 1, Math.floor(((point.lon - bbox[0]) / (bbox[2] - bbox[0])) * width)));
        const y = Math.max(0, Math.min(height - 1, Math.floor(((bbox[3] - point.lat) / (bbox[3] - bbox[1])) * height)));
        const rasters = await image.readRasters({ window: [x, y, x + 1, y + 1] });
        const raw = Number((rasters as any)[0][0]);
        if (!Number.isFinite(raw) || (noData !== null && raw === noData) || raw < 0) {
          failures.push({ day, point: point.id, reason: "nodata_or_invalid_pixel" });
          continue;
        }
        const gridLon = bbox[0] + ((x + 0.5) / width) * (bbox[2] - bbox[0]);
        const gridLat = bbox[3] - ((y + 0.5) / height) * (bbox[3] - bbox[1]);
        rows.push({
          dataset_key: "chirps-v3-daily-rainfall",
          observed_at: day + "T00:00:00.000Z",
          region_key: "tn_reference_point_" + point.id,
          variable: "precipitation_daily",
          value: raw,
          unit: "mm/day",
          data_kind: "gridded_satellite_station_blended_precipitation_estimate",
          anomaly_baseline: null,
          source_version: "CHIRPS v3.0 Final rnl",
          source_record_id: point.id + ":" + day,
          retrieved_at: new Date().toISOString(),
          raw_row: {
            provider: "UCSB Climate Hazards Center",
            product: "CHIRPS v3.0 final daily rnl COG",
            daily_disaggregation: "ERA5 reanalysis allocation of pentad total",
            units: "mm/day",
            observation_date_label: "UTC date label; not guaranteed to match each station's local reporting window",
            reference_point: point,
            grid_pixel_center: { latitude: gridLat, longitude: gridLon },
            raster_window: [x, y, x + 1, y + 1],
            raster_bbox: bbox,
            raster_width: width,
            raster_height: height,
            source_url: url,
            validation_note: "Gridded estimate, not a direct rain-gauge observation. Daily values are disaggregated from CHIRPS pentadal totals and are not independent daily gauge labels."
          },
        });
      }
    } catch (error) {
      failures.push({ day, reason: error instanceof Error ? error.message : "CHIRPS COG request failed." });
    }
  }

  const written = rows.length ? await upsertInBatches(db, "historical_climate_observations", rows, "dataset_key,observed_at,region_key,variable", 100) : 0;
  const result = await auditRun(db, "chirps-v3-daily-rainfall", "UCSB Climate Hazards Center", startedAt, written, failures.length, start, end, "CHIRPS v3.0 Final rnl", {
    source_urls: [...new Set(sourceUrls)],
    reference_points: REFERENCE_POINTS,
    daily_disaggregation: "ERA5-based rnl; daily amounts partition the CHIRPS pentadal totals",
    science_caveat: "Not independent daily rain-gauge truth; source documentation recommends pentad/monthly totals where appropriate.",
  });
  if (written > 0) {
    await updateCatalog(db, "chirps-v3-daily-rainfall", {
      status: "available",
      integration_status: "final_rnl_reference_points_ingested",
      last_verified_at: result.completedAt,
      last_ingested_at: result.completedAt,
      temporal_start: start,
      temporal_end: end,
      metadata: {
        integration_status: "final_rnl_reference_points_ingested",
        records_upserted: written,
        product: "CHIRPS v3.0 Final rnl daily COG",
        source_latest_date_verified: CHIRPS_LAST_VERIFIED_FINAL_DATE,
        source_daily_units: "mm/day",
        imported_reference_points: REFERENCE_POINTS.map((p) => p.id),
        last_import_started_at: startedAt,
        last_import_completed_at: result.completedAt,
        last_import_failures: failures,
      },
    });
  }
  return { dataset: "chirps-v3-daily-rainfall", ...result, coverage: { start, end }, sourceUrls, failures: failures.slice(0, 20) };
}

async function ingestModis(db: ReturnType<typeof createClient>) {
  const startedAt = new Date().toISOString();
  const rows: Record<string, unknown>[] = [];
  const failures: Array<Record<string, unknown>> = [];
  const latestDates: Record<string, string[]> = {};

  for (const point of REFERENCE_POINTS) {
    try {
      const dateUrl = new URL(MODIS_ROOT + "/dates");
      dateUrl.searchParams.set("latitude", String(point.lat));
      dateUrl.searchParams.set("longitude", String(point.lon));
      const datePayload = await fetchJson(dateUrl.toString(), 500_000, 20000);
      const dates = Array.isArray(datePayload?.dates) ? datePayload.dates : [];
      const chosen = dates
        .filter((item: any) => typeof item?.modis_date === "string" && /^A\d{7}$/.test(item.modis_date))
        .sort((a: any, b: any) => String(a.calendar_date).localeCompare(String(b.calendar_date)))
        .slice(-10);
      if (!chosen.length) throw new Error("TESViS returned no composite dates for this point.");
      latestDates[point.id] = chosen.map((item: any) => String(item.calendar_date));

      const subsetUrl = new URL(MODIS_ROOT + "/subset");
      subsetUrl.searchParams.set("latitude", String(point.lat));
      subsetUrl.searchParams.set("longitude", String(point.lon));
      subsetUrl.searchParams.set("startDate", chosen[0].modis_date);
      subsetUrl.searchParams.set("endDate", chosen[chosen.length - 1].modis_date);
      subsetUrl.searchParams.set("kmAboveBelow", "1");
      subsetUrl.searchParams.set("kmLeftRight", "1");
      const csv = await fetchText(subsetUrl.toString(), 2_000_000, 30000, "text/csv");
      const lines = csv.split(/\r?\n/).filter((line) => line.trim().length > 0);
      const byDate = new Map<string, Record<string, any>>();
      for (const line of lines) {
        const cells = csvCells(line);
        if (cells.length < 7) continue;
        const modisDate = cells[2];
        const band = cells[5];
        if (!chosen.some((item: any) => item.modis_date === modisDate)) continue;
        const shape = /Samp(\d+)Line(\d+)/i.exec(cells[3] || "");
        const samples = shape ? Number(shape[1]) * Number(shape[2]) : cells.length - 6;
        const centerIndex = Math.floor((samples - 1) / 2);
        const value = safeNumber(cells[6 + centerIndex]);
        const entry = byDate.get(modisDate) || { date: modisDate, sourceRows: {}, values: {} };
        entry.sourceRows[band] = cells[0];
        entry.values[band] = value;
        entry.sampleShape = shape ? { columns: Number(shape[1]), rows: Number(shape[2]) } : null;
        entry.sampleCount = samples;
        byDate.set(modisDate, entry);
      }

      for (const chosenDate of chosen) {
        const entry = byDate.get(chosenDate.modis_date);
        if (!entry) {
          failures.push({ point: point.id, date: chosenDate.calendar_date, reason: "No raster rows returned for composite date." });
          continue;
        }
        const ndviRaw = safeNumber(entry.values["250m_16_days_NDVI"]);
        const eviRaw = safeNumber(entry.values["250m_16_days_EVI"]);
        const quality = safeNumber(entry.values["250m_16_days_pixel_reliability"]);
        const accepted = quality === 0;
        const ndvi = accepted && ndviRaw !== null && ndviRaw >= -2000 && ndviRaw <= 10000 ? ndviRaw * 0.0001 : null;
        const evi = accepted && eviRaw !== null && eviRaw >= -2000 && eviRaw <= 10000 ? eviRaw * 0.0001 : null;
        const calendarDate = chosenDate.calendar_date || modisCalendarDate(chosenDate.modis_date);
        if (!calendarDate) {
          failures.push({ point: point.id, date: chosenDate.modis_date, reason: "Invalid MODIS calendar date." });
          continue;
        }
        const sourceRow = entry.sourceRows["250m_16_days_NDVI"] || "MOD13Q1." + chosenDate.modis_date;
        rows.push({
          product_id: "MOD13Q1.061",
          observation_date: calendarDate,
          composite_day: modisDayNumber(chosenDate.modis_date),
          latitude: point.lat,
          longitude: point.lon,
          ndvi,
          evi,
          pixel_reliability: quality === null ? -1 : Math.trunc(quality),
          source_file: "https://modis.ornl.gov/rst/api/v1/MOD13Q1/subset",
          extra_data: {
            provider: "ORNL DAAC TESViS REST service / NASA LP DAAC MOD13Q1",
            source_product: "MOD13Q1.061",
            source_row_ids: entry.sourceRows,
            reference_point: point,
            center_pixel_index: Math.floor((Number(entry.sampleCount || 1) - 1) / 2),
            sample_shape: entry.sampleShape,
            pixel_reliability: quality,
            qc_rule: "Only pixel_reliability=0 is accepted for NDVI/EVI values; other quality classes are retained with null indices.",
            scale_factor: 0.0001,
            source_band: "250m_16_days_NDVI / 250m_16_days_EVI",
            source_file_id: sourceRow,
            data_kind: "250m 16-day gridded satellite vegetation index; point-centred pixel",
            source_date: chosenDate.calendar_date,
          },
        });
      }
    } catch (error) {
      failures.push({ point: point.id, reason: error instanceof Error ? error.message : "MODIS/TESViS request failed." });
    }
  }

  const written = rows.length ? await upsertInBatches(db, "modis_vegetation_16day", rows, "product_id,observation_date,latitude,longitude", 100) : 0;
  const dates = rows.map((row) => String(row.observation_date)).sort();
  const start = dates[0] || null;
  const end = dates[dates.length - 1] || null;
  const result = await auditRun(db, "nasa-modis-mod13q1-ornl-point-series", "NASA LP DAAC / ORNL DAAC TESViS", startedAt, written, failures.length, start, end, "MOD13Q1 Collection 6.1 (061)", {
    reference_points: REFERENCE_POINTS,
    latest_composite_dates: latestDates,
    resolution_m: 250,
    temporal_resolution_days: 16,
    source_url: "https://modis.ornl.gov/rst/api/v1/MOD13Q1/subset",
    qa_rule: "Only central pixel reliability class 0 is used to populate NDVI/EVI. Non-zero QA classes are retained with null index values.",
  });
  if (written > 0) {
    await ensureCatalog(db, {
      dataset_key: "nasa-modis-mod13q1-ornl-point-series",
      provider: "NASA LP DAAC / ORNL DAAC",
      title: "MODIS Terra 16-day 250 m NDVI/EVI point samples",
      description: "Point-centred MOD13Q1 composite samples retrieved through ORNL DAAC TESViS. Central pixel reliability class 0 is used for numeric NDVI/EVI values; other QC classes remain null.",
      product_id: "MOD13Q1.061",
      data_type: "satellite raster point samples",
      spatial_coverage: "Tamil Nadu reference points",
      temporal_start: start,
      temporal_end: end,
      temporal_resolution: "16 days",
      variables: ["ndvi", "evi", "pixel_reliability"],
      units: { ndvi: "unitless", evi: "unitless", pixel_reliability: "class 0-3" },
      source_url: "https://modis.ornl.gov/rst/api/v1/MOD13Q1",
      access_url: "https://modis.ornl.gov/data/modis_webservice.html",
      access_method: "ORNL DAAC TESViS REST subsetting service",
      requires_auth: false,
      status: "available",
      last_verified_at: result.completedAt,
      last_ingested_at: result.completedAt,
      metadata: {
        collection: "6.1",
        spatial_resolution_m: 250,
        temporal_resolution_days: 16,
        imported_rows: written,
        reference_points: REFERENCE_POINTS,
        latest_composite_dates: latestDates,
        quality_filter: "center pixel reliability=0 (Good data)",
        note: "Summary-statistic imports with conflicting spatial metadata are not used by this point-sample series.",
      },
      integration_status: "tesvis_qc_filtered_point_samples_ingested",
      license_status: "NASA LP DAAC data policy; confirm full product-specific terms before redistribution",
      topic_category: "Earth observation",
      topic_subcategory: "Vegetation indices",
      hazard_domain: "land surface",
      data_role: "environmental context",
      quality_notes: "MODIS index values are satellite-derived reflectance composites; not direct field vegetation measurements.",
      tags: ["MODIS", "NDVI", "EVI", "TESViS", "Tamil Nadu"],
    });
  }
  return { dataset: "nasa-modis-mod13q1-ornl-point-series", ...result, coverage: { start, end }, failures: failures.slice(0, 30) };
}

const SOIL_PROPERTIES = [
  { code: "clay", map: "clay", sourceUnit: "g/kg", conventionalUnit: "%", factor: 0.1 },
  { code: "sand", map: "sand", sourceUnit: "g/kg", conventionalUnit: "%", factor: 0.1 },
  { code: "phh2o", map: "phh2o", sourceUnit: "pH x 10", conventionalUnit: "pH", factor: 0.1 },
];

async function fetchSoilGridPoint(point: typeof REFERENCE_POINTS[number], property: typeof SOIL_PROPERTIES[number], depth: string) {
  const coverage = property.code + "_" + depth + "_Q0.5";
  const radius = 0.003;
  const url = new URL(SOILGRIDS_ROOT);
  url.searchParams.set("map", "/map/" + property.map + ".map");
  url.searchParams.set("SERVICE", "WCS");
  url.searchParams.set("VERSION", "2.0.1");
  url.searchParams.set("REQUEST", "GetCoverage");
  url.searchParams.set("COVERAGEID", coverage);
  url.searchParams.set("FORMAT", "image/tiff");
  url.searchParams.append("SUBSET", "long(" + (point.lon - radius).toFixed(6) + "," + (point.lon + radius).toFixed(6) + ")");
  url.searchParams.append("SUBSET", "lat(" + (point.lat - radius).toFixed(6) + "," + (point.lat + radius).toFixed(6) + ")");
  url.searchParams.set("SUBSETTINGCRS", "http://www.opengis.net/def/crs/EPSG/0/4326");
  url.searchParams.set("OUTPUTCRS", "http://www.opengis.net/def/crs/EPSG/0/4326");
  const response = await fetch(url.toString(), {
    headers: { "Accept": "image/tiff", "User-Agent": "FORECASTRA-Hydroclimate/1.0" },
    signal: AbortSignal.timeout(25000),
    redirect: "follow",
  });
  if (!response.ok) throw new Error("SoilGrids WCS returned HTTP " + response.status + " for " + coverage);
  const bytes = await response.arrayBuffer();
  if (bytes.byteLength < 256 || bytes.byteLength > 10_000_000) throw new Error("SoilGrids WCS returned an invalid GeoTIFF size.");
  const tiff = await fromArrayBuffer(bytes);
  const image = await tiff.getImage();
  const bbox = image.getBoundingBox();
  const width = image.getWidth();
  const height = image.getHeight();
  if (!bbox || bbox.length !== 4 || width < 1 || height < 1 || point.lon < bbox[0] || point.lon > bbox[2] || point.lat < bbox[1] || point.lat > bbox[3]) {
    throw new Error("SoilGrids WCS returned a raster that does not cover the reference point.");
  }
  const x = Math.max(0, Math.min(width - 1, Math.floor(((point.lon - bbox[0]) / (bbox[2] - bbox[0])) * width)));
  const y = Math.max(0, Math.min(height - 1, Math.floor(((bbox[3] - point.lat) / (bbox[3] - bbox[1])) * height)));
  const rasters = await image.readRasters({ window: [x, y, x + 1, y + 1] });
  const raw = Number((rasters as any)[0][0]);
  const noData = image.getGDALNoData ? safeNumber(image.getGDALNoData()) : null;
  if (!Number.isFinite(raw) || (noData !== null && raw === noData) || raw < 0) {
    throw new Error("SoilGrids returned a no-data or invalid pixel for " + coverage + ".");
  }
  const value = raw * property.factor;
  const sourceUrl = url.toString();
  return {
    dataset_key: "isric-soilgrids-v2",
    reference_id: point.id,
    reference_name: point.name,
    reference_type: "city_reference_grid_cell",
    latitude: point.lat,
    longitude: point.lon,
    property_code: property.code,
    depth_label: depth,
    statistic: "Q0.5",
    value,
    mapped_unit: property.sourceUnit,
    conventional_unit: property.conventionalUnit,
    source_version: "SoilGrids 2.0 250m",
    source_url: sourceUrl,
    license_name: "CC BY 4.0",
    retrieved_at: new Date().toISOString(),
    raw_record: {
      source: "ISRIC SoilGrids WCS",
      coverage_id: coverage,
      raw_pixel_value: raw,
      conversion_factor: property.factor,
      converted_value: value,
      unit_conversion: property.sourceUnit + " to " + property.conventionalUnit,
      raster_bbox: bbox,
      raster_width: width,
      raster_height: height,
      selected_pixel: { x, y },
      grid_pixel_center: {
        longitude: bbox[0] + ((x + 0.5) / width) * (bbox[2] - bbox[0]),
        latitude: bbox[3] - ((y + 0.5) / height) * (bbox[3] - bbox[1]),
      },
      prediction_semantics: "250 m global machine-learning gridded prediction; not a local laboratory measurement.",
      source_url: sourceUrl,
    },
  };
}

async function ingestSoilGrids(db: ReturnType<typeof createClient>) {
  const startedAt = new Date().toISOString();
  const depths = ["0-5cm"];
  const rows: Record<string, unknown>[] = [];
  const failures: Array<Record<string, unknown>> = [];
  const jobs: Array<{ point: typeof REFERENCE_POINTS[number]; property: typeof SOIL_PROPERTIES[number]; depth: string }> = [];
  for (const point of REFERENCE_POINTS) for (const property of SOIL_PROPERTIES) for (const depth of depths) jobs.push({ point, property, depth });

  const concurrency = 3;
  for (let offset = 0; offset < jobs.length; offset += concurrency) {
    const batch = jobs.slice(offset, offset + concurrency);
    const settled = await Promise.allSettled(batch.map((job) => fetchSoilGridPoint(job.point, job.property, job.depth)));
    settled.forEach((item, index) => {
      const job = batch[index];
      if (item.status === "fulfilled") rows.push(item.value);
      else failures.push({ point: job.point.id, property: job.property.code, depth: job.depth, reason: item.reason instanceof Error ? item.reason.message : "SoilGrids WCS request failed." });
    });
  }

  const written = rows.length ? await upsertInBatches(db, "soilgrids_reference_samples", rows, "dataset_key,reference_id,property_code,depth_label,statistic,source_version", 100) : 0;
  const result = await auditRun(db, "isric-soilgrids-v2", "ISRIC World Soil Information", startedAt, written, failures.length, null, null, "SoilGrids 2.0 250m", {
    reference_points: REFERENCE_POINTS,
    property_codes: SOIL_PROPERTIES.map((p) => p.code),
    depth_intervals: depths,
    statistic: "Q0.5 median prediction",
    access_method: "OGC WCS GetCoverage GeoTIFF spatial subset in EPSG:4326",
    note: "SoilGrids predictions are not laboratory soil samples or direct infiltration measurements.",
  });
  if (written > 0) {
    await updateCatalog(db, "isric-soilgrids-v2", {
      status: "available",
      integration_status: "wcs_reference_point_samples_ingested",
      last_verified_at: result.completedAt,
      last_ingested_at: result.completedAt,
      metadata: {
        integration_status: "wcs_reference_point_samples_ingested",
        records_upserted: written,
        rest_api_status: "temporarily_paused",
        active_access_method: "WCS spatial subset and GeoTIFF point sampling",
        imported_points: REFERENCE_POINTS.map((p) => p.id),
        properties: SOIL_PROPERTIES,
        depths,
        last_import_failures: failures,
        prediction_note: "These are SoilGrids machine-learning predictions at 250 m; not measured local soil samples.",
      },
    });
  }
  return { dataset: "isric-soilgrids-v2", ...result, failures: failures.slice(0, 30) };
}

async function ingestDfsi(db: ReturnType<typeof createClient>) {
  const startedAt = new Date().toISOString();
  const params = new URLSearchParams({
    where: "1=1",
    outFields: "name,state,lgd_dist_1,lgd_statec,total_floods,percent_flooded_area,permanent_water,corrected_percent_flooded_area,dfsi,human_fatality_,human_injured_,population_,mean_flood_duration",
    returnGeometry: "false",
    orderByFields: "lgd_statec,lgd_dist_1",
    resultRecordCount: "2000",
    f: "json",
  });
  const payload = await fetchJson(DFSI_QUERY_URL + "?" + params.toString(), 2_000_000, 30000);
  if (payload?.error) throw new Error("District DFSI source returned an error: " + String(payload.error.message || "unknown").slice(0, 200));
  const features = Array.isArray(payload?.features) ? payload.features : [];
  if (!features.length) throw new Error("The district DFSI source returned no feature rows.");
  if (payload?.exceededTransferLimit === true) throw new Error("District DFSI source exceeded its result limit; a paginated fetch is required.");
  const sourceUrl = DFSI_QUERY_URL + "?" + params.toString();
  const importSource = "Esri Living Atlas India IFI district layer 0; derived source: IFI-Impacts v4; Zenodo DOI 10.5281/zenodo.16994648";
  const rows = features.map((feature: any) => {
    const a = feature?.attributes || {};
    const name = typeof a.name === "string" ? a.name.trim() : "";
    const state = typeof a.state === "string" ? a.state.trim() : "";
    const score = safeNumber(a.dfsi);
    if (!name || !state || score === null) return null;
    const normalized = name.toLowerCase().replace(/\s+/g, " ").trim();
    return {
      import_source: importSource,
      Dist_Name: name,
      State_Name: state,
      DFSI: score,
      dist_name: normalized,
      lgd_district_code: safeNumber(a.lgd_dist_1),
      lgd_state_code: safeNumber(a.lgd_statec),
      total_floods: safeNumber(a.total_floods),
      percent_flooded_area: safeNumber(a.percent_flooded_area),
      permanent_water: safeNumber(a.permanent_water),
      corrected_percent_flooded_area: safeNumber(a.corrected_percent_flooded_area),
      human_fatality: safeNumber(a.human_fatality_),
      human_injured: safeNumber(a.human_injured_),
      population: safeNumber(a.population_),
      mean_flood_duration_days: safeNumber(a.mean_flood_duration),
      source_dataset: "IFI-Impacts v4 / District Flood Severity Index",
      source_url: sourceUrl,
      source_version: "IFI-Impacts v4 / DFSI 2025",
      raw_record: {
        esri_layer: "Water/IFI/MapServer/0",
        object_attributes: a,
        source_record_id: String(a.lgd_statec) + ":" + String(a.lgd_dist_1),
        index_level: "district",
        score_definition: "Published district-level Flood Severity Index from the source dataset; not a forecast probability or current flood warning.",
      },
    };
  }).filter((row: any) => row !== null);

  const written = rows.length ? await upsertInBatches(db, "dfsi", rows, "dist_name,State_Name", 200) : 0;
  const result = await auditRun(db, "india-dfsi-ifi-impacts-v4", "IIT Delhi IFI-Impacts / Esri Living Atlas India", startedAt, written, features.length - rows.length, null, null, "IFI-Impacts v4 / DFSI 2025", {
    source_url: sourceUrl,
    zenodo_record: "https://zenodo.org/records/16994648",
    arcgis_layer: "https://livingatlas.esri.in/server1/rest/services/Water/IFI/MapServer/0",
    feature_rows_returned: features.length,
    rows_with_dfsi_and_district_name: rows.length,
    spatial_support: "district polygons / LGD administrative codes",
    note: "District-level historical severity index, not point-level, real-time or forecast output.",
  });
  await ensureCatalog(db, {
    dataset_key: "india-dfsi-ifi-impacts-v4",
    provider: "IIT Delhi HydroSense Lab / Esri Living Atlas India",
    title: "India District Flood Severity Index (DFSI)",
    description: "Published district-level historical flood severity values from IFI-Impacts v4, including district LGD codes, flood counts, inundated-area indicators, population and impacts.",
    product_id: "IFI-Impacts-v4-DFSI",
    data_type: "district-level flood severity index",
    spatial_coverage: "India districts",
    temporal_start: "1967-01-01",
    temporal_end: "2023-12-31",
    temporal_resolution: "historical district aggregate",
    variables: ["DFSI", "total_floods", "percent_flooded_area", "corrected_percent_flooded_area", "permanent_water", "human_fatality", "human_injured", "population", "mean_flood_duration_days"],
    units: { DFSI: "source-defined index", total_floods: "events", percent_flooded_area: "%", corrected_percent_flooded_area: "%", mean_flood_duration_days: "days" },
    license_name: "Creative Commons Attribution-NonCommercial 4.0 International",
    license_url: "https://creativecommons.org/licenses/by-nc/4.0/",
    citation: "Saharia et al. (2025), A district-level flood severity index for flood management in India, Natural Hazards, DOI 10.1007/s11069-025-07493-9. Dataset: https://doi.org/10.5281/zenodo.16994648",
    source_url: "https://zenodo.org/records/16994648",
    access_url: "https://livingatlas.esri.in/server1/rest/services/Water/IFI/MapServer/0",
    access_method: "Esri Feature Service query using the published IFI district layer",
    requires_auth: false,
    status: written > 0 ? "available" : "catalogued",
    last_verified_at: result.completedAt,
    last_ingested_at: written > 0 ? result.completedAt : null,
    metadata: {
      imported_rows: written,
      source_feature_count: features.length,
      arcgis_layer: "Water/IFI/MapServer/0",
      source_zenodo_record: "16994648",
      index_semantics: "district-level historic severity; does not give event-specific coordinates or current hazard levels.",
    },
    integration_status: written > 0 ? "published_district_dfsi_ingested" : "registered_not_ingested",
    topic_category: "Flooding",
    topic_subcategory: "Historical district severity",
    hazard_domain: "flood",
    data_role: "historical district-level outcome context",
    quality_notes: "District aggregates are not event points and cannot directly validate street- or pixel-level flood forecasts.",
    tags: ["DFSI", "India", "district", "historical flood", "LGD"],
  });
  return { dataset: "india-dfsi-ifi-impacts-v4", ...result, sourceFeatureCount: features.length };
}

Deno.serve(async (req: Request) => {
  const origin = req.headers.get("origin");
  if (req.method === "OPTIONS") {
    if (origin && !ALLOWED_ORIGINS.has(origin)) return json({ error: "Origin is not allowed." }, 403, null);
    return new Response(null, { status: 204, headers: { ...HEADERS, ...(origin && ALLOWED_ORIGINS.has(origin) ? { "Access-Control-Allow-Origin": origin } : {}) } });
  }
  if (req.method !== "POST") return json({ error: "Use POST for ingestion actions." }, 405, origin);
  if (origin && !ALLOWED_ORIGINS.has(origin)) return json({ error: "Origin is not allowed." }, 403, null);
  if (!hasValidPublishableKey(req)) return json({ error: "A valid FORECASTRA publishable API key is required." }, 401, origin);

  let body: Record<string, unknown>;
  try {
    const raw = await req.text();
    if (new TextEncoder().encode(raw).length > 2000) return json({ error: "Request is too large." }, 413, origin);
    body = raw ? JSON.parse(raw) : {};
    if (!body || typeof body !== "object" || Array.isArray(body)) throw new Error("Expected JSON object.");
  } catch {
    return json({ error: "The request body must be valid JSON." }, 400, origin);
  }

  const action = typeof body.action === "string" ? body.action : "";
  const actions = new Set(["ingest_chirps", "ingest_modis", "ingest_soilgrids", "ingest_dfsi"]);
  if (!actions.has(action)) return json({ error: "Unsupported ingestion action." }, 400, origin);

  try {
    const db = getDb();
    if (!await allowAction(db, req, action)) return json({ error: "This ingestion action has reached its request limit. Try later." }, 429, origin);
    let result: unknown;
    if (action === "ingest_chirps") result = await ingestChirps(db, body);
    else if (action === "ingest_modis") result = await ingestModis(db);
    else if (action === "ingest_soilgrids") result = await ingestSoilGrids(db);
    else result = await ingestDfsi(db);
    return json({ ok: true, action, result, checkedAt: new Date().toISOString() }, 200, origin);
  } catch (error) {
    console.error("forecastra-hydroclimate-ingest:", error instanceof Error ? error.message : "Unknown error");
    return json({ error: error instanceof Error ? error.message : "Ingestion failed." }, 502, origin);
  }
});
