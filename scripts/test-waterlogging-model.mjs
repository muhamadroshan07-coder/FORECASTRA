import assert from 'node:assert/strict';

await import('../FORECASTRA_GitHub_Pages_Ready/docs/waterlogging-model.js');
const model = globalThis.FORECASTRA_WATER_MODEL;
assert.equal(typeof model?.simulateRainfallWaterLevel, 'function');

const balanced = model.simulateRainfallWaterLevel({
  rainfallByHourMm: [10, 10],
  durationHours: 2,
  runoffCoefficient: 0.65,
  infiltrationCapacityMmPerHour: 5,
  drainageCapacityMmPerHour: 5,
  initialWaterDepthMm: 0
});
assert.equal(balanced.rainfallTotalMm, 20);
assert.equal(balanced.infiltrationTotalMm, 7);
assert.equal(balanced.runoffGeneratedMm, 13);
assert.equal(balanced.drainageRemovedMm, 10);
assert.equal(balanced.finalWaterEquivalentDepthMm, 3);
assert.equal(balanced.finalWaterDepthMm, 3);
assert.equal(balanced.hourly[1].waterDepthMm, 3);
assert.ok(Math.abs(balanced.balanceResidualMm) < 1e-9);
assert.ok(balanced.hourly.every(row => Math.abs(row.balanceResidualMm) < 1e-9));

const reproducedScreenReading = model.simulateRainfallWaterLevel({
  rainfallByHourMm: [50.5, 50.5, 50.5, 50.5],
  durationHours: 4,
  runoffCoefficient: 0.65,
  infiltrationCapacityMmPerHour: 5,
  drainageCapacityMmPerHour: 5,
  initialWaterDepthMm: 0
});
assert.equal(reproducedScreenReading.rainfallTotalMm, 202);
assert.equal(reproducedScreenReading.infiltrationTotalMm, 20);
assert.equal(reproducedScreenReading.runoffGeneratedMm, 182);
assert.equal(reproducedScreenReading.drainageRemovedMm, 20);
assert.equal(reproducedScreenReading.finalWaterEquivalentDepthMm, 162);
assert.equal(reproducedScreenReading.modelType, 'uniform_surface_water_balance_screening');

const existingWater = model.simulateRainfallWaterLevel({
  rainfallByHourMm: [0],
  durationHours: 1,
  runoffCoefficient: 0.65,
  infiltrationCapacityMmPerHour: 5,
  drainageCapacityMmPerHour: 5,
  initialWaterDepthMm: 20
});
assert.equal(existingWater.finalWaterEquivalentDepthMm, 15);

const noRunoff = model.simulateRainfallWaterLevel({
  rainfallByHourMm: [10],
  durationHours: 1,
  runoffCoefficient: 0,
  infiltrationCapacityMmPerHour: 100,
  drainageCapacityMmPerHour: 0
});
assert.equal(noRunoff.finalWaterEquivalentDepthMm, 0);
assert.equal(noRunoff.infiltrationTotalMm, 10);

assert.throws(() => model.simulateRainfallWaterLevel({
  rainfallByHourMm: [-1], durationHours: 1
}), /Hourly rainfall/);
assert.throws(() => model.simulateRainfallWaterLevel({
  rainfallByHourMm: [10], durationHours: 1.5
}), /whole number/);
assert.throws(() => model.simulateRainfallWaterLevel({
  rainfallByHourMm: [10], durationHours: 1, runoffCoefficient: 1.2
}), /Runoff coefficient/);
assert.throws(() => model.simulateRainfallWaterLevel({
  rainfallByHourMm: [10], durationHours: 1, drainageCapacityMmPerHour: ''
}), /Drainage capacity/);

console.log('FORECASTRA water-balance tests passed.');
