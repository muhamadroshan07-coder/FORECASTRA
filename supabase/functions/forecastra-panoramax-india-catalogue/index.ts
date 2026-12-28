import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { neon } from "npm:@neondatabase/serverless@1.2.2";
import { createRemoteJWKSet, jwtVerify } from "npm:jose@6.1.1";

const ALLOWED_ORIGINS = new Set([
  "https://muhamadroshan07-coder.github.io",
  "http://localhost:8000",
  "http://127.0.0.1:8000",
]);
const HEADERS: Record<string,string> = {
  "Access-Control-Allow-Headers": "apikey, authorization, content-type, x-forecastra-github-oidc",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Access-Control-Max-Age": "86400",
  "Vary": "Origin",
  "Content-Type": "application/json; charset=utf-8",
  "Cache-Control": "no-store",
};
const json = (body: unknown, status=200) => new Response(JSON.stringify(body),{status,headers:HEADERS});

function isAllowedOrigin(origin:string|null){return !origin||ALLOWED_ORIGINS.has(origin);}
function withOriginCors(request:Request,handler:()=>Promise<Response>){
  return handler().then(response=>{
    const headers=new Headers(response.headers);
    const origin=request.headers.get("origin");
    headers.delete("Access-Control-Allow-Origin");
    if(origin&&ALLOWED_ORIGINS.has(origin))headers.set("Access-Control-Allow-Origin",origin);
    const vary=(headers.get("Vary")||"").split(",").map(v=>v.trim()).filter(Boolean);
    if(!vary.some(v=>v.toLowerCase()==="origin"))vary.push("Origin");
    headers.set("Vary",vary.join(", "));
    return new Response(response.body,{status:response.status,statusText:response.statusText,headers});
  });
}
function getPublishableKeys():string[]{
  const raw=Deno.env.get("SUPABASE_PUBLISHABLE_KEYS");
  if(raw){try{const parsed=JSON.parse(raw);if(Array.isArray(parsed))return parsed.filter((v):v is string=>typeof v==="string"&&v.length>0);if(parsed&&typeof parsed==="object")return Object.values(parsed).filter((v):v is string=>typeof v==="string"&&v.length>0);}catch{}}
  return [Deno.env.get("SUPABASE_PUBLISHABLE_KEY")||"",Deno.env.get("SUPABASE_ANON_KEY")||""].filter(Boolean);
}
function safeEqual(a:string,b:string){
  if(!a||a.length!==b.length)return false;
  let difference=0;for(let i=0;i<a.length;i++)difference|=a.charCodeAt(i)^b.charCodeAt(i);
  return difference===0;
}
function hasValidPublishableKey(request:Request){
  const supplied=request.headers.get("apikey")||"";
  return getPublishableKeys().some(expected=>safeEqual(supplied,expected));
}
function numberOrNull(value:unknown):number|null{
  if(value===null||value===undefined||value==="")return null;
  const number=Number(value);return Number.isFinite(number)?number:null;
}
function jsonValue(value:unknown,fallback:unknown){
  if(value===null||value===undefined)return fallback;
  return value;
}
function parseDatabase(){
  const url=Deno.env.get("NEON_DATABASE_URL");
  if(!url)throw new Error("Neon archive connection is not configured.");
  return neon(url);
}
function validIndiaExtent(lat:number,lon:number){
  return lat>=6&&lat<=38&&lon>=68&&lon<=98;
}
const GITHUB_JWKS=createRemoteJWKSet(new URL("https://token.actions.githubusercontent.com/.well-known/jwks"));
async function isTrustedGithubIngest(token:string){
  if(!token)return false;
  try{
    const {payload}=await jwtVerify(token,GITHUB_JWKS,{
      issuer:"https://token.actions.githubusercontent.com",
      audience:"forecastra-panoramax-india"
    });
    const event=String(payload.event_name||"");
    const isUxRedesignWorkflow = payload.ref==="refs/heads/ux-redesign" &&
      payload.workflow_ref==="muhamadroshan07-coder/FORECASTRA/.github/workflows/panoramax-india-sync.yml@refs/heads/ux-redesign" &&
      ["push","workflow_dispatch","schedule"].includes(event);
    const isDefaultBranchWorkflow = payload.ref==="refs/heads/main" &&
      payload.workflow_ref==="muhamadroshan07-coder/FORECASTRA/.github/workflows/panoramax-india-sync.yml@refs/heads/main" &&
      ["push","schedule","workflow_dispatch"].includes(event);
    return payload.repository==="muhamadroshan07-coder/FORECASTRA" &&
      (isUxRedesignWorkflow || isDefaultBranchWorkflow);
  }catch(error){
    console.warn("GitHub Actions OIDC validation failed:",error instanceof Error?error.message:"invalid token");
    return false;
  }
}

Deno.serve((request:Request)=>withOriginCors(request,async()=>{
  const origin=request.headers.get("origin");
  if(request.method==="OPTIONS"){
    if(!isAllowedOrigin(origin))return new Response("Origin is not allowed.",{status:403,headers:HEADERS});
    return new Response(null,{status:204,headers:HEADERS});
  }
  if(request.method!=="POST")return json({error:"Use POST."},405);
  if(!isAllowedOrigin(origin))return json({error:"Origin is not allowed."},403);
  if(!hasValidPublishableKey(request))return json({error:"A valid FORECASTRA publishable key is required."},401);

  let body:Record<string,unknown>;
  try{
    const raw=await request.text();
    if(new TextEncoder().encode(raw).length>900_000)return json({error:"Request body is too large."},413);
    body=raw?JSON.parse(raw):{};
    if(!body||typeof body!=="object"||Array.isArray(body))throw new Error("Expected an object.");
  }catch{return json({error:"Request body must be valid JSON."},400);}

  const action=String(body.action||"search");
  try{
    const sql=parseDatabase();
    if(action==="ingest"){
      const githubToken=request.headers.get("x-forecastra-github-oidc")||"";
      if(!await isTrustedGithubIngest(githubToken))return json({error:"Ingestion is restricted to the authorised FORECASTRA GitHub Actions workflow."},403);
      const batch=Array.isArray(body.batch)?body.batch:[];
      if(batch.length<1||batch.length>100)return json({error:"Ingestion batches must contain 1 to 100 records."},400);
      const clean=batch.map((value,index)=>{
        if(!value||typeof value!=="object"||Array.isArray(value))throw new Error("Invalid record at index "+index+".");
        const row=value as Record<string,unknown>;
        const pictureId=String(row.picture_id||"").trim();
        const lat=numberOrNull(row.latitude),lon=numberOrNull(row.longitude);
        if(!pictureId||pictureId.length>180||lat===null||lon===null||!validIndiaExtent(lat,lon))throw new Error("Invalid Panoramax picture ID or India coordinates at index "+index+".");
        const fov=numberOrNull(row.field_of_view_deg);
        if(fov!==null&&(fov<0||fov>360))throw new Error("Invalid field of view at index "+index+".");
        const asObject=(v:unknown,fallback:unknown)=>jsonValue(v,fallback);
        return {
          picture_id:pictureId,
          collection_id:row.collection_id?String(row.collection_id):null,
          latitude:lat,longitude:lon,
          captured_at:row.captured_at?String(row.captured_at):null,
          uploaded_at:row.uploaded_at?String(row.uploaded_at):null,
          updated_at:row.updated_at?String(row.updated_at):null,
          license:row.license?String(row.license).slice(0,120):null,
          field_of_view_deg:fov,
          horizontal_pixel_density:numberOrNull(row.horizontal_pixel_density),
          horizontal_accuracy_m:numberOrNull(row.horizontal_accuracy_m),
          heading_deg:numberOrNull(row.heading_deg),
          camera_manufacturer:row.camera_manufacturer?String(row.camera_manufacturer).slice(0,160):null,
          camera_model:row.camera_model?String(row.camera_model).slice(0,160):null,
          focal_length_mm:numberOrNull(row.focal_length_mm),
          original_file_bytes:numberOrNull(row.original_file_bytes),
          original_file_name:row.original_file_name?String(row.original_file_name).slice(0,512):null,
          assets:asObject(row.assets,{}),
          providers:asObject(row.providers,[]),
          instance:asObject(row.instance,{}),
          stac_links:asObject(row.stac_links,[]),
        };
      });
      const payload=JSON.stringify(clean);
      const saved=await sql`
        WITH incoming AS (
          SELECT * FROM jsonb_to_recordset(${payload}::jsonb) AS r(
            picture_id text, collection_id text,
            latitude double precision, longitude double precision,
            captured_at timestamptz, uploaded_at timestamptz, updated_at timestamptz,
            license text, field_of_view_deg double precision,
            horizontal_pixel_density integer, horizontal_accuracy_m double precision,
            heading_deg double precision, camera_manufacturer text, camera_model text,
            focal_length_mm double precision, original_file_bytes bigint, original_file_name text,
            assets jsonb, providers jsonb, instance jsonb, stac_links jsonb
          )
        )
        INSERT INTO forecastra_archive.panoramax_india_captures (
          picture_id,collection_id,latitude,longitude,geom,captured_at,uploaded_at,updated_at,
          license,field_of_view_deg,is_full_sphere,horizontal_pixel_density,horizontal_accuracy_m,
          heading_deg,camera_manufacturer,camera_model,focal_length_mm,original_file_bytes,
          original_file_name,assets,providers,instance,stac_links,indexed_at
        )
        SELECT picture_id,collection_id,latitude,longitude,
          ST_SetSRID(ST_MakePoint(longitude,latitude),4326)::geography,
          captured_at,uploaded_at,updated_at,license,field_of_view_deg,
          COALESCE(field_of_view_deg>=359.5,false),horizontal_pixel_density,horizontal_accuracy_m,
          heading_deg,camera_manufacturer,camera_model,focal_length_mm,original_file_bytes,
          original_file_name,COALESCE(assets,'{}'::jsonb),COALESCE(providers,'[]'::jsonb),
          COALESCE(instance,'{}'::jsonb),COALESCE(stac_links,'[]'::jsonb),now()
        FROM incoming
        ON CONFLICT(picture_id) DO UPDATE SET
          collection_id=EXCLUDED.collection_id,
          latitude=EXCLUDED.latitude,longitude=EXCLUDED.longitude,geom=EXCLUDED.geom,
          captured_at=EXCLUDED.captured_at,uploaded_at=EXCLUDED.uploaded_at,updated_at=EXCLUDED.updated_at,
          license=EXCLUDED.license,field_of_view_deg=EXCLUDED.field_of_view_deg,
          is_full_sphere=EXCLUDED.is_full_sphere,
          horizontal_pixel_density=EXCLUDED.horizontal_pixel_density,
          horizontal_accuracy_m=EXCLUDED.horizontal_accuracy_m,heading_deg=EXCLUDED.heading_deg,
          camera_manufacturer=EXCLUDED.camera_manufacturer,camera_model=EXCLUDED.camera_model,
          focal_length_mm=EXCLUDED.focal_length_mm,original_file_bytes=EXCLUDED.original_file_bytes,
          original_file_name=EXCLUDED.original_file_name,assets=EXCLUDED.assets,
          providers=EXCLUDED.providers,instance=EXCLUDED.instance,stac_links=EXCLUDED.stac_links,
          indexed_at=now()
        RETURNING picture_id
      `;
      return json({ok:true,upserted:saved.length,batchSize:clean.length});
    }

    if(action==="stats"){
      const rows=await sql`
        SELECT COUNT(*)::int AS total_records,
          COUNT(*) FILTER(WHERE is_full_sphere)::int AS full_sphere_records,
          COUNT(DISTINCT license)::int AS licence_types,
          MAX(indexed_at) AS last_indexed_at
        FROM forecastra_archive.panoramax_india_captures
      `;
      return json({ok:true,source:"Panoramax official federated GeoParquet export",...rows[0]});
    }

    if(action==="search"){
      const lat=numberOrNull(body.lat),lon=numberOrNull(body.lon);
      const radiusM=body.radius_m===undefined?5000:numberOrNull(body.radius_m);
      const limit=body.limit===undefined?100:numberOrNull(body.limit);
      if(lat===null||lon===null||!validIndiaExtent(lat,lon))return json({error:"Select a location inside India."},400);
      if(radiusM===null||!Number.isInteger(radiusM)||radiusM<100||radiusM>500000)return json({error:"Search radius must be 100 to 500,000 metres."},400);
      if(limit===null||!Number.isInteger(limit)||limit<1||limit>200)return json({error:"Result limit must be 1 to 200."},400);
      const captures=await sql`
        SELECT picture_id AS id,latitude AS lat,longitude AS lon,captured_at,license,
          field_of_view_deg,is_full_sphere,assets,providers,instance,
          ROUND(ST_Distance(geom,ST_SetSRID(ST_MakePoint(${lon},${lat}),4326)::geography)::numeric,1)::float8 AS distance_m
        FROM forecastra_archive.panoramax_india_captures
        WHERE is_full_sphere=true
          AND latitude BETWEEN 6 AND 38
          AND longitude BETWEEN 68 AND 98
          AND ST_DWithin(geom,ST_SetSRID(ST_MakePoint(${lon},${lat}),4326)::geography,${radiusM})
        ORDER BY ST_Distance(geom,ST_SetSRID(ST_MakePoint(${lon},${lat}),4326)::geography)
        LIMIT ${limit}
      `;
      return json({ok:true,source:"FORECASTRA Neon Panoramax India metadata index",checkedAt:new Date().toISOString(),search:{lat,lon,radiusM,returned:captures.length},captures});
    }
    return json({error:"Unknown action. Use search, stats or ingest."},400);
  }catch(error){
    console.error("forecastra-panoramax-india-catalogue:",error instanceof Error?error.message:"Unknown error");
    return json({error:"The Panoramax India catalogue request could not be completed."},502);
  }
}));
