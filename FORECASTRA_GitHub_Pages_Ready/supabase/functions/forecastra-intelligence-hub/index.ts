import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "npm:@supabase/supabase-js@2";

const ORIGIN = "https://muhamadroshan07-coder.github.io";
const headers = {
  "Access-Control-Allow-Origin": ORIGIN,
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Access-Control-Max-Age": "86400",
  "Vary": "Origin",
  "Content-Type": "application/json; charset=utf-8",
  "Cache-Control": "no-store"
};
const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers });

function finite(value: unknown): number | null {
  const n = Number(value);
  return value === null || value === undefined || value === "" || !Number.isFinite(n) ? null : n;
}
function clamp(value: unknown, min: number, max: number, fallback: number): number {
  const n = finite(value);
  return n === null ? fallback : Math.max(min, Math.min(max, n));
}
async function getDb() {
  const url = Deno.env.get("SUPABASE_URL");
  const key = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  if (!url || !key) throw new Error("Server database configuration is missing.");
  return createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
}
async function exactCount(db: ReturnType<typeof createClient>, table: string) {
  const { count, error } = await db.from(table).select("*", { count: "exact", head: true });
  if (error) throw new Error("Could not count " + table + ": " + error.message);
  return Number(count || 0);
}
async function status(db: ReturnType<typeof createClient>) {
  const [catalog, historicalWeather, riverLevels, drainage, waterFeatures, waterways,
    thermal, cycloneEvents, cyclonePoints, floodInventory, floodedArea, floodImpact,
    forecastPredictions, forecastRuns, verification, comparisonRuns, comparisonScores] = await Promise.all([
    db.from("historical_dataset_catalog").select("dataset_key,provider,title,status,requires_auth,last_verified_at,last_ingested_at,metadata").order("provider").order("title"),
    exactCount(db, "historical_weather"),
    exactCount(db, "river_water_levels_raw"),
    exactCount(db, "drainage_infrastructure"),
    exactCount(db, "water_feature_vertices"),
    exactCount(db, "waterway_vertices"),
    exactCount(db, "modis_thermal_daily"),
    exactCount(db, "cyclone_events"),
    exactCount(db, "cyclone_track_points"),
    exactCount(db, "india_flood_inventory"),
    exactCount(db, "district_flooded_area"),
    exactCount(db, "district_flood_impact"),
    exactCount(db, "forecast_predictions"),
    exactCount(db, "forecast_archive_runs"),
    exactCount(db, "forecast_verification_results"),
    exactCount(db, "model_comparison_runs"),
    exactCount(db, "model_comparison_event_scores")
  ]);
  if (catalog.error) throw new Error("Could not load source catalogue: " + catalog.error.message);
  const catalogRows = Array.isArray(catalog.data) ? catalog.data : [];
  const summary = {
    catalogEntries: catalogRows.length,
    catalogAvailable: catalogRows.filter((r: any) => r.status === "available").length,
    catalogNeedsAccess: catalogRows.filter((r: any) => r.status === "auth_required").length,
    catalogNeedsReview: catalogRows.filter((r: any) => r.status === "error" || r.status === "catalogued").length,
    historicalWeatherRows: historicalWeather,
    riverLevelRows: riverLevels,
    drainageRecords: drainage,
    waterFeatureVertices: waterFeatures,
    waterwayVertices: waterways,
    thermalRows: thermal,
    cycloneEvents,
    cycloneTrackPoints: cyclonePoints,
    floodInventoryRows: floodInventory,
    districtFloodAreaRows: floodedArea,
    districtFloodImpactRows: floodImpact,
    archivedForecastRows: forecastPredictions,
    forecastArchiveRuns: forecastRuns,
    verifiedForecastPairs: verification,
    modelComparisonRuns: comparisonRuns,
    modelComparisonEventScores: comparisonScores
  };
  return { checkedAt: new Date().toISOString(), summary, datasets: catalogRows };
}
async function river(db: ReturnType<typeof createClient>, lat: number, lon: number) {
  const { data, error } = await db.from("river_water_levels_raw")
    .select("id,station,agency,state,district,river,basin,latitude,longitude,timestamp_source,observed_at_local,water_level_m,rl_of_zero_gauge_source,mean_sea_level_source,level_equals_mean_sea_level,repeated_run_records,quality_review_flags")
    .gte("latitude", lat - 1.25).lte("latitude", lat + 1.25)
    .gte("longitude", lon - 1.25).lte("longitude", lon + 1.25)
    .order("observed_at_local", { ascending: false, nullsFirst: false })
    .limit(250);
  if (error) throw new Error("River observations request failed: " + error.message);
  return { location: { latitude: lat, longitude: lon }, records: data || [], note: "Raw source records within a 1.25° bounding box. Records may contain repeated runs or quality-review flags; no flood threshold is inferred." };
}
async function flood(db: ReturnType<typeof createClient>) {
  const [events, area, impact] = await Promise.all([
    db.from("india_flood_inventory")
      .select("uei,start_date,end_date,duration_days,main_cause,location,districts,state,latitude,longitude,severity,area_affected,event_source,event_source_id")
      .not("latitude", "is", null).not("longitude", "is", null)
      .order("created_at", { ascending: false }).limit(500),
    db.from("district_flooded_area")
      .select("Dist_Name,Percent_Flooded_Area,Parmanent_Water,Corrected_Percent_Flooded_Area,import_source")
      .order("Corrected_Percent_Flooded_Area", { ascending: false, nullsFirst: true }).limit(100),
    db.from("district_flood_impact")
      .select("Dist_Name,Human_fatality,Human_injured,Population,Mean_Flood_Duration,import_source")
      .limit(100)
  ]);
  if (events.error) throw new Error("Flood inventory request failed: " + events.error.message);
  if (area.error) throw new Error("District flooded-area request failed: " + area.error.message);
  if (impact.error) throw new Error("District flood-impact request failed: " + impact.error.message);
  return {
    events: events.data || [],
    districtArea: area.data || [],
    districtImpact: impact.data || [],
    note: "Inventory records and district summary tables are historical imported datasets. Points are event locations, not remotely sensed flood boundaries or live inundation."
  };
}
async function infrastructure(db: ReturnType<typeof createClient>, lat: number, lon: number) {
  const delta = 0.20;
  const [waterways, waterBodies, drainageCount] = await Promise.all([
    db.from("waterway_vertices")
      .select("source_row_number,feature_id,waterway_type,name,latitude,longitude,geometry_note")
      .gte("latitude", lat - delta).lte("latitude", lat + delta)
      .gte("longitude", lon - delta).lte("longitude", lon + delta).limit(350),
    db.from("water_feature_vertices")
      .select("source_row_number,feature_id,natural,water,name,latitude,longitude,geometry_note")
      .gte("latitude", lat - delta).lte("latitude", lat + delta)
      .gte("longitude", lon - delta).lte("longitude", lon + delta).limit(350),
    exactCount(db, "drainage_infrastructure")
  ]);
  if (waterways.error) throw new Error("Waterway vertex request failed: " + waterways.error.message);
  if (waterBodies.error) throw new Error("Water-feature vertex request failed: " + waterBodies.error.message);
  return {
    location: { latitude: lat, longitude: lon },
    boundingBoxDegrees: delta,
    waterways: waterways.data || [],
    waterBodies: waterBodies.data || [],
    drainageRecords: drainageCount,
    note: "Waterway and water-body records are source geometry vertices, not complete connected network lines. Drainage records are counted but not mapped because their source geometry needs a reviewed geometry-export pipeline."
  };
}
Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers });
  if (req.method !== "POST") return json({ error: "POST required." }, 405);
  try {
    const body = await req.json().catch(() => ({}));
    const action = String(body?.action || "status");
    const db = await getDb();
    if (action === "status") return json(await status(db));
    const lat = clamp(body?.lat, -90, 90, 13.0827);
    const lon = clamp(body?.lon, -180, 180, 80.2707);
    if (action === "river") return json(await river(db, lat, lon));
    if (action === "flood") return json(await flood(db));
    if (action === "infrastructure") return json(await infrastructure(db, lat, lon));
    return json({ error: "Unsupported action." }, 400);
  } catch (error) {
    const message = error instanceof Error ? error.message : "Intelligence service failed.";
    return json({ error: message }, 500);
  }
});