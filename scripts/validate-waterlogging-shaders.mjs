import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { spawnSync } from 'node:child_process';

const require = createRequire(import.meta.url);
require('../FORECASTRA_GitHub_Pages_Ready/docs/waterlogging-realism.js');
const shaders = globalThis.FORECASTRA_WATER_REALISM;
assert.ok(shaders, 'water realism shader exports must load');

const sources = [
  ['scene.vert', shaders.SCENE_VERTEX_SHADER, 'vert'],
  ['scene.frag', shaders.SCENE_FRAGMENT_SHADER, 'frag'],
  ['panorama.vert', shaders.PANORAMA_VERTEX_SHADER, 'vert'],
  ['panorama.frag', shaders.PANORAMA_WATER_FRAG, 'frag']
];

const dir = mkdtempSync(join(tmpdir(), 'forecastra-glsl-'));
try {
  for (const [name, source, stage] of sources) {
    assert.ok(typeof source === 'string' && source.includes('#version 100'), name + ' must be GLSL ES 1.00');
    const file = join(dir, name);
    writeFileSync(file, source);
    const result = spawnSync('glslangValidator', ['-S', stage, file], { encoding: 'utf8' });
    if (result.error) throw new Error('glslangValidator is required to compile shaders: ' + result.error.message);
    if (result.status !== 0) throw new Error(name + ' failed GLSL compilation:\n' + result.stdout + result.stderr);
    console.log('Compiled ' + name);
  }
} finally {
  rmSync(dir, { recursive: true, force: true });
}

console.log('All FORECASTRA WebGL1 shaders compiled successfully.');
