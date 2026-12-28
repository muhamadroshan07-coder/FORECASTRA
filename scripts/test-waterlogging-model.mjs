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


const eventSeeds = [
  { eventDate: '2025-11-01', role: 'calibration', rainfallByHourMm: [10, 20, 5], initialWaterDepthMm: 0, sourceQuality: 'field_measurement', sourceReference: 'fit-001' },
  { eventDate: '2025-11-08', role: 'calibration', rainfallByHourMm: [30, 10], initialWaterDepthMm: 0, sourceQuality: 'surveyed_mark', sourceReference: 'fit-002' },
  { eventDate: '2025-11-18', role: 'calibration', rainfallByHourMm: [5, 5, 5, 10], initialWaterDepthMm: 2, sourceQuality: 'field_measurement', sourceReference: 'fit-003' },
  { eventDate: '2025-11-23', role: 'calibration', rainfallByHourMm: [18, 22, 4], initialWaterDepthMm: 0, sourceQuality: 'field_measurement', sourceReference: 'fit-004' },
  { eventDate: '2025-11-28', role: 'calibration', rainfallByHourMm: [12, 4, 18, 6], initialWaterDepthMm: 1, sourceQuality: 'field_measurement', sourceReference: 'fit-005' },
  { eventDate: '2025-12-02', role: 'validation', rainfallByHourMm: [18, 22, 4], initialWaterDepthMm: 0, sourceQuality: 'field_measurement', sourceReference: 'holdout-001' },
  { eventDate: '2025-12-04', role: 'validation', rainfallByHourMm: [9, 14, 7], initialWaterDepthMm: 0, sourceQuality: 'field_measurement', sourceReference: 'holdout-002' },
  { eventDate: '2025-12-06', role: 'validation', rainfallByHourMm: [25, 12, 8], initialWaterDepthMm: 1, sourceQuality: 'field_measurement', sourceReference: 'holdout-003' },
  { eventDate: '2025-12-08', role: 'validation', rainfallByHourMm: [6, 8, 16, 9], initialWaterDepthMm: 0, sourceQuality: 'field_measurement', sourceReference: 'holdout-004' },
  { eventDate: '2025-12-10', role: 'validation', rainfallByHourMm: [35, 15], initialWaterDepthMm: 2, sourceQuality: 'field_measurement', sourceReference: 'holdout-005' },
  { eventDate: '2025-12-12', role: 'validation', rainfallByHourMm: [11, 19, 13], initialWaterDepthMm: 0, sourceQuality: 'field_measurement', sourceReference: 'holdout-006' },
  { eventDate: '2025-12-14', role: 'validation', rainfallByHourMm: [28, 6, 11], initialWaterDepthMm: 1, sourceQuality: 'field_measurement', sourceReference: 'holdout-007' },
  { eventDate: '2025-12-16', role: 'validation', rainfallByHourMm: [7, 17, 21], initialWaterDepthMm: 0, sourceQuality: 'field_measurement', sourceReference: 'holdout-008' },
  { eventDate: '2025-12-18', role: 'validation', rainfallByHourMm: [42, 12, 5], initialWaterDepthMm: 0, sourceQuality: 'field_measurement', sourceReference: 'holdout-009' },
  { eventDate: '2025-12-20', role: 'validation', rainfallByHourMm: [14, 26, 8, 5], initialWaterDepthMm: 1, sourceQuality: 'field_measurement', sourceReference: 'holdout-010' }
];
const observedEvents = eventSeeds.map(row => ({
  ...row,
  observedDepthMm: model.simulateRainfallWaterLevel({
    rainfallByHourMm: row.rainfallByHourMm,
    durationHours: row.rainfallByHourMm.length,
    runoffCoefficient: 0.72,
    infiltrationCapacityMmPerHour: 5,
    drainageCapacityMmPerHour: 4,
    initialWaterDepthMm: row.initialWaterDepthMm
  }).finalWaterDepthMm
}));
const calibrated = model.calibrateRainfallWaterLevel(observedEvents, { infiltrationCapacityMmPerHour: 5 });
assert.equal(calibrated.calibrated, true);
assert.equal(calibrated.modelType, 'site_empirically_calibrated_water_balance');
assert.equal(calibrated.observationsUsed.calibration, 5);
assert.equal(calibrated.observationsUsed.validation, 10);
assert.ok(calibrated.training.maeMm < 1, 'A fit to synthetic observations should reproduce training depth');
assert.ok(calibrated.validation.maeMm < 1, 'Held-out validation should be close for data generated by the same model');
assert.ok(calibrated.validationSkillVsZero > 0, 'the fit must outperform the zero-depth validation baseline');
assert.ok(calibrated.runoffCoefficient >= 0 && calibrated.runoffCoefficient <= 1);
assert.ok(calibrated.drainageCapacityMmPerHour >= 0 && calibrated.drainageCapacityMmPerHour <= 60);
assert.throws(() => model.calibrateRainfallWaterLevel(observedEvents.slice(0, 14), { infiltrationCapacityMmPerHour: 5 }), /5 independent field\/survey calibration events plus 10 independent/);
assert.throws(() => model.calibrateRainfallWaterLevel(observedEvents.map(row => ({ ...row, sourceQuality: 'community_report' })), { infiltrationCapacityMmPerHour: 5 }), /5 independent field\/survey calibration events plus 10 independent/);
assert.throws(() => model.calibrateRainfallWaterLevel(observedEvents.map(row => row.role === 'validation' ? { ...row, observedDepthMm: 0 } : row), { infiltrationCapacityMmPerHour: 5 }), /zero-depth baseline/);
const duplicatedHoldoutDate = observedEvents.map((row, index) => index === 14 ? { ...row, eventDate: '2025-12-02' } : row);
assert.throws(() => model.calibrateRainfallWaterLevel(duplicatedHoldoutDate, { infiltrationCapacityMmPerHour: 5 }), /10 different event dates/);

console.log('FORECASTRA water-balance tests passed.');
