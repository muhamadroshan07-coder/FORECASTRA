import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { corsHeaders } from "npm:@supabase/supabase-js@2.120.0/cors";
import { createClient } from "npm:@supabase/supabase-js@2.120.0";
import { neon } from "npm:@neondatabase/serverless@1.2.2";

const ALLOWED_ORIGINS = new Set([
  "https://forecastra.pages.dev",
  "https://ux-redesign.forecastra.pages.dev",
  "https://feature-neon-chennai-flood-archive.forecastra.pages.dev",
  "https://forecastra.onrender.com",
  "https://muhamadroshan07-coder.github.io",
  "http://localhost:8000",
  "http://127.0.0.1:8000",
]);

const HEADERS = {
  ...corsHeaders,
  "Access-Control-Allow-Headers": corsHeaders["Access-Control-Allow-Headers"] + ", x-forecastra-session-token",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Access-Control-Max-Age": "86400",
  "Vary": "Origin",
  "Content-Type": "application/json; charset=utf-8",
  "Cache-Control": "no-store",
};

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: HEADERS });

function isAllowedOrigin(origin: string | null): boolean {
  return !origin || ALLOWED_ORIGINS.has(origin);
}

async function withOriginCors(request: Request, handler: () => Promise<Response>) {
  const response = await handler();
  const headers = new Headers(response.headers);
  const origin = request.headers.get("origin");
  headers.delete("Access-Control-Allow-Origin");
  if (origin && ALLOWED_ORIGINS.has(origin)) headers.set("Access-Control-Allow-Origin", origin);
  const vary = (headers.get("Vary") || "").split(",").map(v => v.trim()).filter(Boolean);
  if (!vary.some(v => v.toLowerCase() === "origin")) vary.push("Origin");
  headers.set("Vary", vary.join(", "));
  return new Response(response.body, { status: response.status, statusText: response.statusText, headers });
}

function getPublishableKeys(): string[] {
  const raw = Deno.env.get("SUPABASE_PUBLISHABLE_KEYS");
  if (raw) {
    try {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) return parsed.filter((v): v is string => typeof v === "string" && v.length > 0);
      if (parsed && typeof parsed === "object") return Object.values(parsed).filter((v): v is string => typeof v === "string" && v.length > 0);
    } catch {
      console.error("Could not parse Supabase publishable keys.");
    }
  }
  return [Deno.env.get("SUPABASE_PUBLISHABLE_KEY") || "", Deno.env.get("SUPABASE_ANON_KEY") || ""].filter(Boolean);
}

function hasValidPublishableKey(request: Request): boolean {
  const supplied = request.headers.get("apikey") || "";
  return getPublishableKeys().some(expected => {
    if (!supplied || supplied.length !== expected.length) return false;
    let difference = 0;
    for (let i = 0; i < expected.length; i++) difference |= supplied.charCodeAt(i) ^ expected.charCodeAt(i);
    return difference === 0;
  });
}

async function sha256(value: string): Promise<string> {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(value));
  return Array.from(new Uint8Array(digest)).map(v => v.toString(16).padStart(2, "0")).join("");
}

async function consumeLimit(request: Request): Promise<boolean> {
  const supabaseUrl = Deno.env.get("SUPABASE_URL");
  const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  if (!supabaseUrl || !serviceKey) throw new Error("Supabase server-side rate-limit configuration is missing.");
  const db = createClient(supabaseUrl, serviceKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const ip = request.headers.get("cf-connecting-ip") ||
    request.headers.get("x-real-ip") ||
    request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    "unknown";
  const { data, error } = await db.rpc("consume_forecastra_ai_limit", {
    p_ip_hash: await sha256("chennai-flood-archive:" + ip),
    p_limit: 20,
  });
  if (error) throw new Error("Could not verify the flood-archive request limit.");
  return data === true;
}

function numeric(value: unknown): number | null {
  if (value === null || value === undefined || value === "") return null;
  const number = Number(value);
  return Number.isFinite(number) ? number : null;
}

Deno.serve((request: Request) => withOriginCors(request, async () => {
  const origin = request.headers.get("origin");

  if (request.method === "OPTIONS") {
    if (origin && !isAllowedOrigin(origin)) return new Response("Origin is not allowed.", { status: 403 });
    return new Response(null, { status: 204, headers: HEADERS });
  }

  if (request.method !== "POST") return json({ error: "Use POST for flood archive searches." }, 405);
  if (!isAllowedOrigin(origin)) return json({ error: "Origin is not allowed." }, 403);
  if (!hasValidPublishableKey(request)) return json({ error: "A valid FORECASTRA publishable API key is required." }, 401);

  let body: Record<string, unknown>;
  try {
    const raw = await request.text();
    if (new TextEncoder().encode(raw).length > 2500) return json({ error: "Request is too large." }, 413);
    body = raw ? JSON.parse(raw) : {};
    if (!body || typeof body !== "object" || Array.isArray(body)) throw new Error("Expected a JSON object.");
  } catch {
    return json({ error: "The request body must be valid JSON." }, 400);
  }

  const lat = numeric(body.lat);
  const lon = numeric(body.lon);
  const radiusM = body.radius_m === undefined ? 2000 : numeric(body.radius_m);
  const limit = body.limit === undefined ? 100 : numeric(body.limit);
  const datasetId = typeof body.dataset_id === "string" ? body.dataset_id.trim() : null;

  if (lat === null || lon === null || lat < 12.7 || lat > 13.4 || lon < 79.9 || lon > 80.5) {
    return json({ error: "This archive currently covers the Chennai study area only. Supply coordinates inside the supported extent." }, 400);
  }
  if (radiusM === null || !Number.isInteger(radiusM) || radiusM < 250 || radiusM > 10000) {
    return json({ error: "Search radius must be an integer from 250 to 10,000 metres." }, 400);
  }
  if (limit === null || !Number.isInteger(limit) || limit < 1 || limit > 200) {
    return json({ error: "Feature limit must be an integer from 1 to 200." }, 400);
  }

  const allowedDatasetIds = new Set([
    "chennai_flood_hazard_zones",
    "chennai_flooding_2015",
    "chennai_inundation_depth",
    "chennai_return_period_5",
    "chennai_return_period_10",
    "chennai_return_period_25",
    "chennai_return_period_50",
    "chennai_return_period_100",
    "chennai_return_period_200",
  ]);
  if (datasetId && !allowedDatasetIds.has(datasetId)) {
    return json({ error: "Unknown Chennai archive dataset." }, 400);
  }

  try {
    if (!await consumeLimit(request)) return json({ error: "Flood-archive request limit reached. Try again later." }, 429);

    const databaseUrl = Deno.env.get("NEON_DATABASE_URL");
    if (!databaseUrl) return json({ error: "The Neon archive connection is not configured on the server yet." }, 503);

    const sql = neon(databaseUrl);
    const [archiveTotals, datasetSummary, featureRows] = await Promise.all([
      sql`SELECT COUNT(*)::int AS total_features, COUNT(DISTINCT dataset_id)::int AS total_datasets FROM forecastra_archive_api.chennai_flood_features`,
      sql`SELECT dataset_id, dataset_name, COUNT(*)::int AS matched_features FROM forecastra_archive_api.chennai_flood_features WHERE ST_DWithin(geog, ST_SetSRID(ST_MakePoint(${lon}, ${lat}), 4326)::geography, ${radiusM}) AND (${datasetId}::text IS NULL OR dataset_id = ${datasetId}) GROUP BY dataset_id, dataset_name ORDER BY dataset_name`,
      sql`SELECT feature_id, dataset_id, dataset_name, feature_name, geometry_type, geometry_geojson, return_period_years, properties, ROUND(ST_Distance(geog, ST_SetSRID(ST_MakePoint(${lon}, ${lat}), 4326)::geography)::numeric, 1)::float8 AS distance_m FROM forecastra_archive_api.chennai_flood_features WHERE ST_DWithin(geog, ST_SetSRID(ST_MakePoint(${lon}, ${lat}), 4326)::geography, ${radiusM}) AND (${datasetId}::text IS NULL OR dataset_id = ${datasetId}) ORDER BY ST_Distance(geog, ST_SetSRID(ST_MakePoint(${lon}, ${lat}), 4326)::geography) ASC LIMIT ${limit}`,
    ]);

    const features = featureRows.map((row: any) => ({
      type: "Feature",
      id: row.feature_id,
      geometry: row.geometry_geojson,
      properties: {
        featureId: row.feature_id,
        datasetId: row.dataset_id,
        datasetName: row.dataset_name,
        featureName: row.feature_name,
        geometryType: row.geometry_type,
        returnPeriodYears: row.return_period_years,
        category: row.properties?.CATEGORY ?? row.properties?.category ?? null,
        distanceM: Number(row.distance_m),
        sourceProperties: row.properties || {},
      },
    }));

    const datasetCounts = datasetSummary.map((row: any) => ({
      datasetId: row.dataset_id,
      datasetName: row.dataset_name,
      matchedFeatures: Number(row.matched_features),
    }));
    const totalMatches = datasetCounts.reduce((sum: number, row: any) => sum + row.matchedFeatures, 0);

    return json({
      ok: true,
      checkedAt: new Date().toISOString(),
      archive: {
        totalFeatures: Number(archiveTotals[0]?.total_features || 0),
        totalDatasets: Number(archiveTotals[0]?.total_datasets || 0),
      },
      search: { lat, lon, radiusM, datasetId, totalMatches, returnedFeatures: features.length, limit },
      datasetCounts,
      features,
      interpretation: "Archived source features and return-period scenario layers. These are not live flood observations, current water extent, a street-level depth measurement, or a calibrated probability for the selected location.",
      spatialMethod: "PostGIS ST_DWithin over a GiST-indexed geography column; original KML GeoJSON is preserved separately in the archive.",
    });
  } catch (error) {
    console.error("forecastra-chennai-flood-archive:", error instanceof Error ? error.message : "Unknown error");
    return json({ error: "The Chennai flood archive query could not be completed. Check the server archive configuration and try again." }, 502);
  }
}));
