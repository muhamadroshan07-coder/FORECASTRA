(function(root,factory){
  const api=factory();
  if(typeof module==='object'&&module.exports)module.exports=api;
  if(root)root.ForecastraWaterDepth=api;
})(typeof globalThis!=='undefined'?globalThis:this,function(){
  'use strict';
  const MIN_DEPTH_METRES=0.1;
  const MAX_DEPTH_METRES=2.5;
  const LEVELS=Object.freeze([
    Object.freeze({key:'ankle',label:'Ankle',min:0.1,max:0.2,reference:'Ankle-level reference'}),
    Object.freeze({key:'shin',label:'Shin',min:0.3,max:0.4,reference:'Shin-level reference'}),
    Object.freeze({key:'knee',label:'Knee',min:0.5,max:0.7,reference:'Knee-level reference'}),
    Object.freeze({key:'thigh',label:'Thigh',min:0.8,max:1.0,reference:'Thigh-level reference'}),
    Object.freeze({key:'waist',label:'Waist',min:1.1,max:1.3,reference:'Waist-level reference'}),
    Object.freeze({key:'chest',label:'Chest',min:1.4,max:1.6,reference:'Chest-level reference'}),
    Object.freeze({key:'very-deep',label:'Very deep',min:1.7,max:2.5,reference:'Above-chest / very-deep reference'})
  ]);
  function clampDepth(value){
    const number=Number(value);
    if(!Number.isFinite(number))return 1.5;
    return Math.max(MIN_DEPTH_METRES,Math.min(MAX_DEPTH_METRES,Math.round(number*10)/10));
  }
  function depthBand(value){
    const depth=clampDepth(value);
    const level=LEVELS.find(item=>depth>=item.min&&depth<=item.max)||LEVELS[LEVELS.length-1];
    return {...level,depth,display:depth.toFixed(1)+' m · '+level.label+' level'};
  }
  function waterlinePercent(value){
    const depth=clampDepth(value);
    return 7+((depth-MIN_DEPTH_METRES)/(MAX_DEPTH_METRES-MIN_DEPTH_METRES))*48;
  }
  function presetValues(){
    return LEVELS.slice(0,6).map(item=>({key:item.key,label:item.label,value:Number(((item.min+item.max)/2).toFixed(1))}));
  }
  return {MIN_DEPTH_METRES,MAX_DEPTH_METRES,LEVELS,clampDepth,depthBand,waterlinePercent,presetValues};
});
