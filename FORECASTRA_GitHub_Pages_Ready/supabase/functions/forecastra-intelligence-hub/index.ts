import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { corsHeaders as supabaseCorsHeaders } from "npm:@supabase/supabase-js@2.120.0/cors";
import { createClient } from "npm:@supabase/supabase-js@2";

const ORIGIN = "https://muhamadroshan07-coder.github.io";
const headers = {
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
  new Response(JSON.stringify(body), { status, headers });

async function sha256(value: string): Promise<string> {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(value));
  return Array.from(new Uint8Array(digest)).map((b) => b.toString(16).padStart(2, "0")).join("");
}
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
    forecastPredictions, forecastRuns, verification, comparisonRuns, comparisonScores,
    liveObservationRows, ghcndDailyRows, historicalClimateObservationRows, ndviPixelRows,
    dfsiRows, soilGridsSampleRows, officialAlertRows, globalHazardEventRows,
    ingestionAuditRows, radarFrameRows, worldPopRows, floodGeocodedResult,
    latestRiverResult, latestGhcnResult, latestMetarResult, latestNdviResult,
    latestThermalResult, latestRadarResult, latestIngestionResult, riverReviewFlagRows,
    currentOfficialAlertRows] = await Promise.all([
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
    exactCount(db, "model_comparison_event_scores"),
    exactCount(db, "live_observations"),
    exactCount(db, "ghcnd_daily_observations"),
    exactCount(db, "historical_climate_observations"),
    exactCount(db, "modis_ndvi_pixels"),
    exactCount(db, "dfsi"),
    exactCount(db, "soilgrids_reference_samples"),
    exactCount(db, "official_alerts"),
    exactCount(db, "global_hazard_events"),
    exactCount(db, "dataset_ingestion_runs"),
    exactCount(db, "weather_radar_frames"),
    exactCount(db, "population_exposure_context"),
    db.from("india_flood_inventory").select("id", { count: "exact", head: true })
      .not("latitude", "is", null).not("longitude", "is", null),
    db.from("river_water_levels_raw").select("observed_at_local")
      .order("observed_at_local", { ascending: false }).limit(1).maybeSingle(),
    db.from("ghcnd_daily_observations").select("observation_date")
      .order("observation_date", { ascending: false }).limit(1).maybeSingle(),
    db.from("live_observations").select("observed_at,provider_location")
      .eq("provider", "AviationWeather.gov METAR")
      .order("observed_at", { ascending: false }).limit(1).maybeSingle(),
    db.from("modis_ndvi_pixels").select("calendar_date")
      .order("calendar_date", { ascending: false }).limit(1).maybeSingle(),
    db.from("modis_thermal_daily").select("observation_date")
      .order("observation_date", { ascending: false }).limit(1).maybeSingle(),
    db.from("weather_radar_frames").select("fetched_at,frame_time")
      .order("fetched_at", { ascending: false }).limit(1).maybeSingle(),
    db.from("dataset_ingestion_runs").select("run_completed_at,dataset_key,status")
      .order("run_completed_at", { ascending: false }).limit(1).maybeSingle(),
    db.from("river_water_levels_raw").select("id", { count: "exact", head: true })
      .not("quality_review_flags", "is", null),
    db.from("official_alerts").select("id", { count: "exact", head: true })
      .eq("alert_status", "active").eq("cap_status", "Actual")
      .gt("expires_at", new Date().toISOString()).neq("cap_msg_type", "Cancel")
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
    modelComparisonEventScores: comparisonScores,
    liveObservationRows,
    ghcndDailyRows,
    historicalClimateObservationRows,
    modisNdviPixelRows: ndviPixelRows,
    dfsiRows,
    soilGridsReferenceRows: soilGridsSampleRows,
    officialAlertRows,
    globalHazardEventRows,
    datasetIngestionAuditRows: ingestionAuditRows,
    weatherRadarFrameRows: radarFrameRows,
    populationExposureRows: worldPopRows,
    floodGeocodedEventRows: Number(floodGeocodedResult.count || 0)
  };
  const dataQuality = {
    floodInventory: {
      totalEvents: floodInventory,
      eventsWithSourceCoordinates: Number(floodGeocodedResult.count || 0),
      eventsWithoutSourceCoordinates: Math.max(0, floodInventory - Number(floodGeocodedResult.count || 0)),
      interpretation: "Historical inventory records without verified event coordinates must not be plotted at inferred district centroids or used as point-level model labels."
    },
    weatherObservations: {
      liveObservationRows, ghcndDailyRows,
      ghcndLatestDate: latestGhcnResult.data?.observation_date || null,
      latestMetarObservationAt: latestMetarResult.data?.observed_at || null,
      latestMetarStation: latestMetarResult.data?.provider_location || null,
      historicalClimateObservationRows,
      interpretation: "Forecast grids, airport METAR reports, GHCN station measurements and reanalysis are distinct evidence classes. Match by place, valid time, variable and QC before calculating skill."
    },
    riverObservations: {
      rows: riverLevels,
      rowsWithQualityReviewFlags: Number(riverReviewFlagRows.count || 0),
      latestStoredObservationAt: latestRiverResult.data?.observed_at_local || null,
      interpretation: "Raw station water levels with source review flags are not discharge measurements or calibrated flood-danger thresholds."
    },
    satelliteObservations: {
      thermalRows: thermal,
      latestThermalObservationDate: latestThermalResult.data?.observation_date || null,
      ndviPixelRows,
      latestNdviPixelDate: latestNdviResult.data?.calendar_date || null,
      interpretation: "Satellite values must retain product, acquisition date, pixel location, QA fields and scale factors. Old or QC-incomplete scenes are historical context, not current conditions."
    },
    sourceOperations: {
      officialAlertRows, verifiedActiveOfficialAlertRows: Number(currentOfficialAlertRows.count || 0),
      globalHazardEventRows,
      latestRadarFrameFetchedAt: latestRadarResult.data?.fetched_at || null,
      latestRadarFrameTime: latestRadarResult.data?.frame_time || null,
      latestIngestionCompletedAt: latestIngestionResult.data?.run_completed_at || null,
      latestIngestionDataset: latestIngestionResult.data?.dataset_key || null,
      latestIngestionStatus: latestIngestionResult.data?.status || null,
      dfsiRows, soilGridsReferenceRows: soilGridsSampleRows,
      interpretation: "A registered source or historic row count does not prove current feed availability, continuous coverage or QA acceptance. Check each retrieval and ingestion timestamp."
    }
  };
  return { checkedAt: new Date().toISOString(), summary, dataQuality, datasets: catalogRows };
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
  const selection = "uei,start_date,end_date,duration_days,main_cause,location,districts,state,latitude,longitude,severity,area_affected,event_source,event_source_id";
  const [geocoded, unlocated, area, impact, inventoryCount, geocodedCount] = await Promise.all([
    db.from("india_flood_inventory")
      .select(selection)
      .not("latitude", "is", null).not("longitude", "is", null)
      .order("start_date", { ascending: false, nullsFirst: false }).limit(500),
    db.from("india_flood_inventory")
      .select(selection)
      .or("latitude.is.null,longitude.is.null")
      .order("start_date", { ascending: false, nullsFirst: false }).limit(100),
    db.from("district_flooded_area")
      .select("Dist_Name,Percent_Flooded_Area,Parmanent_Water,Corrected_Percent_Flooded_Area,import_source")
      .order("Corrected_Percent_Flooded_Area", { ascending: false, nullsFirst: true }).limit(100),
    db.from("district_flood_impact")
      .select("Dist_Name,Human_fatality,Human_injured,Population,Mean_Flood_Duration,import_source")
      .order("Dist_Name").limit(100),
    exactCount(db, "india_flood_inventory"),
    db.from("india_flood_inventory").select("*", { count: "exact", head: true })
      .not("latitude", "is", null).not("longitude", "is", null)
  ]);
  if (geocoded.error) throw new Error("Geocoded flood inventory request failed: " + geocoded.error.message);
  if (unlocated.error) throw new Error("Un-geocoded flood inventory request failed: " + unlocated.error.message);
  if (area.error) throw new Error("District flooded-area request failed: " + area.error.message);
  if (impact.error) throw new Error("District flood-impact request failed: " + impact.error.message);
  if (geocodedCount.error) throw new Error("Could not count geocoded flood records: " + geocodedCount.error.message);
  const geocodedRows = geocoded.data || [];
  const unlocatedRows = unlocated.data || [];
  return {
    inventoryCount,
    geocodedCount: Number(geocodedCount.count || 0),
    ungeocodedCount: Math.max(0, inventoryCount - Number(geocodedCount.count || 0)),
    events: geocodedRows,
    ungeocodedEvents: unlocatedRows,
    districtArea: area.data || [],
    districtImpact: impact.data || [],
    note: "India Flood Inventory and district summaries are historical imported datasets. Only records with source coordinates are mapped; un-geocoded records are shown in tables, not assigned inferred points. No remote-sensing flood boundaries or live inundation are included."
  };
}async function fetchOpenStreetMapContext(lat: number, lon: number) {
  const query = `[out:json][timeout:6];(way(around:2500,${lat},${lon})["highway"~"motorway|trunk|primary|secondary|tertiary|residential|unclassified|service"];way(around:2500,${lat},${lon})["bridge"];);out center tags;`;
  try {
    const response = await fetch("https://maps.mail.ru/osm/tools/overpass/api/interpreter", {
      method: "POST",
      headers: {
        "Content-Type": "application/x-www-form-urlencoded;charset=UTF-8",
        "Accept": "application/json",
        "User-Agent": "FORECASTRA/1.0 (+https://muhamadroshan07-coder.github.io/FORECASTRA/)",
        "Referer": "https://muhamadroshan07-coder.github.io/FORECASTRA/"
      },
      body: new URLSearchParams({ data: query }).toString(),
      signal: AbortSignal.timeout(8_000)
    });
    if (!response.ok) throw new Error("Overpass returned HTTP " + response.status);
    const payload = await response.json();
    const features = (Array.isArray(payload?.elements) ? payload.elements : []).flatMap((element: any) => {
      const latitude = finite(element?.center?.lat);
      const longitude = finite(element?.center?.lon);
      if (latitude === null || longitude === null) return [];
      const tags = element?.tags || {};
      return [{
        osmId: element.id ?? null,
        latitude,
        longitude,
        name: tags.name || tags.ref || null,
        highway: tags.highway || null,
        bridge: tags.bridge || null,
        surface: tags.surface || null,
        lanes: tags.lanes || null,
        access: tags.access || null
      }];
    }).slice(0, 250);
    return { status: features.length ? "retrieved" : "no_tagged_features_returned", features, checkedAt: new Date().toISOString() };
  } catch (error) {
    return {
      status: "unavailable",
      features: [],
      checkedAt: new Date().toISOString(),
      error: String(error instanceof Error ? error.message : error).slice(0, 180)
    };
  }
}

async function infrastructure(db: ReturnType<typeof createClient>, lat: number, lon: number) {
  const delta = 0.20;
  const [waterways, waterBodies, drainageCount, osm] = await Promise.all([
    db.from("waterway_vertices")
      .select("source_row_number,feature_id,waterway_type,name,latitude,longitude,geometry_note")
      .gte("latitude", lat - delta).lte("latitude", lat + delta)
      .gte("longitude", lon - delta).lte("longitude", lon + delta).limit(350),
    db.from("water_feature_vertices")
      .select("source_row_number,feature_id,natural,water,name,latitude,longitude,geometry_note")
      .gte("latitude", lat - delta).lte("latitude", lat + delta)
      .gte("longitude", lon - delta).lte("longitude", lon + delta).limit(350),
    exactCount(db, "drainage_infrastructure"),
    fetchOpenStreetMapContext(lat, lon)
  ]);
  if (waterways.error) throw new Error("Waterway vertex request failed: " + waterways.error.message);
  if (waterBodies.error) throw new Error("Water-feature vertex request failed: " + waterBodies.error.message);
  return {
    location: { latitude: lat, longitude: lon },
    boundingBoxDegrees: delta,
    waterways: waterways.data || [],
    waterBodies: waterBodies.data || [],
    drainageRecords: drainageCount,
    osmFeatures: osm.features,
    osmStatus: osm.status,
    osmError: osm.error || null,
    osmCheckedAt: osm.checkedAt,
    note: "Waterway and water-body records are source geometry vertices, not connected network lines. OpenStreetMap results are tagged road/bridge feature centroids, not engineering condition inspections. The drainage count is an imported inventory total; it is not a mapped or capacity-checked drainage network."
  };
}
function allowedPublishableKeys(): string[] {
  const raw = Deno.env.get("SUPABASE_PUBLISHABLE_KEYS");
  if (raw) {
    try {
      const values = JSON.parse(raw);
      if (values && typeof values === "object") {
        return Object.values(values).filter((value): value is string => typeof value === "string" && value.length > 0);
      }
    } catch {
      console.error("Could not parse SUPABASE_PUBLISHABLE_KEYS.");
    }
  }
  const singleKey = Deno.env.get("SUPABASE_PUBLISHABLE_KEY");
  return singleKey ? [singleKey] : [];
}

function constantTimeKeyMatch(candidate: string, expected: string): boolean {
  if (!candidate || candidate.length !== expected.length) return false;
  let mismatch = 0;
  for (let i = 0; i < candidate.length; i++) {
    mismatch |= candidate.charCodeAt(i) ^ expected.charCodeAt(i);
  }
  return mismatch === 0;
}

function hasValidPublishableKey(req: Request, keys: string[]): boolean {
  const supplied = req.headers.get("apikey") || "";
  return keys.some((key) => constantTimeKeyMatch(supplied, key));
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers });
  if (req.method !== "POST") return json({ error: "POST required." }, 405);
  if (req.headers.get("origin") !== ORIGIN) return json({ error: "Origin not allowed." }, 403);
  const publishableKeys = allowedPublishableKeys();
  if (!publishableKeys.length) {
    console.error("Supabase publishable-key configuration is unavailable.");
    return json({ error: "The intelligence service cannot validate the browser client." }, 503);
  }
  if (!hasValidPublishableKey(req, publishableKeys)) {
    return json({ error: "A valid FORECASTRA publishable API key is required." }, 401);
  }
  try {
    const body = await req.json().catch(() => ({}));
    const action = String(body?.action || "status");
    const feature = String(body?.feature || "");
    const requiresStudentPlus =
      action === "infrastructure" ||
      action === "feature_access" ||
      (action === "status" && feature === "scientific_reports");
    if (requiresStudentPlus) {
      const authorization = req.headers.get("Authorization") || "";
      const bearer = authorization.match(/^Bearer\s+(.+)$/i)?.[1] || "";
      const url = Deno.env.get("SUPABASE_URL");
      const publishableKey = publishableKeys[0];
      if (!bearer || !url || !publishableKey) {
        return json({ error: "Student Plus access requires a verified signed-in account.", code: "STUDENT_PLUS_REQUIRED" }, 403);
      }
      const userClient = createClient(url, publishableKey, {
        auth: { persistSession: false, autoRefreshToken: false },
        global: { headers: { Authorization: "Bearer " + bearer } },
      });
      const { data: userData, error: userError } = await userClient.auth.getUser(bearer);
      if (userError || !userData?.user) {
        return json({ error: "The signed-in account could not be verified.", code: "STUDENT_PLUS_REQUIRED" }, 403);
      }
      const { data: plusAccess, error: plusError } = await userClient.rpc("has_forecastra_student_plus_access");
      if (plusError) {
        console.error("Student Plus entitlement check failed:", plusError.message);
        return json({ error: "Student Plus access could not be verified. Please retry later.", code: "ENTITLEMENT_CHECK_FAILED" }, 503);
      }
      if (plusAccess !== true) {
        return json({ error: "This module is included in Student Plus. Check Plans & Access for details.", code: "STUDENT_PLUS_REQUIRED" }, 403);
      }
      if (action === "feature_access") return json({ allowed: true, tier: "student_plus" });
    }
    const db = await getDb();
    const clientIp = req.headers.get("cf-connecting-ip") ||
      req.headers.get("x-real-ip") ||
      req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";
    const { data: allowed, error: limitError } = await db.rpc("consume_forecastra_ai_limit", {
      p_ip_hash: await sha256("intelligence-hub:" + clientIp),
      p_limit: 30,
    });
    if (limitError) return json({ error: "Could not verify the intelligence request limit." }, 503);
    if (allowed !== true) return json({ error: "Intelligence request limit reached. Try again later." }, 429);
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