/* FORECASTRA · human-scale water-depth visual
 * Screen-space reference overlay. It is not camera-calibrated or a street measurement.
 */
(() => {
  'use strict';
  const STAGE_ID='waterloggingNative360Stage';
  const OVERLAY_ID='waterloggingNative360WaterOverlay';
  const HUMAN_ID='forecastraHumanDepthModel';
  const SVG=()=>`<svg viewBox="0 0 180 520" role="img" aria-label="Illustrative three-dimensional human height reference with modelled waterline">
    <defs>
      <linearGradient id="fh-body" x1="0" x2="1" y1="0" y2="0"><stop offset="0" stop-color="#164d73"/><stop offset=".24" stop-color="#65c9f3"/><stop offset=".52" stop-color="#d8f7ff"/><stop offset=".78" stop-color="#4aa9dc"/><stop offset="1" stop-color="#103653"/></linearGradient>
      <linearGradient id="fh-water" x1="0" x2="0" y1="0" y2="1"><stop stop-color="#8cf3ff" stop-opacity=".75"/><stop offset="1" stop-color="#087dbb" stop-opacity=".46"/></linearGradient>
      <filter id="fh-glow" x="-60%" y="-30%" width="220%" height="160%"><feGaussianBlur stdDeviation="5" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter>
      <clipPath id="fh-person-clip"><path d="M90 30c-17 0-27 13-27 29 0 12 6 21 14 26l-7 20-25 17-12 94 19 8 13-64 5 57-13 153-2 55h27l8-143 8 143h27l-2-55-13-153 5-57 13 64 19-8-12-94-25-17-7-20c8-5 14-14 14-26 0-16-10-29-27-29Z"/></clipPath>
    </defs>
    <ellipse cx="90" cy="493" rx="58" ry="12" fill="#061827" opacity=".72"/>
    <path d="M90 30c-17 0-27 13-27 29 0 12 6 21 14 26l-7 20-25 17-12 94 19 8 13-64 5 57-13 153-2 55h27l8-143 8 143h27l-2-55-13-153 5-57 13 64 19-8-12-94-25-17-7-20c8-5 14-14 14-26 0-16-10-29-27-29Z" fill="url(#fh-body)" stroke="#c9f5ff" stroke-width="3" filter="url(#fh-glow)"/>
    <path d="M76 89Q90 98 104 89M67 124Q90 137 113 124M79 117L74 260M101 117L106 260M78 273L69 448M102 273L111 448" fill="none" stroke="#e4fbff" stroke-opacity=".45" stroke-width="3"/>
    <g clip-path="url(#fh-person-clip)">
      <rect class="fh-water-fill" x="0" y="490" width="180" height="0" fill="url(#fh-water)"/>
      <path class="fh-water-line" d="M0 490 Q22 484 45 490T90 490T135 490T180 490" fill="none" stroke="#a9f8ff" stroke-width="4" filter="url(#fh-glow)"/>
    </g>
    <path d="M20 491 Q44 484 68 491T116 491T164 491" fill="none" stroke="#9befff" stroke-opacity=".75" stroke-width="2"/>
    <path d="M80 51q10-9 20 0" fill="none" stroke="#e9fbff" stroke-width="3" stroke-linecap="round"/>
  </svg>`;
  function init(){
    const stage=document.getElementById(STAGE_ID), overlay=document.getElementById(OVERLAY_ID);
    if(!stage||!overlay||document.getElementById(HUMAN_ID))return;
    const figure=document.createElement('div');
    figure.id=HUMAN_ID;
    figure.className='forecastra-human-depth-model';
    figure.innerHTML=SVG()+`<div class="forecastra-human-depth-caption"><strong>HUMAN-SCALE VIEW</strong><span>Illustrative reference · not a measured person</span></div>`;
    overlay.appendChild(figure);
    const depthNode=document.querySelector('#waterloggingNative360WaterBadge [data-native-water-depth]');
    const fill=figure.querySelector('.fh-water-fill'), line=figure.querySelector('.fh-water-line');
    const update=()=>{
      const badgeText=depthNode?.textContent||'';
      const cmMatch=badgeText.match(/([0-9]+(?:\\.[0-9]+)?)\\s*cm/i);
      const mmMatch=badgeText.match(/([0-9]+(?:\\.[0-9]+)?)\\s*mm/i);
      const cm=cmMatch?Number(cmMatch[1]):(mmMatch?Number(mmMatch[1])/10:NaN);
      const guideFill=document.getElementById('waterloggingHumanDepthFill');
      const fallback=guideFill?parseFloat(guideFill.style.height):NaN;
      const pct=Math.max(0,Math.min(100,Number.isFinite(cm)?cm/170*100:(Number.isFinite(fallback)?fallback:0)));
      const y=490-(pct/100)*430;
      if(fill){fill.setAttribute('y',String(y));fill.setAttribute('height',String(490-y));}
      if(line)line.setAttribute('d',`M0 ${y} Q22 ${y-6} 45 ${y} T90 ${y} T135 ${y} T180 ${y}`);
      figure.style.setProperty('--fh-water-percent',pct+'%');
      figure.dataset.depthCm=Number.isFinite(cm)?cm.toFixed(1):'unavailable';
    };
    const observer=new MutationObserver(update);
    if(depthNode)observer.observe(depthNode,{childList:true,subtree:true,characterData:true});
    const guideFill=document.getElementById('waterloggingHumanDepthFill');
    if(guideFill)new MutationObserver(update).observe(guideFill,{attributes:true,attributeFilter:['style']});
    update();
  }
  const boot=()=>{init();};
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',boot,{once:true});else boot();
  const pageObserver=new MutationObserver(()=>{if(!document.getElementById(HUMAN_ID))init();});
  pageObserver.observe(document.getElementById('pageView')||document.body,{childList:true,subtree:true});
})();