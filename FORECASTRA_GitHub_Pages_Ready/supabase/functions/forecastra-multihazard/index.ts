import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { corsHeaders } from "npm:@supabase/supabase-js@2.120.0/cors";
import { createClient } from "npm:@supabase/supabase-js@2.120.0";

const ORIGIN = "https://muhamadroshan07-coder.github.io";
const headers = {
  ...corsHeaders,
  "Access-Control-Allow-Origin": ORIGIN,
  "Access-Control-Allow-Headers": corsHeaders["Access-Control-Allow-Headers"] + ", x-forecastra-session-token",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Vary": "Origin",
  "Content-Type": "application/json",
  "Cache-Control": "no-store"
};

const json = (value: unknown, status = 200) =>
  new Response(JSON.stringify(value), { status, headers });

const types = ["TC", "EQ", "FL", "VO", "DR", "WF"];
const names: Record<string, string> = {
  TC: "Tropical cyclone",
  EQ: "Earthquake",
  FL: "Flood",
  VO: "Volcano",
  DR: "Drought",
  WF: "Wildfire"
};

async function fetchJSON(url: string) {
  const response = await fetch(url, {
    headers: { Accept: "application/json" },
    signal: AbortSignal.timeout(14_000)
  });
  if (!response.ok) throw new Error("HTTP " + response.status);
  return await response.json();
}

function gdacs(feature: any) {
  const properties = feature.properties || {};
  const coordinates = feature.geometry?.coordinates;

  return {
    id: "GDACS-" + String(
      properties.eventid ||
      properties.eventId ||
      properties.id ||
      crypto.randomUUID()
    ),
    source: "GDACS · European Commission / UN",
    hazard: names[properties.eventtype] || properties.eventtype || "Disaster",
    title: properties.name || properties.eventname ||
      names[properties.eventtype] || "Disaster event",
    severity: String(
      properties.alertlevel || properties.alertLevel || "Unknown"
    ).toUpperCase(),
    area: properties.country || properties.countryname || "Not specified",
    issuedAt: properties.fromdate || properties.fromDate ||
      properties.eventdate || null,
    updatedAt: properties.todate || properties.toDate || null,
    status: "event record · verify issuing agency",
    url: (() => {
      try {
        const url = new URL(
          properties.url || properties.htmlurl || "https://www.gdacs.org/"
        );
        return url.protocol === "https:"
          ? url.href
          : "https://www.gdacs.org/";
      } catch {
        return "https://www.gdacs.org/";
      }
    })(),
    geometry:
      Array.isArray(coordinates) &&
      Number.isFinite(coordinates[0]) &&
      Number.isFinite(coordinates[1])
        ? { lon: coordinates[0], lat: coordinates[1] }
        : null,
    kind: "global_event"
  };
}

Deno.serve(async (request: Request) => {
  if (request.method === "OPTIONS") {
    return new Response("ok", { headers });
  }

  if (request.method !== "POST") {
    return json({ error: "Use POST." }, 405);
  }

  if (request.headers.get("origin") !== ORIGIN) {
    return json({ error: "Origin not allowed." }, 403);
  }

  let body: any = {};
  try {
    const raw = await request.text();
    if (raw.length > 3000) {
      return json({ error: "Request too large." }, 413);
    }
    body = JSON.parse(raw || "{}");
  } catch {
    return json({ error: "Invalid JSON." }, 400);
  }

  const mode = body.mode === "history" ? "history" : "current";
  const to = typeof body.to === "string"
    ? body.to
    : new Date().toISOString().slice(0, 10);
  const from = typeof body.from === "string"
    ? body.from
    : new Date(Date.now() - 30 * 86_400_000).toISOString().slice(0, 10);

  const validDate = (value: string) => {
    if (value.length !== 10 || value[4] !== "-" || value[7] !== "-") return false;
    const parsed = new Date(value + "T00:00:00Z");
    return Number.isFinite(parsed.getTime()) && parsed.toISOString().slice(0, 10) === value;
  };

  if (
    !validDate(from) ||
    !validDate(to) ||
    from > to ||
    Date.parse(to) - Date.parse(from) > 3660 * 86_400_000
  ) {
    return json({ error: "Use a valid date range no longer than ten years." }, 400);
  }

  const fromISO = from + "T00:00:00";
  const toISO = to + "T23:59:59";

  const tasks = [
    ...types.map((type) => async () => {
      const url = new URL("https://www.gdacs.org/gdacsapi/api/events/geteventlist/SEARCH");
      url.search = new URLSearchParams({
        eventlist: type, fromdate: fromISO, todate: toISO, alertlevel: "red;orange;green"
      }).toString();
      const data = await fetchJSON(url.href);
      return (data.features || []).map(gdacs);
    }),
    async () => {
      const data = await fetchJSON("https://earthquake.usgs.gov/earthquakes/feed/v1.0/summary/all_month.geojson");
      return (data.features || []).map((feature: any) => {
        const properties = feature.properties || {};
        const coordinates = feature.geometry?.coordinates || [];
        return {
          id: "USGS-" + feature.id, source: "USGS", hazard: "Earthquake",
          title: properties.title || "Earthquake",
          severity: "Magnitude " + (properties.mag ?? "unknown"),
          area: properties.place || "Not specified",
          issuedAt: properties.time ? new Date(properties.time).toISOString() : null,
          status: "observed event",
          url: properties.url || "https://earthquake.usgs.gov/earthquakes/map/",
          geometry: { lon: coordinates[0], lat: coordinates[1] }, kind: "observed_event"
        };
      });
    }
  ];
  const jobs: PromiseSettledResult<any[]>[] = [];
  for (let index = 0; index < tasks.length; index += 3) {
    jobs.push(...await Promise.allSettled(tasks.slice(index, index + 3).map(task => task())));
  }

  const sourceNames = [
    ...types.map((type) => "GDACS " + names[type]),
    "USGS earthquakes"
  ];

  const sources = jobs.map((job, index) => ({
    name: sourceNames[index],
    ok: job.status === "fulfilled",
    error: job.status === "rejected"
      ? String(job.reason).slice(0, 180)
      : null
  }));

  const records = jobs
    .flatMap((job) => job.status === "fulfilled" ? job.value : [])
    .filter((record: any) => {
      const timestamp = Date.parse(record.issuedAt || "");
      return !Number.isFinite(timestamp) ||
        (
          timestamp >= Date.parse(fromISO + "Z") &&
          timestamp <= Date.parse(toISO + "Z")
        );
    })
    .sort((a: any, b: any) =>
      Date.parse(b.issuedAt || "") - Date.parse(a.issuedAt || "")
    );

  const fetchedAt = new Date().toISOString();
  let persistence: Record<string, unknown> = { status: "not_configured", saved: 0 };
  try {
    const supabaseUrl = Deno.env.get("SUPABASE_URL");
    const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
    if (!supabaseUrl || !serviceRoleKey) throw new Error("Server database configuration is missing.");
    const db = createClient(supabaseUrl, serviceRoleKey, {
      auth: { persistSession: false, autoRefreshToken: false }
    });
    const rows = records.map((record: any) => ({
      source_name: record.source,
      source_event_id: String(record.id),
      source_type: String(record.id).startsWith("USGS-") ? "USGS" : "GDACS",
      hazard_type: String(record.hazard || "Unknown"),
      title: String(record.title || record.hazard || "Event").slice(0, 500),
      severity: record.severity ? String(record.severity).slice(0, 120) : null,
      affected_area: record.area ? String(record.area).slice(0, 500) : null,
      issued_at: record.issuedAt || null,
      updated_at: record.updatedAt || null,
      status: record.status ? String(record.status).slice(0, 200) : null,
      source_url: record.url || null,
      latitude: Number.isFinite(Number(record.geometry?.lat)) ? Number(record.geometry.lat) : null,
      longitude: Number.isFinite(Number(record.geometry?.lon)) ? Number(record.geometry.lon) : null,
      raw_record: record,
      last_seen_at: fetchedAt,
      fetched_at: fetchedAt
    }));
    if (rows.length) {
      const { error } = await db.from("global_hazard_events")
        .upsert(rows, { onConflict: "source_name,source_event_id" });
      if (error) throw new Error("Event archive write failed: " + error.message);
    }
    const checks = sources.map((source: any, index: number) => ({
      source_name: source.name,
      mode,
      from_date: from,
      to_date: to,
      checked_at: fetchedAt,
      ok: Boolean(source.ok),
      records_received: source.name === "USGS earthquakes"
        ? records.filter((record: any) => record.source === "USGS").length
        : records.filter((record: any) =>
            record.source === "GDACS · European Commission / UN" &&
            record.hazard === names[types[index]]
          ).length,
      error_message: source.error || null,
      metadata: { source_status: source.ok ? "retrieved" : "unavailable" }
    }));
    const { error: checkError } = await db.from("global_hazard_feed_checks").insert(checks);
    if (checkError) throw new Error("Feed-check archive write failed: " + checkError.message);
    persistence = { status: "saved", saved: rows.length, checkedSources: checks.length };
  } catch (error) {
    persistence = {
      status: "failed",
      saved: 0,
      error: String(error instanceof Error ? error.message : error).slice(0, 220)
    };
  }

  return json({
    mode,
    from,
    to,
    fetchedAt,
    records,
    sources,
    persistence,
    summary: {
      total: records.length,
      byHazard: Object.fromEntries(
        [...new Set(records.map((record: any) => record.hazard))]
          .map((hazard) => [
            hazard,
            records.filter((record: any) => record.hazard === hazard).length
          ])
      )
    }
  });
});
