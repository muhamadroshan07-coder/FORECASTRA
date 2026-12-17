import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { isAllowedOrigin, withOriginCors } from "../_shared/cors.ts";
import { corsHeaders as supabaseCorsHeaders } from "npm:@supabase/supabase-js@2.120.0/cors";
import { createClient } from "npm:@supabase/supabase-js@2";
const HOME_URL = "https://tsunami.incois.gov.in/TEWS/";
const BPR_URL = "https://tsunami.incois.gov.in/ITEWS/UpdateReportingStations.do?stType=BPR";
const TIDE_GAUGE_URL = "https://tsunami.incois.gov.in/ITEWS/Link.do?function=tgStationList";
const corsHeaders = {
  ...supabaseCorsHeaders,
  "Access-Control-Allow-Headers": supabaseCorsHeaders["Access-Control-Allow-Headers"] + ", x-forecastra-session-token",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Access-Control-Max-Age": "86400",
  "Vary": "Origin",
  "Content-Type": "application/json; charset=utf-8",
  "Cache-Control": "no-store",
};
const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: corsHeaders });

async function hash(value: string): Promise<string> {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(value));
  return Array.from(new Uint8Array(digest)).map((b) => b.toString(16).padStart(2, "0")).join("");
}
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
    for (let i = 0; i < expected.length; i++) difference |= supplied.charCodeAt(i) ^ expected.charCodeAt(i);
    return difference === 0;
  });
}
function htmlText(html: string): string {
  return html
    .replace(/<script[\s\S]*?<\/script>/gi, " ")
    .replace(/<style[\s\S]*?<\/style>/gi, " ")
    .replace(/<!--[\s\S]*?-->/g, " ")
    .replace(/<br\s*\/?\s*>/gi, "\n")
    .replace(/<\/(?:p|div|tr|li|h[1-6])\s*>/gi, "\n")
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;|&#160;/gi, " ")
    .replace(/&amp;/gi, "&")
    .replace(/&quot;/gi, '"')
    .replace(/&#39;|&apos;/gi, "'")
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">")
    .replace(/[\t ]+/g, " ")
    .replace(/\n\s*/g, "\n")
    .trim();
}
function tableRows(html: string): string[][] {
  const rows: string[][] = [];
  for (const match of html.matchAll(/<tr\b[^>]*>([\s\S]*?)<\/tr>/gi)) {
    const cells = [...match[1].matchAll(/<t[dh]\b[^>]*>([\s\S]*?)<\/t[dh]>/gi)]
      .map((cell) => htmlText(cell[1]).slice(0, 180))
      .filter(Boolean);
    if (cells.length) rows.push(cells);
    if (rows.length >= 30) break;
  }
  return rows;
}

function parseIncoisUtc(value: string): number | null {
  const match = value.match(/(\\d{4})-([A-Za-z]{3})-(\\d{1,2})\\s+(\\d{1,2}):(\\d{2})/);
  if (!match) return null;
  const months: Record<string, number> = {
    jan:0,feb:1,mar:2,apr:3,may:4,jun:5,jul:6,aug:7,sep:8,oct:9,nov:10,dec:11
  };
  const month = months[match[2].toLowerCase()];
  if (month === undefined) return null;
  return Date.UTC(Number(match[1]), month, Number(match[3]), Number(match[4]), Number(match[5]));
}
async function safeFetch(url: string): Promise<{ ok: boolean; status: number; text: string }> {
  try {
    const response = await fetch(url, {
      headers: { "Accept": "text/html,application/xhtml+xml,*/*", "User-Agent": "FORECASTRA-OceanMonitor/1.0" },
      signal: AbortSignal.timeout(11000),
      redirect: "follow",
    });
    const text = response.ok ? await response.text() : "";
    return { ok: response.ok, status: response.status, text: text.slice(0, 1_500_000) };
  } catch (error) {
    return { ok: false, status: 0, text: String(error).slice(0, 240) };
  }
}

Deno.serve((req: Request) => withOriginCors(req, async () => {
  if (req.method === "OPTIONS") {
    if (!isAllowedOrigin(req.headers.get("origin"))) return new Response("Origin is not allowed.", { status: 403, headers: corsHeaders });
    return new Response(null, { status: 204, headers: corsHeaders });
  }
  if (req.method !== "POST") return json({ error: "Use POST." }, 405);
  if (!isAllowedOrigin(req.headers.get("origin"))) return json({ error: "Origin is not allowed." }, 403);
  if (!hasValidPublishableKey(req)) return json({ error: "A valid FORECASTRA publishable API key is required." }, 401);

  const supabaseUrl = Deno.env.get("SUPABASE_URL");
  const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  if (!supabaseUrl || !serviceKey) return json({ error: "Supabase server configuration is missing." }, 503);

  let body: { latitude?: number; longitude?: number };
  try {
    const raw = await req.text();
    if (new TextEncoder().encode(raw).length > 1_000) return json({ error: "Request is too large." }, 413);
    body = JSON.parse(raw || "{}");
  } catch { return json({ error: "Request body must be valid JSON." }, 400); }
  const lat = Number(body.latitude), lon = Number(body.longitude);
  if (!Number.isFinite(lat) || !Number.isFinite(lon) || lat < -90 || lat > 90 || lon < -180 || lon > 180) {
    return json({ error: "Provide valid latitude and longitude." }, 400);
  }

  const db = createClient(supabaseUrl, serviceKey, { auth: { persistSession: false, autoRefreshToken: false } });
  const ip = req.headers.get("cf-connecting-ip") || req.headers.get("x-real-ip") || req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";
  const { data: allowed, error: limitError } = await db.rpc("consume_forecastra_ai_limit", {
    p_ip_hash: await hash("ocean-intel:" + ip),
    p_limit: 30,
  });
  if (limitError) return json({ error: "Could not verify ocean-feed request limits." }, 503);
  if (allowed !== true) return json({ error: "Ocean intelligence refresh limit reached. Try again later." }, 429);

  const [portal, bpr, tideGaugeResponse] = await Promise.all([
    safeFetch(HOME_URL),
    safeFetch(BPR_URL),
    safeFetch(TIDE_GAUGE_URL),
  ]);
  const checkedAt = new Date().toISOString();
  let tsunami = { status: "unverified", label: "Official tsunami status not verified", excerpt: "", sourceUrl: HOME_URL };
  if (portal.ok) {
    const text = htmlText(portal.text);
    const heading = text.search(/Tsunami Updates/i);
    const excerpt = (heading >= 0 ? text.slice(heading, heading + 900) : text.slice(0, 900)).trim();
    const noTsunami = heading >= 0 && /Tsunami Updates[\s\S]{0,500}?\bNo\s+Tsunami\b/i.test(text);
    const warningListed = heading >= 0 && /Tsunami Updates[\s\S]{0,500}?\b(?:Warning|Watch|Advisory|Alert)\b/i.test(text);
    tsunami = {
      status: noTsunami ? "no_tsunami" : warningListed ? "bulletin_present" : "unverified",
      label: noTsunami ? "INCOIS portal reports: No Tsunami" : warningListed ? "Tsunami-related bulletin text present — open official bulletin" : "INCOIS portal reachable; status text not confidently classified",
      excerpt: excerpt.slice(0, 700),
      sourceUrl: HOME_URL,
    };
  } else {
    tsunami = { ...tsunami, excerpt: "INCOIS portal could not be retrieved by the server-side check." };
  }

  const rows = bpr.ok ? tableRows(bpr.text) : [];
  const bprPage = {
    pageReachable: bpr.ok,
    httpStatus: bpr.status || null,
    rows,
    sourceUrl: BPR_URL,
    note: bpr.ok
      ? "INCOIS BPR reporting-stations page was reachable. The returned station table is not represented as a live pressure time series unless timestamped measurements are explicitly present."
      : "INCOIS BPR reporting-stations page could not be retrieved. No sensor values are inferred.",
  };

  const tideRows = tideGaugeResponse.ok ? tableRows(tideGaugeResponse.text) : [];
  const tideStationRows = tideRows.filter((row) => row.some((cell) => parseIncoisUtc(cell) !== null));
  const tideReports = tideStationRows
    .map((row) => ({ row, timestampMs: Math.max(...row.map((cell) => parseIncoisUtc(cell) ?? -1)) }))
    .filter((item) => item.timestampMs >= 0)
    .sort((a, b) => b.timestampMs - a.timestampMs);
  const latestTideReport = tideReports[0]?.timestampMs ?? null;
  const tideAgeMinutes = latestTideReport === null ? null : Math.max(0, Math.round((Date.now() - latestTideReport) / 60_000));
  const tideGauge = {
    pageReachable: tideGaugeResponse.ok,
    httpStatus: tideGaugeResponse.status || null,
    rows: tideStationRows.slice(0, 36).map((item) => item),
    stationCount: tideStationRows.length,
    latestReportedAtUtc: latestTideReport === null ? null : new Date(latestTideReport).toISOString(),
    newestReportAgeMinutes: tideAgeMinutes,
    freshness: tideAgeMinutes === null ? "unverified" : tideAgeMinutes <= 60 ? "recent" : tideAgeMinutes <= 360 ? "delayed" : "stale",
    sourceUrl: TIDE_GAUGE_URL,
    note: tideGaugeResponse.ok
      ? "INCOIS tide-gauge station list and last-reported timestamps. This directory is metadata, not the underlying sea-level time series."
      : "INCOIS tide-gauge station list could not be retrieved. No tide-gauge measurements are inferred.",
  };

  return json({
    source: "INCOIS / Indian Tsunami Early Warning System",
    checkedAt,
    selectedPoint: { latitude: lat, longitude: lon },
    tsunami,
    bpr: bprPage,
    tideGauge,
    limitations: [
      "A portal status snapshot is not a location-specific guarantee of safety.",
      "Earthquake catalogues and marine forecasts do not issue tsunami warnings.",
      "Only INCOIS and other authorised warning centres issue official tsunami advisories.",
    ],
  });
}));
