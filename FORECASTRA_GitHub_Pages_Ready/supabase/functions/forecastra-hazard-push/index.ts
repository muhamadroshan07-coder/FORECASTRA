import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "npm:@supabase/supabase-js@2.58.0";
import webpush from "npm:web-push@3.6.7";

const ORIGIN = "https://muhamadroshan07-coder.github.io";
const APP_URL = ORIGIN + "/FORECASTRA/";
const cors = {
  "Access-Control-Allow-Origin": ORIGIN,
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type, x-forecastra-cron-token",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Access-Control-Max-Age": "600",
  "Vary": "Origin, Access-Control-Request-Headers",
  "Content-Type": "application/json",
  "Cache-Control": "no-store",
};
const json = (data: unknown, status = 200) => new Response(JSON.stringify(data), { status, headers: cors });
async function sha256(value:string):Promise<string>{
  const digest=await crypto.subtle.digest("SHA-256",new TextEncoder().encode(value));
  return Array.from(new Uint8Array(digest)).map((b)=>b.toString(16).padStart(2,"0")).join("");
}
function getPublishableKeys():string[]{
  const raw=Deno.env.get("SUPABASE_PUBLISHABLE_KEYS");
  if(raw){
    try{
      const parsed=JSON.parse(raw);
      if(Array.isArray(parsed))return parsed.filter((v):v is string=>typeof v==="string"&&v.length>0);
      if(parsed&&typeof parsed==="object")return Object.values(parsed).filter((v):v is string=>typeof v==="string"&&v.length>0);
    }catch{console.error("Could not parse SUPABASE_PUBLISHABLE_KEYS.");}
  }
  return [Deno.env.get("SUPABASE_PUBLISHABLE_KEY")||"",Deno.env.get("SUPABASE_ANON_KEY")||""].filter(Boolean);
}
function hasValidPublishableKey(req:Request):boolean{
  const supplied=req.headers.get("apikey")||"";
  return getPublishableKeys().some((expected)=>{
    if(!supplied||supplied.length!==expected.length)return false;
    let difference=0;
    for(let i=0;i<expected.length;i++)difference|=supplied.charCodeAt(i)^expected.charCodeAt(i);
    return difference===0;
  });
}
async function allowRate(admin:ReturnType<typeof createClient>,key:string,limit:number){
  const {data,error}=await admin.rpc("consume_forecastra_ai_limit",{p_ip_hash:await sha256(key),p_limit:limit});
  if(error)throw new Error("Could not verify push request limits.");
  return data===true;
}
const asArray = (value: any): any[] => value == null ? [] : Array.isArray(value) ? value : [value];
const text = (value: any): string => typeof value === "string" || typeof value === "number" ? String(value).trim() : "";
const validCoord = (lat: number, lon: number) => Number.isFinite(lat) && Number.isFinite(lon) && Math.abs(lat) <= 90 && Math.abs(lon) <= 180;
const rad = (deg: number) => deg * Math.PI / 180;
const distanceKm = (aLat: number, aLon: number, bLat: number, bLon: number) => {
  const dLat = rad(bLat - aLat), dLon = rad(bLon - aLon);
  const h = Math.sin(dLat/2)**2 + Math.cos(rad(aLat))*Math.cos(rad(bLat))*Math.sin(dLon/2)**2;
  return 6371 * 2 * Math.asin(Math.min(1, Math.sqrt(h)));
};
const roundCoord = (value: number) => Math.round(value * 100) / 100;
const safeUrl = (value: string, fallback = APP_URL) => {
  try { const url = new URL(value); return url.protocol === "https:" ? url.toString() : fallback; }
  catch { return fallback; }
};
const allowedHazards = ["cyclone","flood","earthquake","landslide","wildfire","storm","volcano","drought","tsunami","heatwave","other"];
function categoryFromText(value: string): string {
  const s = value.toLowerCase();
  if (/cyclone|tropical storm|depression|storm surge|typhoon|hurricane/.test(s)) return "cyclone";
  if (/flood|inundat|flash flood|river overflow/.test(s)) return "flood";
  if (/earthquake|seismic/.test(s)) return "earthquake";
  if (/landslide|mudslide|rockfall|avalanche/.test(s)) return "landslide";
  if (/wildfire|forest fire|vegetation fire/.test(s)) return "wildfire";
  if (/volcano|volcanic|eruption/.test(s)) return "volcano";
  if (/drought|water scarcity/.test(s)) return "drought";
  if (/tsunami|coastal wave/.test(s)) return "tsunami";
  if (/heatwave|heat wave|extreme heat/.test(s)) return "heatwave";
  if (/thunderstorm|heavy rain|rainfall|gale|high wind|strong wind|storm/.test(s)) return "storm";
  return "other";
}
const normalise = (value: string) => value.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
function textAreaMatches(eventArea: string, locationName: string): boolean {
  const area = normalise(eventArea);
  const tokens = normalise(locationName).split(" ").filter(token => token.length >= 4 && !["india","country","district","state"].includes(token));
  return Boolean(area && tokens.some(token => area.includes(token)));
}
function isAllowedPushEndpoint(endpoint: string): boolean {
  try {
    const host = new URL(endpoint).hostname.toLowerCase();
    return host === "fcm.googleapis.com" ||
      host.endsWith(".push.services.mozilla.com") || host === "push.services.mozilla.com" ||
      host.endsWith(".push.apple.com") ||
      host.endsWith(".notify.windows.com");
  } catch { return false; }
}
async function sha256(value: string): Promise<string> {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(value));
  return Array.from(new Uint8Array(digest), byte => byte.toString(16).padStart(2,"0")).join("");
}
function deviceSubscriptionValid(value: any): boolean {
  return value && typeof value.endpoint === "string" && value.endpoint.length <= 2048 &&
    isAllowedPushEndpoint(value.endpoint) && typeof value.keys?.p256dh === "string" &&
    typeof value.keys?.auth === "string" && value.keys.p256dh.length >= 40 && value.keys.auth.length >= 16;
}
function adminClient() {
  const url = Deno.env.get("SUPABASE_URL");
  const key = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") || Deno.env.get("SUPABASE_SECRET_KEY");
  if (!url || !key) throw new Error("Supabase server credentials are not available in this Edge Function.");
  return createClient(url, key, { auth: { autoRefreshToken: false, persistSession: false } });
}
async function vapidKeys(admin: any) {
  let { data, error } = await admin.rpc("get_forecastra_vapid_secrets");
  if (error) throw new Error("Could not read protected VAPID material from Vault: " + error.message);
  let keys = data || {};
  if (!keys.forecastra_vapid_public_key || !keys.forecastra_vapid_private_key) {
    const generated = webpush.generateVAPIDKeys();
    const saved = await admin.rpc("store_forecastra_vapid_secrets", {
      p_public_key: generated.publicKey,
      p_private_key: generated.privateKey,
      p_subject: APP_URL
    });
    if (saved.error) throw new Error("Could not store VAPID material in Supabase Vault: " + saved.error.message);
    const refreshed = await admin.rpc("get_forecastra_vapid_secrets");
    if (refreshed.error) throw new Error(refreshed.error.message);
    keys = refreshed.data || {};
  }
  if (!keys.forecastra_vapid_public_key || !keys.forecastra_vapid_private_key) throw new Error("VAPID key initialisation did not complete.");
  return {
    publicKey: keys.forecastra_vapid_public_key,
    privateKey: keys.forecastra_vapid_private_key,
    subject: keys.forecastra_vapid_subject || APP_URL
  };
}
function configureWebPush(keys: any) {
  webpush.setVapidDetails(keys.subject, keys.publicKey, keys.privateKey);
}
async function sendOne(subscription: any, payload: any, keys: any) {
  configureWebPush(keys);
  return await webpush.sendNotification(subscription, JSON.stringify(payload), {
    TTL: 900,
    urgency: "high",
    topic: String(payload.eventKey || "forecastra").replace(/[^a-zA-Z0-9_-]/g, "").slice(0,32) || "forecastra"
  });
}
async function registerSubscription(admin: any, body: any) {
  const token = text(body.deviceToken);
  if (token.length < 32 || token.length > 256) throw new Error("A valid device registration token is required.");
  const subscription = body.subscription;
  if (!deviceSubscriptionValid(subscription)) throw new Error("The browser push subscription is invalid or uses an unsupported push endpoint.");
  const location = body.location || {};
  const lat = Number(location.lat), lon = Number(location.lon);
  if (!validCoord(lat, lon)) throw new Error("The selected location coordinates are invalid.");
  const radius = Math.round(Number(body.radiusKm || 100));
  if (!Number.isFinite(radius) || radius < 5 || radius > 500) throw new Error("Alert radius must be between 5 and 500 km.");
  const hazards = Array.isArray(body.hazardTypes) ? body.hazardTypes.filter((item: string) => allowedHazards.includes(item)) : allowedHazards;
  const deviceHash = await sha256(token);
  const row = {
    device_hash: deviceHash,
    endpoint: subscription.endpoint,
    subscription,
    location_name: text(location.name).slice(0,120) || "Selected location",
    latitude: roundCoord(lat),
    longitude: roundCoord(lon),
    radius_km: radius,
    hazard_types: hazards.length ? [...new Set(hazards)] : allowedHazards,
    forecast_watches_enabled: body.forecastWatches !== false,
    enabled: true,
    updated_at: new Date().toISOString(),
    last_seen_at: new Date().toISOString()
  };
  const { data, error } = await admin.from("push_subscriptions").upsert(row, { onConflict: "endpoint" }).select("id,location_name,radius_km").single();
  if (error) throw new Error("Could not save this device subscription: " + error.message);
  return { subscriptionId: data.id, locationName: data.location_name, radiusKm: data.radius_km };
}
async function getDeviceRows(admin: any, token: string) {
  if (token.length < 32 || token.length > 256) throw new Error("A valid device registration token is required.");
  const hash = await sha256(token);
  const { data, error } = await admin.from("push_subscriptions").select("*").eq("device_hash", hash).eq("enabled", true);
  if (error) throw new Error("Could not read device notification settings: " + error.message);
  return data || [];
}
async function unsubscribeDevice(admin: any, token: string) {
  if (token.length < 32 || token.length > 256) throw new Error("A valid device registration token is required.");
  const hash = await sha256(token);
  const { error } = await admin.from("push_subscriptions").delete().eq("device_hash", hash);
  if (error) throw new Error("Could not remove the device subscription: " + error.message);
  return { removed: true };
}
async function areaCandidates(admin: any) {
  const now = new Date().toISOString();
  const { data, error } = await admin.from("official_alerts")
    .select("source_agency,source_id,hazard_type,severity,headline,description,affected_area,issued_at,expires_at,alert_status,source_url,original_message,source_identifier,event_name,urgency,certainty,cap_msg_type,cap_status")
    .eq("alert_status","active").eq("cap_status","Actual").in("cap_msg_type",["Alert","Update"])
    .gt("expires_at",now).order("issued_at",{ascending:false}).limit(250);
  if (error) throw new Error("Official alert inventory query failed: " + error.message);
  return (data || []).map((item: any) => ({
    eventKey: "CAP:" + (item.source_identifier || item.source_id || [item.source_agency,item.issued_at,item.headline].join("|")),
    sourceType: "official_bulletin",
    sourceName: item.source_agency || "Official CAP source",
    hazardType: categoryFromText(item.event_name || item.hazard_type || item.headline || ""),
    severity: item.severity || "Not specified",
    title: item.event_name || item.hazard_type || "Official hazard alert",
    message: item.original_message || item.headline || item.description || "An active source alert was retrieved.",
    area: item.affected_area || "Area not supplied",
    sourceUrl: safeUrl(item.source_url || "", "https://sachet.ndma.gov.in/"),
    issuedAt: item.issued_at || null,
    expiresAt: item.expires_at || null,
    points: [],
    metadata: { urgency: item.urgency, certainty: item.certainty, sourceIdentifier: item.source_identifier }
  }));
}
function coordsFromGeometry(geometry: any): {lat:number,lon:number}[] {
  if (!geometry || !Array.isArray(geometry.coordinates)) return [];
  const out: {lat:number,lon:number}[] = [];
  const walk = (value: any) => {
    if (Array.isArray(value) && value.length >= 2 && typeof value[0] === "number" && typeof value[1] === "number") {
      const lon = value[0], lat = value[1];
      if (validCoord(lat,lon)) out.push({lat,lon});
    } else if (Array.isArray(value)) value.forEach(walk);
  };
  walk(geometry.coordinates);
  return out.slice(0,500);
}
async function gdacsEvents() {
  const from = new Date(Date.now() - 72*60*60*1000).toISOString().slice(0,10);
  const to = new Date().toISOString().slice(0,10);
  const url = new URL("https://www.gdacs.org/gdacsapi/api/events/geteventlist/SEARCH");
  url.search = new URLSearchParams({ eventlist:"TC;FL;EQ;VO;WF;DR", fromdate:from, todate:to, alertlevel:"red;orange;green" }).toString();
  const response = await fetch(url, { headers:{Accept:"application/geo+json, application/json"}, signal:AbortSignal.timeout(18000) });
  if (!response.ok) throw new Error("GDACS request HTTP " + response.status);
  const payload = await response.json();
  return asArray(payload?.features).map((feature: any) => {
    const p = feature?.properties || {};
    const title = text(p.name || p.eventname || p.eventName || p.title) || "Global hazard event";
    const eventType = text(p.eventtype || p.eventType || p.event || "");
    const level = text(p.alertlevel || p.alertLevel || "Not specified");
    const points = coordsFromGeometry(feature?.geometry);
    return {
      eventKey:"GDACS:" + text(p.eventid || p.eventId || p.id || title) + ":" + text(p.fromdate || p.fromDate || p.eventdate || "") + ":" + level,
      sourceType:"global_event",
      sourceName:"GDACS",
      hazardType:categoryFromText(eventType + " " + title),
      severity:level,
      title,
      message:text(p.description || p.htmldescription || p.htmldescription_en || "A global event record was updated.").slice(0,900),
      area:text(p.country || p.countryname || p.iso3 || "Area not supplied"),
      sourceUrl:safeUrl(text(p.url || p.htmlurl || p.link),"https://www.gdacs.org/"),
      issuedAt:text(p.fromdate || p.fromDate || p.eventdate || "") || null,
      expiresAt:text(p.todate || p.toDate || "") || null,
      points,
      metadata:{eventType,alertLevel:level}
    };
  }).filter((event:any)=>event.points.length>0);
}
async function usgsEvents() {
  const response = await fetch("https://earthquake.usgs.gov/earthquakes/feed/v1.0/summary/4.5_day.geojson",{headers:{Accept:"application/geo+json"},signal:AbortSignal.timeout(15000)});
  if (!response.ok) throw new Error("USGS earthquake feed HTTP " + response.status);
  const payload=await response.json();
  return asArray(payload?.features).map((feature:any)=>{
    const p=feature?.properties||{},coordinates=feature?.geometry?.coordinates||[];
    const lon=Number(coordinates[0]),lat=Number(coordinates[1]),mag=Number(p.mag);
    if(!validCoord(lat,lon)||!Number.isFinite(mag)||mag<4.5)return null;
    return {
      eventKey:"USGS:"+text(feature.id||p.code||p.time||p.title),
      sourceType:"global_event",sourceName:"USGS Earthquake Hazards Program",
      hazardType:"earthquake",severity:"Magnitude "+mag.toFixed(1),
      title:text(p.title)||"Earthquake event",
      message:"USGS catalogue event. Magnitude and depth are catalogue values; local effects depend on site conditions.",
      area:text(p.place)||"Location not supplied",
      sourceUrl:safeUrl(text(p.url),"https://earthquake.usgs.gov/"),
      issuedAt:Number.isFinite(Number(p.time))?new Date(Number(p.time)).toISOString():null,
      expiresAt:null,points:[{lat,lon}],metadata:{magnitude:mag,depthKm:Number(coordinates[2])}
    };
  }).filter(Boolean);
}
async function imdCycloneForecasts() {
  const supabaseUrl=Deno.env.get("SUPABASE_URL");
  if(!supabaseUrl)throw new Error("Supabase URL is missing from the Edge Function environment.");
  const response=await fetch(supabaseUrl.replace(/\/$/,"")+"/functions/v1/forecastra-cyclone-intel",{
    method:"POST",
    headers:{"Content-Type":"application/json","Origin":ORIGIN},
    body:JSON.stringify({mode:"current"}),
    signal:AbortSignal.timeout(18000)
  });
  if(!response.ok)throw new Error("IMD cyclone intelligence feed HTTP "+response.status);
  const payload=await response.json();
  const records=asArray(payload?.records);
  return records.map((record:any)=>{
    const points=asArray(record?.forecastTrack).map((point:any)=>({lat:Number(point.lat),lon:Number(point.lon),time:text(point.time)}))
      .filter((point:any)=>validCoord(point.lat,point.lon));
    if(!points.length)return null;
    const trackIssue=points[0]?.time||record.issuedAt||new Date().toISOString();
    return {
      eventKey:"IMD-CYCLONE-FORECAST:"+text(record.id||record.title)+":"+trackIssue,
      sourceType:"cyclone_forecast",sourceName:"India Meteorological Department · cyclone track API",
      hazardType:"cyclone",severity:"Forecast track position",
      title:(text(record.title)||"Tropical system")+" · forecast track",
      message:"The IMD forecast track contains one or more future positions within the selected alert radius. This is track information, not an evacuation instruction. Check the latest official bulletin for current guidance.",
      area:"North Indian Ocean",sourceUrl:safeUrl(text(record.url),"https://rsmcnewdelhi.imd.gov.in/"),
      issuedAt:record.issuedAt||new Date().toISOString(),expiresAt:null,points,
      metadata:{forecastPointCount:points.length,forecastTrack:true}
    };
  }).filter(Boolean);
}
async function openMeteoWatch(subscription: any) {
  const url=new URL("https://api.open-meteo.com/v1/forecast");
  url.search=new URLSearchParams({
    latitude:String(subscription.latitude),longitude:String(subscription.longitude),
    daily:"precipitation_sum,wind_gusts_10m_max,weather_code",
    forecast_days:"2",wind_speed_unit:"kmh",timezone:"auto"
  }).toString();
  const response=await fetch(url,{headers:{Accept:"application/json"},signal:AbortSignal.timeout(12000)});
  if(!response.ok)throw new Error("Open-Meteo forecast request HTTP "+response.status);
  const data=await response.json(),daily=data?.daily||{},dates=asArray(daily.time);
  const events:any[]=[];
  for(let i=0;i<dates.length;i++){
    const rain=Number(daily.precipitation_sum?.[i]),gust=Number(daily.wind_gusts_10m_max?.[i]),code=Number(daily.weather_code?.[i]);
    const date=String(dates[i]||"");
    if(Number.isFinite(rain)&&rain>=64.5){
      events.push({
        eventKey:"OPEN-METEO-RAIN:"+roundCoord(Number(subscription.latitude))+":"+roundCoord(Number(subscription.longitude))+":"+date,
        sourceType:"model_forecast_watch",sourceName:"Open-Meteo forecast model",
        hazardType:"storm",severity:"Heavy-rain model threshold",
        title:"Heavy rainfall forecast watch",
        message:"The model forecasts "+rain.toFixed(1)+" mm of precipitation for "+date+" at "+subscription.location_name+". This is an automated screening threshold, not a flood-depth prediction or official warning.",
        area:subscription.location_name,sourceUrl:"https://open-meteo.com/",
        issuedAt:new Date().toISOString(),expiresAt:new Date(date+"T23:59:59Z").toISOString(),
        points:[{lat:Number(subscription.latitude),lon:Number(subscription.longitude)}],
        metadata:{precipitationMm:rain,forecastDate:date,thresholdMm:64.5,weatherCode:Number.isFinite(code)?code:null}
      });
    }
    if(Number.isFinite(gust)&&gust>=62){
      events.push({
        eventKey:"OPEN-METEO-GUST:"+roundCoord(Number(subscription.latitude))+":"+roundCoord(Number(subscription.longitude))+":"+date,
        sourceType:"model_forecast_watch",sourceName:"Open-Meteo forecast model",
        hazardType:"storm",severity:"High-gust model threshold",
        title:"Strong wind forecast watch",
        message:"The model forecasts maximum gusts of "+gust.toFixed(1)+" km/h for "+date+" at "+subscription.location_name+". This is a model watch, not an official wind warning.",
        area:subscription.location_name,sourceUrl:"https://open-meteo.com/",
        issuedAt:new Date().toISOString(),expiresAt:new Date(date+"T23:59:59Z").toISOString(),
        points:[{lat:Number(subscription.latitude),lon:Number(subscription.longitude)}],
        metadata:{windGustKmh:gust,forecastDate:date,thresholdKmh:62,weatherCode:Number.isFinite(code)?code:null}
      });
    }
  }
  return events;
}
function matchesSubscription(event: any, sub: any): boolean {
  if (!Array.isArray(sub.hazard_types) || !sub.hazard_types.includes(event.hazardType)) return false;
  if (event.sourceType==="model_forecast_watch" && !sub.forecast_watches_enabled) return false;
  const points=Array.isArray(event.points)?event.points:[];
  if(points.length){
    return points.some((point:any)=>validCoord(Number(point.lat),Number(point.lon))&&
      distanceKm(Number(sub.latitude),Number(sub.longitude),Number(point.lat),Number(point.lon))<=Number(sub.radius_km));
  }
  return textAreaMatches(event.area||"",sub.location_name||"");
}
async function insertAndSend(admin: any, event: any, subscriptions: any[], keys: any) {
  const matched=subscriptions.filter((sub:any)=>matchesSubscription(event,sub));
  if(!matched.length)return {matched:0,sent:0,failed:0};
  let eventRow:any=null;
  const {data:inserted,error:eventError}=await admin.from("hazard_push_events").insert({
    event_key:String(event.eventKey).slice(0,300),source_type:event.sourceType,source_name:event.sourceName,
    hazard_type:event.hazardType,severity:event.severity,title:String(event.title).slice(0,180),
    message:String(event.message).slice(0,1200),affected_area:String(event.area||"").slice(0,300),
    source_url:safeUrl(event.sourceUrl||""),latitude:event.points?.[0]?.lat??null,longitude:event.points?.[0]?.lon??null,
    issued_at:event.issuedAt,expires_at:event.expiresAt,metadata:event.metadata||{}
  }).select("id").single();
  if(eventError?.code==="23505"){
    const existing=await admin.from("hazard_push_events").select("id").eq("event_key",String(event.eventKey).slice(0,300)).single();
    eventRow=existing.data;
  }else if(eventError)throw new Error("Could not record hazard event: "+eventError.message);
  else eventRow=inserted;
  if(!eventRow?.id)throw new Error("Hazard event record could not be loaded.");
  let sent=0,failed=0;
  for(const sub of matched){
    const previous=await admin.from("hazard_push_deliveries").select("id,status,attempts")
      .eq("event_id",eventRow.id).eq("subscription_id",sub.id).maybeSingle();
    let delivery:any;
    if(previous.data){
      if(["sent","expired"].includes(previous.data.status)||Number(previous.data.attempts)>=3)continue;
      delivery=previous.data;
      await admin.from("hazard_push_deliveries").update({status:"pending",attempts:Number(delivery.attempts||0)+1,last_error:null}).eq("id",delivery.id);
    }else{
      const created=await admin.from("hazard_push_deliveries").insert({event_id:eventRow.id,subscription_id:sub.id,status:"pending",attempts:1}).select("id").single();
      if(created.error){if(created.error.code==="23505")continue;failed++;continue;}
      delivery=created.data;
    }
    const payload={
      title:"FORECASTRA · "+String(event.title).slice(0,110),
      body:String(event.message).slice(0,260),
      source:event.sourceName,
      severity:event.severity,
      eventKey:event.eventKey,
      tag:String(event.eventKey).replace(/[^a-zA-Z0-9_-]/g,"").slice(-32),
      url:APP_URL+"?page=Notification"
    };
    try{
      await sendOne(sub.subscription,payload,keys);
      await admin.from("hazard_push_deliveries").update({status:"sent",sent_at:new Date().toISOString(),last_error:null}).eq("id",delivery.id);
      sent++;
    }catch(error){
      const status=Number((error as any)?.statusCode||0),expired=status===404||status===410;
      await admin.from("hazard_push_deliveries").update({status:expired?"expired":"failed",last_error:String(error).slice(0,500)}).eq("id",delivery.id);
      if(expired)await admin.from("push_subscriptions").delete().eq("id",sub.id);
      failed++;
    }
  }
  return {matched:matched.length,sent,failed};
}
async function runScan(admin: any) {
  const {data:subscriptions,error}=await admin.from("push_subscriptions").select("*").eq("enabled",true).limit(2000);
  if(error)throw new Error("Could not read push subscriptions: "+error.message);
  const subs=subscriptions||[];
  if(!subs.length)return {subscriptions:0,eventsFound:0,notificationsSent:0,notificationsFailed:0,sources:[]};
  const sources:any[]=[];
  const candidates:any[]=[];
  const gather=async(name:string,loader:()=>Promise<any[]>)=>{
    try{const items=await loader();candidates.push(...items);sources.push({name,ok:true,count:items.length});}
    catch(error){sources.push({name,ok:false,error:String(error).slice(0,240)});}
  };
  await gather("Active official CAP records",()=>areaCandidates(admin));
  await gather("GDACS global hazard events",gdacsEvents);
  await gather("USGS earthquake events",usgsEvents);
  await gather("IMD cyclone forecast track",imdCycloneForecasts);
  const weatherTargets=new Map<string,any>();
  for(const sub of subs.filter((item:any)=>item.forecast_watches_enabled)){
    const key=roundCoord(Number(sub.latitude))+":"+roundCoord(Number(sub.longitude));
    if(!weatherTargets.has(key))weatherTargets.set(key,sub);
  }
  let weatherCount=0,weatherErrors=0;
  for(const sub of [...weatherTargets.values()].slice(0,80)){
    try{candidates.push(...await openMeteoWatch(sub));weatherCount++;}
    catch(error){weatherErrors++;console.warn("Open-Meteo push watch failed:",String(error));}
  }
  sources.push({name:"Open-Meteo local forecast watches",ok:weatherErrors===0,count:weatherCount,failed:weatherErrors});
  const keys=await vapidKeys(admin);
  let sent=0,failed=0,created=0;
  const results:any[]=[];
  for(const event of candidates){
    if(!subs.some((sub:any)=>matchesSubscription(event,sub)))continue;
    const result=await insertAndSend(admin,event,subs,keys);
    if(!result.duplicate)created++;
    sent+=result.sent||0;failed+=result.failed||0;
    results.push({event:event.eventKey,...result});
  }
  return {subscriptions:subs.length,eventsFound:candidates.length,matchedEvents:created,notificationsSent:sent,notificationsFailed:failed,sources,results:results.slice(0,100),checkedAt:new Date().toISOString()};
}
Deno.serve(async(req:Request)=>{
  if(req.method==="OPTIONS"){
      const requestedHeaders=req.headers.get("access-control-request-headers");
      const headers=new Headers(cors);
      if(requestedHeaders)headers.set("Access-Control-Allow-Headers",requestedHeaders);
      return new Response("ok",{headers});
    }
  if(req.method!=="POST")return json({error:"Use POST."},405);
  let body:any={};
  try{const raw=await req.text();if(raw.length>20000)return json({error:"Request too large."},413);body=JSON.parse(raw||"{}");}
  catch{return json({error:"Invalid JSON."},400);}
  const action=text(body.action);
  try{
    const admin=adminClient();
    const clientIp=req.headers.get("cf-connecting-ip")||req.headers.get("x-real-ip")||req.headers.get("x-forwarded-for")?.split(",")[0]?.trim()||"unknown";
    if(action==="scan"){
      const candidate=req.headers.get("x-forecastra-cron-token")||"";
      const verified=await admin.rpc("verify_forecastra_hazard_cron_secret",{candidate});
      if(verified.error||verified.data!==true)return json({error:"Scheduled scanner authentication failed."},401);
      if(!await allowRate(admin,"hazard-push-scan:"+clientIp,12))return json({error:"Scheduled scanner quota reached."},429);
      return json(await runScan(admin));
    }
    if(req.headers.get("origin")!==ORIGIN)return json({error:"Origin is not allowed."},403);
    if(!hasValidPublishableKey(req))return json({error:"A valid FORECASTRA publishable API key is required."},401);
    if(!await allowRate(admin,"hazard-push-public:"+clientIp,20))return json({error:"Push settings request limit reached. Try again later."},429);
    if(action==="test"&&!await allowRate(admin,"hazard-push-test:"+clientIp,3))return json({error:"Test notification limit reached. Try again later."},429);
    if(action==="config"){
      const keys=await vapidKeys(admin);
      return json({publicKey:keys.publicKey,delivery:"web-push",scheduledIntervalMinutes:10});
    }
    if(action==="subscribe"){
      const result=await registerSubscription(admin,body);
      return json({...result,ok:true,message:"This device is registered for opt-in hazard push notifications."});
    }
    if(action==="unsubscribe"){
      const result=await unsubscribeDevice(admin,text(body.deviceToken));
      return json({...result,ok:true});
    }
    if(action==="status"){
      const rows=await getDeviceRows(admin,text(body.deviceToken));
      const row=rows[0];
      return json({subscribed:Boolean(row),locationName:row?.location_name||null,radiusKm:row?.radius_km||null,forecastWatches:row?.forecast_watches_enabled??null});
    }
    if(action==="test"){
      const rows=await getDeviceRows(admin,text(body.deviceToken));
      if(!rows.length)return json({error:"No active push subscription was found for this device."},404);
      const keys=await vapidKeys(admin);
      await sendOne(rows[0].subscription,{title:"FORECASTRA · Test notification",body:"Phone push is connected on this device. New matching hazards can now be delivered in the background.",source:"FORECASTRA setup test",tag:"forecastra-test",eventKey:"test",url:APP_URL+"?page=Notification"},keys);
      return json({ok:true,message:"Test push sent to the browser push service."});
    }
    return json({error:"Unknown action. Use config, subscribe, unsubscribe, status, test or scan."},400);
  }catch(error){
    console.error("forecastra-hazard-push error:",error);
    return json({error:String(error instanceof Error?error.message:error).slice(0,500)},500);
  }
});
