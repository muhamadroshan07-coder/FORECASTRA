import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "npm:@supabase/supabase-js@2";
import { XMLParser } from "npm:fast-xml-parser@4.5.3";

const FEED_URL = "https://sachet.ndma.gov.in/cap_public_website/rss/rss_india.xml";
const SNAPSHOT_ID = "sachet_india";
const FEED_LABEL = "NDMA SACHET · ALL INDIA CAP RSS";
const corsHeaders = {
  "Access-Control-Allow-Origin": "https://muhamadroshan07-coder.github.io",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type, x-forecastra-session-token",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Access-Control-Max-Age": "600",
  "Vary": "Origin, Access-Control-Request-Headers",
  "Content-Type": "application/json",
  "Cache-Control": "no-store",
};
const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: corsHeaders });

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

const parser = new XMLParser({
  ignoreAttributes: false,
  removeNSPrefix: true,
  attributeNamePrefix: "@_",
  textNodeName: "#text",
  cdataPropName: "__cdata",
  isArray: (name) => ["item", "entry", "info", "area", "category"].includes(name),
  processEntities: true,
  htmlEntities: true,
  trimValues: true,
});

const asArray = (value: any): any[] => value == null ? [] : Array.isArray(value) ? value : [value];
const getText = (value: any): string => {
  if (value == null) return "";
  if (typeof value === "string" || typeof value === "number") return String(value).trim();
  if (Array.isArray(value)) return getText(value[0]);
  if (typeof value === "object") {
    return getText(value["#text"] ?? value.__cdata ?? value["@_href"] ?? value.href ?? "");
  }
  return "";
};
const pick = (node: any, names: string[]): string => {
  for (const name of names) {
    const value = getText(node?.[name]);
    if (value) return value;
  }
  return "";
};
const toIso = (value: string): string | null => {
  if (!value) return null;
  const time = Date.parse(value);
  return Number.isFinite(time) ? new Date(time).toISOString() : null;
};
async function sha256(value: string): Promise<string> {
  const bytes = new TextEncoder().encode(value);
  const digest = await crypto.subtle.digest("SHA-256", bytes);
  return Array.from(new Uint8Array(digest)).map((b) => b.toString(16).padStart(2, "0")).join("");
}
function safeCapUrl(value: string): string | null {
  try {
    const candidate = new URL(value);
    if (
      candidate.protocol === "https:" &&
      candidate.hostname === "sachet.ndma.gov.in" &&
      candidate.pathname === "/cap_public_website/FetchXMLFile" &&
      candidate.searchParams.has("identifier")
    ) return candidate.toString();
  } catch { /* Reject malformed feed links. */ }
  return null;
}
type CapFetchResult = {
  alert: any | null;
  xml: string | null;
  cacheFallback: boolean;
  cacheReused: boolean;
  cachedAt: string | null;
};

async function fetchCap(db: any, link: string): Promise<CapFetchResult> {
  const empty: CapFetchResult = {
    alert: null,
    xml: null,
    cacheFallback: false,
    cacheReused: false,
    cachedAt: null,
  };
  const safe = safeCapUrl(link);
  if (!safe) return empty;
  const identifier = new URL(safe).searchParams.get("identifier");
  if (!identifier) return empty;
  const cacheId = "sachet_cap_" + identifier;
  let cached: any = null;

  const fromCache = (cacheFallback: boolean, cacheReused = false): CapFetchResult => {
    if (!cached?.xml_content) return empty;
    try {
      const parsed = parser.parse(cached.xml_content);
      const alert = parsed?.alert ?? null;
      if (!alert) return empty;
      return {
        alert,
        xml: cached.xml_content,
        cacheFallback,
        cacheReused,
        cachedAt: cached.fetched_at ?? null,
      };
    } catch {
      return empty;
    }
  };

  try {
    // SACHET's agency integration guide requires ETag for subsequent CAP XML requests.
    const { data, error: cacheError } = await db.from("official_feed_snapshots")
      .select("xml_content,etag,fetched_at")
      .eq("source_id", cacheId).maybeSingle();
    cached = data;
    if (cacheError) console.warn("CAP cache read failed:", String(cacheError.message));

    const cachedAtMs = cached?.fetched_at ? Date.parse(cached.fetched_at) : NaN;
    if (cached?.xml_content && Number.isFinite(cachedAtMs) && Date.now() - cachedAtMs < 10 * 60 * 1000) {
      return fromCache(false, true);
    }

    const headers: Record<string, string> = { Accept: "application/xml, text/xml" };
    if (cached?.etag) headers["If-None-Match"] = cached.etag;
    const response = await fetch(safe, {
      headers,
      signal: AbortSignal.timeout(4500),
    });

    if (response.status === 304) {
      // The upstream has confirmed that our saved CAP document is still current.
      return fromCache(false);
    }
    if (!response.ok) {
      // Keep the last successfully retrieved official CAP document during an outage.
      return fromCache(true);
    }

    const xml = await response.text();
    if (!xml || xml.length > 500_000 || !/<(?:[\w.-]+:)?alert\b/i.test(xml)) {
      return fromCache(true);
    }
    const parsed = parser.parse(xml);
    const alert = parsed?.alert ?? null;
    if (!alert) return fromCache(true);

    const fetchedAt = new Date().toISOString();
    const etag = response.headers.get("etag") || cached?.etag || null;
    const { error: saveError } = await db.from("official_feed_snapshots").upsert({
      source_id: cacheId,
      source_agency: "NDMA SACHET",
      feed_url: safe,
      xml_content: xml,
      etag,
      fetched_at: fetchedAt,
      http_status: response.status,
    }, { onConflict: "source_id" });
    if (saveError) console.warn("CAP cache write failed:", String(saveError.message));
    return { alert, xml, cacheFallback: false, cacheReused: false, cachedAt: fetchedAt };
  } catch (error) {
    const fallback = fromCache(true);
    if (fallback.alert) return fallback;

    console.warn("CAP detail unavailable and no valid cached document exists:", String(error));
    return empty;
  }
}
async function runPool<T, R>(items: T[], concurrency: number, task: (item: T) => Promise<R>): Promise<R[]> {
  const output = new Array<R>(items.length);
  let next = 0;
  const workers = Array.from({ length: Math.min(concurrency, items.length) }, async () => {
    while (true) {
      const index = next++;
      if (index >= items.length) return;
      output[index] = await task(items[index]);
    }
  });
  await Promise.all(workers);
  return output;
}
function decodeHtml(value: string): string {
  return value
    .replace(/<[^>]*>/g, " ")
    .replace(/&#(\d+);/g, (_match, code) => String.fromCodePoint(Number(code)))
    .replace(/&#x([0-9a-f]+);/gi, (_match, code) => String.fromCodePoint(parseInt(code, 16)))
    .replace(/&nbsp;/gi, " ")
    .replace(/&amp;/gi, "&")
    .replace(/&quot;/gi, "\"")
    .replace(/&#39;|&apos;/gi, "'")
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">")
    .replace(/\s+/g, " ")
    .trim();
}
function extractItems(payload: string): any[] {
  // SACHET's official RSS subscription page currently returns an HTML feed view.
  // Each displayed item links to an authoritative CAP XML document.
  if (/<(?:rss|feed|rdf:rdf)\b/i.test(payload)) {
    const parsed = parser.parse(payload);
    const items = parsed?.rss?.channel?.item ?? parsed?.feed?.entry ??
      parsed?.RDF?.item ?? parsed?.["rdf:RDF"]?.item ?? [];
    return asArray(items).filter(Boolean).slice(0, 40);
  }
  if (!/<html\b|<dd\b/i.test(payload)) return [];
  const rows: any[] = [];
  const anchorPattern = /<a\b[^>]*href\s*=\s*["']([^"']*\/FetchXMLFile\?identifier=[^"']+)["'][^>]*>([\s\S]*?)<\/a>/gi;
  let match: RegExpExecArray | null;
  while ((match = anchorPattern.exec(payload)) !== null && rows.length < 40) {
    let link = match[1].replace(/&amp;/gi, "&");
    try {
      const parsedUrl = new URL(link, "https://sachet.ndma.gov.in/");
      if (parsedUrl.protocol !== "https:" || parsedUrl.hostname !== "sachet.ndma.gov.in" ||
          parsedUrl.pathname !== "/cap_public_website/FetchXMLFile" ||
          !parsedUrl.searchParams.has("identifier")) continue;
      link = parsedUrl.toString();
    } catch { continue; }
    const after = payload.slice(anchorPattern.lastIndex, anchorPattern.lastIndex + 700);
    const dateMatch = after.match(/<span[^>]*class=["'][^"']*\bcomments\b[^"']*["'][^>]*>([\s\S]*?)<\/span>/i);
    const identifier = new URL(link).searchParams.get("identifier") || "";
    rows.push({
      title: decodeHtml(match[2]),
      link,
      guid: identifier,
      pubDate: dateMatch ? decodeHtml(dateMatch[1]) : "",
    });
  }
  return rows;
}
async function makeRows(db: any, xml: string) {
  const nodes = extractItems(xml);
  return await runPool(nodes, 10, async (node: any) => {
    const headline = pick(node, ["title"]) || "Official disaster alert";
    const rssLink = getText(node?.link);
    let safeLink = "https://sachet.ndma.gov.in/";
    try {
      const candidate = new URL(rssLink || FEED_URL);
      if (candidate.protocol === "https:" && candidate.hostname === "sachet.ndma.gov.in") {
        safeLink = candidate.toString();
      }
    } catch { /* Use the official portal fallback. */ }

    const guid = pick(node, ["guid", "id"]) || safeLink + "|" + headline;
    const rssIssued = toIso(pick(node, ["pubDate", "published", "updated"]));
    const cap = await fetchCap(db, safeLink);
    const alert = cap.alert;
    const infos = asArray(alert?.info);
    const info = infos.find((item: any) => /^en(?:-|$)/i.test(pick(item, ["language"]))) ?? infos[0] ?? {};
    const areaNames = asArray(info?.area).map((area: any) => pick(area, ["areaDesc"])).filter(Boolean);
    const capSentText = pick(alert, ["sent"]);
    const capSent = toIso(capSentText);
    const expires = toIso(pick(info, ["expires"]) || pick(alert, ["expires"]));
    const onset = toIso(pick(info, ["onset", "effective"]));
    const msgType = pick(alert, ["msgType"]);
    const capStatus = pick(alert, ["status"]);
    const now = Date.now();
    let validity = "unknown";
    if (/^cancel$/i.test(msgType)) validity = "cancelled";
    else if (/^actual$/i.test(capStatus) && expires) validity = Date.parse(expires) <= now ? "expired" : "active";
    else if (/^actual$/i.test(capStatus) && !expires) validity = "unknown";

    const originalHeadline = pick(info, ["headline"]) || headline;
    const originalDescription = pick(info, ["description"]) || pick(node, ["description", "summary"]);
    const originalInstruction = pick(info, ["instruction"]);
    const sender = pick(alert, ["sender"]) || pick(node, ["author"]);
    const event = pick(info, ["event"]) || pick(node, ["category"]) || "Official disaster alert";
    const issued = capSent || onset || rssIssued;
    const identifier = pick(alert, ["identifier"]);
    const stableKey = guid + "|" + headline + "|" + (rssIssued || "");
    return {
      source_agency: "NDMA SACHET",
      source_id: await sha256(stableKey),
      hazard_type: event,
      severity: pick(info, ["severity"]) || null,
      headline,
      description: originalDescription || null,
      affected_area: areaNames.join(", ") || "See original issuing-authority bulletin",
      issued_at: issued,
      expires_at: expires,
      alert_status: validity,
      source_url: safeLink,
      raw_payload: {
        feed_scope: "ALL INDIA",
        rss: node,
        cap: alert ?? null,
        cap_details_cache_fallback: cap.cacheFallback,
        cap_details_cache_reused: cap.cacheReused,
        cap_details_cache_fetched_at: cap.cachedAt,
      },
      ingested_at: new Date().toISOString(),
      original_message: originalHeadline,
      original_description: originalDescription || null,
      original_instruction: originalInstruction || null,
      original_note: pick(alert, ["note"]) || null,
      source_sender: sender || null,
      source_language: pick(info, ["language"]) || null,
      source_category: pick(info, ["category"]) || pick(node, ["category"]) || null,
      event_name: pick(info, ["event"]) || null,
      urgency: pick(info, ["urgency"]) || null,
      certainty: pick(info, ["certainty"]) || null,
      response_type: pick(info, ["responseType"]) || null,
      cap_msg_type: msgType || null,
      cap_status: capStatus || null,
      source_identifier: identifier || guid,
      onset_at: onset,
      source_sent_at: capSent,
    };
  });
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    const requestedHeaders = req.headers.get("access-control-request-headers");
    const headers = new Headers(corsHeaders);
    if (requestedHeaders) headers.set("Access-Control-Allow-Headers", requestedHeaders);
    return new Response("ok", { headers });
  }
  if (req.method !== "POST") return json({ error: "Use POST." }, 405);
  const origin = req.headers.get("origin");
  if (origin && origin !== "https://muhamadroshan07-coder.github.io") return json({ error: "Origin is not allowed." }, 403);
  if (!hasValidPublishableKey(req)) return json({ error: "A valid FORECASTRA publishable API key is required." }, 401);

  const url = Deno.env.get("SUPABASE_URL");
  const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  if (!url || !serviceKey) return json({ error: "Supabase server configuration is missing." }, 503);

  const db = createClient(url, serviceKey, { auth: { persistSession: false, autoRefreshToken: false } });
  const ip = req.headers.get("cf-connecting-ip") || req.headers.get("x-real-ip") || req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";
  const ipDigest = await sha256("india-warning-feed:" + ip);
  const { data: allowed, error: limitError } = await db.rpc("consume_forecastra_ai_limit", {
    p_ip_hash: ipDigest,
    p_limit: 30,
  });
  if (limitError) return json({ error: "Could not verify feed request limits." }, 503);
  if (allowed !== true) return json({ error: "India official warning refresh limit reached. Try again later." }, 429);

  const { data: cached, error: cacheError } = await db.from("official_feed_snapshots")
    .select("xml_content,etag,fetched_at")
    .eq("source_id", SNAPSHOT_ID).maybeSingle();
  if (cacheError) return json({ error: "Could not read the cached India CAP feed." }, 503);

  let xml = cached?.xml_content ?? "";
  let fetchedAt = cached?.fetched_at ?? null;
  let etag = cached?.etag ?? null;
  let httpStatus = 0;
  let stale = false;
  const cacheAge = fetchedAt ? Date.now() - Date.parse(fetchedAt) : Number.POSITIVE_INFINITY;

  if (!xml || cacheAge > 2 * 60 * 1000) {
    try {
      const headers: Record<string, string> = { Accept: "application/rss+xml, application/xml, text/xml" };
      if (etag) headers["If-None-Match"] = etag;
      const upstream = await fetch(FEED_URL, { headers, signal: AbortSignal.timeout(8000) });
      httpStatus = upstream.status;
      if (upstream.status === 304 && xml) {
        fetchedAt = new Date().toISOString();
        const { error } = await db.from("official_feed_snapshots").update({
          fetched_at: fetchedAt, http_status: 304
        }).eq("source_id", SNAPSHOT_ID);
        if (error) throw error;
      } else if (upstream.ok) {
        const incoming = await upstream.text();
        if (!incoming || incoming.length > 2_000_000 ||
            !(/<(?:rss|feed|rdf:rdf)\b/i.test(incoming) || /<html\b|<dd\b/i.test(incoming))) {
          throw new Error("SACHET returned an empty, oversized or unrecognised feed document.");
        }
        xml = incoming;
        fetchedAt = new Date().toISOString();
        etag = upstream.headers.get("etag");
        const { error } = await db.from("official_feed_snapshots").upsert({
          source_id: SNAPSHOT_ID,
          source_agency: "NDMA SACHET",
          feed_url: FEED_URL,
          xml_content: xml,
          etag,
          fetched_at: fetchedAt,
          http_status: upstream.status,
        }, { onConflict: "source_id" });
        if (error) throw error;
      } else {
        if (!xml) return json({ error: "All-India SACHET RSS returned HTTP " + upstream.status + " and no cached copy is available." }, 502);
        stale = true;
      }
    } catch (error) {
      if (!xml) return json({ error: "Could not retrieve the All-India SACHET CAP feed.", details: String(error) }, 502);
      stale = true;
      console.warn("All-India SACHET refresh failed; using cached feed:", String(error));
    }
  } else {
    httpStatus = 200;
  }

  try {
    const rows = await makeRows(db, xml);
    if (rows.length) {
      const { error } = await db.from("official_alerts").upsert(rows, {
        onConflict: "source_agency,source_id",
      });
      if (error) throw error;
    }
    const counts = {
      active: rows.filter((row) => row.alert_status === "active").length,
      expired: rows.filter((row) => row.alert_status === "expired").length,
      cancelled: rows.filter((row) => row.alert_status === "cancelled").length,
      validityUnknown: rows.filter((row) => row.alert_status === "unknown").length,
      capDetailsFresh: rows.filter((row) => Boolean(row.raw_payload.cap) && !row.raw_payload.cap_details_cache_fallback && !row.raw_payload.cap_details_cache_reused).length,
      capDetailsWarmCache: rows.filter((row) => row.raw_payload.cap_details_cache_reused === true).length,
      capDetailsFromCache: rows.filter((row) => row.raw_payload.cap_details_cache_fallback === true).length,
      capDetailsUnavailable: rows.filter((row) => !row.raw_payload.cap).length,
    };
    return json({
      ok: true,
      source: FEED_LABEL,
      scope: "India · All States and Union Territories in the national SACHET feed",
      feedUrl: FEED_URL,
      fetchedAt,
      checkedAt: new Date().toISOString(),
      cached: cacheAge <= 2 * 60 * 1000,
      stale,
      httpStatus,
      itemsRead: extractItems(xml).length,
      recordsUpserted: rows.length,
      counts,
      statusRule: "Only CAP status Actual with a future expiry is labelled active; missing expiry or non-Actual status remains unknown.",
    });
  } catch (error) {
    console.error("All-India warning ingestion failed:", error);
    return json({ error: "The SACHET feed was retrieved but could not be saved as official warning records.", details: String(error), fetchedAt, stale }, 500);
  }
});
