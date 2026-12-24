/* FORECASTRA transparent waterlogging pressure screening.
 * Experimental, deterministic support for the AI explanation. It is not a
 * calibrated flood probability, street-depth model, or safety determination.
 */
(function attachForecastraWaterAssessment(root) {
  'use strict';

  function finite(value) {
    return value !== null && value !== undefined && value !== '' && Number.isFinite(Number(value));
  }

  function interpolate(value, anchors) {
    const x = Math.max(0, Number(value) || 0);
    if (x <= anchors[0][0]) return anchors[0][1];
    for (let index = 1; index < anchors.length; index += 1) {
      const [x1, y1] = anchors[index - 1];
      const [x2, y2] = anchors[index];
      if (x <= x2) return y1 + ((x - x1) / (x2 - x1)) * (y2 - y1);
    }
    return anchors[anchors.length - 1][1];
  }

  function classify(score) {
    if (score < 20) return { key: 'low', label: 'LOW PRESSURE' };
    if (score < 40) return { key: 'moderate', label: 'MODERATE PRESSURE' };
    if (score < 60) return { key: 'elevated', label: 'ELEVATED PRESSURE' };
    if (score < 80) return { key: 'high', label: 'HIGH PRESSURE' };
    return { key: 'very-high', label: 'VERY HIGH PRESSURE' };
  }

  function assessWaterloggingScenario(input = {}) {
    const result = input.waterBalanceResult;
    if (!result || !Array.isArray(result.hourly) || result.hourly.length !== Number(result.durationHours)) {
      throw new TypeError('A complete hourly water-balance result is required.');
    }
    if (!result.hourly.length || result.hourly.some(row => !finite(row?.rainfallMm) || Number(row.rainfallMm) < 0)) {
      throw new TypeError('The water-balance result contains incomplete rainfall values.');
    }

    const rainfallByHourMm = result.hourly.map(row => Number(row.rainfallMm));
    const rainfallTotalMm = Number(result.rainfallTotalMm);
    const peakHourlyRainfallMm = Math.max(...rainfallByHourMm);
    const peakWaterEquivalentMm = Math.max(
      Number(result.initialWaterDepthMm) || 0,
      Number(result.peakWaterEquivalentDepthMm ?? result.peakWaterDepthMm) || 0,
      ...result.hourly.map(row => Number(row.waterEquivalentDepthMm ?? row.waterDepthMm) || 0)
    );
    const finalWaterEquivalentMm = Number(result.finalWaterEquivalentDepthMm ?? result.finalWaterDepthMm);
    if (![rainfallTotalMm, finalWaterEquivalentMm, peakWaterEquivalentMm].every(Number.isFinite)) {
      throw new TypeError('The water-balance result is missing required numeric values.');
    }

    const rainfallScore = interpolate(rainfallTotalMm, [
      [0, 0], [5, 5], [10, 15], [20, 35], [30, 55], [50, 75], [80, 90], [120, 100]
    ]);
    const burstScore = interpolate(peakHourlyRainfallMm, [
      [0, 0], [1, 5], [2.5, 15], [5, 30], [7.5, 45], [15, 75], [30, 100]
    ]);
    const retainedScore = interpolate(peakWaterEquivalentMm, [
      [0, 0], [1, 10], [2.5, 25], [5, 45], [10, 65], [25, 85], [50, 100]
    ]);

    const components = [
      { key: 'scenario-rainfall', label: 'Rainfall amount in selected window', score: rainfallScore, weight: 0.30, value: rainfallTotalMm, unit: 'mm' },
      { key: 'hourly-burst', label: 'Peak hourly rainfall', score: burstScore, weight: 0.25, value: peakHourlyRainfallMm, unit: 'mm/hour' },
      { key: 'retained-water', label: 'Peak retained water equivalent', score: retainedScore, weight: 0.30, value: peakWaterEquivalentMm, unit: 'mm equivalent' }
    ];

    const antecedent24 = finite(input.antecedentRainfall24hMm)
      ? Math.max(0, Number(input.antecedentRainfall24hMm))
      : null;
    if (antecedent24 !== null) {
      components.push({
        key: 'antecedent-rainfall',
        label: 'Previous 24-hour rainfall',
        score: interpolate(antecedent24, [
          [0, 0], [5, 5], [10, 20], [25, 40], [50, 65], [100, 90], [150, 100]
        ]),
        weight: 0.15,
        value: antecedent24,
        unit: 'mm'
      });
    }

    const totalWeight = components.reduce((sum, item) => sum + item.weight, 0);
    const index = Math.max(0, Math.min(100, Math.round(
      components.reduce((sum, item) => sum + item.score * item.weight, 0) / totalWeight
    )));
    const band = classify(index);
    const sourceType = input.sourceType === 'user-scenario' ? 'USER-DEFINED SCENARIO' : 'FORECAST-GRID SCENARIO';
    const dataGaps = [
      'No verified street-level water-depth measurement',
      'No mapped, capacity-rated local drain or culvert network',
      'No upstream catchment routing or road cross-section',
      'No field-calibrated waterlogging observations for this point'
    ];

    return {
      model: 'forecastra_experimental_waterlogging_pressure_screen',
      index,
      classification: band.label,
      classificationKey: band.key,
      interpretation: 'Experimental runoff-pressure screening only; not a flood probability, observed water depth, or road-safety decision.',
      sourceType,
      locationLabel: String(input.locationLabel || 'Selected map point'),
      durationHours: Number(result.durationHours),
      rainfallTotalMm,
      peakHourlyRainfallMm,
      runoffGeneratedMm: Number(result.runoffGeneratedMm) || 0,
      drainageRemovedMm: Number(result.drainageRemovedMm) || 0,
      finalWaterEquivalentMm,
      peakWaterEquivalentMm,
      antecedentRainfall24hMm: antecedent24,
      soilMoisture: {
        topM3m3: finite(input.soilMoistureTopM3m3) ? Number(input.soilMoistureTopM3m3) : null,
        subsoilM3m3: finite(input.soilMoistureSubM3m3) ? Number(input.soilMoistureSubM3m3) : null,
        interpretation: 'Modelled soil-moisture context only; not a field sensor or a universal saturation percentage.'
      },
      elevationPointM: finite(input.elevationPointM) ? Number(input.elevationPointM) : null,
      weatherRetrievedAt: input.weatherRetrievedAt || null,
      weatherCacheUsed: input.weatherCacheUsed === true,
      components: components.map(item => ({
        ...item,
        score: Math.round(item.score),
        contribution: Math.round((item.score * item.weight / totalWeight) * 10) / 10
      })),
      evidenceCompleteness: 'LIMITED',
      evidenceNote: 'The assessment combines a point weather-grid scenario with adjustable surface and drainage assumptions. Site drainage, catchment flow, road shape and measured water levels are unavailable.',
      dataGaps
    };
  }

  root.FORECASTRA_WATER_ASSESSMENT = Object.freeze({ assessWaterloggingScenario });
})(typeof window !== 'undefined' ? window : globalThis);
