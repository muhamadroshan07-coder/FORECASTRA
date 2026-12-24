import assert from 'node:assert/strict';

await import('../FORECASTRA_GitHub_Pages_Ready/docs/waterlogging-assessment.js');
const engine = globalThis.FORECASTRA_WATER_ASSESSMENT;
assert.equal(typeof engine?.assessWaterloggingScenario, 'function');

const low = engine.assessWaterloggingScenario({
  sourceType: 'forecast-grid',
  locationLabel: 'Test location',
  antecedentRainfall24hMm: 0,
  soilMoistureTopM3m3: 0.24,
  soilMoistureSubM3m3: 0.28,
  elevationPointM: 12,
  waterBalanceResult: {
    durationHours: 2,
    rainfallTotalMm: 2,
    runoffGeneratedMm: 0.7,
    drainageRemovedMm: 0.7,
    initialWaterDepthMm: 0,
    finalWaterEquivalentDepthMm: 0,
    peakWaterEquivalentDepthMm: 0,
    hourly: [
      { rainfallMm: 1, waterEquivalentDepthMm: 0 },
      { rainfallMm: 1, waterEquivalentDepthMm: 0 }
    ]
  }
});
assert.equal(low.classificationKey, 'low');
assert.equal(low.sourceType, 'FORECAST-GRID SCENARIO');
assert.equal(low.soilMoisture.topM3m3, 0.24);
assert.equal(low.elevationPointM, 12);
assert.equal(low.evidenceCompleteness, 'LIMITED');
assert.equal(low.dataGaps.length, 4);
assert.ok(low.interpretation.includes('not a flood probability'));
assert.equal(low.components.length, 4);

const high = engine.assessWaterloggingScenario({
  sourceType: 'user-scenario',
  waterBalanceResult: {
    durationHours: 4,
    rainfallTotalMm: 100,
    runoffGeneratedMm: 90,
    drainageRemovedMm: 10,
    initialWaterDepthMm: 0,
    finalWaterEquivalentDepthMm: 80,
    peakWaterEquivalentDepthMm: 80,
    hourly: [
      { rainfallMm: 20, waterEquivalentDepthMm: 15 },
      { rainfallMm: 25, waterEquivalentDepthMm: 35 },
      { rainfallMm: 30, waterEquivalentDepthMm: 55 },
      { rainfallMm: 25, waterEquivalentDepthMm: 80 }
    ]
  }
});
assert.equal(high.sourceType, 'USER-DEFINED SCENARIO');
assert.ok(high.index > low.index);
assert.ok(['high', 'very-high'].includes(high.classificationKey));
assert.equal(high.antecedentRainfall24hMm, null);
assert.equal(high.components.length, 3);
assert.ok(high.components.reduce((sum, item) => sum + item.contribution, 0) <= 100.1);

assert.throws(() => engine.assessWaterloggingScenario({}), /complete hourly water-balance result/);
assert.throws(() => engine.assessWaterloggingScenario({
  waterBalanceResult: { durationHours: 1, rainfallTotalMm: 0, finalWaterDepthMm: 0, hourly: [{ rainfallMm: null }] }
}), /incomplete rainfall values/);

console.log('FORECASTRA waterlogging assessment tests passed.');
