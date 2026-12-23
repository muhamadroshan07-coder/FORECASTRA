import assert from 'node:assert/strict';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
require('../FORECASTRA_GitHub_Pages_Ready/docs/waterlogging-realism.js');
const realism = globalThis.FORECASTRA_WATER_REALISM;
assert.ok(realism, 'water-realism helpers should attach to globalThis');
assert.equal(typeof realism.fillToVolume, 'function');

const heights = [0, 1, 2, 3];
const cellArea = 25;
const volume = 125;
const fill = realism.fillToVolume(heights, cellArea, volume);
assert.ok(Math.abs(fill.storedVolumeM3 - volume) < 1e-7, 'fillToVolume should conserve volume');
assert.ok(fill.depthAt(0) > 0, 'lowest cell should wet first');
assert.equal(fill.depthAt(3), 0, 'highest cell should remain dry until the lower cells fill');
assert.equal(fill.wetCells, 3);

const flat = realism.fillToVolume([5, 5, 5, 5], 10, 20);
assert.ok(Math.abs(flat.levelM - 5.5) < 1e-8);
assert.ok(Math.abs(flat.storedVolumeM3 - 20) < 1e-7);

const grid = { size: 3, spacing: 10, originX: -10, originZ: -10, heights: [1,1,1, 1,2,1, 1,1,1] };
assert.equal(realism.interpolateGridHeight(grid, 0, 0), 2);
const gridFill = realism.buildWaterFill(grid, 30);\nassert.equal(gridFill.sceneAreaM2, 400);\nassert.equal(gridFill.depthM, 0.03);
assert.ok(Math.abs(gridFill.storedVolumeM3 - 12) < 1e-6);

assert.equal(typeof realism.PANORAMA_WATER_FRAG, 'string');
assert.match(realism.PANORAMA_WATER_FRAG, /uniform sampler2D uMask/);
assert.match(realism.PANORAMA_WATER_FRAG, /uniform float uRainMmH/);

console.log('Water-realism tests passed: volume conserved, lowest-first fill, bilinear terrain sampling, and shader contract.');
