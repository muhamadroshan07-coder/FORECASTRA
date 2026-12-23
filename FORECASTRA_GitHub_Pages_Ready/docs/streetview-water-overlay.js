/* FORECASTRA · Street View water overlay
 * Separate transparent WebGL canvas over a provider-owned viewer.
 * It never reads, captures, changes, saves or exports provider imagery.
 *
 * Usage:
 *   const overlay = FORECASTRA_SV_WATER.attach(panoramaAdapter, container);
 *   overlay.set({ depthM: 0.30, rainMmH: 35, camHeightM: 2.5, maxDistM: 22 });
 *   overlay.destroy();
 */
(function (root) {
  'use strict';

  const VERT = \`#version 100
attribute vec2 aPos;
varying vec2 vNdc;
void main(){ vNdc = aPos; gl_Position = vec4(aPos, 0.0, 1.0); }\`;

  const FRAG = \`#version 100
precision highp float;
varying vec2 vNdc;
uniform float uYaw, uPitch, uTanHalfFovX, uAspect;
uniform float uFreeboard;
uniform float uDepthM;
uniform float uMaxDist;
uniform float uTime, uRain;
float hash(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float noise(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.0-2.0*f);
  return mix(mix(hash(i),hash(i+vec2(1.0,0.0)),f.x), mix(hash(i+vec2(0.0,1.0)),hash(i+vec2(1.0,1.0)),f.x), f.y); }
void main(){
  vec3 d = normalize(vec3(vNdc.x * uTanHalfFovX, vNdc.y * uTanHalfFovX / uAspect, -1.0));
  float cp = cos(uPitch), sp = sin(uPitch);
  d = vec3(d.x, d.y*cp - d.z*sp, d.y*sp + d.z*cp);
  float cy = cos(uYaw), sy = sin(uYaw);
  d = vec3(d.x*cy - d.z*sy, d.y, d.x*sy + d.z*cy);
  if (d.y >= -0.002 || uDepthM <= 0.005) { gl_FragColor = vec4(0.0); return; }
  float t = uFreeboard / -d.y;
  vec2 p = d.xz * t;
  float fade = 1.0 - smoothstep(uMaxDist * 0.6, uMaxDist, t);
  if (fade <= 0.0) { gl_FragColor = vec4(0.0); return; }
  vec2 r = vec2(noise(p*0.9 + uTime*0.35), noise(p*0.9 - uTime*0.3)) - 0.5;
  r += (vec2(noise(p*7.0 + uTime*3.0), noise(p*7.0 - uTime*2.7)) - 0.5) * uRain * 0.6;
  float cosT = -d.y + r.x * 0.08;
  float fresnel = 0.02 + 0.98 * pow(clamp(1.0 - cosT, 0.0, 1.0), 5.0);
  vec3 mud  = vec3(0.36, 0.32, 0.24);
  vec3 sky  = vec3(0.62, 0.66, 0.70);
  vec3 col  = mix(mud, sky, fresnel * 0.85);
  col *= 0.92 + 0.16 * (r.x - r.y);
  col += pow(max(0.0, r.x + r.y - 0.25), 3.0) * 0.35 * (1.0 - fade * 0.3);
  float body = clamp(0.35 + uDepthM * 1.6, 0.35, 0.92);
  float alpha = mix(body, 0.95, fresnel) * fade;
  gl_FragColor = vec4(col * alpha, alpha);
}\`;

  function compile(gl, type, source) {
    const shader = gl.createShader(type);
    if (!shader) throw new Error('Could not allocate a Street View water shader.');
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
      const error = gl.getShaderInfoLog(shader) || 'Unknown shader compilation error.';
      gl.deleteShader(shader);
      throw new Error(error);
    }
    return shader;
  }

  function attach(panorama, container) {
    if (!panorama || !container) throw new TypeError('A panorama adapter and viewer container are required.');
    const canvas = document.createElement('canvas');
    canvas.className = 'forecastra-sv-water';
    canvas.setAttribute('aria-hidden', 'true');
    Object.assign(canvas.style, {
      position: 'absolute', inset: '0', width: '100%', height: '100%',
      pointerEvents: 'none', zIndex: 2
    });
    if (getComputedStyle(container).position === 'static') container.style.position = 'relative';
    container.appendChild(canvas);
    const gl = canvas.getContext('webgl', { premultipliedAlpha: true, alpha: true, antialias: false });
    if (!gl) {
      canvas.remove();
      return { set() {}, destroy() {}, supported: false };
    }

    let vertex = null, fragment = null, program = null;
    try {
      vertex = compile(gl, gl.VERTEX_SHADER, VERT);
      fragment = compile(gl, gl.FRAGMENT_SHADER, FRAG);
      program = gl.createProgram();
      if (!program) throw new Error('Could not allocate the Street View water program.');
      gl.attachShader(program, vertex);
      gl.attachShader(program, fragment);
      gl.linkProgram(program);
      if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
        throw new Error(gl.getProgramInfoLog(program) || 'Street View water shader program could not link.');
      }
    } catch (error) {
      if (program) gl.deleteProgram(program);
      canvas.remove();
      throw error;
    } finally {
      if (vertex) gl.deleteShader(vertex);
      if (fragment) gl.deleteShader(fragment);
    }

    const buffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1,-1, 1,-1, -1,1, 1,1]), gl.STATIC_DRAW);
    const uniform = name => gl.getUniformLocation(program, name);
    const uniforms = ['uYaw','uPitch','uTanHalfFovX','uAspect','uFreeboard','uDepthM','uMaxDist','uTime','uRain']
      .reduce((out, name) => { out[name] = uniform(name); return out; }, {});
    const position = gl.getAttribLocation(program, 'aPos');
    const options = { depthM: 0, rainMmH: 0, camHeightM: 2.5, maxDistM: 22 };
    let frame = 0, startedAt = performance.now(), destroyed = false;

    function getView() {
      const pov = typeof panorama.getPov === 'function'
        ? panorama.getPov()
        : { heading: 0, pitch: 0, zoom: 1 };
      const heading = Number.isFinite(Number(pov?.heading)) ? Number(pov.heading) : 0;
      const pitch = Number.isFinite(Number(pov?.pitch)) ? Number(pov.pitch) : 0;
      const zoom = Number.isFinite(Number(pov?.zoom)) ? Number(pov.zoom) : 1;
      const horizontalFov = Math.min(170, Math.max(10, 180 / Math.pow(2, zoom))) * Math.PI / 180;
      return {
        yaw: heading * Math.PI / 180,
        pitch: pitch * Math.PI / 180,
        tanHalfFovX: Math.tan(horizontalFov / 2)
      };
    }

    function draw() {
      frame = 0;
      if (destroyed) return;
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      const width = Math.max(1, Math.round(canvas.clientWidth * dpr));
      const height = Math.max(1, Math.round(canvas.clientHeight * dpr));
      if (canvas.width !== width || canvas.height !== height) {
        canvas.width = width;
        canvas.height = height;
      }
      gl.viewport(0, 0, width, height);
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);
      if (options.depthM > 0.005 && options.depthM < options.camHeightM - 0.05) {
        const view = getView();
        gl.useProgram(program);
        gl.enable(gl.BLEND);
        gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
        gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
        gl.enableVertexAttribArray(position);
        gl.vertexAttribPointer(position, 2, gl.FLOAT, false, 0, 0);
        gl.uniform1f(uniforms.uYaw, view.yaw);
        gl.uniform1f(uniforms.uPitch, view.pitch);
        gl.uniform1f(uniforms.uTanHalfFovX, view.tanHalfFovX);
        gl.uniform1f(uniforms.uAspect, width / height);
        gl.uniform1f(uniforms.uFreeboard, options.camHeightM - options.depthM);
        gl.uniform1f(uniforms.uDepthM, options.depthM);
        gl.uniform1f(uniforms.uMaxDist, options.maxDistM);
        gl.uniform1f(uniforms.uTime, (performance.now() - startedAt) / 1000);
        gl.uniform1f(uniforms.uRain, Math.min(1, options.rainMmH / 30));
        gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      }
      if (!document.hidden && options.depthM > 0.005 && options.depthM < options.camHeightM - 0.05) {
        frame = requestAnimationFrame(draw);
      }
    }

    const requestDraw = () => {
      if (destroyed || frame || document.hidden) return;
      frame = requestAnimationFrame(draw);
    };
    const listeners = [];
    if (typeof panorama.addListener === 'function') {
      ['pov_changed', 'zoom_changed', 'pano_changed'].forEach(eventName => {
        const listener = panorama.addListener(eventName, requestDraw);
        if (listener) listeners.push(listener);
      });
    }
    document.addEventListener('visibilitychange', requestDraw);
    window.addEventListener('resize', requestDraw);
    requestDraw();

    return {
      supported: true,
      set(next) {
        if (destroyed) return;
        Object.assign(options, next || {});
        options.depthM = Math.max(0, Number(options.depthM) || 0);
        options.rainMmH = Math.max(0, Number(options.rainMmH) || 0);
        options.camHeightM = Math.max(0.5, Number(options.camHeightM) || 2.5);
        options.maxDistM = Math.max(1, Number(options.maxDistM) || 22);
        requestDraw();
      },
      destroy() {
        if (destroyed) return;
        destroyed = true;
        if (frame) cancelAnimationFrame(frame);
        listeners.forEach(listener => {
          if (typeof listener.remove === 'function') listener.remove();
        });
        document.removeEventListener('visibilitychange', requestDraw);
        window.removeEventListener('resize', requestDraw);
        if (buffer) gl.deleteBuffer(buffer);
        if (program) gl.deleteProgram(program);
        canvas.remove();
      }
    };
  }

  root.FORECASTRA_SV_WATER = Object.freeze({ attach, VERT, FRAG });
})(typeof window !== 'undefined' ? window : globalThis);
