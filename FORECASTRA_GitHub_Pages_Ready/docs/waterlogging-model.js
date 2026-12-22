/* FORECASTRA hourly rainfall water-balance screening model.
 * It calculates a uniform water-equivalent layer over a representative surface.
 * It is NOT a calibrated street-ponding, catchment-routing or hydraulic model.
 */
(function attachForecastraWaterModel(root) {
  'use strict';

  function readNumber(value, fallback, name, min, max) {
    const raw = value === undefined || value === null ? fallback : value;
    if (typeof raw === 'string' && raw.trim() === '') {
      throw new RangeError(name + ' must be a finite number.');
    }
    const number = Number(raw);
    if (!Number.isFinite(number) || number < min || number > max) {
      throw new RangeError(name + ' must be between ' + min + ' and ' + max + '.');
    }
    return number;
  }

  function simulateRainfallWaterLevel(options = {}) {
    const settings = options && typeof options === 'object' ? options : {};
    const rainfallByHourMm = Array.isArray(settings.rainfallByHourMm)
      ? settings.rainfallByHourMm
      : [];

    const rawDuration = settings.durationHours ?? rainfallByHourMm.length;
    const durationNumber = Number(rawDuration);
    if (!Number.isInteger(durationNumber) || durationNumber < 1 || durationNumber > 24) {
      throw new RangeError('Simulation duration must be a whole number from 1 to 24 hours.');
    }
    const durationHours = durationNumber;
    if (rainfallByHourMm.length < durationHours) {
      throw new Error('Not enough hourly rainfall values for the selected simulation duration.');
    }

    const runoffCoefficient = readNumber(settings.runoffCoefficient, 0.65, 'Runoff coefficient', 0, 1);
    const infiltrationCapacityMmPerHour = readNumber(
      settings.infiltrationCapacityMmPerHour, 100, 'Infiltration capacity', 0, 100
    );
    const drainageCapacityMmPerHour = readNumber(
      settings.drainageCapacityMmPerHour, 5, 'Drainage capacity', 0, 100
    );
    const initialWaterDepthMm = readNumber(
      settings.initialWaterDepthMm, 0, 'Initial water-equivalent depth', 0, 5000
    );

    let waterEquivalentDepthMm = initialWaterDepthMm;
    let rainfallTotalMm = 0;
    let infiltrationTotalMm = 0;
    let runoffGeneratedMm = 0;
    let drainageRemovedMm = 0;
    let peakWaterEquivalentDepthMm = initialWaterDepthMm;
    const hourly = [];

    for (let index = 0; index < durationHours; index += 1) {
      const rainfallMm = readNumber(
        rainfallByHourMm[index], NaN, 'Hourly rainfall', 0, 1000
      );

      // The surface coefficient sets the baseline non-infiltrating share.
      // Infiltration is capped by the selected hourly soil/surface capacity.
      const potentialInfiltrationMm = rainfallMm * (1 - runoffCoefficient);
      const infiltrationMm = Math.min(potentialInfiltrationMm, infiltrationCapacityMmPerHour);
      const runoffMm = rainfallMm - infiltrationMm;

      // A one-area water balance: previous retained water + generated runoff
      // less the effective drainage removal for this hour.
      const availableWaterEquivalentMm = waterEquivalentDepthMm + runoffMm;
      const drainageRemovedThisHourMm = Math.min(
        availableWaterEquivalentMm, drainageCapacityMmPerHour
      );
      waterEquivalentDepthMm = Math.max(
        0, availableWaterEquivalentMm - drainageRemovedThisHourMm
      );

      const hourlyBalanceResidualMm = availableWaterEquivalentMm
        - drainageRemovedThisHourMm - waterEquivalentDepthMm;

      rainfallTotalMm += rainfallMm;
      infiltrationTotalMm += infiltrationMm;
      runoffGeneratedMm += runoffMm;
      drainageRemovedMm += drainageRemovedThisHourMm;
      peakWaterEquivalentDepthMm = Math.max(
        peakWaterEquivalentDepthMm, waterEquivalentDepthMm
      );

      hourly.push({
        hour: index + 1,
        rainfallMm,
        infiltrationMm,
        runoffMm,
        availableWaterEquivalentMm,
        drainageRemovedMm: drainageRemovedThisHourMm,
        waterEquivalentDepthMm,
        // Backward-compatible field for existing chart code.
        waterDepthMm: waterEquivalentDepthMm,
        balanceResidualMm: hourlyBalanceResidualMm
      });
    }

    const balanceResidualMm = initialWaterDepthMm + rainfallTotalMm
      - infiltrationTotalMm - drainageRemovedMm - waterEquivalentDepthMm;

    return {
      modelType: 'uniform_surface_water_balance_screening',
      interpretation: 'Uniform water-equivalent depth only; not actual street-level ponding depth.',
      durationHours,
      rainfallTotalMm,
      infiltrationTotalMm,
      runoffGeneratedMm,
      drainageRemovedMm,
      initialWaterDepthMm,
      initialWaterEquivalentDepthMm: initialWaterDepthMm,
      finalWaterEquivalentDepthMm: waterEquivalentDepthMm,
      peakWaterEquivalentDepthMm,
      // Backward-compatible field for existing UI code.
      finalWaterDepthMm: waterEquivalentDepthMm,
      runoffCoefficient,
      infiltrationCapacityMmPerHour,
      drainageCapacityMmPerHour,
      balanceResidualMm,
      hourly
    };
  }

  root.FORECASTRA_WATER_MODEL = Object.freeze({ simulateRainfallWaterLevel });
})(typeof window !== 'undefined' ? window : globalThis);
