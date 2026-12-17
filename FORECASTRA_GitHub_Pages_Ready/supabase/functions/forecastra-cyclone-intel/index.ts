import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { isAllowedOrigin, withOriginCors } from "../_shared/cors.ts";
import { XMLParser } from "npm:fast-xml-parser@4.5.3";
import { createClient } from "npm:@supabase/supabase-js@2";
const cors = {
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type, x-forecastra-session-token",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Content-Type": "application/json",
  "Cache-Control": "no-store",
};
const json = (data: unknown, status = 200) => new Response(JSON.stringify(data), {status, headers:cors});
async function sha256(value: string): Promise<string> {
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
const parser = new XMLParser({ignoreAttributes:false, attributeNamePrefix:"@", removeNSPrefix:true, isArray:(name)=>["item","entry","info","area"].includes(name), trimValues:true});
const text = (v:any):string => typeof v === "string" || typeof v === "number" ? String(v).trim() : v && typeof v === "object" ? text(v["#text"] ?? v.__cdata ?? v["@href"] ?? "") : "";
const arr = (v:any):any[] => v == null ? [] : Array.isArray(v) ? v : [v];
const dateISO = (v:any):string|null => { const d = Date.parse(text(v)); return Number.isFinite(d) ? new Date(d).toISOString() : null; };
const safeUrl = (v:string, fallback:string) => { try { const u=new URL(v); return u.protocol==="https:"?u.toString():fallback; } catch { return fallback; } };
const cycloneWords = /cyclone|tropical storm|deep depression|depression|low pressure|storm surge|gale|squally|wind warning/i;


function getImdAuthHeaders(): Record<string, string> | null {
  const headerName = (Deno.env.get("IMD_API_AUTH_HEADER") || Deno.env.get("IMD_API_KEY_HEADER") || "").trim();
  const headerValue = Deno.env.get("IMD_API_AUTH_VALUE") || Deno.env.get("IMD_API_KEY") || "";
  if (!headerName || !headerValue || !/^[A-Za-z0-9-]{1,80}$/.test(headerName) || /[\r\n]/.test(headerValue)) {
    return null;
  }
  return { [headerName]: headerValue };
}

async function fetchCapFeed(url:string, agency:string, from:string, to:string) {
  const res=await fetch(url,{headers:{Accept:"application/rss+xml, application/xml, text/xml"},signal:AbortSignal.timeout(18000)});
  if(!res.ok) throw new Error(agency+" feed HTTP "+res.status);
  const xml=await res.text();
  if(!xml || xml.length>2_000_000) throw new Error(agency+" feed was empty or too large");
  const doc=parser.parse(xml);
  const items=doc?.rss?.channel?.item ?? doc?.feed?.entry ?? doc?.RDF?.item ?? [];
  const fromTime=Date.parse(from+"T00:00:00Z"),toTime=Date.parse(to+"T23:59:59Z");
  return arr(items).slice(0,120).map((item:any)=>{
    const title=text(item.title)||"Official weather alert";
    const description=text(item.description)||text(item.summary)||text(item.content);
    const linkObj=arr(item.link)[0];
    const link=text(linkObj) || text(linkObj?.["@href"]);
    const published=dateISO(item.pubDate||item.published||item.updated);
    const capInfo=arr(item.info)[0] || {};
    const event=text(capInfo.event)||title;
    const combined=title+" "+event+" "+description;
    if(!cycloneWords.test(combined)) return null;
    const severity=text(capInfo.severity)||"Not specified";
    const expires=dateISO(capInfo.expires);
    const effective=dateISO(capInfo.effective||capInfo.onset)||published;
    const status=expires && Date.parse(expires)<=Date.now()?"expired":expires?"active":"validity not supplied";
    const area=arr(capInfo.area).map((x:any)=>text(x.areaDesc)).filter(Boolean).join(", ");
    return {id:agency+"-"+(text(item.guid)||text(item.id)||title).slice(0,180),source:agency,title,event,description:description.slice(0,3000),severity,area,issuedAt:effective,expiresAt:expires,status,url:safeUrl(link,agency==="IMD CAP"?"https://mausam.imd.gov.in/":"https://sachet.ndma.gov.in/"),kind:"official_alert",geometry:null};
  }).filter(Boolean).filter((record:any)=>!record.issuedAt||(Date.parse(record.issuedAt)>=fromTime&&Date.parse(record.issuedAt)<=toTime));
}


function parseCsvLine(line:string):string[] {
  const out:string[]=[]; let value=""; let quoted=false;
  for(let i=0;i<line.length;i++){
    const ch=line[i];
    if(ch==='"' && quoted && line[i+1]==='"'){value+='"';i++;}
    else if(ch==='"'){quoted=!quoted;}
    else if(ch==="," && !quoted){out.push(value);value="";}
    else value+=ch;
  }
  out.push(value); return out;
}
async function loadIbtracsNorthIndian(from:string,to:string) {
  const url="https://www.ncei.noaa.gov/data/international-best-track-archive-for-climate-stewardship-ibtracs/v04r01/access/csv/ibtracs.NI.list.v04r01.csv";
  const res=await fetch(url,{headers:{Accept:"text/csv"},signal:AbortSignal.timeout(60000)});
  if(!res.ok) throw new Error("NOAA IBTrACS download HTTP "+res.status);
  const csv=await res.text();
  if(csv.length<1000 || csv.length>80_000_000) throw new Error("NOAA IBTrACS archive response was empty or unexpectedly large");
  const lines=csv.split(/\r?\n/);
  const headerIndex=lines.findIndex(line=>line.startsWith("SID,SEASON,"));
  if(headerIndex<0) throw new Error("NOAA IBTrACS CSV header was not recognised");
  const headers=parseCsvLine(lines[headerIndex]);
  const col=(row:string[],name:string)=>row[headers.indexOf(name)]||"";
  const startYear=Number(from.slice(0,4)),endYear=Number(to.slice(0,4));
  const storms=new Map<string,any>();
  for(let i=headerIndex+2;i<lines.length;i++){
    const line=lines[i]; if(!line) continue;
    const row=parseCsvLine(line);
    const sid=col(row,"SID"); if(!sid) continue;
    const season=Number(col(row,"SEASON"));
    if(!Number.isFinite(season)||season<startYear||season>endYear) continue;
    const iso=col(row,"ISO_TIME"); if(!iso) continue;
    const lat=Number(col(row,"LAT")),lon=Number(col(row,"LON"));
    if(!Number.isFinite(lat)||!Number.isFinite(lon)||Math.abs(lat)>90||Math.abs(lon)>180) continue;
    const name=col(row,"NAME")||"UNNAMED";
    const windRaw=col(row,"WMO_WIND")||col(row,"USA_WIND");
    const pressureRaw=col(row,"WMO_PRES")||col(row,"USA_PRES");
    const wind=windRaw.trim()===""?null:Number(windRaw),pressure=pressureRaw.trim()===""?null:Number(pressureRaw);
    let storm=storms.get(sid);
    if(!storm){storm={sid,season,name,points:[],maxWindKt:null,minPressureHpa:null,start:iso,end:iso};storms.set(sid,storm);}
    storm.points.push({time:iso,lat,lon,windKt:Number.isFinite(wind)?wind:null,pressureHpa:Number.isFinite(pressure)?pressure:null});
    if(iso<storm.start)storm.start=iso;if(iso>storm.end)storm.end=iso;
    if(wind!==null&&Number.isFinite(wind))storm.maxWindKt=storm.maxWindKt===null?wind:Math.max(storm.maxWindKt,wind);
    if(pressure!==null&&Number.isFinite(pressure))storm.minPressureHpa=storm.minPressureHpa===null?pressure:Math.min(storm.minPressureHpa,pressure);
  }
  const fromTime=Date.parse(from+"T00:00:00Z"),toTime=Date.parse(to+"T23:59:59Z");
  return [...storms.values()].filter(s=>s.points.some((p:any)=>{const t=Date.parse(p.time);return t>=fromTime&&t<=toTime;}))
    .map(s=>{
      s.points.sort((a:any,b:any)=>Date.parse(a.time)-Date.parse(b.time));
      const last=s.points[s.points.length-1];
      const label=s.name&&s.name!=="UNNAMED"?s.name:"Unnamed system";
      return {id:"IBTRACS-"+s.sid,source:"NOAA IBTrACS v04r01 · North Indian Ocean",title:label+" ("+s.season+")",event:"Historical tropical cyclone / disturbance",description:"NOAA consolidated best-track record. Track points are historical observations, not a forecast. Record period: "+s.start+" to "+s.end+".",severity:"Historical best track",area:"North Indian Ocean",issuedAt:s.start,expiresAt:s.end,status:"historical",url:"https://www.ncei.noaa.gov/products/international-best-track-archive",kind:"historical_track",geometry:{lat:last.lat,lon:last.lon},track:s.points,maxWindKt:s.maxWindKt,minPressureHpa:s.minPressureHpa,season:s.season};
    });
}


function parseIMDDate(value: any): string | null {
  const raw=text(value);
  const m=raw.match(/^(\d{1,2})[.\/-](\d{1,2})[.\/-](\d{2,4})(?:[\/ ](\d{2})(\d{2}))?$/);
  if(!m) return dateISO(raw);
  let year=Number(m[3]);
  if(year<100) year += year>=70 ? 1900 : 2000;
  const month=Number(m[2]),day=Number(m[1]),hour=Number(m[4]||"0"),minute=Number(m[5]||"0");
  if(month<1||month>12||day<1||day>31||hour<0||hour>23||minute<0||minute>59)return null;
  const candidate=new Date(Date.UTC(year,month-1,day,hour,minute));
  if(candidate.getUTCFullYear()!==year||candidate.getUTCMonth()!==month-1||candidate.getUTCDate()!==day)return null;
  return candidate.toISOString();
}
function imdTrackPoint(point:any, type:"observed"|"forecast") {
  const latValue=point?.lat ?? point?.Latitude,lonValue=point?.lon ?? point?.Longitude;
  if(latValue==null||lonValue==null||text(latValue)===""||text(lonValue)==="")return null;
  const lat=Number(latValue),lon=Number(lonValue);
  if(!Number.isFinite(lat)||!Number.isFinite(lon)||Math.abs(lat)>90||Math.abs(lon)>180)return null;
  return {
    time:parseIMDDate(point?.["Date/Time"] ?? point?.Date ?? point?.date),
    lat,lon,type,
    windKmph:text(point?.["Mean MSW (kmph)"] ?? ""),
    windRangeKmph:text(point?.["MSW range (kmph)"] ?? ""),
    windKt:text(point?.["MSW (kt)"] ?? ""),
    category:text(point?.Category ?? point?.Intensity ?? "")
  };
}
async function fetchImdCycloneTracks(authHeaders: Record<string, string>) {
  const response=await fetch("https://api.imd.gov.in/api/v1/cyclone_track",{
    headers:{Accept:"application/json", ...authHeaders},
    signal:AbortSignal.timeout(18000)
  });
  if(!response.ok)throw new Error("IMD Cyclone Track API HTTP "+response.status);
  const payload=await response.json();
  if(!payload||typeof payload!=="object"||Array.isArray(payload))throw new Error("IMD Cyclone Track API returned an unexpected JSON response.");
  if(payload.status===false||String(payload.status).toLowerCase()==="false")throw new Error("IMD Cyclone Track API reported an unsuccessful response: "+(text(payload.message)||"no message supplied"));
  const data=payload.data ?? payload;
  if(!data||typeof data!=="object"||Array.isArray(data)||(!("observed" in data)&&!("forecast" in data)))throw new Error("IMD Cyclone Track API response did not contain the documented observed/forecast track sections.");
  const observed=arr(data.observed).filter((p:any)=>p&&typeof p==="object");
  const forecast=arr(data.forecast).filter((p:any)=>p&&typeof p==="object");
  const groups=new Map<string,{name:string,observed:any[],forecast:any[]}>();
  let validObserved=0,validForecast=0;
  const add=(raw:any,type:"observed"|"forecast")=>{
    const name=text(raw?.CYCLONE_NAME ?? raw?.Name ?? raw?.name) || "Unnamed system";
    const point=imdTrackPoint(raw,type);
    if(!point)return;
    if(type==="observed")validObserved++;else validForecast++;
    if(!groups.has(name))groups.set(name,{name,observed:[],forecast:[]});
    groups.get(name)![type].push(point);
  };
  observed.forEach((p:any)=>add(p,"observed"));
  forecast.forEach((p:any)=>add(p,"forecast"));
  const records=[...groups.values()].map(group=>{
    group.observed.sort((a,b)=>Date.parse(a.time||"")-Date.parse(b.time||""));
    group.forecast.sort((a,b)=>Date.parse(a.time||"")-Date.parse(b.time||""));
    const last=group.observed[group.observed.length-1] || null;
    const latest=last || group.forecast[0] || null;
    const categories=group.observed.map(p=>p.category).filter(Boolean);
    const winds=group.observed.map(p=>p.windKmph).filter(v=>v!=="").map(Number).filter(Number.isFinite);
    const name=group.name;
    return {
      id:"IMD-TRACK-"+name.toUpperCase().replace(/[^A-Z0-9]+/g,"-"),
      source:"IMD · Official Cyclone Track API",
      title:name,
      event:"Official cyclone track",
      description:"Positions supplied by the India Meteorological Department. Observed positions and forecast positions are kept separate. Forecast positions are not measurements; consult the latest IMD bulletin for current warning information.",
      severity:categories[categories.length-1] || "Track available · intensity not specified",
      area:"North Indian Ocean",
      issuedAt:last?.time || null,
      expiresAt:null,
      status:"official track data · verify latest bulletin",
      url:"https://rsmcnewdelhi.imd.gov.in/",
      kind:"official_track",
      geometry:last?{lat:last.lat,lon:last.lon}:null,
      track:group.observed.map(p=>({time:p.time,lat:p.lat,lon:p.lon,windKmph:p.windKmph,windRangeKmph:p.windRangeKmph,category:p.category})),
      forecastTrack:group.forecast.map(p=>({time:p.time,lat:p.lat,lon:p.lon,windKmph:p.windKmph,windRangeKmph:p.windRangeKmph,category:p.category})),
      latestWindKmph:winds.length?winds[winds.length-1]:null,
      observedPointCount:group.observed.length,
      forecastPointCount:group.forecast.length,
      reportedAt:latest?.time || null
    };
  });
  const reportedObservedRaw=payload.totalCount?.observed,reportedForecastRaw=payload.totalCount?.forecast;
  const reportedObserved=reportedObservedRaw==null?null:Number.isFinite(Number(reportedObservedRaw))?Number(reportedObservedRaw):null;
  const reportedForecast=reportedForecastRaw==null?null:Number.isFinite(Number(reportedForecastRaw))?Number(reportedForecastRaw):null;
  return {records,totalObserved:observed.length,totalForecast:forecast.length,validObserved,validForecast,reportedObserved,reportedForecast};
}


function gdacsFeature(feature:any) {
  const p=feature?.properties||{};
  const name=text(p.name||p.eventname||p.eventName||p.title)||"Tropical cyclone";
  const coords=feature?.geometry?.coordinates;
  const lon=Array.isArray(coords)&&typeof coords[0]==="number"?coords[0]:null;
  const lat=Array.isArray(coords)&&typeof coords[1]==="number"?coords[1]:null;
  const level=text(p.alertlevel||p.alertLevel||p.alert_level||"unknown").toLowerCase();
  const id=text(p.eventid||p.eventId||p.event_id||p.id||name);
  const url=safeUrl(text(p.url||p.link||p.htmlurl||p.htmlUrl),"https://www.gdacs.org/");
  return {id:"GDACS-"+id,source:"GDACS",title:name,event:"Tropical cyclone",description:text(p.description||p.htmldescription||p.htmldescription_en||"" ).slice(0,2500),severity:level,area:text(p.country||p.countryname||p.iso3||""),issuedAt:dateISO(p.fromdate||p.fromDate||p.eventdate||p.toDate),expiresAt:dateISO(p.todate||p.toDate),status:"event record · verify latest bulletin",url,kind:"global_event",geometry:lat!==null&&lon!==null?{lat,lon}:null,track:feature?.geometry?.type==="LineString"?feature.geometry.coordinates:null};
}

Deno.serve((req: Request) => withOriginCors(req, async () => {
  if(req.method==="OPTIONS") return new Response("ok",{headers:cors});
  if(req.method!=="POST") return json({error:"Use POST."},405);
  if(!isAllowedOrigin(req.headers.get("origin"))) return json({error:"Origin is not allowed."},403);
  if (!hasValidPublishableKey(req)) return json({error:"A valid FORECASTRA publishable API key is required."},401);
  let body:any={}; try { const raw=await req.text(); if(raw.length>4000) return json({error:"Request too large."},413); body=JSON.parse(raw||"{}"); } catch { return json({error:"Invalid JSON."},400); }
  const mode=body.mode==="history"?"history":"current";
  const today=new Date().toISOString().slice(0,10);
  const defaultFrom=new Date(Date.now()-30*86400000).toISOString().slice(0,10);
  const from=typeof body.from==="string"?body.from:defaultFrom;
  const to=typeof body.to==="string"?body.to:today;
  const valid=(s:string)=>{
    if(!/^\d{4}-\d{2}-\d{2}$/.test(s))return false;
    const date=new Date(s+"T00:00:00Z");
    return Number.isFinite(date.getTime())&&date.toISOString().slice(0,10)===s;
  };
  if(!valid(from)||!valid(to)||from>to) return json({error:"Choose valid YYYY-MM-DD dates in chronological order."},400);
  const supabaseUrl = Deno.env.get("SUPABASE_URL");
  const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  if (!supabaseUrl || !serviceRoleKey) return json({error:"Server rate-limit configuration is missing."},503);
  const db = createClient(supabaseUrl, serviceRoleKey, {auth:{persistSession:false,autoRefreshToken:false}});
  const clientIp = req.headers.get("cf-connecting-ip") || req.headers.get("x-real-ip") || req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";
  const {data: allowed, error: limitError} = await db.rpc("consume_forecastra_ai_limit",{
    p_ip_hash: await sha256("cyclone-intel:" + clientIp),
    p_limit: mode==="history" ? 3 : 12,
  });
  if (limitError) return json({error:"Could not verify cyclone request limits."},503);
  if (allowed !== true) return json({error:"Cyclone data request limit reached. Try again later."},429);

  if(mode==="history") {
    if(Date.parse(to)-Date.parse(from)>150*366*86400000) return json({error:"Historical archive range is limited to 150 years per request."},400);
    try {
      const records=await loadIbtracsNorthIndian(from,to);
      return json({mode,range:{from,to},fetchedAt:new Date().toISOString(),records,sources:[{name:"NOAA IBTrACS v04r01 · North Indian Ocean",ok:true,error:null}],summary:{total:records.length,historicalTracks:records.length}});
    } catch(error) {
      return json({error:"Historical best-track archive unavailable: "+String(error).slice(0,300),sources:[{name:"NOAA IBTrACS v04r01 · North Indian Ocean",ok:false,error:String(error).slice(0,240)}]},502);
    }
  }
  const gdacsUrl=new URL("https://www.gdacs.org/gdacsapi/api/events/geteventlist/SEARCH");
  gdacsUrl.search=new URLSearchParams({eventlist:"TC",fromdate:from,todate:to,alertlevel:"red;orange;green"}).toString();
  const names=["IMD CAP","NDMA SACHET · Tamil RSS","GDACS","IMD Cyclone Track API"];
  const imdAuthHeaders=getImdAuthHeaders();
  const imdJob=imdAuthHeaders
    ? fetchImdCycloneTracks(imdAuthHeaders)
    : Promise.resolve({records:[],totalObserved:0,totalForecast:0,validObserved:0,validForecast:0,reportedObserved:null,reportedForecast:null});
  const jobs=await Promise.allSettled([
    fetchCapFeed("https://cap-sources.s3.amazonaws.com/in-imd-en/rss.xml","IMD CAP",from,to),
    fetchCapFeed("https://sachet.ndma.gov.in/cap_public_website/rss/rss_tamil.xml","NDMA SACHET · Tamil RSS",from,to),
    fetch(gdacsUrl,{headers:{Accept:"application/geo+json, application/json"},signal:AbortSignal.timeout(18000)}).then(async r=>{if(!r.ok)throw new Error("GDACS HTTP "+r.status);const d=await r.json();return arr(d.features).map(gdacsFeature);}),
    imdJob
  ]);
  const sources=jobs.map((j,i)=>{
    if(i===3&&!imdAuthHeaders) return {
      name:names[i],ok:false,status:"auth_required",recordsReturned:0,
      error:"An IMD-issued API credential is required. Configure IMD_API_AUTH_HEADER and IMD_API_AUTH_VALUE using the exact authentication format supplied by IMD."
    };
    if(j.status==="fulfilled"){
      if(i===3){
        const result=j.value;
        const positions=result.validObserved+result.validForecast;
        const mismatch=(result.reportedObserved!==null&&result.reportedObserved>result.validObserved)||
          (result.reportedForecast!==null&&result.reportedForecast>result.validForecast);
        const count=result.records.length;
        const details=[];
        if(mismatch)details.push("IMD count metadata reports "+(result.reportedObserved??"unknown")+" observed and "+(result.reportedForecast??"unknown")+" forecast points, but FORECASTRA parsed "+result.validObserved+" observed and "+result.validForecast+" forecast positions.");
        if(!positions&&!mismatch)details.push("The API responded successfully but supplied no valid cyclone track positions in this response.");
        return {
          name:names[i],ok:true,status:mismatch?"partial_data":positions?"connected":"connected_empty",
          recordsReturned:count,observedPoints:result.validObserved,forecastPoints:result.validForecast,
          reportedObserved:result.reportedObserved,reportedForecast:result.reportedForecast,
          error:details.length?details.join(" "):null
        };
      }
      const count=Array.isArray(j.value)?j.value.length:0;
      return {
        name:names[i],ok:true,status:count?"connected":"connected_empty",recordsReturned:count,
        error:count?null:"Provider responded and its feed parsed, but no cyclone records matched "+from+" to "+to+". This is not an all-clear."
      };
    }
    const detail=String(j.reason).replace(/^Error:\s*/,"").slice(0,240);
    const authError=i===3&&/\bHTTP (401|403)\b/.test(detail);
    const timedOut=/TimeoutError|timed out|signal timed out/i.test(detail);
    return {
      name:names[i],ok:false,
      status:authError?"auth_error":timedOut?"timeout":"unavailable",
      recordsReturned:0,
      error:authError
        ?"IMD rejected the configured credential (HTTP 401/403). Use the authentication header and credential issued by IMD; do not guess the header format."
        :timedOut
          ?names[i]+" did not respond before the request timeout. Other successful feeds are still included; retry the source later."
          :detail
    };
  });
  const official=jobs.slice(0,2).flatMap(j=>j.status==="fulfilled"?j.value:[]);
  const global=jobs[2].status==="fulfilled"?jobs[2].value:[];
  const imdTracks=jobs[3].status==="fulfilled"?jobs[3].value.records:[];
  const records=[...official,...global,...imdTracks].sort((a,b)=>Date.parse(b.issuedAt||"")-Date.parse(a.issuedAt||""));
  const fetchedAt=new Date().toISOString();
  const summary={total:records.length,official:official.length,global:global.length,imdTracks:imdTracks.length,expired:records.filter(x=>x.status==="expired").length};
  const imdTrackFeed=jobs[3].status==="fulfilled"?{observed:jobs[3].value.validObserved,forecast:jobs[3].value.validForecast,reportedObserved:jobs[3].value.reportedObserved,reportedForecast:jobs[3].value.reportedForecast}:null;
  if(!sources.some(source=>source.ok)){
    return json({mode,range:{from,to},fetchedAt,failed:true,error:"All live cyclone providers failed. Previously cached records will be preserved where available.",records:[],sources,summary,imdTrackFeed});
  }
  return json({mode,range:{from,to},fetchedAt,records,sources,summary,imdTrackFeed});
}));
