import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { corsHeaders } from "npm:@supabase/supabase-js@2.120.0/cors";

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

  const jobs = await Promise.allSettled([
    ...types.map(async (type) => {
      const url = new URL(
        "https://www.gdacs.org/gdacsapi/api/events/geteventlist/SEARCH"
      );
      url.search = new URLSearchParams({
        eventlist: type,
        fromdate: fromISO,
        todate: toISO,
        alertlevel: "red;orange;green"
      }).toString();

      const data = await fetchJSON(url.href);
      return (data.features || []).map(gdacs);
    }),

    fetchJSON(
      "https://earthquake.usgs.gov/earthquakes/feed/v1.0/summary/all_month.geojson"
    ).then((data) =>
      (data.features || []).map((feature: any) => {
        const properties = feature.properties || {};
        const coordinates = feature.geometry?.coordinates || [];

        return {
          id: "USGS-" + feature.id,
          source: "USGS",
          hazard: "Earthquake",
          title: properties.title || "Earthquake",
          severity: "Magnitude " + (properties.mag ?? "unknown"),
          area: properties.place || "Not specified",
          issuedAt: properties.time
            ? new Date(properties.time).toISOString()
            : null,
          status: "observed event",
          url: properties.url || "https://earthquake.usgs.gov/earthquakes/map/",
          geometry: { lon: coordinates[0], lat: coordinates[1] },
          kind: "observed_event"
        };
      })
    )
  ]);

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

  return json({
    mode,
    from,
    to,
    fetchedAt: new Date().toISOString(),
    records,
    sources,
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
