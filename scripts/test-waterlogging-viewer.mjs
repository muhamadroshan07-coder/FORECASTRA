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
const previewMesh = buildMesh({ roads, buildings: [] }, { lat: 0, lon: 0 }, {
  waterDepthMm: 0,
  waterEnabled: true,
  waterPreview: true
});
const wetMesh = buildMesh({ roads, buildings: [] }, { lat: 0, lon: 0 }, {
  waterDepthMm: 25,
  waterEnabled: true
});
const disabledMesh = buildMesh({ roads, buildings: [] }, { lat: 0, lon: 0 }, {
  waterDepthMm: 25,
  waterEnabled: false
});
const emptySceneMesh = buildMesh({ roads: [], buildings: [] }, { lat: 0, lon: 0 }, {
  waterDepthMm: 0,
  waterEnabled: true
});
const noRoadPreviewMesh = buildMesh({ roads: [], buildings: [] }, { lat: 0, lon: 0 }, {
  waterDepthMm: 0,
  waterEnabled: true,
  waterPreview: true
});
const disabledPreviewMesh = buildMesh({ roads: [], buildings: [] }, { lat: 0, lon: 0 }, {
  waterDepthMm: 0,
  waterEnabled: false,
  waterPreview: true
});

assert.ok(previewMesh.positions.length > dryMesh.positions.length, 'Zero model depth must still show an explicitly illustrative blue road-water preview');
assert.ok(wetMesh.positions.length > dryMesh.positions.length, 'A positive water estimate must add visible road-surface geometry');
assert.equal(disabledMesh.positions.length, dryMesh.positions.length, 'Turning the water surface off must remove its visual geometry');
assert.ok(noRoadPreviewMesh.positions.length > emptySceneMesh.positions.length, 'A visible blue preview puddle must be generated when map road data is unavailable');
assert.equal(disabledPreviewMesh.positions.length, emptySceneMesh.positions.length, 'The water toggle must also hide the no-road preview');
const hasBlueSurface = mesh => {
  for (let index = 0; index < mesh.colors.length; index += 3) {
    if (Math.abs(mesh.colors[index] - 0.015) < 1e-6
      && Math.abs(mesh.colors[index + 1] - 0.48) < 1e-6
      && Math.abs(mesh.colors[index + 2] - 0.78) < 1e-6
      && mesh.alphas[index / 3] >= 0.3) return true;
  }
  return false;
};
assert.ok(hasBlueSurface(previewMesh), 'The no-depth preview must use visible blue surface triangles');
assert.ok(hasBlueSurface(noRoadPreviewMesh), 'The fallback preview must remain blue without mapped roads');
assert.ok(hasBlueSurface(wetMesh), 'Positive model depth must create blue road-surface triangles');

const depthUpdater = extractFunction('updateWaterloggingNative360Depth');
assert.match(depthUpdater, /toggle\.disabled=false/, 'The water preview toggle must remain available when the model returns zero');
assert.match(depthUpdater, /waterPreview:!modelledRoadSurface/, 'No-depth and unmapped-road states must request the illustrative preview');
assert.match(depthUpdater, /ILLUSTRATIVE WATER PREVIEW/, 'The visual-only preview must be labelled distinctly from modelled water');
assert.match(depthUpdater, /calibratedPointFit/, 'A positive water-equivalent result must not be presented as a point-depth estimate without local calibration');
assert.match(depthUpdater, /CALIBRATED POINT DEPTH · SCHEMATIC/, 'A calibrated point fit must remain explicitly schematic in the mapped 3D scene');
assert.match(depthUpdater, /mappedRoadsAvailable&&calibratedPointFit/, 'Mapped road geometry alone must never activate a calibrated depth overlay');

console.log('FORECASTRA 3D water-view tests passed.');
