import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "npm:@supabase/supabase-js@2";
import { XMLParser } from "npm:fast-xml-parser@4.5.3";

const FEED_URL = "https://sachet.ndma.gov.in/cap_public_website/rss/rss_tamil.xml";
const SOURCE_ID = "sachet_tamil";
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
async function hash(value: string): Promise<string> {
  const bytes = new TextEncoder().encode(value);
  const digest = await crypto.subtle.digest("SHA-256", bytes);
  return Array.from(new Uint8Array(digest)).map((b) => b.toString(16).padStart(2, "0")).join("");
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

// SACHET can serve an HTML feed view instead of RSS. Only accept official CAP XML links.
function extractFeedItems(payload: string, parser: XMLParser): any[] {
  if (/<(?:rss|feed|rdf:rdf)\b/i.test(payload)) {
    const parsed = parser.parse(payload);
    const items = parsed?.rss?.channel?.item ?? parsed?.feed?.entry ??
      parsed?.RDF?.item ?? parsed?.["rdf:RDF"]?.item ?? [];
    return (Array.isArray(items) ? items : [items]).filter(Boolean).slice(0, 100);
  }
  if (!/<html\b|<dd\b/i.test(payload)) return [];

  const rows: any[] = [];
  const anchorPattern = /<a\b[^>]*href\s*=\s*["']([^"']*\/FetchXMLFile\?identifier=[^"']+)["'][^>]*>([\s\S]*?)<\/a>/gi;
  let match: RegExpExecArray | null;
  while ((match = anchorPattern.exec(payload)) !== null && rows.length < 100) {
    let link = match[1].replace(/&amp;/gi, "&");
    try {
      const candidate = new URL(link, "https://sachet.ndma.gov.in/");
      if (candidate.protocol !== "https:" || candidate.hostname !== "sachet.ndma.gov.in" ||
          candidate.pathname !== "/cap_public_website/FetchXMLFile" ||
          !candidate.searchParams.has("identifier")) continue;
      link = candidate.toString();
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
  const { data: allowed, error: limitError } = await db.rpc("consume_forecastra_ai_limit", {
    p_ip_hash: await hash("sachet:" + ip),
    p_limit: 30,
  });
  if (limitError) return json({ error: "Could not verify feed request limits." }, 503);
  if (allowed !== true) return json({ error: "Official feed refresh limit reached. Try again later." }, 429);

  const { data: cached, error: cacheError } = await db.from("official_feed_snapshots")
    .select("xml_content,etag,fetched_at")
    .eq("source_id", SOURCE_ID).maybeSingle();
  if (cacheError) return json({ error: "Could not read the cached official feed." }, 503);

  const cachedAt = cached?.fetched_at ? new Date(cached.fetched_at).getTime() : 0;
  async function persistAlerts(xml: string) {
    const parser = new XMLParser({
      ignoreAttributes: true,
      removeNSPrefix: true,
      textNodeName: "#text",
      cdataPropName: "__cdata",
      isArray: (name) => ["item", "entry", "info"].includes(name),
      processEntities: true,
      htmlEntities: true,
      trimValues: true,
    });
    const nodes = extractFeedItems(xml, parser);
    if (!nodes.length) throw new Error("The cached SACHET document contains no recognised CAP feed items.");

    const asArray = (value: any): any[] => value == null ? [] : Array.isArray(value) ? value : [value];
    const getText = (value: any): string => {
      if (value == null) return "";
      if (typeof value === "string" || typeof value === "number") return String(value).trim();
      if (Array.isArray(value)) return getText(value[0]);
      if (typeof value === "object") return getText(value["#text"] ?? value.__cdata ?? value.href ?? "");
      return "";
    };
    const pick = (node: any, names: string[]): string => {
      for (const name of names) {
        const value = getText(node?.[name]);
        if (value) return value;
      }
      return "";
    };
    const isoDate = (value: string): string | null => {
      if (!value) return null;
      const time = Date.parse(value);
      return Number.isFinite(time) ? new Date(time).toISOString() : null;
    };
    const fetchCap = async (link: string): Promise<{ data: any | null; xml: string | null }> => {
      try {
        const candidate = new URL(link);
        if (candidate.protocol !== "https:" ||
            candidate.hostname !== "sachet.ndma.gov.in" ||
            candidate.pathname !== "/cap_public_website/FetchXMLFile" ||
            !candidate.searchParams.has("identifier")) return { data: null, xml: null };

        const response = await fetch(candidate.toString(), {
          headers: { Accept: "application/xml, text/xml" },
          signal: AbortSignal.timeout(7000),
        });
        if (!response.ok) return { data: null, xml: null };
        const capXml = await response.text();
        if (!capXml || capXml.length > 500_000 || !/<(?:[\w.-]+:)?alert\b/i.test(capXml)) {
          return { data: null, xml: null };
        }
        const capParsed = parser.parse(capXml);
        return { data: capParsed?.alert ?? capParsed, xml: capXml };
      } catch (error) {
        console.warn("CAP enrichment unavailable for one SACHET item:", String(error));
        return { data: null, xml: null };
      }
    };

    const rows = [];
    for (let offset = 0; offset < nodes.length; offset += 4) {
      const batch = nodes.slice(offset, offset + 4);
      const enriched = await Promise.all(batch.map(async (node: any) => {
        const headline = pick(node, ["title"]) || "Official disaster alert";
        const linkText = getText(node?.link);
        let safeLink = "https://sachet.ndma.gov.in/";
        try {
          const candidate = new URL(linkText || FEED_URL);
          if (candidate.protocol === "https:" && candidate.hostname === "sachet.ndma.gov.in") {
            safeLink = candidate.toString();
          }
        } catch { /* Keep the official portal as the safe fallback. */ }

        const guid = pick(node, ["guid", "id"]) || safeLink + "|" + headline;
        const rssIssuedText = pick(node, ["pubDate", "published", "updated"]);
        const capResult = await fetchCap(safeLink);
        const capAlert = capResult.data;
        const capInfo = asArray(capAlert?.info)[0] ?? {};
        const capArea = asArray(capInfo?.area);
        const areaNames = capArea.map((area: any) => pick(area, ["areaDesc"])).filter(Boolean);
        const capSent = pick(capAlert, ["sent"]);
        const capExpires = pick(capInfo, ["expires"]) || pick(capAlert, ["expires"]);
        const capEffective = pick(capInfo, ["effective", "onset"]);
        const rssIssued = isoDate(rssIssuedText);
        const issued = isoDate(capSent) || isoDate(capEffective) || rssIssued;
        const expires = isoDate(capExpires);
        const msgType = pick(capAlert, ["msgType"]).toLowerCase();
        const status = msgType === "cancel" ? "cancelled"
          : expires && Date.parse(expires) <= Date.now() ? "expired"
          : expires ? "active" : "unknown";
        const capDescription = [
          pick(capInfo, ["description"]),
          pick(capInfo, ["instruction"]),
        ].filter(Boolean).join("\n\n");

        return {
          source_agency: "NDMA SACHET",
          // Preserve the issuer's original CAP wording in dedicated fields.
          // Do not translate, summarise, correct or combine these source strings.
          original_message: pick(capInfo, ["headline"]) || headline,
          original_description: pick(capInfo, ["description"]) || pick(node, ["description", "summary"]),
          original_instruction: pick(capInfo, ["instruction"]),
          original_note: pick(capAlert, ["note"]),
          source_sender: pick(capAlert, ["sender"]) || pick(node, ["author"]),
          source_language: pick(capInfo, ["language"]),
          source_category: pick(capInfo, ["category"]) || pick(node, ["category"]),
          event_name: pick(capInfo, ["event"]),
          urgency: pick(capInfo, ["urgency"]),
          certainty: pick(capInfo, ["certainty"]),
          response_type: pick(capInfo, ["responseType"]),
          cap_msg_type: pick(capAlert, ["msgType"]),
          cap_status: pick(capAlert, ["status"]),
          source_identifier: pick(capAlert, ["identifier"]),
          onset_at: isoDate(pick(capInfo, ["onset"])),
          source_sent_at: isoDate(capSent),
          // Keep the existing RSS-based key stable so enrichment updates the
          // ten rows already ingested instead of creating duplicates.
          source_id: await hash(guid + "|" + headline + "|" + (rssIssued || "")),
          hazard_type: pick(capInfo, ["event"]) || pick(node, ["category"]) || "Official disaster alert",
          severity: pick(capInfo, ["severity"]) || "Not specified",
          headline,
          description: capDescription || pick(node, ["description", "summary"]),
          affected_area: areaNames.join(", ") || "See issuing bulletin",
          issued_at: issued,
          expires_at: expires,
          alert_status: status,
          source_url: safeLink,
          raw_payload: { rss: node, cap: capResult.data ?? null },
          ingested_at: new Date().toISOString(),
        };
      }));
      rows.push(...enriched);
    }

    if (rows.length) {
      const { error } = await db.from("official_alerts").upsert(rows, {
        onConflict: "source_agency,source_id",
      });
      if (error) throw error;
    }
    return {
      count: rows.length,
      enriched: rows.filter((row: any) => row.expires_at !== null).length,
      expired: rows.filter((row: any) => row.alert_status === "expired").length,
      unknownExpiry: rows.filter((row: any) => row.alert_status === "unknown").length,
    };
  }

  if (cached?.xml_content && Date.now() - cachedAt < 10 * 60 * 1000) {
    try {
      const alertResult = await persistAlerts(cached.xml_content);
      return json({ source: "NDMA SACHET · Tamil Nadu CAP feed", xml: cached.xml_content, fetchedAt: cached.fetched_at, cached: true, alertsProcessed: alertResult.count, capEnriched: alertResult.enriched, expiredAlerts: alertResult.expired, expiryUnknown: alertResult.unknownExpiry });
    } catch (error) {
      console.error("NDMA alert persistence failed:", error);
      return json({ error: "Feed is cached, but saving official alerts failed. Check Edge Function logs.", details: String(error) }, 500);
    }
  }

  try {
    const headers: Record<string, string> = { "Accept": "application/rss+xml, application/xml, text/xml" };
    if (cached?.etag) headers["If-None-Match"] = cached.etag;
    const upstream = await fetch(FEED_URL, { headers, signal: AbortSignal.timeout(12000) });

    if (upstream.status === 304 && cached?.xml_content) {
      const fetchedAt = new Date().toISOString();
      const { error: touchError } = await db.from("official_feed_snapshots").update({ fetched_at: fetchedAt, http_status: 304 }).eq("source_id", SOURCE_ID);
      if (touchError) throw touchError;
      const alertResult = await persistAlerts(cached.xml_content);
      return json({ source: "NDMA SACHET · Tamil Nadu CAP feed", xml: cached.xml_content, fetchedAt, cached: true, alertsProcessed: alertResult.count, capEnriched: alertResult.enriched, expiredAlerts: alertResult.expired, expiryUnknown: alertResult.unknownExpiry });
    }
    if (!upstream.ok) {
      if (cached?.xml_content) {
        const alertResult = await persistAlerts(cached.xml_content);
        return json({ source: "NDMA SACHET · Tamil Nadu CAP feed", xml: cached.xml_content, fetchedAt: cached.fetched_at, cached: true, stale: true, alertsProcessed: alertResult.count, capEnriched: alertResult.enriched, expiredAlerts: alertResult.expired, expiryUnknown: alertResult.unknownExpiry });
      }
      return json({ error: `NDMA SACHET feed returned HTTP ${upstream.status}.` }, 502);
    }

    const xml = await upstream.text();
    if (!xml || xml.length > 2_000_000) return json({ error: "The official feed was empty or exceeded the allowed size." }, 502);
    if (!(/<(?:rss|feed|rdf:rdf)\b/i.test(xml) || /<html\b|<dd\b/i.test(xml))) {
      return json({ error: "The NDMA response was not a recognised RSS, Atom or official HTML CAP feed view." }, 502);
    }
    if (!extractFeedItems(xml, new XMLParser()).length) {
      return json({ error: "The official Tamil Nadu feed document did not contain recognised CAP XML links or RSS entries." }, 502);
    }
    const fetchedAt = new Date().toISOString();
    const etag = upstream.headers.get("etag");
    const { error: saveError } = await db.from("official_feed_snapshots").upsert({
      source_id: SOURCE_ID,
      source_agency: "NDMA SACHET",
      feed_url: FEED_URL,
      xml_content: xml,
      etag,
      fetched_at: fetchedAt,
      http_status: 200,
    });
    if (saveError) return json({ error: "Feed received, but could not be saved to the FORECASTRA database." }, 503);
    const alertResult = await persistAlerts(xml);
    return json({ source: "NDMA SACHET · Tamil Nadu CAP feed", xml, fetchedAt, cached: false, alertsProcessed: alertResult.count, capEnriched: alertResult.enriched, expiredAlerts: alertResult.expired, expiryUnknown: alertResult.unknownExpiry });
  } catch (error) {
    console.error("NDMA feed refresh failed:", error);
    if (cached?.xml_content) {
      try {
        const alertResult = await persistAlerts(cached.xml_content);
        return json({ source: "NDMA SACHET · Tamil Nadu CAP feed", xml: cached.xml_content, fetchedAt: cached.fetched_at, cached: true, stale: true, alertsProcessed: alertResult.count, capEnriched: alertResult.enriched, expiredAlerts: alertResult.expired, expiryUnknown: alertResult.unknownExpiry });
      } catch (persistError) {
        console.error("NDMA cached alert persistence failed:", persistError);
        return json({ error: "Could not save alerts from the cached NDMA feed.", details: String(persistError) }, 500);
      }
    }
    return json({ error: "Could not retrieve the NDMA SACHET feed.", details: String(error) }, 502);
  }
});