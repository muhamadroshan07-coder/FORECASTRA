import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const require = createRequire(import.meta.url);
const { chromium } = require('playwright');
const root = resolve(fileURLToPath(new URL('..', import.meta.url)));
const realismPath = resolve(root, 'FORECASTRA_GitHub_Pages_Ready/docs/waterlogging-realism.js');
const streetViewPath = resolve(root, 'FORECASTRA_GitHub_Pages_Ready/docs/streetview-water-overlay.js');

const browser = await chromium.launch({
  headless: true,
  args: [
    '--enable-webgl',
    '--ignore-gpu-blocklist',
    '--use-gl=angle',
    '--use-angle=swiftshader',
    '--enable-unsafe-swiftshader'
  ]
});

try {
  const page = await browser.newPage();
  await page.setContent('<!doctype html><html><body><canvas id="webgl-test" width="128" height="128"></canvas></body></html>');
  await page.addScriptTag({ path: realismPath });
  await page.addScriptTag({ path: streetViewPath });

  const result = await page.evaluate(() => {
    const canvas = document.getElementById('webgl-test');
    const gl = canvas.getContext('webgl', { alpha: true, premultipliedAlpha: true });
    if (!gl) return { error: 'Headless Chromium did not provide a WebGL1 context.' };

    const compile = (name, type, source) => {
      const shader = gl.createShader(type);
      gl.shaderSource(shader, source);
      gl.compileShader(shader);
      const ok = gl.getShaderParameter(shader, gl.COMPILE_STATUS);
      const log = gl.getShaderInfoLog(shader) || '';
      if (!ok) throw new Error(name + ' compile error: ' + log);
      return shader;
    };

    const link = (name, vertexSource, fragmentSource) => {
      const vertex = compile(name + ' vertex', gl.VERTEX_SHADER, vertexSource);
      const fragment = compile(name + ' fragment', gl.FRAGMENT_SHADER, fragmentSource);
      const program = gl.createProgram();
      gl.attachShader(program, vertex);
      gl.attachShader(program, fragment);
      gl.linkProgram(program);
      const ok = gl.getProgramParameter(program, gl.LINK_STATUS);
      const log = gl.getProgramInfoLog(program) || '';
      gl.deleteShader(vertex);
      gl.deleteShader(fragment);
      gl.deleteProgram(program);
      if (!ok) throw new Error(name + ' link error: ' + log);
      return name + ' linked';
    };

    const realism = window.FORECASTRA_WATER_REALISM;
    const street = window.FORECASTRA_SV_WATER;
    if (!realism || !street) throw new Error('Water shader globals were not loaded.');

    if (!/uniform\s+mediump\s+float\s+uTime/.test(realism.SCENE_VERTEX_SHADER) ||
        !/uniform\s+mediump\s+float\s+uRainMmH/.test(realism.SCENE_VERTEX_SHADER) ||
        !/uniform\s+mediump\s+float\s+uRenderMode/.test(realism.SCENE_VERTEX_SHADER)) {
      throw new Error('Shared scene uniforms must explicitly use mediump float precision in the vertex shader.');
    }

    return [
      link('scene WebGL1', realism.SCENE_VERTEX_SHADER, realism.SCENE_FRAGMENT_SHADER),
      link('panorama WebGL1', realism.PANORAMA_VERTEX_SHADER, realism.PANORAMA_WATER_FRAG),
      link('Street View overlay WebGL1', street.VERT, street.FRAG)
    ];
  });

  if (result?.error) throw new Error(result.error);
  for (const item of result) console.log(item);
  console.log('All WebGL1 shader pairs compiled and linked in headless Chromium.');
} finally {
  await browser.close();
}
