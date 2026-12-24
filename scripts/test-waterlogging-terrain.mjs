import assert from 'node:assert/strict';

await import('../FORECASTRA_GitHub_Pages_Ready/docs/waterlogging-terrain.js');
const terrain = globalThis.FORECASTRA_TERRAIN_CONTEXT;
assert.equal(typeof terrain?.createGridPoints, 'function');
assert.equal(typeof terrain?.analyzeElevationGrid, 'function');
assert.equal(typeof terrain?.getLocalTerrainContext, 'function');

const grid = terrain.createGridPoints(13.0827, 80.2707);
assert.equal(grid.points.length, 17 * 17);
assert.equal(grid.targetIndex, 8 * 17 + 8);
assert.ok(Math.abs(grid.points[grid.targetIndex].latitude - 13.0827) < 1e-10);
assert.ok(Math.abs(grid.points[grid.targetIndex].longitude - 80.2707) < 1e-10);
assert.equal(grid.cellSpacingM, 90);

const centre = Math.floor(17 / 2);
const bowl = [];
for (let row = 0; row < 17; row += 1) {
  for (let column = 0; column < 17; column += 1) {
    const dx = column - centre;
    const dy = row - centre;
    bowl.push(100 + Math.hypot(dx, dy) * 10);
  }
}
const bowlResult = terrain.analyzeElevationGrid({ elevations: bowl, gridSize: 17, cellSpacingM: 90 });
assert.equal(bowlResult.validCells, 289);
assert.equal(bowlResult.targetElevationM, 100);
assert.ok(bowlResult.localReliefM > 100);
assert.ok(bowlResult.localFlowAccumulationCells > 0);
assert.ok(bowlResult.localFlowAccumulationAreaKm2 > 0);
assert.equal(bowlResult.demResolutionM, 90);
assert.ok(bowlResult.interpretation.includes('not a hydrologically conditioned'));

const flatResult = terrain.analyzeElevationGrid({
  elevations: Array.from({ length: 289 }, () => 42),
  gridSize: 17,
  cellSpacingM: 90
});
assert.equal(flatResult.localReliefM, 0);
assert.equal(flatResult.targetMinusNeighbourMedianM, 0);
assert.equal(flatResult.localFlowAccumulationCells, 0);

const incomplete = Array.from({ length: 289 }, () => 10);
incomplete[8 * 17 + 8] = null;
assert.throws(() => terrain.analyzeElevationGrid({ elevations: incomplete, gridSize: 17 }), /incomplete/);
assert.throws(() => terrain.createGridPoints(91, 0), /valid WGS84/);
assert.throws(() => terrain.analyzeElevationGrid({ elevations: [1, 2], gridSize: 17 }), /complete, odd-sized/);

console.log('FORECASTRA local terrain-routing tests passed.');
