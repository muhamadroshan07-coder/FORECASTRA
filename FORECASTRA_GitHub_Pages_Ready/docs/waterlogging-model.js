/* FORECASTRA rainfall-to-water balance model.
 * This is a transparent screening simulator, not a calibrated hydraulic model.
 */
(function attachForecastraWaterModel(root) {
  'use strict';

  function clamp(value, min, max) {
    const number = Number(value);
    return Number.isFinite(number) ? Math.max(min, Math.min(max, number)) : min;
  }

  function simulateRainfallWaterLevel(options = {}) {
    const rainfallByHourMm = Array.isArray(options.rainfallByHourMm) ? options.rainfallByHourMm : [];
    const durationHours = Math.round(clamp(options.durationHours ?? rainfallByHourMm.length, 1, 24));
    if (rainfallByHourMm.length < durationHours) {
      throw new Error('Not enough hourly rainfall values for the selected simulation duration.');
    }

    const runoffCoefficient = clamp(options.runoffCoefficient ?? 0.65, 0, 1);
    const drainageCapacityMmPerHour = clamp(options.drainageCapacityMmPerHour ?? 5, 0, 100);
    const initialWaterDepthMm = clamp(options.initialWaterDepthMm ?? 0, 0, 5000);
    let waterDepthMm = initialWaterDepthMm;
    let rainfallTotalMm = 0;
    let runoffGeneratedMm = 0;
    let drainageRemovedMm = 0;

    const hourly = [];
    for (let index = 0; index < durationHours; index += 1) {
      const rainfallMm = Number(rainfallByHourMm[index]);
      if (!Number.isFinite(rainfallMm) || rainfallMm < 0 || rainfallMm > 1000) {
        throw new Error('Hourly rainfall must be a valid value between 0 and 1,000 mm.');
      }

      const runoffMm = rainfallMm * runoffCoefficient;
      const waterAvailableMm = waterDepthMm + runoffMm;
      const drainedMm = Math.min(waterAvailableMm, drainageCapacityMmPerHour);
      waterDepthMm = Math.max(0, waterAvailableMm - drainedMm);

      rainfallTotalMm += rainfallMm;
      runoffGeneratedMm += runoffMm;
      drainageRemovedMm += drainedMm;
      hourly.push({
        hour: index + 1,
        rainfallMm,
        runoffMm,
        drainageRemovedMm: drainedMm,
        waterDepthMm
      });
    }

    return {
      durationHours,
      rainfallTotalMm,
      runoffGeneratedMm,
      drainageRemovedMm,
      initialWaterDepthMm,
      finalWaterDepthMm: waterDepthMm,
      runoffCoefficient,
      drainageCapacityMmPerHour,
      hourly
    };
  }

  root.FORECASTRA_WATER_MODEL = Object.freeze({ simulateRainfallWaterLevel });
})(typeof window !== 'undefined' ? window : globalThis);
