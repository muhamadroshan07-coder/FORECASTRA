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

function summarizeDepthMetrics(observations, runoffCoefficient, infiltrationCapacityMmPerHour, drainageCapacityMmPerHour) {
    const errors = observations.map(observation => {
      const prediction = simulateRainfallWaterLevel({
        rainfallByHourMm: observation.rainfallByHourMm,
        durationHours: observation.rainfallByHourMm.length,
        runoffCoefficient,
        infiltrationCapacityMmPerHour,
        drainageCapacityMmPerHour,
        initialWaterDepthMm: observation.initialWaterDepthMm
      }).finalWaterDepthMm;
      return { observedMm: observation.observedDepthMm, predictedMm: prediction, errorMm: prediction - observation.observedDepthMm };
    });
    const mean = errors.reduce((sum, row) => sum + row.errorMm, 0) / errors.length;
    return {
      sampleCount: errors.length,
      maeMm: errors.reduce((sum, row) => sum + Math.abs(row.errorMm), 0) / errors.length,
      rmseMm: Math.sqrt(errors.reduce((sum, row) => sum + row.errorMm * row.errorMm, 0) / errors.length),
      biasMm: mean,
      observedMeanMm: errors.reduce((sum, row) => sum + row.observedMm, 0) / errors.length,
      predictions: errors
    };
  }

  function calibrateRainfallWaterLevel(observations, options = {}) {
    if (!Array.isArray(observations)) throw new TypeError('Calibration observations must be an array.');
    const infiltrationCapacityMmPerHour = readNumber(
      options.infiltrationCapacityMmPerHour, 5, 'Calibration infiltration capacity', 0, 100
    );
    const normalized = observations.map((row, index) => {
      if (!row || typeof row !== 'object') throw new TypeError('Observation ' + (index + 1) + ' is invalid.');
      if (!Array.isArray(row.rainfallByHourMm) || row.rainfallByHourMm.length < 1 || row.rainfallByHourMm.length > 24) {
        throw new RangeError('Observation ' + (index + 1) + ' must contain 1–24 hourly measured rainfall values.');
      }
      const rainfallByHourMm = row.rainfallByHourMm.map((value, hour) =>
        readNumber(value, NaN, 'Observation ' + (index + 1) + ' rainfall hour ' + (hour + 1), 0, 1000)
      );
      const role = row.role === 'calibration' || row.role === 'validation' ? row.role : '';
      if (!role) throw new RangeError('Every observation must be marked calibration or validation.');
      const sourceQuality = ['field_measurement', 'surveyed_mark', 'photo_estimate', 'community_report'].includes(row.sourceQuality)
        ? row.sourceQuality : 'unknown';
      return {
        eventDate: String(row.eventDate || '').trim(),
        role,
        rainfallByHourMm,
        observedDepthMm: readNumber(row.observedDepthMm, NaN, 'Observed water depth', 0, 5000),
        initialWaterDepthMm: readNumber(row.initialWaterDepthMm, 0, 'Initial water depth', 0, 5000),
        sourceQuality,
        sourceReference: String(row.sourceReference || '').trim()
      };
    });

    const eligible = normalized.filter(row =>
      row.sourceQuality === 'field_measurement' || row.sourceQuality === 'surveyed_mark'
    );
    const calibration = eligible.filter(row => row.role === 'calibration');
    const validation = eligible.filter(row => row.role === 'validation');
    if (calibration.length < 5 || validation.length < 10) {
      throw new RangeError('Calibration needs at least 5 independent field/survey calibration events plus 10 independent field/survey hold-out validation events.');
    }
    if (normalized.some(row => !row.eventDate || !row.sourceReference)) {
      throw new RangeError('Each observation needs an event date and a traceable source reference.');
    }
    if (new Set(calibration.map(row => row.eventDate)).size < 5) {
      throw new RangeError('Use at least 5 different event dates for independent calibration events.');
    }
    const calibrationDates = new Set(calibration.map(row => row.eventDate));
    const validationDates = new Set(validation.map(row => row.eventDate));
    if (validationDates.size < 10) {
      throw new RangeError('Use at least 10 different event dates for independent hold-out validation.');
    }
    if (validation.some(row => calibrationDates.has(row.eventDate))) {
      throw new RangeError('Keep validation events separate from calibration event dates.');
    }
    const rainfallSignatures = new Set(calibration.map(row => row.rainfallByHourMm.map(value => value.toFixed(2)).join('|')));
    if (rainfallSignatures.size < 2 || calibration.every(row => row.observedDepthMm <= 0)) {
      throw new RangeError('Calibration events need varied rainfall patterns and at least one measured positive water depth.');
    }

    const loss = (runoffCoefficient, drainageCapacityMmPerHour) => {
      let total = 0;
      for (const row of calibration) {
        const prediction = simulateRainfallWaterLevel({
          rainfallByHourMm: row.rainfallByHourMm,
          durationHours: row.rainfallByHourMm.length,
          runoffCoefficient,
          infiltrationCapacityMmPerHour,
          drainageCapacityMmPerHour,
          initialWaterDepthMm: row.initialWaterDepthMm
        }).finalWaterDepthMm;
        const error = prediction - row.observedDepthMm;
        total += error * error;
      }
      return total / calibration.length;
    };

    let best = { loss: Infinity, runoffCoefficient: 0.65, drainageCapacityMmPerHour: 5 };
    // Coarse bounded grid search avoids unstable hand-picked coefficients.
    for (let runoffIndex = 0; runoffIndex <= 40; runoffIndex += 1) {
      const runoffCoefficient = runoffIndex / 40;
      for (let drainageIndex = 0; drainageIndex <= 60; drainageIndex += 1) {
        const drainageCapacityMmPerHour = drainageIndex;
        const score = loss(runoffCoefficient, drainageCapacityMmPerHour);
        if (score < best.loss) best = { loss: score, runoffCoefficient, drainageCapacityMmPerHour };
      }
    }

    // Refine around the best coarse candidate.
    const coarseBest = { ...best };
    for (let runoffIndex = -15; runoffIndex <= 15; runoffIndex += 1) {
      const runoffCoefficient = Math.max(0, Math.min(1, coarseBest.runoffCoefficient + runoffIndex * 0.002));
      for (let drainageIndex = -20; drainageIndex <= 20; drainageIndex += 1) {
        const drainageCapacityMmPerHour = Math.max(0, Math.min(60, coarseBest.drainageCapacityMmPerHour + drainageIndex * 0.1));
        const score = loss(runoffCoefficient, drainageCapacityMmPerHour);
        if (score < best.loss) best = { loss: score, runoffCoefficient, drainageCapacityMmPerHour };
      }
    }

    const trainingMetrics = summarizeDepthMetrics(
      calibration, best.runoffCoefficient, infiltrationCapacityMmPerHour, best.drainageCapacityMmPerHour
    );
    const validationMetrics = summarizeDepthMetrics(
      validation, best.runoffCoefficient, infiltrationCapacityMmPerHour, best.drainageCapacityMmPerHour
    );
    const parameterBoundaryHit = best.runoffCoefficient <= 0.002 || best.runoffCoefficient >= 0.998
      || best.drainageCapacityMmPerHour <= 0.01 || best.drainageCapacityMmPerHour >= 59.99;
    const validationZeroBaselineMaeMm = validation.reduce(
      (sum, row) => sum + Math.abs(row.observedDepthMm), 0
    ) / validation.length;
    const validationSkillVsZero = validationZeroBaselineMaeMm > 0
      ? 1 - validationMetrics.maeMm / validationZeroBaselineMaeMm
      : 0;
    if (parameterBoundaryHit) {
      throw new RangeError('The fitted parameters reached a search boundary. Do not treat this fit as calibrated; review the site assumptions and measurements.');
    }
    if (!(validationSkillVsZero > 0)) {
      throw new RangeError('Hold-out validation does not outperform a zero-depth baseline. This point is not calibrated.');
    }
    return {
      modelType: 'site_empirically_calibrated_water_balance',
      calibrated: true,
      interpretation: 'Empirical point-depth fit to independent field measurements or surveyed flood marks at one location. It is not a 1D/2D hydraulic model or a street-wide inundation map.',
      runoffCoefficient: best.runoffCoefficient,
      infiltrationCapacityMmPerHour,
      drainageCapacityMmPerHour: best.drainageCapacityMmPerHour,
      observationsUsed: { calibration: calibration.length, validation: validation.length, excludedLowerConfidence: normalized.length - eligible.length },
      training: trainingMetrics,
      validation: validationMetrics,
      validationZeroBaselineMaeMm,
      validationSkillVsZero,
      parameterBoundaryHit,
      parameterBounds: { runoffCoefficient: [0, 1], drainageCapacityMmPerHour: [0, 60] }
    };
  }

  root.FORECASTRA_WATER_MODEL = Object.freeze({
    simulateRainfallWaterLevel,
    calibrateRainfallWaterLevel
  });
})(typeof window !== 'undefined' ? window : globalThis);
