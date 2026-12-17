import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { isAllowedOrigin, withOriginCors } from "../_shared/cors.ts";
import { corsHeaders as supabaseCorsHeaders } from "npm:@supabase/supabase-js@2.120.0/cors";
import { createClient } from "npm:@supabase/supabase-js@2";
const SOURCE_CSV = "https://data.giss.nasa.gov/gistemp/tabledata_v4/GLB.Ts+dSST.csv";
const SOURCE_PAGE = "https://data.giss.nasa.gov/gistemp/data_v4.html";
const START = "1880-01-01";
const MONTHS = ["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"];
const headers = {
  ...supabaseCorsHeaders,
  "Access-Control-Allow-Headers": supabaseCorsHeaders["Access-Control-Allow-Headers"] + ", x-forecastra-session-token",
  "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
  "Access-Control-Max-Age": "86400",
  "Vary": "Origin",
  "Content-Type": "application/json; charset=utf-8",
  "Cache-Control": "no-store",
};
const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers });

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
async function requestAllowed(db: ReturnType<typeof createClient>, req: Request, action: string) {
  const ip = req.headers.get("cf-connecting-ip") ||
    req.headers.get("x-real-ip") ||
    req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";
  const hash = await crypto.subtle.digest("SHA-256", new TextEncoder().encode("historical-data:" + action + ":" + ip));
  const ipHash = Array.from(new Uint8Array(hash)).map((b) => b.toString(16).padStart(2, "0")).join("");
  const { data, error } = await db.rpc("consume_forecastra_ai_limit", {
    p_ip_hash: ipHash,
    p_limit: action === "ingest-gistemp" ? 1 : 30,
  });
  if (error) throw new Error("Could not verify historical archive request limits.");
  return data === true;
}
function csvCells(line: string): string[] {
  const cells: string[] = [];
  let current = "", quoted = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (ch === '"') {
      if (quoted && line[i + 1] === '"') { current += '"'; i++; }
      else quoted = !quoted;
    } else if (ch === "," && !quoted) {
      cells.push(current.trim()); current = "";
    } else current += ch;
  }
  cells.push(current.trim());
  return cells;
}

async function getDb() {
  const url = Deno.env.get("SUPABASE_URL");
  const key = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  if (!url || !key) throw new Error("Server database configuration is missing.");
  return createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
}

async function verifySource() {
  const response = await fetch(SOURCE_CSV, {
    headers: { "Accept": "text/csv,text/plain,*/*", "User-Agent": "FORECASTRA-HistoricalArchive/1.0" },
    signal: AbortSignal.timeout(15000),
    redirect: "follow"
  });
  const body = response.ok ? await response.text() : "";
  return {
    provider: "NASA GISS",
    dataset: "GISTEMP v4 global monthly land-ocean temperature anomalies",
    httpStatus: response.status,
    reachable: response.ok,
    contentType: response.headers.get("content-type"),
    bytesReceived: new TextEncoder().encode(body).length,
    sourceUrl: SOURCE_CSV,
    documentationUrl: SOURCE_PAGE,
    checkedAt: new Date().toISOString(),
    preview: body.split(/\r?\n/).slice(0, 3)
  };
}

async function ingestGistemp() {
  const ingestKey = Deno.env.get("HISTORICAL_INGEST_KEY");
  if (!ingestKey) throw new Error("Ingestion is locked: configure HISTORICAL_INGEST_KEY in Supabase Edge Function secrets before importing data.");
  const checked = await verifySource();
  if (!checked.reachable) throw new Error("NASA GISTEMP CSV returned HTTP " + checked.httpStatus);
  if (checked.bytesReceived < 1000) throw new Error("NASA GISTEMP response was unexpectedly small; refusing ingestion.");

  const response = await fetch(SOURCE_CSV, {
    headers: { "Accept": "text/csv,text/plain,*/*", "User-Agent": "FORECASTRA-HistoricalArchive/1.0" },
    signal: AbortSignal.timeout(15000),
    redirect: "follow"
  });
  if (!response.ok) throw new Error("NASA GISTEMP download failed: HTTP " + response.status);
  const csv = await response.text();
  const lines = csv.replace(/^\uFEFF/, "").split(/\r?\n/).filter(line => line.trim());
  const headerIndex = lines.findIndex(line => {
    const cells = csvCells(line);
    return cells[0]?.toLowerCase() === "year" && MONTHS.every((m, i) => cells[i + 1]?.toLowerCase().startsWith(m.toLowerCase()));
  });
  if (headerIndex < 0) throw new Error("Could not identify the official GISTEMP Year/Jan-Dec CSV header. No data was written.");

  const observations: Array<Record<string, unknown>> = [];
  const now = new Date().toISOString();
  for (const line of lines.slice(headerIndex + 1)) {
    const cells = csvCells(line);
    const year = Number(cells[0]);
    if (!Number.isInteger(year) || year < 1880 || year > new Date().getUTCFullYear()) continue;
    for (let month = 0; month < 12; month++) {
      const raw = (cells[month + 1] ?? "").trim();
      if (!raw || raw === "***" || raw === "****" || !/^-?\d+(\.\d+)?$/.test(raw)) continue;
      const observedAt = new Date(Date.UTC(year, month, 1)).toISOString();
      if (observedAt.slice(0, 10) < START) continue;
      observations.push({
        dataset_key: "nasa-gistemp-v4",
        observed_at: observedAt,
        region_key: "global",
        variable: "temperature_anomaly",
        value: Number(raw),
        unit: "°C",
        data_kind: "global_land_ocean_temperature_anomaly",
        anomaly_baseline: "1951-1980",
        source_version: "GISTEMP v4",
        source_record_id: String(year) + "-" + String(month + 1).padStart(2, "0"),
        raw_row: { year, month: MONTHS[month], source_value_c: raw, source_unit: "°C", stored_value_c: Number(raw), source_url: SOURCE_CSV, source_header: lines[headerIndex] }
      });
    }
  }
  if (!observations.length) throw new Error("No valid monthly GISTEMP values were parsed. No data was written.");

  const db = await getDb();
  let written = 0;
  for (let offset = 0; offset < observations.length; offset += 500) {
    const batch = observations.slice(offset, offset + 500);
    const { error } = await db.from("historical_climate_observations").upsert(batch, {
      onConflict: "dataset_key,observed_at,region_key,variable"
    });
    if (error) throw new Error("Supabase upsert failed: " + error.message);
    written += batch.length;
  }
  const times = observations.map(row => String(row.observed_at)).sort();
  const latest = times[times.length - 1];
  const { error: catalogError } = await db.from("historical_dataset_catalog").update({
    status: "available",
    last_verified_at: now,
    last_ingested_at: now,
    temporal_start: START,
    temporal_end: latest.slice(0, 10),
    metadata: {
      version: "GISTEMP v4",
      baseline: "1951-1980",
      source_table_units: "°C",
      stored_units: "°C",
      spatial_support: "Global aggregate",
      source_url: SOURCE_CSV,
      source_page: SOURCE_PAGE,
      source_content_type: checked.contentType,
      source_bytes_received: checked.bytesReceived,
      latest_source_timestamp: latest,
      ingested_rows: written,
      ingest_window_start: START,
      retrieved_at: now,
      attribution: "GISTEMP Team, NASA Goddard Institute for Space Studies",
      note: "Monthly global land-ocean anomaly. Not a local grid cell or direct thermometer reading."
    },
    updated_at: now
  }).eq("dataset_key", "nasa-gistemp-v4");
  if (catalogError) throw new Error("Observations saved but catalog update failed: " + catalogError.message);

  return {
    provider: "NASA GISS",
    dataset: "GISTEMP v4",
    status: "ingested",
    sourceHttpStatus: checked.httpStatus,
    sourceBytes: checked.bytesReceived,
    rowsUpserted: written,
    firstObservation: times[0],
    latestObservation: latest,
    unit: "°C",
    sourceUnitConversion: "CSV values already in °C; no numeric conversion",
    anomalyBaseline: "1951-1980",
    spatialSupport: "Global aggregate",
    sourceUrl: SOURCE_CSV,
    citation: "GISTEMP Team, GISS Surface Temperature Analysis (GISTEMP), version 4. NASA Goddard Institute for Space Studies."
  };
}

Deno.serve((req: Request) => withOriginCors(req, async () => {
  if (req.method === "OPTIONS") {
    if (!isAllowedOrigin(req.headers.get("origin"))) return new Response("Origin is not allowed.", { status: 403, headers });
    return new Response(null, { status: 204, headers });
  }
  if (req.method !== "GET" && req.method !== "POST") return json({ error: "Use GET or POST." }, 405);
  if (!isAllowedOrigin(req.headers.get("origin"))) return json({ error: "Origin is not allowed." }, 403);
  if (!hasValidPublishableKey(req)) return json({ error: "A valid FORECASTRA publishable API key is required." }, 401);
  const url = new URL(req.url);
  const action = url.searchParams.get("action") || (req.method === "POST" ? "ingest-gistemp" : "catalog");
  try {
    const db = await getDb();
    if (!await requestAllowed(db, req, action)) return json({ error: "Historical archive request limit reached. Try again later." }, 429);
    if (action === "verify-gistemp") return json(await verifySource());
    if (action === "ingest-gistemp") {
      const ingestKey = Deno.env.get("HISTORICAL_INGEST_KEY");
      const suppliedKey = req.headers.get("x-forecastra-ingest-key") || "";
      if (!ingestKey || !suppliedKey) return json({ error: "Ingestion is locked. Configure HISTORICAL_INGEST_KEY and provide the matching request header." }, 403);
      const encoder = new TextEncoder();
      const a = await crypto.subtle.digest("SHA-256", encoder.encode(suppliedKey));
      const b = await crypto.subtle.digest("SHA-256", encoder.encode(ingestKey));
      const aa = new Uint8Array(a), bb = new Uint8Array(b);
      let mismatch = 0; for (let i = 0; i < aa.length; i++) mismatch |= aa[i] ^ bb[i];
      if (mismatch !== 0) return json({ error: "Invalid ingestion key." }, 403);
      const result = await ingestGistemp();
      return json(result);
    }
    if (action === "catalog") {
      const { data, error } = await db.from("historical_dataset_catalog")
        .select("dataset_key,provider,title,description,data_type,spatial_coverage,temporal_start,temporal_end,temporal_resolution,variables,units,license_name,license_url,citation,source_url,access_url,access_method,requires_auth,status,last_verified_at,last_ingested_at,metadata")
        .order("provider", { ascending: true });
      if (error) throw error;
      return json({ datasets: data ?? [], count: data?.length ?? 0, checkedAt: new Date().toISOString() });
    }
    return json({ error: "Unknown action." }, 400);
  } catch (error) {
    return json({ error: error instanceof Error ? error.message : String(error) }, 502);
  }
}));
