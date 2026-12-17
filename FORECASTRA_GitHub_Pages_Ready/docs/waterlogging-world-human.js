/* FORECASTRA · MapillaryJS geo-anchored 3D human + water plane.
 * Anchors a metric 1.70 m model to a ground point selected in the native MapillaryJS scene.
 * Mapillary custom renderers use the same camera matrices as the street imagery.
 */
(() => {
  'use strict';
  const W=window;
  const state={viewer:null,renderer:null,armed:false,observer:null,depthM:0,anchor:null};
  const $=id=>document.getElementById(id);
  const say=message=>{const n=$('waterloggingNative360Status');if(n)n.textContent=message;};
  const ecef=(lat,lon,alt)=>{
    const a=6378137,e2=6.69437999014e-3,p=lat*Math.PI/180,l=lon*Math.PI/180;
    const N=a/Math.sqrt(1-e2*Math.sin(p)**2);
    return [(N+alt)*Math.cos(p)*Math.cos(l),(N+alt)*Math.cos(p)*Math.sin(l),(N*(1-e2)+alt)*Math.sin(p)];
  };
  const enu=(point,ref)=>{
    const p=ecef(point.lat,point.lng,point.alt),o=ecef(ref.lat,ref.lng,ref.alt);
    const dx=p[0]-o[0],dy=p[1]-o[1],dz=p[2]-o[2],lat=ref.lat*Math.PI/180,lon=ref.lng*Math.PI/180;
    return [-Math.sin(lon)*dx+Math.cos(lon)*dy,
      -Math.sin(lat)*Math.cos(lon)*dx-Math.sin(lat)*Math.sin(lon)*dy+Math.cos(lat)*dz,
      Math.cos(lat)*Math.cos(lon)*dx+Math.cos(lat)*Math.sin(lon)*dy+Math.sin(lat)*dz];
  };
  const sphere=(mesh,cx,cy,cz,sx,sy,sz,color)=>{
    const rings=14,segments=20;
    for(let r=0;r<rings;r++){
      const p0=-Math.PI/2+r*Math.PI/rings,p1=-Math.PI/2+(r+1)*Math.PI/rings;
      for(let s=0;s<segments;s++){
        const t0=s*2*Math.PI/segments,t1=(s+1)*2*Math.PI/segments;
        const v=(p,t)=>[cx+sx*Math.cos(p)*Math.cos(t),cy+sy*Math.cos(p)*Math.sin(t),cz+sz*Math.sin(p)];
        const a=v(p0,t0),b=v(p0,t1),c=v(p1,t1),d=v(p1,t0);
        [a,b,c,a,c,d].forEach(q=>{mesh.p.push(...q);mesh.c.push(...color);});
      }
    }
  };
  const buildPerson=()=>{
    const m={p:[],c:[]};
    const blue=[.19,.68,.91],light=[.67,.91,1],deep=[.08,.32,.53];
    sphere(m,0,0,1.585,.112,.112,.112,light); // head
    sphere(m,0,0,1.20,.205,.125,.32,blue); // torso
    sphere(m,0,0,.865,.19,.12,.14,deep); // pelvis
    sphere(m,-.105,0,.47,.078,.088,.46,blue); // left leg
    sphere(m,.105,0,.47,.078,.088,.46,blue); // right leg
    sphere(m,-.255,0,1.23,.075,.078,.285,light); // left arm
    sphere(m,.255,0,1.23,.075,.078,.285,light); // right arm
    sphere(m,-.105,-.025,.055,.09,.16,.055,deep); // left foot
    sphere(m,.105,-.025,.055,.09,.16,.055,deep); // right foot
    return m;
  };
  const buildWater=()=>{
    const p=[],c=[],size=2.5,colour=[.08,.72,.88];
    const v=[[-size,-size,0],[size,-size,0],[size,size,0],[-size,size,0]];
    [v[0],v[1],v[2],v[0],v[2],v[3]].forEach(q=>{p.push(...q);c.push(...colour);});
    return {p,c};
  };
  const shader=(gl,type,source)=>{
    const s=gl.createShader(type);gl.shaderSource(s,source);gl.compileShader(s);
    if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw new Error(gl.getShaderInfoLog(s)||'3D overlay shader failed');
    return s;
  };
  const createProgram=gl=>{
    const vs=shader(gl,gl.VERTEX_SHADER,'attribute vec3 aPosition;attribute vec3 aColor;uniform mat4 uModel;uniform mat4 uView;uniform mat4 uProjection;varying vec3 vColor;void main(){gl_Position=uProjection*uView*uModel*vec4(aPosition,1.0);vColor=aColor;}');
    const fs=shader(gl,gl.FRAGMENT_SHADER,'precision mediump float;uniform float uAlpha;varying vec3 vColor;void main(){gl_FragColor=vec4(vColor,uAlpha);}');
    const p=gl.createProgram();gl.attachShader(p,vs);gl.attachShader(p,fs);gl.linkProgram(p);
    if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw new Error(gl.getProgramInfoLog(p)||'3D overlay program failed');
    return {program:p,position:gl.getAttribLocation(p,'aPosition'),color:gl.getAttribLocation(p,'aColor'),model:gl.getUniformLocation(p,'uModel'),view:gl.getUniformLocation(p,'uView'),projection:gl.getUniformLocation(p,'uProjection'),alpha:gl.getUniformLocation(p,'uAlpha')};
  };
  const upload=(gl,values)=>{
    const b=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(values),gl.STATIC_DRAW);return b;
  };
  const matrix=(anchor,reference,heading,upOffset=0)=>{
    const [east,north,up]=enu(anchor,reference),a=heading*Math.PI/180,c=Math.cos(a),s=Math.sin(a);
    return new Float32Array([c,s,0,0,-s,c,0,0,0,0,1,0,east,north,up+upOffset,1]);
  };
  class HumanRenderer{
    constructor(anchor,reference){
      this.id='forecastra-human-depth-world-v1';this.renderPass=0;
      this.anchor=anchor;this.reference=reference;this.person=buildPerson();this.water=buildWater();this.heading=0;this.depthM=0;
    }
    onAdd(viewer,reference,gl){
      this.gl=gl;this.info=createProgram(gl);
      this.personPosition=upload(gl,this.person.p);this.personColor=upload(gl,this.person.c);
      this.waterPosition=upload(gl,this.water.p);this.waterColor=upload(gl,this.water.c);
      this.personCount=this.person.p.length/3;this.waterCount=this.water.p.length/3;
      this.updateMatrix(reference);
    }
    updateMatrix(reference){
      this.reference=reference;
      this.model=matrix(this.anchor,reference,this.heading,0);
      this.waterModel=matrix(this.anchor,reference,this.heading,this.depthM);
    }
    onReference(viewer,reference){this.updateMatrix(reference);}
    onRemove(viewer,gl){
      [this.personPosition,this.personColor,this.waterPosition,this.waterColor].forEach(b=>{if(b)gl.deleteBuffer(b);});
      if(this.info?.program)gl.deleteProgram(this.info.program);
    }
    render(gl,viewMatrix,projectionMatrix){
      if(!this.model||!this.info)return;
      const i=this.info;gl.useProgram(i.program);
      gl.enable(gl.DEPTH_TEST);gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);
      gl.bindBuffer(gl.ARRAY_BUFFER,this.personPosition);gl.enableVertexAttribArray(i.position);gl.vertexAttribPointer(i.position,3,gl.FLOAT,false,0,0);
      gl.bindBuffer(gl.ARRAY_BUFFER,this.personColor);gl.enableVertexAttribArray(i.color);gl.vertexAttribPointer(i.color,3,gl.FLOAT,false,0,0);
      gl.uniformMatrix4fv(i.model,false,this.model);gl.uniformMatrix4fv(i.view,false,viewMatrix);gl.uniformMatrix4fv(i.projection,false,projectionMatrix);
      gl.uniform1f(i.alpha,1);gl.drawArrays(gl.TRIANGLES,0,this.personCount);
      if(this.depthM>.015){
        gl.bindBuffer(gl.ARRAY_BUFFER,this.waterPosition);gl.enableVertexAttribArray(i.position);gl.vertexAttribPointer(i.position,3,gl.FLOAT,false,0,0);
        gl.bindBuffer(gl.ARRAY_BUFFER,this.waterColor);gl.enableVertexAttribArray(i.color);gl.vertexAttribPointer(i.color,3,gl.FLOAT,false,0,0);
        gl.uniformMatrix4fv(i.model,false,this.waterModel);gl.uniform1f(i.alpha,.32);gl.depthMask(false);
        gl.drawArrays(gl.TRIANGLES,0,this.waterCount);gl.depthMask(true);
      }
      gl.disable(gl.BLEND);
    }
    setDepth(m){this.depthM=Math.max(0,Math.min(1.7,m));this.waterModel=matrix(this.anchor,this.reference,this.heading,this.depthM);}
  }
  async function attach(viewer){
    if(!viewer||state.viewer===viewer)return;
    state.viewer=viewer;
    const placeButton=$('waterloggingNative360HumanPlace');if(placeButton)placeButton.hidden=false;
    try{
      const ref=await viewer.getReference();
      if(!ref||!Number.isFinite(Number(ref.lat))||!Number.isFinite(Number(ref.lng)))throw new Error('Street imagery reference position is unavailable.');
      const anchor={lat:Number(ref.lat),lng:Number(ref.lng),alt:Number(ref.alt||0)-1.6};
      state.renderer=new HumanRenderer(anchor,ref);
      viewer.addCustomRenderer(state.renderer);
      viewer.on('click',async event=>{
        if(!state.armed||!event?.lngLat)return;
        state.armed=false;
        const nextRef=await viewer.getReference();
        const ground={lat:Number(event.lngLat.lat),lng:Number(event.lngLat.lng),alt:Number(nextRef.alt||0)-1.6};
        state.renderer.anchor=ground;
        state.renderer.updateMatrix(nextRef);
        const button=$('waterloggingNative360HumanPlace');
        if(button){button.classList.remove('active');button.textContent='Move 3D human';}
        $('waterloggingNative360Stage')?.classList.add('world-human-active');
        say('3D human anchored to the selected ground coordinate in the Mapillary scene. Camera movement now uses the same 3D world projection.');
      });
      viewer.on('reference',event=>{if(state.renderer&&event?.reference)state.renderer.updateMatrix(event.reference);});
      viewer.on('moveend',()=>{if(state.renderer)state.renderer.updateMatrix(state.renderer.reference);});
      say('3D world renderer ready. Select “Place 3D human”, then click the road surface in the panorama.');
    }catch(error){say('3D world anchoring unavailable: '+(error?.message||error));}
  }
  function arm(viewer){
    if(!viewer||viewer!==state.viewer||!state.renderer){say('Wait for the Mapillary 360° image to finish loading before placing the 3D human.');return false;}
    state.armed=!state.armed;
    const button=$('waterloggingNative360HumanPlace');
    if(button){button.classList.toggle('active',state.armed);button.textContent=state.armed?'Click road to place human…':(state.renderer.anchor?'Move 3D human':'Place 3D human');}
    $('waterloggingNative360Stage')?.classList.toggle('world-human-placing',state.armed);
    say(state.armed?'Placement mode: click the road surface where the person should stand. The ground point comes from MapillaryJS scene projection.':'3D human placement cancelled.');
    return true;
  }
  function updateDepth(){
    const node=$('waterloggingNative360WaterBadge [data-native-water-depth]');
    const text=node?.textContent||'';
    const match=text.match(/([0-9]+(?:\.[0-9]+)?)\s*cm/i);
    const cm=match?Number(match[1]):0;
    state.depthM=Math.max(0,Math.min(1.7,cm/100));
    if(state.renderer)state.renderer.setDepth(state.depthM);
  }
  function boot(){
    const place=$('waterloggingNative360HumanPlace');
    if(place&&!place.dataset.worldBound){
      place.dataset.worldBound='true';
      place.addEventListener('click',()=>arm(state.viewer));
    }
    const badge=$('waterloggingNative360WaterBadge');
    if(badge&&!state.observer){state.observer=new MutationObserver(updateDepth);state.observer.observe(badge,{childList:true,subtree:true,characterData:true});}
    updateDepth();
  }
  W.FORECASTRA_WORLD_HUMAN={attach,arm,updateDepth};
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',boot,{once:true});else boot();
  const watcher=new MutationObserver(boot);watcher.observe(document.body,{childList:true,subtree:true});
})();