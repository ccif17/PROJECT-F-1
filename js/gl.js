'use strict';
// 2.5D renderer. A tilted perspective camera over painted ground, Blender-made props drawn as
// instances, and flat sprites that stand upright in the scene. Units are map tiles: x east, y up, z south.
const R3 = (() => {
  const cvs = document.createElement('canvas'); let gl; try { gl = cvs.getContext('webgl2', { antialias: false, alpha: true, premultipliedAlpha: false, powerPreference: 'high-performance' }); } catch {} if (!gl) return { ok: false };
  const PH = .55, WET = -.3; // ledge height, water level
  const mk = (vs, fs) => { const p = gl.createProgram(); for (const [t, s] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]]) { const h = gl.createShader(t); gl.shaderSource(h, s); gl.compileShader(h); if (!gl.getShaderParameter(h, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(h)); gl.attachShader(p, h); } gl.linkProgram(p); const u = {}, a = {}; for (let i = 0; i < gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i++) { const n = gl.getActiveUniform(p, i).name; u[n] = gl.getUniformLocation(p, n); } for (let i = 0; i < gl.getProgramParameter(p, gl.ACTIVE_ATTRIBUTES); i++) { const n = gl.getActiveAttrib(p, i).name; a[n] = gl.getAttribLocation(p, n); } return { p, u, a }; };
  const FOG = 'uniform vec3 uFog; uniform vec2 uFogR; vec3 fogged(vec3 c, float d) { return mix(c, uFog, clamp((d - uFogR.x) / uFogR.y, 0., .7)); }\n';
  const solid = mk(`attribute vec3 p; attribute float tile; attribute vec2 uv; attribute vec4 c; attribute vec4 ip; attribute vec3 it;
    uniform mat4 uVP; uniform float uT, uSpin; uniform vec3 uPush; varying vec2 vUv; varying float vTile, vD; varying vec3 vC;
    void main() { vec3 q = p / 512.; float s = sin(uSpin), k = cos(uSpin); q.xy = vec2(q.x * k - q.y * s, q.x * s + q.y * k); vec3 w = q * ip.w + ip.xyz;
      w.x += sin(uT * 1.7 + ip.x * 1.3 + ip.z * .8) * c.a * .05; vec2 d = w.xz - uPush.xz; float l = length(d); if (c.a > .01 && l < .75) w.xz += d / max(l, .1) * (.75 - l) * c.a * .55 * step(q.y, 1.) * uPush.y;
      gl_Position = uVP * vec4(w, 1.); vUv = uv / 8.; vTile = tile; vC = c.rgb * it; vD = gl_Position.w; }`,
    `precision highp float; uniform sampler2D uTex; varying vec2 vUv; varying float vTile, vD; varying vec3 vC; ${FOG}
    void main() { float i = floor(vTile + .5); vec2 o = vec2(mod(i, 8.), floor(i / 8.)) * 32.; vec4 t = texture2D(uTex, (o + floor(mod(vUv, 32.)) + .5) / 256.); if (t.a < .5) discard; gl_FragColor = vec4(fogged(t.rgb * vC, vD), 1.); }`);
  const flat = mk(`attribute vec2 q; uniform mat4 uVP; uniform vec4 uRect, uUv; uniform float uY, uHillOn, uAxis; uniform vec2 uHillN; uniform sampler2D uHill; varying vec2 vUv; varying vec3 vW; varying float vD; void main() { float a = mix(uRect.x, uRect.z, q.x), b = mix(uRect.y, uRect.w, q.y); vW = uAxis < .5 ? vec3(a, uY, b) : uAxis < 1.5 ? vec3(a, b, uY) : vec3(uY, b, a); if (uHillOn > .5) vW.y += texture2D(uHill, (floor(vW.xz / 2. + .5) + .5) / uHillN).r * 8.; vUv = mix(uUv.xy, uUv.zw, q); gl_Position = uVP * vec4(vW, 1.); vD = gl_Position.w; }`,
    `precision highp float; uniform sampler2D uTex, uMask, uNoise; uniform int uMode; uniform vec4 uCol; uniform vec3 uA, uB, uC; uniform float uT; uniform vec2 uWet; varying vec2 vUv; varying vec3 vW; varying float vD; ${FOG}
    void main() { vec3 c; float al = 1.; vec2 uv = vUv;
      if (uMode == 4) { vec2 d = vUv * 2. - 1.; float r = dot(d, d); if (r > 1.) discard; gl_FragColor = vec4(uCol.rgb, uCol.a * (r > .78 ? .55 : 1.)); return; }
      if (uMode == 3) { uv = vec2(vUv.x, min(vUv.y * uWet.x, .999)); vec4 k4 = texture2D(uMask, uv); float L = k4.b; vec3 A = mix(vec3(.16, .44, .68), uA, k4.a), B = mix(vec3(.27, .63, .85), uB, k4.a), C = mix(vec3(.94, 1., 1.), uC, k4.a); vec2 w = floor(vW.xz * 24.) / 24.; float n = texture2D(uNoise, w * vec2(.11, .17) + vec2(uT * .012, uT * .02)).r + texture2D(uNoise, w * vec2(.19, .12) - vec2(uT * .016, uT * .009)).r;
        c = n > 1.16 ? mix(B, C, .35) : n < .86 ? A : B; float ring = abs(n - 1.02); if (ring < .012) c = mix(B, C, .8); if (L < .69 + .05 * sin(uT * 1.4 + n * 7.) && L > .01) c = mix(B, C, L < .62 ? 1. : .6); gl_FragColor = vec4(fogged(c, vD), 1.); return; }
      if (uMode == 7) { vec2 w = floor(vec2(vW.x + vW.z, vW.y) * 24.) / 24.; float n = texture2D(uNoise, w * vec2(.21, .5)).r, n2 = texture2D(uNoise, w * vec2(.7, 1.9) + .3).r, s = w.y * 1.7 + n * 1.5, k = floor(s), f = fract(s); c = mix(uB, uA, clamp(.28 + n2 * .55 + mod(k, 2.) * .2 + f * .14, 0., 1.)); if (f < .13) c *= .68; if (abs(fract((w.x + k * 1.7 + n2) * .55) - .5) < .025) c *= .74; if (uCol.r - w.y < .16) c = mix(c, uC, .8); gl_FragColor = vec4(fogged(c * (uCol.a), vD), 1.); return; }
      if (uMode == 5) { gl_FragColor = vec4(fogged(uCol.rgb, vD), 1.); return; }
      vec4 m = texture2D(uMask, uv); if (uMode == 0 || uMode == 1) { if (m.r < .5) discard; } else if (m.g < .5) discard;
      if (uMode == 1 || uMode == 2) { float n = texture2D(uNoise, vW.xz * .7 + vec2(uY2(vW.y), 0.)).r; c = mix(uB, uA, clamp(uCol.a + (n - .5) * .7, 0., 1.)); } else c = texture2D(uTex, uv).rgb;
      gl_FragColor = vec4(fogged(c, vD), al); }`.replace('void main()', 'float uY2(float y) { return y * 3.1; }\n    void main()'));
  const card = mk(`attribute vec2 q; uniform mat4 uVP; uniform vec3 uBase, uUp; uniform vec4 uSize, uUv; uniform float uTilt, uFlip; varying vec2 vUv; varying float vD;
    void main() { vec2 o = vec2((q.x - .5) * uSize.x, (1. - q.y) * uSize.y); float s = sin(uTilt), k = cos(uTilt); o = vec2(o.x * k - o.y * s, o.x * s + o.y * k); o.y += uSize.z; vec3 b = uBase + vec3(o.x, 0., 0.); vec4 a = uVP * vec4(b + uUp * o.y, 1.), d = uVP * vec4(b + vec3(0., max(o.y, 0.) + .04, .05), 1.);
      gl_Position = vec4(a.xy, d.z / d.w * a.w, a.w); vUv = mix(uUv.xy, uUv.zw, vec2(uFlip > .5 ? 1. - q.x : q.x, q.y)); vD = a.w; }`,
    `precision highp float; uniform sampler2D uTex; uniform vec4 uCol; varying vec2 vUv; varying float vD; ${FOG} void main() { vec4 t = texture2D(uTex, vUv); if (t.a < .5) discard; gl_FragColor = vec4(fogged(mix(t.rgb, uCol.rgb, uCol.a), vD), 1.); }`);

  const tex = (src, o = {}) => { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); if (o.w) gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, o.w, o.h, 0, gl.RGBA, gl.UNSIGNED_BYTE, src); else gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, src); const wr = o.repeat ? gl.REPEAT : gl.CLAMP_TO_EDGE; gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, wr); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, wr); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, o.soft ? gl.LINEAR : gl.NEAREST); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, o.soft ? gl.LINEAR : gl.NEAREST); return t; };
  const quad = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, quad); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([0, 0, 1, 0, 0, 1, 1, 1]), gl.STATIC_DRAW);
  const inst = gl.createBuffer(), models = {}, cards = new Map(), c01 = s => hex(s).map(v => v / 255); let atlas, noiseT, cam;

  /** Camera looking at (x, y, z) from distance D, pitched p radians below the horizon. foc is in game pixels. */
  function aim(W, H, { x, y = 0, z, D, p, foc, oy = 0, near = 1, far = 90 }) {
    const s = Math.sin(p), c = Math.cos(p), ex = x, ey = y + D * s, ez = z + D * c, fx = 2 * foc / W, fy = 2 * foc / H, A = (far + near) / (far - near), B = -2 * far * near / (far - near), o = 2 * oy / H;
    const r0 = [fx, 0, 0, -fx * ex], f = [0, -s, -c, s * ey + c * ez], u = [0, c, -s, -c * ey + s * ez], r1 = u.map((v, i) => v * fy + f[i] * o), r2 = f.map((v, i) => v * A + (i === 3 ? B : 0));
    cam = { W, H, s, c, ex, ey, ez, foc, oy, vp: new Float32Array([0, 1, 2, 3].flatMap(i => [r0[i], r1[i], r2[i], f[i]])) }; return cam;
  }
  const project = (x, y, z) => { const dx = x - cam.ex, dy = y - cam.ey, dz = z - cam.ez, d = -cam.s * dy - cam.c * dz, v = cam.c * dy - cam.s * dz; return { x: cam.W / 2 + cam.foc * dx / d, y: cam.H / 2 - cam.foc * v / d - cam.oy, k: cam.foc / d / T, d }; };
  const unproject = (sx, sy, py = 0) => { const a = (sx - cam.W / 2) / cam.foc, b = (cam.H / 2 - cam.oy - sy) / cam.foc, dy = -cam.s + b * cam.c, dz = -cam.c - b * cam.s, t = (py - cam.ey) / dy; return [cam.ex + a * t, cam.ez + dz * t]; };

  function load() {
    return new Promise((ok, no) => { const im = new Image(); im.onerror = no; im.onload = () => {
      atlas = tex(im); const n = new Uint8Array(128 * 128 * 4); noiseTab.forEach((v, i) => n.fill(Math.round(v * 255), i * 4, i * 4 + 4)); noiseT = tex(n, { w: 128, h: 128, repeat: 1, soft: 1 });
      for (const k in MODELS3D) { const b = Uint8Array.from(atob(MODELS3D[k]), c => c.charCodeAt(0)), v = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, v); gl.bufferData(gl.ARRAY_BUFFER, b, gl.STATIC_DRAW); models[k] = { v, n: b.length / 16, list: [] }; } ok(); }; im.src = ATLAS3D; });
  }
  const cardTex = im => { let t = cards.get(im); if (!t) cards.set(im, t = tex(im)); return t; };
  const put = (name, x, y, z, s = 1, t = WHITE) => { const m = models[name]; if (m) m.list.push(x, y, z, s, t[0], t[1], t[2]); }, WHITE = [1, 1, 1];
  const use = (P, t, fog) => { gl.useProgram(P.p); gl.uniformMatrix4fv(P.u.uVP, false, cam.vp); if (P.u.uT) gl.uniform1f(P.u.uT, t % 1000); gl.uniform3fv(P.u.uFog, fog.c); gl.uniform2f(P.u.uFogR, fog.a, fog.b); };
  const quadOn = P => { for (let i = 0; i < 7; i++) { gl.vertexAttribDivisor(i, 0); gl.disableVertexAttribArray(i); } gl.bindBuffer(gl.ARRAY_BUFFER, quad); gl.enableVertexAttribArray(P.a.q); gl.vertexAttribPointer(P.a.q, 2, gl.FLOAT, false, 0, 0); };
  const begin = (Q, sky) => { const w = Math.round(cam.W * Q), h = Math.round(cam.H * Q); if (cvs.width !== w || cvs.height !== h) { cvs.width = w; cvs.height = h; } gl.viewport(0, 0, w, h); gl.disable(gl.BLEND); gl.enable(gl.DEPTH_TEST); gl.depthMask(true); gl.clearColor(...(sky || [0, 0, 0]), sky ? 1 : 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); };
  function flush(t, fog, push = [0, 0, 0], spin = {}) { // draw everything that was put()
    use(solid, t, fog); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, atlas); gl.uniform1i(solid.u.uTex, 0); gl.uniform3fv(solid.u.uPush, push); const a = solid.a;
    for (const i of Object.values(a)) gl.enableVertexAttribArray(i);
    for (const k in models) { const m = models[k]; if (!m.list.length) continue; gl.uniform1f(solid.u.uSpin, spin[k] || 0);
      gl.bindBuffer(gl.ARRAY_BUFFER, m.v); for (const [n, c, ty, nm, o] of [['p', 3, gl.SHORT, false, 0], ['tile', 1, gl.SHORT, false, 6], ['uv', 2, gl.SHORT, false, 8], ['c', 4, gl.UNSIGNED_BYTE, true, 12]]) { gl.vertexAttribPointer(a[n], c, ty, nm, 16, o); gl.vertexAttribDivisor(a[n], 0); }
      gl.bindBuffer(gl.ARRAY_BUFFER, inst); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(m.list), gl.STREAM_DRAW); gl.vertexAttribPointer(a.ip, 4, gl.FLOAT, false, 28, 0); gl.vertexAttribPointer(a.it, 3, gl.FLOAT, false, 28, 16); gl.vertexAttribDivisor(a.ip, 1); gl.vertexAttribDivisor(a.it, 1);
      gl.drawArraysInstanced(gl.TRIANGLES, 0, m.n, m.list.length / 7); m.list.length = 0; }
  }
  function plane(mode, rect, y, { g, col = [0, 0, 0, 0], a, b, c, wet = 1, uv = [0, 0, 1, 1], hill = false, axis = 0 } = {}) {
    const u = flat.u; gl.uniform1i(u.uMode, mode); gl.uniform4f(u.uRect, ...rect); gl.uniform1f(u.uY, y); gl.uniform4f(u.uCol, ...col); if (a) gl.uniform3fv(u.uA, a); if (b) gl.uniform3fv(u.uB, b); if (c) gl.uniform3fv(u.uC, c); gl.uniform2f(u.uWet, wet, 0);
    if (g) { gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, g.tex); gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, g.mask); }
    gl.uniform4f(u.uUv, ...uv); gl.uniform1f(u.uAxis, axis); gl.uniform1f(u.uHillOn, hill ? 1 : 0); if (!hill) { gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); return; }
    gl.bindBuffer(gl.ARRAY_BUFFER, mesh); gl.vertexAttribPointer(flat.a.q, 2, gl.FLOAT, false, 0, 0); gl.drawArrays(gl.TRIANGLES, 0, MESHN); gl.bindBuffer(gl.ARRAY_BUFFER, quad); gl.vertexAttribPointer(flat.a.q, 2, gl.FLOAT, false, 0, 0);
  }
  /** Rolling ground: one height (0 to 8) for every second tile corner. */
  const mesh = gl.createBuffer(), MX = 14, MY = 11, MESHN = MX * MY * 6; { const v = []; for (let y = 0; y < MY; y++) for (let x = 0; x < MX; x++) for (const [a, b] of [[0, 0], [1, 0], [0, 1], [1, 0], [1, 1], [0, 1]]) v.push((x + a) / MX, (y + b) / MY); gl.bindBuffer(gl.ARRAY_BUFFER, mesh); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(v), gl.STATIC_DRAW); }
  let hillT = null, hillN = [1, 1]; const setHills = (h, w, n) => { const d = new Uint8Array(w * n * 4); h.forEach((v, i) => { d[i * 4] = Math.round(v / 8 * 255); d[i * 4 + 3] = 255; }); hillT = tex(d, { w, h: n }); hillN = [w, n]; };
  function planes(t, fog) { use(flat, t, fog); quadOn(flat); gl.uniform1i(flat.u.uTex, 0); gl.uniform1i(flat.u.uMask, 1); gl.uniform1i(flat.u.uNoise, 2); gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, noiseT); gl.uniform1i(flat.u.uHill, 3); gl.activeTexture(gl.TEXTURE3); gl.bindTexture(gl.TEXTURE_2D, hillT || noiseT); gl.uniform2f(flat.u.uHillN, ...hillN); gl.activeTexture(gl.TEXTURE0); }
  const wall = (axis, u0, u1, at, top, bot, o) => plane(7, [u0, top, u1, bot], at, { ...o, axis, col: [top, 0, 0, o.k || 1] });
  const blend = v => { if (v) { gl.enable(gl.BLEND); gl.blendFuncSeparate(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA, gl.ONE, gl.ONE); gl.depthMask(false); } else { gl.disable(gl.BLEND); gl.depthMask(true); } };
  const disc = (x, z, rx, rz, a = .34, col = [.1, .1, .26], y = .03) => plane(4, [x - rx, z - rz, x + rx, z + rz], y, { col: [...col, a] });
  function sprites(list, t, fog) { // {im, x, y, z, s, flip, tilt, lift}
    use(card, t, fog); quadOn(card); const u = card.u; gl.activeTexture(gl.TEXTURE0); gl.uniform1i(u.uTex, 0); gl.uniform3f(u.uUp, 0, cam.c, -cam.s);
    for (const o of list) { gl.bindTexture(gl.TEXTURE_2D, cardTex(o.im)); const s = (o.s || 1) / T; gl.uniform3f(u.uBase, o.x, o.y || 0, o.z); gl.uniform4f(u.uSize, o.im.width * s * (o.sx || 1), o.im.height * s * (o.sy || 1), o.lift || 0, 0); gl.uniform4f(u.uUv, 0, 0, 1, 1); gl.uniform1f(u.uTilt, o.tilt || 0); gl.uniform1f(u.uFlip, o.flip ? 1 : 0); gl.uniform4f(u.uCol, 1, 1, 1, o.glow || 0); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); }
  }
  const upload = (cv, mask, w, h) => ({ tex: tex(cv), mask: tex(mask, { w, h }) });
  return { ok: true, canvas: cvs, PH, WET, load, aim, project, unproject, put, begin, flush, planes, plane, blend, disc, sprites, wall, setHills, upload, c01, get cam() { return cam; }, lost: () => gl.isContextLost() };
})();
