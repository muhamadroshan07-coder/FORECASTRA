/* FORECASTRA hourly rainfall water-balance scenario model.
 * Transparent screening calculation; NOT a calibrated street hydraulic model.
 * Depths are water-equivalent millimetres over a representative surface.
 */
(function attachForecastraWaterModel(root) {
  'use strict';
  function clamp(value,min,max){const n=Number(value);return Number.isFinite(n)?Math.max(min,Math.min(max,n)):min;}
  function simulateRainfallWaterLevel(options={}){
    const rainfallByHourMm=Array.isArray(options.rainfallByHourMm)?options.rainfallByHourMm:[];
    const durationHours=Math.round(clamp(options.durationHours??rainfallByHourMm.length,1,24));
    if(rainfallByHourMm.length<durationHours)throw new Error('Not enough hourly rainfall values for the selected simulation duration.');
    const runoffCoefficient=clamp(options.runoffCoefficient??0.65,0,1);
    const infiltrationCapacityMmPerHour=clamp(options.infiltrationCapacityMmPerHour??100,0,100);
    const drainageCapacityMmPerHour=clamp(options.drainageCapacityMmPerHour??5,0,100);
    const initialWaterDepthMm=clamp(options.initialWaterDepthMm??0,0,5000);
    let waterDepthMm=initialWaterDepthMm,rainfallTotalMm=0,infiltrationTotalMm=0,runoffGeneratedMm=0,drainageRemovedMm=0;
    const hourly=[];
    for(let index=0;index<durationHours;index+=1){
      const rainfallMm=Number(rainfallByHourMm[index]);
      if(!Number.isFinite(rainfallMm)||rainfallMm<0||rainfallMm>1000)throw new Error('Hourly rainfall must be a valid value between 0 and 1,000 mm.');
      const potentialInfiltrationMm=rainfallMm*(1-runoffCoefficient);
      const infiltrationMm=Math.min(potentialInfiltrationMm,infiltrationCapacityMmPerHour);
      const runoffMm=rainfallMm-infiltrationMm;
      const waterAvailableMm=waterDepthMm+runoffMm;
      const drainedMm=Math.min(waterAvailableMm,drainageCapacityMmPerHour);
      waterDepthMm=Math.max(0,waterAvailableMm-drainedMm);
      rainfallTotalMm+=rainfallMm;infiltrationTotalMm+=infiltrationMm;runoffGeneratedMm+=runoffMm;drainageRemovedMm+=drainedMm;
      hourly.push({hour:index+1,rainfallMm,infiltrationMm,runoffMm,drainageRemovedMm:drainedMm,waterDepthMm});
    }
    const balanceResidualMm=initialWaterDepthMm+rainfallTotalMm-infiltrationTotalMm-drainageRemovedMm-waterDepthMm;
    return {durationHours,rainfallTotalMm,infiltrationTotalMm,runoffGeneratedMm,drainageRemovedMm,initialWaterDepthMm,finalWaterDepthMm:waterDepthMm,runoffCoefficient,infiltrationCapacityMmPerHour,drainageCapacityMmPerHour,balanceResidualMm,hourly};
  }
  root.FORECASTRA_WATER_MODEL=Object.freeze({simulateRainfallWaterLevel});
})(typeof window!=='undefined'?window:globalThis);
