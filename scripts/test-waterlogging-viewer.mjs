import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const appPath = new URL('../FORECASTRA_GitHub_Pages_Ready/docs/app.js', import.meta.url);
const app = readFileSync(appPath, 'utf8');

function extractFunction(name) {
  const marker = 'function ' + name + '(';
  const start = app.indexOf(marker);
  assert.notEqual(start, -1, 'Missing function: ' + name);
  const bodyStart = app.indexOf('){', start);
  assert.notEqual(bodyStart, -1, 'Could not find function body: ' + name);
  let depth = 0;
  for (let index = bodyStart + 1; index < app.length; index += 1) {
    if (app[index] === '{') depth += 1;
    else if (app[index] === '}') {
      depth -= 1;
      if (depth === 0) return app.slice(start, index + 1);
    }
  }
  assert.fail('Unclosed function: ' + name);
}

const bindStart = app.indexOf('function bindWaterloggingStreetLensEvents(){');
const bindEnd = app.indexOf('function getManualTrafficObservations()', bindStart);
assert.ok(bindStart >= 0 && bindEnd > bindStart, 'Waterlogging event binder must exist');
const binder = app.slice(bindStart, bindEnd);
assert.match(
  binder,
  /runWaterloggingRainfallModel\(\);\s*loadStoredNative360Panorama\(false\)/,
  'Opening the Waterlogging page must build the 3D road-water scene automatically'
);

const renderer = extractFunction('native360EnsureRenderer');
assert.match(renderer, /pitch:-\.14/, 'Initial camera must angle down enough to show the road surface');
const reset = binder.match(/renderer\.yaw=0;renderer\.pitch=([^;]+);renderer\.fov=([^;]+);/);
assert.ok(reset, 'Reset view must restore the road-water camera');
assert.equal(reset[1], '-.14');

const helpers = [
  extractFunction('native360LocalPoint'),
  extractFunction('native360AddTriangle'),
  extractFunction('native360AddQuad'),
  extractFunction('native360SceneMesh')
].join('\n');
const buildMesh = new Function(helpers + '\nreturn native360SceneMesh;')();

const roads = [{
  terrainBand: 'low',
  tags: { highway: 'residential' },
  geometry: [{ lat: 0, lon: 0 }, { lat: 0.001, lon: 0.001 }]
}];
const dryMesh = buildMesh({ roads, buildings: [] }, { lat: 0, lon: 0 }, {
  waterDepthMm: 0,
  waterEnabled: true
});
const wetMesh = buildMesh({ roads, buildings: [] }, { lat: 0, lon: 0 }, {
  waterDepthMm: 25,
  waterEnabled: true
});
const disabledMesh = buildMesh({ roads, buildings: [] }, { lat: 0, lon: 0 }, {
  waterDepthMm: 25,
  waterEnabled: false
});

assert.ok(wetMesh.positions.length > dryMesh.positions.length, 'A positive water estimate must add visible road-surface geometry');
assert.equal(disabledMesh.positions.length, dryMesh.positions.length, 'Turning the water surface off must remove only its visual geometry');
let blueVertices = 0;
let visibleWaterAlpha = 0;
for (let index = 0; index < wetMesh.colors.length; index += 3) {
  const isBlue = Math.abs(wetMesh.colors[index] - 0.015) < 1e-6
    && Math.abs(wetMesh.colors[index + 1] - 0.48) < 1e-6
    && Math.abs(wetMesh.colors[index + 2] - 0.78) < 1e-6;
  if (isBlue) {
    blueVertices += 1;
    visibleWaterAlpha = Math.max(visibleWaterAlpha, wetMesh.alphas[index / 3]);
  }
}
assert.ok(blueVertices >= 6, 'Positive water estimate must create the blue surface triangles');
assert.ok(visibleWaterAlpha >= 0.3, 'Blue surface must remain visually legible for small positive estimates');

console.log('FORECASTRA 3D water-view tests passed.');
