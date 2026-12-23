/* FORECASTRA water-realism helpers.
 * Terrain redistribution is a visual screening step over a DEM grid. It is not
 * a hydraulic solver and does not infer kerbs, drains, underpasses or flow routes.
 */
(function attachForecastraWaterRealism(root) {
  'use strict';

  function fillToVolume(heights, cellAreaM2, volumeM3) {
    if (!Array.isArray(heights) && !ArrayBuffer.isView(heights)) throw new TypeError('Terrain heights must be an array.');
    if (!(Number.isFinite(cellAreaM2) && cellAreaM2 > 0)) throw new RangeError('Cell area must be greater than zero.');
    if (!(Number.isFinite(volumeM3) && volumeM3 >= 0)) throw new RangeError('Water volume must be a finite non-negative number.');
    const valid = Array.from(heights, Number).filter(Number.isFinite);
    if (!valid.length) throw new Error('Terrain grid is empty.');
    const minH = Math.min(...valid), maxH = Math.max(...valid);
    const stored = level => valid.reduce((sum, z) => sum + Math.max(0, level - z), 0) * cellAreaM2;
    if (volumeM3 === 0) return makeResult(minH);
    let lo = minH, hi = maxH + volumeM3 / (cellAreaM2 * valid.length);
    for (let i = 0; i < 64; i += 1) {
      const mid = (lo + hi) / 2;
      if (stored(mid) < volumeM3) lo = mid;
      else hi = mid;
    }
    return makeResult((lo + hi) / 2);
    function makeResult(levelM) {
      const depths = Array.from(heights, z => Number.isFinite(Number(z)) ? Math.max(0, levelM - Number(z)) : 0);
      return {
        levelM,
        wetCells: depths.filter(depth => depth > 0.005).length,
        maxDepthM: Math.max(0, ...depths),
        depths,
        storedVolumeM3: depths.reduce((sum, depth) => sum + depth, 0) * cellAreaM2,
        depthAt(index) { return depths[index] ?? 0; }
      };
    }
  }

  function interpolateGridHeight(grid, x, z) {
    if (!grid || !Array.isArray(grid.heights) || !Number.isFinite(x) || !Number.isFinite(z)) return null;
    const size = Number(grid.size), spacing = Number(grid.spacing);
    if (!Number.isInteger(size) || size < 2 || !(spacing > 0) || grid.heights.length !== size * size) return null;
    const originX = Number(grid.originX ?? -((size - 1) * spacing) / 2);
    const originZ = Number(grid.originZ ?? -((size - 1) * spacing) / 2);
    const gx = Math.max(0, Math.min(size - 1, (x - originX) / spacing));
    const gz = Math.max(0, Math.min(size - 1, (z - originZ) / spacing));
    const x0 = Math.floor(gx), z0 = Math.floor(gz), x1 = Math.min(size - 1, x0 + 1), z1 = Math.min(size - 1, z0 + 1);
    const tx = gx - x0, tz = gz - z0;
    const s = [Number(grid.heights[z0 * size + x0]), Number(grid.heights[z0 * size + x1]), Number(grid.heights[z1 * size + x0]), Number(grid.heights[z1 * size + x1])];
    if (!s.every(Number.isFinite)) return null;
    return (s[0] * (1 - tx) + s[1] * tx) * (1 - tz) + (s[2] * (1 - tx) + s[3] * tx) * tz;
  }

  function buildWaterFill(grid, waterEquivalentDepthMm) {
    const depthM = Math.max(0, Number(waterEquivalentDepthMm) || 0) / 1000;
    if (!grid || !Array.isArray(grid.heights)) throw new Error('Terrain grid is unavailable.');
    const size = Number(grid.size), spacing = Number(grid.spacing);
    if (!Number.isInteger(size) || size < 2 || !(spacing > 0) || grid.heights.length !== size * size) throw new Error('Terrain grid dimensions are invalid.');
    const cellHeights = [];
    for (let row = 0; row < size - 1; row += 1) {
      for (let col = 0; col < size - 1; col += 1) {
        const a = Number(grid.heights[row * size + col]), b = Number(grid.heights[row * size + col + 1]);
        const c = Number(grid.heights[(row + 1) * size + col]), d = Number(grid.heights[(row + 1) * size + col + 1]);
        cellHeights.push([a, b, c, d].every(Number.isFinite) ? (a + b + c + d) / 4 : NaN);
      }
    }
    const cellAreaM2 = spacing * spacing, sceneAreaM2 = cellAreaM2 * cellHeights.length;
    const fill = fillToVolume(cellHeights, cellAreaM2, depthM * sceneAreaM2);
    return { ...fill, depthM, cellAreaM2, sceneAreaM2, cellHeights };
  }

  // Decode Mapillary's base64 Mapbox Vector Tile polygon geometry without a dependency.
  function decodeMapillaryDetectionGeometry(base64String) {
    try {
      if (typeof atob !== 'function' || typeof base64String !== 'string') return [];
      const bytes = Uint8Array.from(atob(base64String), char => char.charCodeAt(0));
      let offset = 0;
      const readVarint = end => {
        let value = 0, shift = 0;
        while (offset < end && shift < 35) {
          const byte = bytes[offset++]; value |= (byte & 0x7f) << shift;
          if ((byte & 0x80) === 0) return value >>> 0;
          shift += 7;
        }
        throw new Error('Invalid vector-tile varint.');
      };
      const skipField = (wire, end) => {
        if (wire === 0) readVarint(end);
        else if (wire === 1) offset += 8;
        else if (wire === 2) offset += readVarint(end);
        else if (wire === 5) offset += 4;
        else throw new Error('Unsupported vector-tile wire type.');
        if (offset > end) throw new Error('Vector-tile field exceeds its message.');
      };
      const readMessage = (end, handler) => {
        while (offset < end) {
          const tag = readVarint(end), field = tag >>> 3, wire = tag & 7;
          if (wire === 2) {
            const length = readVarint(end), fieldEnd = offset + length;
            if (fieldEnd > end) throw new Error('Invalid vector-tile length.');
            handler(field, wire, fieldEnd);
            if (offset < fieldEnd) offset = fieldEnd;
          } else handler(field, wire, end);
        }
      };
      const decodeCommands = commands => {
        const rings = []; let ring = [], x = 0, y = 0, index = 0;
        const zigzag = value => (value >>> 1) ^ (-(value & 1));
        while (index < commands.length) {
          const command = commands[index++], id = command & 7, count = command >>> 3;
          if (id === 1 || id === 2) {
            for (let i = 0; i < count; i += 1) {
              if (index + 1 >= commands.length) return rings;
              x += zigzag(commands[index++]); y += zigzag(commands[index++]);
              if (id === 1) { if (ring.length >= 3) rings.push(ring); ring = []; }
              ring.push([x, y]);
            }
          } else if (id === 7) { if (ring.length >= 3) rings.push(ring); ring = []; }
          else return rings;
        }
        if (ring.length >= 3) rings.push(ring);
        return rings;
      };
      const polygons = [];
      readMessage(bytes.length, (field, wire, fieldEnd) => {
        if (field !== 3 || wire !== 2) { skipField(wire, bytes.length); return; }
        let extent = 4096; const featureCommands = [];
        readMessage(fieldEnd, (layerField, layerWire, layerEnd) => {
          if (layerField === 5 && layerWire === 0) extent = readVarint(layerEnd);
          else if (layerField === 2 && layerWire === 2) {
            const commands = [];
            readMessage(layerEnd, (featureField, featureWire, featureEnd) => {
              if (featureField === 4 && featureWire === 2) while (offset < featureEnd) commands.push(readVarint(featureEnd));
              else skipField(featureWire, layerEnd);
            });
            featureCommands.push(commands);
          } else skipField(layerWire, fieldEnd);
        });
        const safeExtent = extent > 0 ? extent : 4096;
        for (const commands of featureCommands) for (const ring of decodeCommands(commands)) {
          polygons.push(ring.map(([x, y]) => [Math.max(0, Math.min(1, x / safeExtent)), Math.max(0, Math.min(1, y / safeExtent))]));
        }
      });
      return polygons;
    } catch (_) { return []; }
  }

  function createRoadMaskCanvas(detections, width, height) {
    if (typeof document === 'undefined' || !Array.isArray(detections)) return null;
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.floor(width)); canvas.height = Math.max(1, Math.floor(height));
    const context = canvas.getContext('2d');
    if (!context) return null;
    context.fillStyle = '#000'; context.fillRect(0, 0, canvas.width, canvas.height);
    let count = 0;
    const isRoadSurface = value => value === 'construction--flat--road' ||
      value === 'construction--flat--sidewalk' || value === 'construction--flat--crosswalk-plain' || value.startsWith('marking--');
    for (const detection of detections) {
      if (!isRoadSurface(String(detection?.value || ''))) continue;
      for (const ring of decodeMapillaryDetectionGeometry(detection.geometry)) {
        if (ring.length < 3) continue;
        context.beginPath();
        ring.forEach(([x, y], index) => index === 0 ? context.moveTo(x * canvas.width, y * canvas.height) : context.lineTo(x * canvas.width, y * canvas.height));
        context.closePath(); context.fillStyle = '#fff';
        try { context.fill('evenodd'); } catch (_) { context.fill(); }
        count += 1;
      }
    }
    return count ? { canvas, polygonCount: count } : null;
  }

  const PANORAMA_WATER_FRAG = `
#version 100
precision mediump float;
uniform sampler2D uPhoto;
uniform sampler2D uMask;
uniform float uHasMask;
uniform float uDepthM;
uniform float uCamHeightM;
uniform float uTime;
uniform float uRainMmH;
varying vec2 vUv;
const float PI = 3.14159265;
float hash(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float noise(vec2 p){
  vec2 i = floor(p), f = fract(p); f = f*f*(3.0-2.0*f);
  return mix(mix(hash(i), hash(i+vec2(1.0,0.0)), f.x), mix(hash(i+vec2(0.0,1.0)), hash(i+vec2(1.0,1.0)), f.x), f.y);
}
void main(){
  vec4 photo = texture2D(uPhoto, vUv);
  float lat = (0.5 - vUv.y) * PI;
  float down = -sin(lat);
  float freeboard = uCamHeightM - uDepthM;
  if (uDepthM <= 0.005 || down <= 0.0 || freeboard <= 0.05) { gl_FragColor = photo; return; }
  float mask = uHasMask > 0.5 ? texture2D(uMask, vUv).r : 1.0;
  float horizonFade = smoothstep(0.0, 0.06, down);
  float a = mask * horizonFade;
  if (a <= 0.001) { gl_FragColor = photo; return; }
  float dist = freeboard / max(down, 1e-3);
  float lon = (vUv.x - 0.5) * 2.0 * PI;
  vec2 p = vec2(cos(lon), sin(lon)) * dist;
  float rain = clamp(uRainMmH / 30.0, 0.0, 1.0);
  vec2 ripple = vec2(noise(p * 1.7 + uTime * 0.6), noise(p * 1.7 - uTime * 0.5)) - 0.5;
  ripple += (vec2(noise(p * 6.0 + uTime * 2.0), noise(p * 6.0 - uTime * 2.3)) - 0.5) * rain;
  vec2 refUv = vec2(vUv.x, 1.0 - vUv.y) + ripple * 0.012 / max(dist * 0.15, 1.0);
  vec3 reflection = texture2D(uPhoto, clamp(refUv, 0.0, 1.0)).rgb;
  float fresnel = 0.02 + 0.98 * pow(1.0 - down, 5.0);
  vec3 mud = vec3(0.34, 0.31, 0.24);
  float path = uDepthM / max(down, 0.15);
  float clarity = exp(-path * 6.0);
  vec3 seen = mix(mud, photo.rgb * 0.8, clarity);
  vec3 water = mix(seen, reflection * 0.9, fresnel);
  water += pow(max(0.0, ripple.x + ripple.y), 3.0) * 0.25;
  float deepOpacity = clamp(0.24 + uDepthM * 0.32, 0.24, 0.88);
  gl_FragColor = vec4(mix(photo.rgb, water, a * deepOpacity), 1.0);
}`;

  const SCENE_VERTEX_SHADER = `#version 100
attribute vec3 aPosition;
attribute vec3 aColor;
attribute vec2 aUv;
attribute float aAlpha;
attribute vec3 aNormal;
uniform mat4 uMvp;
uniform mediump float uTime;
uniform mediump float uRainMmH;
uniform mediump float uRenderMode;
varying vec3 vColor;
varying vec2 vUv;
varying float vAlpha;
varying vec3 vNormal;
varying vec3 vWorld;
void main() {
  vec3 position = aPosition;
  if (uRenderMode > 2.5 && uRainMmH > 0.0) {
    position.y = mod(position.y - uTime * (5.0 + uRainMmH * 0.3) + 50.0, 50.0) - 25.0;
  }
  vWorld = position;
  vColor = aColor;
  vUv = aUv;
  vAlpha = aAlpha;
  vNormal = aNormal;
  gl_Position = uMvp * vec4(position, 1.0);
}`;

  const SCENE_FRAGMENT_SHADER = `#version 100
precision mediump float;
uniform float uRenderMode;
uniform float uTime;
uniform float uWaterDepthM;
uniform float uRainMmH;
uniform vec3 uSunDirection;
uniform vec3 uFogColor;
uniform vec3 uSkyColor;
varying vec3 vColor;
varying vec2 vUv;
varying float vAlpha;
varying vec3 vNormal;
varying vec3 vWorld;
void main() {
  if (uRenderMode > 2.5) {
    float density = clamp(uRainMmH / 30.0, 0.0, 1.0);
    gl_FragColor = vec4(vec3(0.60, 0.82, 0.94), vAlpha * density);
    return;
  }
  if (uRenderMode > 1.5) {
    gl_FragColor = vec4(vColor, 1.0);
    return;
  }
  if (uRenderMode > 0.5) {
    float waveA = sin(vWorld.x * 0.075 + uTime * 1.35);
    float waveB = sin(vWorld.z * 0.11 - uTime * 0.92);
    float ripple = (waveA + waveB) * 0.5;
    vec3 normal = normalize(vec3(-waveA * 0.045, 1.0, -waveB * 0.045));
    vec3 viewDirection = normalize(vec3(0.0, 1.7, 0.0) - vWorld);
    float fresnel = 0.04 + 0.72 * pow(1.0 - max(dot(normal, viewDirection), 0.0), 4.0);
    vec3 mud = vec3(0.34, 0.31, 0.24);
    vec3 reflection = mix(uSkyColor, vec3(0.42, 0.59, 0.66), 0.35 + ripple * 0.08);
    vec3 shallow = mix(mud, vec3(0.15, 0.31, 0.35), clamp(uWaterDepthM * 2.4, 0.0, 0.55));
    vec3 waterColor = mix(shallow, reflection, fresnel);
    float opacity = clamp(vAlpha, 0.24, 0.90);
    gl_FragColor = vec4(waterColor, opacity);
    return;
  }
  vec3 n = normalize(vNormal);
  float diffuse = max(dot(n, normalize(uSunDirection)), 0.0);
  float lighting = 0.42 + diffuse * 0.68;
  vec3 litColor = vColor * lighting;
  float fog = smoothstep(260.0, 720.0, length(vWorld));
  gl_FragColor = vec4(mix(litColor, uFogColor, fog), 1.0);
}`;

  const PANORAMA_VERTEX_SHADER = `#version 100
attribute vec3 aPosition;
attribute vec2 aUv;
uniform mat4 uMvp;
varying vec2 vUv;
void main() {
  vUv = aUv;
  gl_Position = uMvp * vec4(aPosition, 1.0);
}`;

  root.FORECASTRA_WATER_REALISM = Object.freeze({
    fillToVolume, interpolateGridHeight, buildWaterFill,
    decodeMapillaryDetectionGeometry, createRoadMaskCanvas,
    SCENE_VERTEX_SHADER, SCENE_FRAGMENT_SHADER, PANORAMA_VERTEX_SHADER, PANORAMA_WATER_FRAG
  });
})(typeof window !== 'undefined' ? window : globalThis);
