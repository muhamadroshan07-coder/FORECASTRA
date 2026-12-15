(function(root,factory){
  const api=factory();
  if(typeof module==='object'&&module.exports)module.exports=api;
  if(root)root.ForecastraKartaView=api;
})(typeof globalThis!=='undefined'?globalThis:this,function(){
  'use strict';
  const CACHE_TTL_MS=5*60*1000;
  const TOTAL_TIMEOUT_MS=15000;
  const PER_REQUEST_TIMEOUT_MS=8000;
  function trimPath(value){
    let path=String(value||'').trim();
    while(path.startsWith('/'))path=path.slice(1);
    return path;
  }
  function normalizeRelativePath(value){
    const path=trimPath(value).split('[[sizeprefix]]').join('wrapped_proc');
    if(!path)return '';
    const parts=path.split('/');
    if(parts.some(part=>!part||part==='.'||part==='..'))return '';
    const encoded=[];
    for(const part of parts){
      let decoded;
      try{decoded=decodeURIComponent(part);}catch{return '';}
      if(!decoded||decoded==='.'||decoded==='..'||decoded.includes('/')||decoded.includes('\\'))return '';
      encoded.push(encodeURIComponent(decoded));
    }
    return encoded.join('/');
  }
  function normalizeStorageBucket(value){
    const raw=String(value||'').trim().toLowerCase();
    const match=raw.match(/^(storage\d+)(?:\.openstreetcam\.org)?$/);
    if(match)return match[1];
    if(/^\d+$/.test(raw))return 'storage'+raw;
    return '';
  }
  function storagePath(storage,filePath){
    const bucket=normalizeStorageBucket(storage);
    if(!bucket)return '';
    let relative=trimPath(filePath).split('[[sizeprefix]]').join('wrapped_proc');
    if(relative.startsWith(bucket+'/'))relative=relative.slice(bucket.length+1);
    const marker=relative.indexOf('files/photo/');
    if(marker>=0)relative=relative.slice(marker);
    else relative='files/photo/'+relative;
    const safe=normalizeRelativePath(bucket+'/'+relative);
    return safe?'https://api.kartaview.org/'+safe:'';
  }
  function canonicalStorageCandidates(bucket,relative,search=''){
    const safe=normalizeRelativePath(bucket+'/'+relative);
    if(!safe)return [];
    const suffix=String(search||'');
    return [
      'https://api.kartaview.org/'+safe+suffix,
      'https://api.openstreetcam.org/'+safe+suffix,
      'https://'+bucket+'.openstreetcam.org/'+safe.slice(bucket.length+1)+suffix
    ];
  }
  function addAbsoluteImageUrl(raw,out){
    let url;
    try{url=new URL(raw);}catch{return;}
    if((url.protocol!=='https:'&&url.protocol!=='http:')||url.username||url.password||url.port)return;
    const host=url.hostname.toLowerCase();
    const path=normalizeRelativePath(url.pathname);
    if(host==='api.kartaview.org'){
      if(!path)return;
      const value='https://api.kartaview.org/'+path+url.search;
      if(!out.includes(value))out.push(value);
      return;
    }
    if(host==='api.openstreetcam.org'){
      if(!path)return;
      for(const value of ['https://api.kartaview.org/'+path+url.search,'https://api.openstreetcam.org/'+path+url.search]){
        if(!out.includes(value))out.push(value);
      }
      return;
    }
    const storageMatch=host.match(/^(storage\d+)\.openstreetcam\.org$/);
    if(storageMatch){
      const bucket=storageMatch[1];
      if(!path)return;
      let relative=path;
      if(relative.startsWith(bucket+'/'))relative=relative.slice(bucket.length+1);
      const marker=relative.indexOf('files/photo/');
      if(marker<0)return;
      relative=relative.slice(marker);
      for(const value of canonicalStorageCandidates(bucket,relative,url.search)){
        if(!out.includes(value))out.push(value);
      }
    }
  }
  function imageCandidates(photo){
    const out=[];
    const item=photo&&typeof photo==='object'?photo:{imageUrl:photo};
    const values=[item.imageUrl,item.fileurlProc,item.fileurl_proc,item.fileurl,item.fileUrl,item.url];
    for(const candidate of values){
      const raw=String(candidate||'').trim();
      if(!raw)continue;
      if(/^https?:\/\//i.test(raw)){
        addAbsoluteImageUrl(raw,out);
        continue;
      }
      const relative=trimPath(raw);
      const bucketPath=relative.match(/^(storage\d+)\/(files\/photo\/.+)$/);
      if(bucketPath){
        for(const value of canonicalStorageCandidates(bucketPath[1],bucketPath[2])){
          if(!out.includes(value))out.push(value);
        }
        continue;
      }
      if(relative.startsWith('files/photo/')&&item.storage){
        const value=storagePath(item.storage,relative);
        if(value&&!out.includes(value))out.push(value);
      }
    }
    if(item.filePath&&item.storage){
      const value=storagePath(item.storage,item.filePath);
      if(value&&!out.includes(value))out.push(value);
    }
    return out;
  }
  function normalizePhotos(payload){
    let rows=payload?.result?.data??payload?.data??payload?.results??payload?.photos??payload?.osv?.photos??payload?.osv?.photo??[];
    if(!Array.isArray(rows))rows=rows?.photos??rows?.items??rows?.photo??rows?.data??(rows&&typeof rows==='object'?[rows]:[]);
    return rows.map(item=>item?.data??item?.photo??item).filter(item=>item&&typeof item==='object').map(item=>{
      const storage=String(item.storage??item.storageName??'').trim();
      const filePath=String(item.filepathProc??item.filepath_proc??item.filepath??'').trim();
      const rawImageUrl=String(item.fileurlProc??item.fileurl_proc??item.fileurl??item.imageUrl??item.image_url??item.url??'').trim();
      const imageUrl=rawImageUrl||(filePath&&storage?storagePath(storage,filePath):'');
      return {
        ...item,photoId:String(item.id??item.photoId??item.photo_id??''),
        lat:Number(item.lat??item.latitude??item.matchLat),
        lon:Number(item.lng??item.lon??item.longitude??item.matchLng),
        sequenceId:String(item.sequenceId??item.sequence_id??item.sequence?.id??''),
        sequenceIndex:Number(item.sequenceIndex??item.sequence_index??-1),
        heading:Number(item.heading??item.direction??0),
        projectionYaw:Number(item.projectionYaw??item.projection_yaw??item.heading??0),
        fieldOfView:Number(item.fieldOfView??item.field_of_view??item.fov),
        projection:String(item.projection??'').toUpperCase(),
        shotDate:String(item.shotDate??item.shot_date??item.dateTaken??item.date_taken??item.captureDate??item.capture_date??''),
        dateAdded:String(item.dateAdded??item.date_added??''),
        storage,filePath,imageUrl
      };
    }).filter(photo=>Number.isFinite(photo.lat)&&Number.isFinite(photo.lon)&&photo.imageUrl)
      .filter(photo=>String(photo.visibility||'').toLowerCase()!=='private'&&String(photo.status||'').toLowerCase()!=='deleted');
  }
  function isFull360(photo){
    const projection=String(photo?.projection||'').toUpperCase();
    const fov=Number(photo?.fieldOfView);
    return projection==='SPHERE'&&Number.isFinite(fov)&&fov>=350;
  }
  function clampRadius(value){
    const numeric=Number(value);
    const selected=Number.isFinite(numeric)?numeric:1500;
    return Math.round(Math.max(500,Math.min(5000,selected)));
  }
  function viewerYaw(photo){
    const projectionYaw=photo?.projectionYaw;
    if(projectionYaw!==undefined&&projectionYaw!==null&&Number.isFinite(Number(projectionYaw)))return Number(projectionYaw);
    const heading=photo?.heading;
    return heading!==undefined&&heading!==null&&Number.isFinite(Number(heading))?Number(heading):0;
  }
  function viewerOptions(photo){return {yaw:viewerYaw(photo)};}
  function isCacheFresh(resultKey,requestKey,resultAt,now=Date.now(),ttlMs=CACHE_TTL_MS){
    const savedAt=Number(resultAt),current=Number(now);
    return Boolean(resultKey&&resultKey===requestKey&&Number.isFinite(savedAt)&&Number.isFinite(current)&&current>=savedAt&&current-savedAt<=ttlMs);
  }
  async function fetchNearbyPhotos({fetchImpl,lat,lon,radiusMeters,zoomLevel=18,timeoutMs=TOTAL_TIMEOUT_MS}={}){
    const fetcher=fetchImpl||(typeof fetch==='function'?fetch:null);
    if(typeof fetcher!=='function')throw new Error('A fetch implementation is required for KartaView.');
    const latitude=Number(lat),longitude=Number(lon);
    if(!Number.isFinite(latitude)||!Number.isFinite(longitude))throw new Error('A valid map location is required for KartaView.');
    const radius=clampRadius(radiusMeters);
    const deadline=Date.now()+Math.max(1000,Number(timeoutMs)||TOTAL_TIMEOUT_MS);
    async function requestJson(url,init,label){
      const remaining=deadline-Date.now();
      if(remaining<=0)throw new Error('KartaView search reached its overall time limit.');
      const requestTimeout=Math.max(1,Math.min(PER_REQUEST_TIMEOUT_MS,remaining));
      const signal=typeof AbortSignal!=='undefined'&&typeof AbortSignal.timeout==='function'?AbortSignal.timeout(requestTimeout):undefined;
      const response=await fetcher(url,{...init,...(signal?{signal}:{})});
      if(!response||response.ok!==true)throw new Error(label+' returned HTTP '+(response?.status??'unknown')+'.');
      const payload=await response.json();
      const apiCode=Number(payload?.status?.apiCode);
      if(apiCode!==600)throw new Error(label+' API status '+(Number.isFinite(apiCode)?apiCode:'missing')+': '+String(payload?.status?.apiMessage||'The provider did not confirm a successful response.'));
      return normalizePhotos(payload);
    }
    const form=new URLSearchParams({lat:String(latitude),lng:String(longitude),radius:String(radius)});
    let v1Error=null;
    try{
      const rows=await requestJson('https://api.kartaview.org/1.0/list/nearby-photos/',{
        method:'POST',mode:'cors',credentials:'omit',
        headers:{'Content-Type':'application/x-www-form-urlencoded;charset=UTF-8','Accept':'application/json'},
        body:form.toString()
      },'KartaView nearby-photo API v1');
      if(rows.length)return {rows,source:'KartaView public nearby-photo API v1'};
    }catch(error){v1Error=error;}
    try{
      const zoom=Math.max(15,Math.min(19,Number(zoomLevel)||18));
      const params=new URLSearchParams({lat:String(latitude),lng:String(longitude),zoomLevel:String(zoom),join:'sequence',orderBy:'id',orderDirection:'desc',radius:String(radius)});
      const rows=await requestJson('https://api.kartaview.org/2.0/photo/?'+params.toString(),{
        method:'GET',mode:'cors',credentials:'omit',headers:{'Accept':'application/json'}
      },'KartaView photo API v2');
      return {rows,source:'KartaView public photo API v2'};
    }catch(v2Error){
      throw new Error([v1Error?.message,v2Error?.message].filter(Boolean).join(' · ')||'KartaView public imagery services are unavailable.');
    }
  }
  return {CACHE_TTL_MS,trimPath,normalizeStorageBucket,storagePath,imageCandidates,normalizePhotos,isFull360,clampRadius,viewerYaw,viewerOptions,isCacheFresh,fetchNearbyPhotos};
});
