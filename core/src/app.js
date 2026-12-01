/* VFX Previewer — runtime. Reads the effect definition (Unity-ParticleSystem-shaped JSON) and simulates it.
   Everything the sim reads comes from `def` every step, so GUI edits apply live. */
(function () {
'use strict';
const THREE = window.THREE;
const errBox = document.getElementById('err');
window.__vfxErrors = [];
function reportError(msg) { window.__vfxErrors.push(String(msg)); errBox.textContent = window.__vfxErrors.slice(-5).join('\n'); console.error(msg); }
window.addEventListener('error', (e) => reportError(e.message + ' @' + (e.lineno || '')));

const DEFAULT_TEXT = document.getElementById('effect-fireball').textContent;
let def = JSON.parse(DEFAULT_TEXT);
const STEP = 1 / 60;
const DEG = Math.PI / 180;

// ---------------------------------------------------------------- utils
function mulberry32(a) { return function () { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
let rand = mulberry32(1);
const lerp = (a, b, t) => a + (b - a) * t;
const clamp01 = (x) => x < 0 ? 0 : x > 1 ? 1 : x;
const rv = (x) => Array.isArray(x) ? lerp(x[0], x[1], rand()) : x;
const colorCache = new Map();
function hexLin(hex) { // sRGB hex -> linear [r,g,b]
  let c = colorCache.get(hex); if (c) return c;
  const col = new THREE.Color(); try { col.setStyle(hex); } catch (e) { col.set(0xff00ff); }
  col.convertSRGBToLinear(); c = [col.r, col.g, col.b]; colorCache.set(hex, c); return c;
}
function sortedKeys(keys) { return keys.slice().sort((a, b) => a.t - b.t); }
function evalKeys(keys, t, field) {
  if (!keys || !keys.length) return 1;
  if (t <= keys[0].t) return keys[0][field];
  for (let i = 1; i < keys.length; i++) if (t <= keys[i].t) { const a = keys[i - 1], b = keys[i]; const u = (t - a.t) / Math.max(1e-6, b.t - a.t); return lerp(a[field], b[field], u); }
  return keys[keys.length - 1][field];
}
const LUT_N = 64;
function curveLUT(c) { const k = sortedKeys(c.keys || []); const m = c.multiplier ?? 1; const out = new Float32Array(LUT_N + 1); for (let i = 0; i <= LUT_N; i++) out[i] = evalKeys(k, i / LUT_N, 'v') * m; return out; }
function gradientLUT(g) {
  const ck = sortedKeys(g.colorKeys || []).map(k => ({ t: k.t, c: hexLin(k.color) })); const ak = sortedKeys(g.alphaKeys || []);
  const out = new Float32Array((LUT_N + 1) * 4);
  for (let i = 0; i <= LUT_N; i++) { const t = i / LUT_N; let c = [1, 1, 1];
    if (ck.length) { if (t <= ck[0].t) c = ck[0].c; else if (t >= ck[ck.length - 1].t) c = ck[ck.length - 1].c; else for (let j = 1; j < ck.length; j++) if (t <= ck[j].t) { const u = (t - ck[j - 1].t) / Math.max(1e-6, ck[j].t - ck[j - 1].t); c = [0, 1, 2].map(n => lerp(ck[j - 1].c[n], ck[j].c[n], u)); break; } }
    out[i * 4] = c[0]; out[i * 4 + 1] = c[1]; out[i * 4 + 2] = c[2]; out[i * 4 + 3] = ak.length ? evalKeys(ak, t, 'alpha') : 1; }
  return out;
}
const lut1 = (l, t) => l[Math.round(clamp01(t) * LUT_N)];
function lut4(l, t, o) { const i = Math.round(clamp01(t) * LUT_N) * 4; o[0] = l[i]; o[1] = l[i + 1]; o[2] = l[i + 2]; o[3] = l[i + 3]; return o; }

// ---------------------------------------------------------------- CPU noise (textures + particle noise module)
function makeNoise(seed) {
  const r = mulberry32(seed * 7919 + 13); const p = new Uint8Array(512); const base = [...Array(256).keys()];
  for (let i = 255; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [base[i], base[j]] = [base[j], base[i]]; }
  for (let i = 0; i < 512; i++) p[i] = base[i & 255];
  const h = (x, y, z) => p[p[p[x & 255] + (y & 255)] + (z & 255)] / 255;
  const f = (t) => t * t * (3 - 2 * t);
  function n3(x, y, z) { const xi = Math.floor(x), yi = Math.floor(y), zi = Math.floor(z); const u = f(x - xi), v = f(y - yi), w = f(z - zi);
    const a = lerp(lerp(h(xi, yi, zi), h(xi + 1, yi, zi), u), lerp(h(xi, yi + 1, zi), h(xi + 1, yi + 1, zi), u), v);
    const b = lerp(lerp(h(xi, yi, zi + 1), h(xi + 1, yi, zi + 1), u), lerp(h(xi, yi + 1, zi + 1), h(xi + 1, yi + 1, zi + 1), u), v);
    return lerp(a, b, w); }
  function fbm(x, y, z, oct = 4) { let s = 0, a = 0.5, n = 0; for (let i = 0; i < oct; i++) { s += a * n3(x, y, z); n += a; x = x * 2.03 + 1.7; y = y * 2.03 + 9.2; z = z * 2.03 + 3.1; a *= 0.5; } return s / n; }
  return { n3, fbm };
}
const simNoise = makeNoise(99);

// ---------------------------------------------------------------- procedural textures
const textures = {}; const textureImages = {};
function genTexture(name, t) {
  const S = t.size | 0; const img = new Uint8ClampedArray(S * S * 4); const N = makeNoise(t.seed || 1);
  const ss = (a, b, x) => { const u = clamp01((x - a) / (b - a)); return u * u * (3 - 2 * u); };
  const put = (x, y, rr, aa) => { const i = (y * S + x) * 4; const R = clamp01(rr) * 255, A = clamp01(aa) * 255; img[i] = R; img[i + 1] = R; img[i + 2] = R; img[i + 3] = A; };
  if (t.generator === 'radialGlow' || t.generator === 'spark') {
    for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) { let u = (x + 0.5) / S * 2 - 1, v = (y + 0.5) / S * 2 - 1; if (t.generator === 'spark') v *= 0.45;
      const r = Math.sqrt(u * u + v * v); const g = Math.pow(clamp01(1 - r), t.falloff || 2); put(x, y, g, g); }
  } else {
    const tx = t.tilesX, ty = t.tilesY, cw = S / tx, ch = S / ty, frames = tx * ty, smoke = t.generator === 'smokeFlipbook';
    const ns = t.noiseScale || 3, ero = t.erosion ?? 0.8;
    for (let f = 0; f < frames; f++) { const fx = f % tx, fy = Math.floor(f / tx), k = f / (frames - 1);
      for (let py = 0; py < ch; py++) for (let px = 0; px < cw; px++) {
        const u = (px + 0.5) / cw * 2 - 1, v = 1 - (py + 0.5) / ch * 2; // v up
        let R = 0, A = 0;
        if (!smoke) {
          const cy = -0.2 + k * 0.35;
          const u2 = u + (N.fbm(u * 2 + 1, v * 2 - k * 2.5, 3) - 0.5) * 0.7, v2 = v + (N.fbm(u * 2 + 7, v * 2 - k * 2.5, 5) - 0.5) * 0.7;
          let qx = u2, qy = v2 - cy; if (qy > 0) qy *= 0.7 - 0.2 * k;
          const sc = 0.6 + k * 0.32; const r = Math.sqrt(qx * qx + qy * qy) / sc;
          const n = N.fbm(u * ns, v * ns - k * 3, 1.3 + k * 1.5); const n2 = N.fbm(u * ns * 2.2 + 5, v * ns * 2.2 - k * 5, 7 + k * 2);
          const shape = 1 - ss(0.1, 1.0, r + (n - 0.5) * 0.8); const dens = shape * (0.35 + 0.95 * n2);
          const e = k * ero; R = ss(e, e + 0.75, dens) * (1 - 0.3 * k) * (0.6 + 0.4 * shape); A = ss(e * 0.8, e * 0.8 + 0.3, dens);
        } else {
          const sc = 0.62 + k * 0.3; const r = Math.sqrt(u * u + v * v) / sc;
          const n = N.fbm(u * ns + 3, v * ns - k * 1.2, 2 + k); const n2 = N.fbm(u * ns * 2 + 11, v * ns * 2 + 4, 5 + k * 1.5);
          const shape = 1 - ss(0.2, 1.0, r + (n - 0.5) * 0.8); const dens = shape * (0.45 + 0.75 * n2);
          const e = k * ero * 0.7; A = ss(e, e + 0.45, dens);
          const light = N.fbm(u * ns + 3 - 0.08, v * ns - k * 1.2 + 0.12, 2 + k); R = clamp01(0.35 + (n - light) * 6 + v * 0.25 + 0.3 * n2);
        }
        const edge = 1 - ss(0.82, 1.0, Math.max(Math.abs(u), Math.abs(v)));
        put(fx * cw + px, fy * ch + py, R, A * edge);
      } }
  }
  // DataTexture (row 0 = bottom) to avoid canvas premultiplication; flip rows manually
  const data = new Uint8Array(S * S * 4);
  for (let y = 0; y < S; y++) data.set(img.subarray(y * S * 4, (y + 1) * S * 4), (S - 1 - y) * S * 4);
  const tex = new THREE.DataTexture(data, S, S, THREE.RGBAFormat);
  tex.generateMipmaps = true; tex.minFilter = THREE.LinearMipmapLinearFilter; tex.magFilter = THREE.LinearFilter;
  tex.wrapS = tex.wrapT = THREE.ClampToEdgeWrapping; tex.needsUpdate = true;
  if (textures[name]) textures[name].dispose();
  textures[name] = tex; textureImages[name] = { img, S };
}
function buildTextures() { for (const [n, t] of Object.entries(def.textures)) genTexture(n, t); }

// ---------------------------------------------------------------- renderer & scene
const renderer = new THREE.WebGLRenderer({ antialias: false, preserveDrawingBuffer: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.outputEncoding = THREE.LinearEncoding; renderer.toneMapping = THREE.NoToneMapping;
document.body.appendChild(renderer.domElement);
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x030304);
scene.fog = new THREE.FogExp2(0x030304, 0.06);
const camera = new THREE.PerspectiveCamera(40, window.innerWidth / window.innerHeight, 0.1, 200);

// orbit
const orbit = { target: new THREE.Vector3(1.0, 0.8, 0), dist: 15, az: 0, el: 45 * DEG };
(function initOrbit() {
  const el = renderer.domElement; let drag = null;
  el.addEventListener('contextmenu', e => e.preventDefault());
  el.addEventListener('pointerdown', e => { drag = { x: e.clientX, y: e.clientY, b: e.button }; el.setPointerCapture(e.pointerId); });
  el.addEventListener('pointerup', e => { drag = null; });
  el.addEventListener('pointermove', e => { if (!drag) return; const dx = e.clientX - drag.x, dy = e.clientY - drag.y; drag.x = e.clientX; drag.y = e.clientY;
    if (drag.b === 0) { orbit.az -= dx * 0.005; orbit.el = Math.min(1.45, Math.max(0.05, orbit.el + dy * 0.005)); }
    else { const s = orbit.dist * 0.0015; const right = new THREE.Vector3(Math.cos(orbit.az), 0, -Math.sin(orbit.az)); const fwd = new THREE.Vector3(Math.sin(orbit.az), 0, Math.cos(orbit.az));
      orbit.target.addScaledVector(right, -dx * s).addScaledVector(fwd, -dy * s); } });
  el.addEventListener('wheel', e => { e.preventDefault(); orbit.dist = Math.min(60, Math.max(3, orbit.dist * Math.exp(e.deltaY * 0.001))); }, { passive: false });
})();
function updateCamera(shake) {
  const t = orbit.target; camera.position.set(t.x + orbit.dist * Math.cos(orbit.el) * Math.sin(orbit.az), t.y + orbit.dist * Math.sin(orbit.el), t.z + orbit.dist * Math.cos(orbit.el) * Math.cos(orbit.az));
  camera.lookAt(t); if (shake) { camera.position.add(shake); }
  camera.updateMatrixWorld();
}

// environment: dark flagstone ground, rubble, caster & target dummies
function stoneTexture() {
  const S = 512, c = document.createElement('canvas'); c.width = c.height = S; const g = c.getContext('2d'); const N = makeNoise(5);
  const id = g.createImageData(S, S); const cells = 4;
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
    const u = x / S * cells, v = y / S * cells; const row = Math.floor(v); const uo = u + (row % 2) * 0.5; const fu = uo - Math.floor(uo), fv = v - row;
    const seam = Math.min(fu, 1 - fu, fv, 1 - fv); const seamM = Math.min(1, seam / 0.03);
    const n = N.fbm(x / 40, y / 40, 1, 5); const n2 = N.fbm(x / 7, y / 7, 4, 3); const tint = N.n3(Math.floor(uo) * 3.1, row * 2.7, 9);
    let L = (0.12 + 0.12 * n + 0.06 * n2 + 0.05 * tint) * (0.25 + 0.75 * seamM);
    const crack = Math.abs(N.fbm(x / 25, y / 25, 7, 4) - 0.5) < 0.012 ? 0.5 : 1; L *= crack;
    const i = (y * S + x) * 4; id.data[i] = L * 255 * 1.05; id.data[i + 1] = L * 255 * 0.95; id.data[i + 2] = L * 255 * 0.88; id.data[i + 3] = 255; }
  g.putImageData(id, 0, 0); const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(10, 10); t.anisotropy = 8; return t;
}
const envGroup = new THREE.Group(); scene.add(envGroup);
const charGroup = new THREE.Group(); scene.add(charGroup);
(function buildEnv() {
  const st = stoneTexture();
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(80, 80), new THREE.MeshStandardMaterial({ map: st, bumpMap: st, bumpScale: 0.04, roughness: 0.92, metalness: 0.0, color: 0x8a7e72 }));
  ground.rotation.x = -Math.PI / 2; envGroup.add(ground);
  const rockMat = new THREE.MeshStandardMaterial({ color: 0x2a2420, roughness: 0.95, flatShading: true });
  const r = mulberry32(42);
  for (let i = 0; i < 26; i++) { const g = new THREE.DodecahedronGeometry(0.2 + r() * 0.5, 0); const m = new THREE.Mesh(g, rockMat);
    const a = r() * Math.PI * 2, d = 6 + r() * 9; m.position.set(Math.cos(a) * d, 0.05, Math.sin(a) * d * 0.8); m.scale.y = 0.4 + r() * 0.5; m.rotation.set(r(), r() * 6, r()); envGroup.add(m); }
  const pillarMat = new THREE.MeshStandardMaterial({ color: 0x24201d, roughness: 0.9 });
  [[-7, -6, 3.5], [-2.5, -7.5, 2.2], [3, -7, 4.2], [8, -5, 1.6], [9, 3, 2.8]].forEach(([x, z, h]) => { const p = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.55, h, 8), pillarMat); p.position.set(x, h / 2, z); p.rotation.z = (r() - 0.5) * 0.08; envGroup.add(p);
    const cap = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.3, 1.3), pillarMat); cap.position.set(x, h + 0.15, z); envGroup.add(cap); });
  // caster (hooded mage silhouette)
  const cloth = new THREE.MeshStandardMaterial({ color: 0x1c1614, roughness: 0.85 });
  const cast = new THREE.Group(); const robe = new THREE.Mesh(new THREE.ConeGeometry(0.55, 1.7, 10, 1, true), cloth); robe.position.y = 0.85; cast.add(robe);
  const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.32, 0.6, 10), cloth); torso.position.y = 1.35; cast.add(torso);
  const hood = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.5, 10), cloth); hood.position.y = 1.85; cast.add(hood);
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.16, 12, 8), cloth); head.position.y = 1.72; cast.add(head);
  const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.08, 0.75, 6), cloth); arm.position.set(0.42, 1.42, 0); arm.rotation.z = Math.PI / 2 - 0.15; cast.add(arm);
  const staff = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.03, 2.1, 6), new THREE.MeshStandardMaterial({ color: 0x2a1c12, roughness: 0.7 })); staff.position.set(-0.3, 1.0, 0.2); staff.rotation.z = 0.08; cast.add(staff);
  cast.userData.node = 'Caster'; charGroup.add(cast);
  // target (hulking demon dummy)
  const hide = new THREE.MeshStandardMaterial({ color: 0x2a1512, roughness: 0.75 });
  const tgt = new THREE.Group(); const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.55, 0.9, 6, 12), hide); body.position.y = 1.2; body.rotation.z = 0.2; tgt.add(body);
  const th = new THREE.Mesh(new THREE.SphereGeometry(0.3, 12, 10), hide); th.position.set(-0.25, 2.05, 0); tgt.add(th);
  [-1, 1].forEach(s => { const horn = new THREE.Mesh(new THREE.ConeGeometry(0.07, 0.45, 6), new THREE.MeshStandardMaterial({ color: 0x15100c })); horn.position.set(-0.25, 2.35, s * 0.17); horn.rotation.set(s * 0.5, 0, 0.5); tgt.add(horn);
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.18, 0.8, 8), hide); leg.position.set(0.05, 0.4, s * 0.28); tgt.add(leg); });
  tgt.position.set(4.75, 0, 0); charGroup.add(tgt);
  scene.add(new THREE.HemisphereLight(0x223048, 0x080605, 0.22));
  const moon = new THREE.DirectionalLight(0x6070a8, 0.28); moon.position.set(-6, 12, 8); scene.add(moon);
})();

// ---------------------------------------------------------------- hierarchy / timeline
function eventTime(name) { const tl = def.timeline; if (name === 'Cast') return 0; if (name === 'Launch') return tl.castTime; if (name === 'Impact') return tl.castTime + tl.travelTime; return Infinity; }
function totalTime() { const tl = def.timeline; return tl.castTime + tl.travelTime + tl.impactLinger + tl.loopPause; }
function nodePos(name, t, out) {
  out = out || new THREE.Vector3(); const n = def.hierarchy[name]; if (!n) return out.set(0, 0, 0);
  if (n.motion) { const m = n.motion; const a = nodePos(m.from, t), b = nodePos(m.to, t);
    const u = clamp01((t - eventTime('Launch')) / Math.max(0.01, def.timeline.travelTime)); const e = Math.pow(u, m.easePower || 1);
    out.copy(a).lerp(b, e); out.y += (m.arcHeight || 0) * 4 * e * (1 - e); return out; }
  if (n.parent) { nodePos(n.parent, t, out); return out.add(new THREE.Vector3().fromArray(n.localPosition || [0, 0, 0])); }
  return out.fromArray(n.position || [0, 0, 0]);
}

// ---------------------------------------------------------------- shaders/materials
function resolveIncludes(src, depth = 0) {
  return src.replace(/^\s*#include\s+"([^"]+)"\s*$/gm, (m, name) => { const lib = def.shaderLibrary[name]; if (!lib) { reportError('missing include ' + name); return ''; } return depth > 4 ? '' : resolveIncludes(lib.join('\n'), depth + 1); });
}
const BF = { One: THREE.OneFactor, Zero: THREE.ZeroFactor, SrcAlpha: THREE.SrcAlphaFactor, OneMinusSrcAlpha: THREE.OneMinusSrcAlphaFactor, DstColor: THREE.DstColorFactor, SrcColor: THREE.SrcColorFactor, OneMinusDstColor: THREE.OneMinusDstColorFactor };
const BLEND_PRESETS = { Additive: ['One', 'One'], AlphaBlended: ['SrcAlpha', 'OneMinusSrcAlpha'], Premultiplied: ['One', 'OneMinusSrcAlpha'], Multiply: ['DstColor', 'Zero'] };
const liveMaterials = []; // {mat, mdef}
function isTexProp(k, v) { return typeof v === 'string' && !v.startsWith('#'); }
function makeMaterial(name) {
  const mdef = def.materials[name]; if (!mdef) { reportError('missing material ' + name); return makeMaterial('M_Glow'); }
  const uniforms = { _TimeY: { value: 0 }, _RenderMode: { value: 0 }, _LengthScale: { value: 1 }, _VelocityScale: { value: 0 }, _Tiles: { value: new THREE.Vector2(1, 1) }, _ParticleColor: { value: new THREE.Vector4(1, 1, 1, 1) } };
  for (const [k, v] of Object.entries(mdef.properties)) uniforms[k] = { value: isTexProp(k, v) ? (textures[v] || null) : typeof v === 'string' ? new THREE.Vector3() : v };
  const mat = new THREE.ShaderMaterial({ uniforms, vertexShader: resolveIncludes(mdef.glsl.vertex.join('\n')), fragmentShader: resolveIncludes(mdef.glsl.fragment.join('\n')),
    transparent: true, depthWrite: !!mdef.zWrite, depthTest: true, side: mdef.cull === 'Off' ? THREE.DoubleSide : THREE.FrontSide, blending: THREE.CustomBlending });
  const rec = { mat, mdef, name }; syncMaterial(rec); liveMaterials.push(rec); return mat;
}
function syncMaterial(rec) {
  const { mat } = rec; const mdef = def.materials[rec.name]; if (!mdef) return; rec.mdef = mdef;
  const preset = BLEND_PRESETS[mdef.blend.mode]; if (preset) { mdef.blend.src = preset[0]; mdef.blend.dst = preset[1]; }
  mat.blendSrc = BF[mdef.blend.src] ?? THREE.OneFactor; mat.blendDst = BF[mdef.blend.dst] ?? THREE.OneFactor; mat.blendEquation = THREE.AddEquation;
  for (const [k, v] of Object.entries(mdef.properties)) { const u = mat.uniforms[k]; if (!u) continue;
    if (isTexProp(k, v)) u.value = textures[v] || null; else if (typeof v === 'string') { const c = hexLin(v); u.value.set(c[0], c[1], c[2]); } else u.value = v; }
}

// ---------------------------------------------------------------- particle emitter (Unity ParticleSystem equivalent)
const quadGeo = new THREE.PlaneGeometry(1, 1);
const sphereGeo = new THREE.SphereGeometry(0.5, 48, 32);
const RENDER_MODE = { Billboard: 0, StretchedBillboard: 1, HorizontalBillboard: 2 };
const _v = new THREE.Vector3(), _c4 = [0, 0, 0, 0], _c4b = [0, 0, 0, 0];
function randUnit() { const z = rand() * 2 - 1, a = rand() * Math.PI * 2, r = Math.sqrt(1 - z * z); return [r * Math.cos(a), r * Math.sin(a), z]; }
function norm(v) { const l = Math.hypot(v[0], v[1], v[2]) || 1; return [v[0] / l, v[1] / l, v[2] / l]; }
const _eul = new THREE.Euler(), _q = new THREE.Quaternion();
function sampleShape(s) {
  if (!s.enabled) return { p: [0, 0, 0], d: randUnit() };
  let p = [0, 0, 0], d = [0, 0, 1]; const R = s.radius || 0, th = s.radiusThickness ?? 1, arc = (s.arc ?? 360) * DEG;
  switch (s.shapeType) {
    case 'Sphere': case 'Hemisphere': { d = randUnit(); if (s.shapeType === 'Hemisphere') d[2] = Math.abs(d[2]); const r = R * lerp(1, Math.cbrt(rand()), th); p = d.map(x => x * r); break; }
    case 'Cone': { const a = rand() * arc, rr = R * lerp(1, Math.sqrt(rand()), th); p = [Math.cos(a) * rr, Math.sin(a) * rr, 0]; const tn = Math.tan((s.angle || 0) * DEG);
      d = R > 0 ? norm([p[0] / R * tn, p[1] / R * tn, 1]) : norm([Math.cos(a) * tn * rand(), Math.sin(a) * tn * rand(), 1]); break; }
    case 'Circle': { const a = rand() * arc, rr = R * lerp(1, Math.sqrt(rand()), th); p = [Math.cos(a) * rr, Math.sin(a) * rr, 0]; d = [Math.cos(a), Math.sin(a), 0]; break; }
    case 'Box': { const b = s.boxSize || [1, 1, 1]; p = [(rand() - 0.5) * b[0], (rand() - 0.5) * b[1], (rand() - 0.5) * b[2]]; d = [0, 0, 1]; break; }
  }
  if (s.randomizeDirection > 0) { const ru = randUnit(); d = norm(d.map((x, i) => lerp(x, ru[i], s.randomizeDirection))); }
  const rot = s.rotation || [0, 0, 0];
  if (rot[0] || rot[1] || rot[2]) { _eul.set(rot[0] * DEG, rot[1] * DEG, rot[2] * DEG, 'YXZ'); _q.setFromEuler(_eul); p = _v.fromArray(p).applyQuaternion(_q).toArray(); d = _v.fromArray(d).applyQuaternion(_q).toArray(); }
  const o = s.position || [0, 0, 0]; return { p: [p[0] + o[0], p[1] + o[1], p[2] + o[2]], d };
}

class Emitter {
  constructor(edef) { this.def = edef; this.particles = []; this.build(); this.reset(); }
  build() {
    const e = this.def, r = e.renderer, max = Math.max(1, e.main.maxParticles | 0); this.max = max;
    this.isMesh = r.renderMode === 'Mesh';
    if (this.isMesh) { this.meshes = []; for (let i = 0; i < Math.min(max, 32); i++) { const m = new THREE.Mesh(r.mesh === 'Quad' ? quadGeo : sphereGeo, makeMaterial(r.material)); m.visible = false; m.renderOrder = r.sortingOrder; m.frustumCulled = false; scene.add(m); this.meshes.push(m); } }
    else {
      const g = new THREE.InstancedBufferGeometry(); g.index = quadGeo.index; g.setAttribute('position', quadGeo.attributes.position); g.setAttribute('uv', quadGeo.attributes.uv);
      const A = (n, k) => { const a = new THREE.InstancedBufferAttribute(new Float32Array(max * k), k); a.setUsage(THREE.DynamicDrawUsage); g.setAttribute(n, a); return a; };
      this.a = { pos: A('iPos', 3), vel: A('iVel', 3), col: A('iColor', 4), size: A('iSize', 1), rot: A('iRot', 1), frame: A('iFrame', 1), age: A('iAge', 1), seed: A('iSeed', 1) };
      g.instanceCount = 0; this.geo = g; this.mat = makeMaterial(r.material); this.mesh = new THREE.Mesh(g, this.mat); this.mesh.frustumCulled = false; this.mesh.renderOrder = r.sortingOrder; scene.add(this.mesh);
    }
    // trails ribbon
    this.TP = 14; const maxSeg = max * (this.TP - 1);
    const tg = new THREE.BufferGeometry(); this.tPos = new Float32Array(maxSeg * 6 * 3); this.tCol = new Float32Array(maxSeg * 6 * 4); this.tUv = new Float32Array(maxSeg * 6 * 2);
    tg.setAttribute('position', new THREE.BufferAttribute(this.tPos, 3).setUsage(THREE.DynamicDrawUsage)); tg.setAttribute('tColor', new THREE.BufferAttribute(this.tCol, 4).setUsage(THREE.DynamicDrawUsage)); tg.setAttribute('uv', new THREE.BufferAttribute(this.tUv, 2).setUsage(THREE.DynamicDrawUsage));
    tg.setDrawRange(0, 0); this.tGeo = tg; this.tMesh = new THREE.Mesh(tg, makeMaterial(r.trailMaterial || 'M_Trail')); this.tMesh.frustumCulled = false; this.tMesh.renderOrder = r.sortingOrder; scene.add(this.tMesh);
  }
  dispose() { const rm = (m) => { scene.remove(m); }; if (this.isMesh) this.meshes.forEach(rm); else { rm(this.mesh); this.geo.dispose(); } rm(this.tMesh); this.tGeo.dispose(); }
  reset() { this.particles.length = 0; this.started = false; this.stopped = false; this.emitting = false; this.t = 0; this.acc = 0; this.fired = new Set(); this.lastParent = null; }
  refreshLUTs() { const e = this.def; this.colLUT = gradientLUT(e.colorOverLifetime.gradient); this.sizeLUT = curveLUT(e.sizeOverLifetime.curve); this.frameLUT = curveLUT(e.textureSheetAnimation.frameOverTime);
    this.trailWLUT = curveLUT(e.trails.widthOverTrail); this.trailCLUT = gradientLUT(e.trails.colorOverTrail); }
  spawn(n, parentPos, parentVel) {
    const e = this.def, m = e.main;
    for (let i = 0; i < n && this.particles.length < this.max; i++) {
      const { p, d } = sampleShape(e.shape); const sp = rv(m.startSpeed);
      const vel = [d[0] * sp, d[1] * sp, d[2] * sp];
      const world = m.simulationSpace === 'World';
      const pos = world ? [p[0] + parentPos.x, p[1] + parentPos.y, p[2] + parentPos.z] : p;
      if (e.inheritVelocity.enabled && world) { const k = e.inheritVelocity.multiplier; vel[0] += parentVel.x * k; vel[1] += parentVel.y * k; vel[2] += parentVel.z * k; }
      const sc = m.startColor, ca = hexLin(sc.min), cb = hexLin(sc.max), u = rand();
      const tsa = e.textureSheetAnimation;
      this.particles.push({ pos, vel, age: 0, life: Math.max(0.01, rv(m.startLifetime)), size: rv(m.startSize), rot: rv(m.startRotation) * DEG, rotV: rv(e.rotationOverLifetime.angularVelocity) * DEG,
        col: [lerp(ca[0], cb[0], u), lerp(ca[1], cb[1], u), lerp(ca[2], cb[2], u), sc.alpha ?? 1], seed: rand(), frame0: Math.floor(rv(tsa.startFrame)),
        trail: e.trails.enabled && rand() < e.trails.ratio ? [] : null, cur: [0, 0, 0], curVel: [0, 0, 0] });
    }
  }
  step(dt, T) {
    const e = this.def; if (!e.enabled) { this.particles.length = 0; return; }
    const m = e.main;
    const pp = nodePos(e.parent, T, new THREE.Vector3()); const ppPrev = nodePos(e.parent, T - dt, new THREE.Vector3()); const pv = pp.clone().sub(ppPrev).divideScalar(dt);
    this.parentPos = pp;
    if (!this.started && T >= eventTime(e.playOn) + (m.startDelay || 0)) { this.started = true; this.emitting = true; this.t = 0; this.lastParent = pp.clone(); }
    if (e.stopOn && e.stopOn.event !== 'None' && !this.stopped && T >= eventTime(e.stopOn.event)) { this.stopped = true; this.emitting = false; if (e.stopOn.behavior === 'StopEmittingAndClear') this.particles.length = 0; }
    if (this.emitting) {
      this.t += dt; const t = this.t;
      if (!m.looping && t > m.duration) this.emitting = false;
      const em = e.emission;
      if (this.emitting && em.enabled) {
        this.acc += (em.rateOverTime || 0) * dt;
        if (em.rateOverDistance) { this.acc += pp.distanceTo(this.lastParent) * em.rateOverDistance; }
        const n = Math.floor(this.acc); this.acc -= n; if (n > 0) this.spawn(n, pp, pv);
        const cycleT = m.looping ? t % Math.max(0.01, m.duration) : t;
        (em.bursts || []).forEach((b, bi) => { const cycles = Math.max(1, b.cycles | 0);
          for (let c = 0; c < cycles; c++) { const key = bi + ':' + c + ':' + (m.looping ? Math.floor(t / Math.max(0.01, m.duration)) : 0);
            if (!this.fired.has(key) && cycleT >= b.time + c * (b.interval || 0)) { this.fired.add(key); if (rand() <= (b.probability ?? 1)) this.spawn(Math.round(rv(b.count)), pp, pv); } } });
      }
      this.lastParent.copy(pp);
    }
    // simulate
    const g = -9.81 * (m.gravityModifier || 0); const vol = e.velocityOverLifetime, lim = e.limitVelocityOverLifetime, nz = e.noise, rol = e.rotationOverLifetime;
    const local = m.simulationSpace === 'Local';
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i]; p.age += dt; if (p.age >= p.life) { this.particles.splice(i, 1); continue; }
      const v = p.vel; v[1] += g * dt;
      if (lim.enabled) { const s = Math.hypot(v[0], v[1], v[2]); if (s > lim.limit && s > 0) { const tgt = lerp(s, lim.limit, clamp01(lim.dampen * dt * 60)); const k = tgt / s; v[0] *= k; v[1] *= k; v[2] *= k; }
        if (lim.drag) { const k = 1 / (1 + lim.drag * dt); v[0] *= k; v[1] *= k; v[2] *= k; } }
      let ox = 0, oy = 0, oz = 0;
      if (vol.enabled) { ox += vol.linear[0]; oy += vol.linear[1]; oz += vol.linear[2];
        const rel = local ? p.pos : [p.pos[0] - pp.x, p.pos[1] - pp.y, p.pos[2] - pp.z];
        if (vol.radial) { const n = norm(rel); ox += n[0] * vol.radial; oy += n[1] * vol.radial; oz += n[2] * vol.radial; }
        const ob = vol.orbital; if (ob[0] || ob[1] || ob[2]) { ox += ob[1] * rel[2] - ob[2] * rel[1]; oy += ob[2] * rel[0] - ob[0] * rel[2]; oz += ob[0] * rel[1] - ob[1] * rel[0]; } }
      if (nz.enabled) { const f = nz.frequency, s = nz.strength * (nz.damping ? 1 : 1), ts = T * nz.scrollSpeed, q = p.pos, oc = Math.max(1, nz.octaves | 0);
        ox += (simNoise.fbm(q[0] * f, q[1] * f + ts, q[2] * f, oc) - 0.5) * 2 * s; oy += (simNoise.fbm(q[0] * f + 31, q[1] * f + ts, q[2] * f + 17, oc) - 0.5) * 2 * s; oz += (simNoise.fbm(q[0] * f + 57, q[1] * f + ts + 11, q[2] * f + 7, oc) - 0.5) * 2 * s; }
      p.pos[0] += (v[0] + ox) * dt; p.pos[1] += (v[1] + oy) * dt; p.pos[2] += (v[2] + oz) * dt;
      p.curVel[0] = v[0] + ox; p.curVel[1] = v[1] + oy; p.curVel[2] = v[2] + oz;
      if (rol.enabled) p.rot += p.rotV * dt;
      if (p.trail) { const wx = local ? p.pos[0] + pp.x : p.pos[0], wy = local ? p.pos[1] + pp.y : p.pos[1], wz = local ? p.pos[2] + pp.z : p.pos[2]; const tr = p.trail; const last = tr[tr.length - 1];
        if (!last || Math.hypot(wx - last[0], wy - last[1], wz - last[2]) >= e.trails.minVertexDistance) { tr.push([wx, wy, wz, p.age]); if (tr.length > this.TP - 1) tr.shift(); }
        const maxAge = e.trails.lifetime * p.life; while (tr.length && p.age - tr[0][3] > maxAge) tr.shift(); }
    }
  }
  upload(T) {
    const e = this.def, r = e.renderer; const pp = this.parentPos || nodePos(e.parent, T); const local = e.main.simulationSpace === 'Local';
    this.refreshLUTs();
    const tsa = e.textureSheetAnimation; const frames = tsa.enabled ? tsa.tilesX * tsa.tilesY : 1;
    const useCol = e.colorOverLifetime.enabled, useSize = e.sizeOverLifetime.enabled;
    const list = e.enabled ? this.particles : [];
    if (this.isMesh) {
      this.meshes.forEach((mesh, i) => { const p = list[i]; mesh.visible = !!p; if (!p) return; mesh.renderOrder = r.sortingOrder;
        const n = p.age / p.life; const s = p.size * (useSize ? lut1(this.sizeLUT, n) : 1); const c = useCol ? lut4(this.colLUT, n, _c4) : [1, 1, 1, 1];
        mesh.position.set(local ? p.pos[0] + pp.x : p.pos[0], local ? p.pos[1] + pp.y : p.pos[1], local ? p.pos[2] + pp.z : p.pos[2]); mesh.scale.setScalar(Math.max(1e-4, s)); mesh.rotation.y = p.rot;
        mesh.material.uniforms._ParticleColor.value.set(p.col[0] * c[0], p.col[1] * c[1], p.col[2] * c[2], p.col[3] * c[3]); });
    } else {
      const a = this.a; let k = 0;
      for (const p of list) { const n = p.age / p.life;
        a.pos.array[k * 3] = local ? p.pos[0] + pp.x : p.pos[0]; a.pos.array[k * 3 + 1] = local ? p.pos[1] + pp.y : p.pos[1]; a.pos.array[k * 3 + 2] = local ? p.pos[2] + pp.z : p.pos[2];
        a.vel.array.set(p.curVel, k * 3);
        const c = useCol ? lut4(this.colLUT, n, _c4) : [1, 1, 1, 1]; a.col.array[k * 4] = p.col[0] * c[0]; a.col.array[k * 4 + 1] = p.col[1] * c[1]; a.col.array[k * 4 + 2] = p.col[2] * c[2]; a.col.array[k * 4 + 3] = p.col[3] * c[3];
        a.size.array[k] = p.size * (useSize ? lut1(this.sizeLUT, n) : 1); a.rot.array[k] = p.rot; a.age.array[k] = n; a.seed.array[k] = p.seed;
        let fr = 0; if (tsa.enabled) { fr = (p.frame0 + lut1(this.frameLUT, n) * frames * (tsa.cycleCount || 1)); if ((tsa.cycleCount || 1) > 1) fr = fr % frames; fr = Math.min(fr, frames - 1.001); if (!tsa.flipbookBlending) fr = Math.floor(fr); }
        a.frame.array[k] = fr; k++; }
      for (const at of Object.values(a)) at.needsUpdate = true;
      this.geo.instanceCount = k; this.mesh.renderOrder = r.sortingOrder;
      const u = this.mat.uniforms; u._RenderMode.value = RENDER_MODE[r.renderMode] ?? 0; u._LengthScale.value = r.lengthScale; u._VelocityScale.value = r.velocityScale;
      u._Tiles.value.set(tsa.enabled ? tsa.tilesX : 1, tsa.enabled ? tsa.tilesY : 1);
    }
    // trails
    let v = 0; const tr = e.trails;
    if (tr.enabled) { const cam = camera.position;
      for (const p of list) { if (!p.trail) continue; const n = p.age / p.life; const head = [local ? p.pos[0] + pp.x : p.pos[0], local ? p.pos[1] + pp.y : p.pos[1], local ? p.pos[2] + pp.z : p.pos[2]];
        const pts = p.trail.concat([head]); if (pts.length < 2) continue;
        const pc = useCol ? lut4(this.colLUT, n, _c4) : [1, 1, 1, 1]; const w0 = p.size * (useSize ? lut1(this.sizeLUT, n) : 1) * tr.widthMultiplier;
        const L = pts.length; const side = [];
        for (let j = 0; j < L; j++) { const a0 = pts[Math.max(0, j - 1)], a1 = pts[Math.min(L - 1, j + 1)]; const tx = a1[0] - a0[0], ty = a1[1] - a0[1], tz = a1[2] - a0[2];
          const cx = cam.x - pts[j][0], cy = cam.y - pts[j][1], cz = cam.z - pts[j][2]; side.push(norm([ty * cz - tz * cy, tz * cx - tx * cz, tx * cy - ty * cx])); }
        const vert = (j, s) => { const along = 1 - j / (L - 1); const w = w0 * lut1(this.trailWLUT, along) * 0.5; const q = pts[j], sd = side[j];
          this.tPos[v * 3] = q[0] + sd[0] * w * s; this.tPos[v * 3 + 1] = q[1] + sd[1] * w * s; this.tPos[v * 3 + 2] = q[2] + sd[2] * w * s;
          const tc = lut4(this.trailCLUT, along, _c4b); const pc2 = tr.inheritParticleColor ? pc : [1, 1, 1, 1];
          this.tCol[v * 4] = p.col[0] * pc2[0] * tc[0]; this.tCol[v * 4 + 1] = p.col[1] * pc2[1] * tc[1]; this.tCol[v * 4 + 2] = p.col[2] * pc2[2] * tc[2]; this.tCol[v * 4 + 3] = p.col[3] * pc2[3] * tc[3];
          this.tUv[v * 2] = along; this.tUv[v * 2 + 1] = s > 0 ? 1 : 0; v++; };
        for (let j = 0; j < L - 1; j++) { if (v + 6 > this.tPos.length / 3) break; vert(j, -1); vert(j, 1); vert(j + 1, 1); vert(j, -1); vert(j + 1, 1); vert(j + 1, -1); } } }
    this.tGeo.setDrawRange(0, v); this.tGeo.attributes.position.needsUpdate = true; this.tGeo.attributes.tColor.needsUpdate = true; this.tGeo.attributes.uv.needsUpdate = true;
  }
}

// ---------------------------------------------------------------- lights
let liveLights = [];
function buildLights() { liveLights.forEach(l => scene.remove(l.light)); liveLights = def.lights.map(ld => { const l = new THREE.PointLight(0xffffff, 0, ld.range, 2); scene.add(l); return { ld, light: l }; }); }
function updateLights(T) {
  for (const { ld, light } of liveLights) { const t0 = eventTime(ld.playOn), t1 = ld.stopOn && ld.stopOn !== 'None' ? eventTime(ld.stopOn) : Infinity;
    let I = 0; if (T >= t0 && T < t1) { const n = (T - t0) / Math.max(0.01, ld.duration); if (n <= 1 || ld.stopOn !== 'None') { I = evalKeys(sortedKeys(ld.intensity.keys), Math.min(1, n), 'v') * (ld.intensity.multiplier ?? 1);
      I *= 1 + (simNoise.n3(T * 12, 3.3, ld.range) - 0.5) * 2 * (ld.flicker || 0); } }
    light.intensity = Math.max(0, I); light.distance = ld.range; light.color.set(ld.color); nodePos(ld.parent, T, light.position); }
}

// ---------------------------------------------------------------- post process (≈ URP Volume: Bloom + ACES + Vignette)
const post = (() => {
  const fsGeo = new THREE.PlaneGeometry(2, 2); const fsCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1); const fsScene = new THREE.Scene(); const quad = new THREE.Mesh(fsGeo); fsScene.add(quad);
  const vs = 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }';
  const opts = { type: THREE.HalfFloatType, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, depthBuffer: false };
  const sceneRT = new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, samples: 4 });
  const LEVELS = 5; const mipsA = [], mipsB = [];
  for (let i = 0; i < LEVELS; i++) { mipsA.push(new THREE.WebGLRenderTarget(1, 1, opts)); mipsB.push(new THREE.WebGLRenderTarget(1, 1, opts)); }
  const bright = new THREE.ShaderMaterial({ uniforms: { tSrc: { value: null }, uThreshold: { value: 1 } }, vertexShader: vs, depthTest: false, depthWrite: false,
    fragmentShader: 'uniform sampler2D tSrc; uniform float uThreshold; varying vec2 vUv; void main(){ vec3 c = texture2D(tSrc, vUv).rgb; float l = max(c.r, max(c.g, c.b)); float w = smoothstep(uThreshold, uThreshold + 0.6, l); gl_FragColor = vec4(min(c * w, vec3(40.0)), 1.0); }' });
  const blur = new THREE.ShaderMaterial({ uniforms: { tSrc: { value: null }, uDir: { value: new THREE.Vector2() } }, vertexShader: vs, depthTest: false, depthWrite: false,
    fragmentShader: 'uniform sampler2D tSrc; uniform vec2 uDir; varying vec2 vUv; void main(){ vec3 c = texture2D(tSrc, vUv).rgb * 0.227027; c += texture2D(tSrc, vUv + uDir * 1.3846).rgb * 0.316216; c += texture2D(tSrc, vUv - uDir * 1.3846).rgb * 0.316216; c += texture2D(tSrc, vUv + uDir * 3.2307).rgb * 0.070270; c += texture2D(tSrc, vUv - uDir * 3.2307).rgb * 0.070270; gl_FragColor = vec4(c, 1.0); }' });
  const comp = new THREE.ShaderMaterial({ uniforms: { tScene: { value: null }, tB0: { value: null }, tB1: { value: null }, tB2: { value: null }, tB3: { value: null }, tB4: { value: null }, uBloom: { value: 1 }, uScatter: { value: 0.7 }, uExposure: { value: 1 }, uVignette: { value: 0.4 }, uTime: { value: 0 } },
    vertexShader: vs, depthTest: false, depthWrite: false,
    fragmentShader: `uniform sampler2D tScene, tB0, tB1, tB2, tB3, tB4; uniform float uBloom, uScatter, uExposure, uVignette, uTime; varying vec2 vUv;
      vec3 aces(vec3 x){ return clamp((x*(2.51*x+0.03))/(x*(2.43*x+0.59)+0.14), 0.0, 1.0); }
      void main(){ vec3 c = texture2D(tScene, vUv).rgb; float s = uScatter;
        vec3 b = texture2D(tB0, vUv).rgb + texture2D(tB1, vUv).rgb * s + texture2D(tB2, vUv).rgb * s * s + texture2D(tB3, vUv).rgb * s * s * s + texture2D(tB4, vUv).rgb * s * s * s * s;
        c += b * uBloom * 0.35; c *= uExposure; c = aces(c);
        vec2 d = vUv - 0.5; c *= 1.0 - uVignette * smoothstep(0.25, 0.85, length(d * vec2(1.2, 1.0)));
        c = pow(c, vec3(1.0 / 2.2));
        float g = fract(sin(dot(vUv * 913.0 + uTime, vec2(12.9898, 78.233))) * 43758.5453); c += (g - 0.5) * 0.012;
        gl_FragColor = vec4(c, 1.0); }` });
  function setSize(w, h) { sceneRT.setSize(w, h); let mw = Math.max(1, w >> 1), mh = Math.max(1, h >> 1); for (let i = 0; i < LEVELS; i++) { mipsA[i].setSize(mw, mh); mipsB[i].setSize(mw, mh); mw = Math.max(1, mw >> 1); mh = Math.max(1, mh >> 1); } }
  function pass(mat, target) { quad.material = mat; renderer.setRenderTarget(target); renderer.render(fsScene, fsCam); }
  function render(T) {
    const pp = def.postProcess; renderer.setRenderTarget(sceneRT); renderer.render(scene, camera);
    bright.uniforms.tSrc.value = sceneRT.texture; bright.uniforms.uThreshold.value = pp.bloom.threshold; pass(bright, mipsA[0]);
    for (let i = 0; i < LEVELS; i++) { const src = i === 0 ? mipsA[0] : mipsA[i - 1];
      if (i > 0) { blur.uniforms.tSrc.value = src.texture; blur.uniforms.uDir.value.set(0, 0); pass(blur, mipsA[i]); }
      blur.uniforms.tSrc.value = mipsA[i].texture; blur.uniforms.uDir.value.set(1 / mipsA[i].width, 0); pass(blur, mipsB[i]);
      blur.uniforms.tSrc.value = mipsB[i].texture; blur.uniforms.uDir.value.set(0, 1 / mipsA[i].height); pass(blur, mipsA[i]); }
    const u = comp.uniforms; u.tScene.value = sceneRT.texture; ['tB0', 'tB1', 'tB2', 'tB3', 'tB4'].forEach((k, i) => u[k].value = mipsA[i].texture);
    u.uBloom.value = pp.bloom.intensity; u.uScatter.value = pp.bloom.scatter; u.uExposure.value = pp.exposure; u.uVignette.value = pp.vignette; u.uTime.value = T % 10;
    pass(comp, null);
  }
  return { setSize, render };
})();
function onResize() { const w = window.innerWidth, h = window.innerHeight; renderer.setSize(w, h); camera.aspect = w / h; camera.updateProjectionMatrix(); const pr = renderer.getPixelRatio(); post.setSize(Math.floor(w * pr), Math.floor(h * pr)); }
window.addEventListener('resize', onResize);

// ---------------------------------------------------------------- effect lifecycle
let emitters = []; let simTime = 0; let acc = 0; let paused = false;
function buildEffect() {
  emitters.forEach(e => e.dispose()); emitters = []; liveMaterials.length = 0;
  applyPreviewOptions();
  emitters = def.emitters.map(ed => new Emitter(ed)); buildLights(); replay();
  document.getElementById('fxName').textContent = def.name;
}
function applyPreviewOptions() {
  const src = def.previewOptions.fireParticleSource;
  for (const e of def.emitters) { const m = e.renderer.material; if (m === 'M_FireFlipbook' || m === 'M_FireNoise') { e.renderer.material = src === 'ShaderNoise' ? 'M_FireNoise' : 'M_FireFlipbook'; e.textureSheetAnimation.enabled = src !== 'ShaderNoise'; } }
}
function replay() { rand = mulberry32(def.seed || 1); simTime = 0; acc = 0; emitters.forEach(e => e.reset()); }
function stepSim(dt) { simTime += dt; if (simTime > totalTime()) { replay(); simTime = dt; } for (const e of emitters) e.step(dt, simTime); }
function seek(t) { replay(); const n = Math.round(t / STEP); for (let i = 0; i < n; i++) stepSim(STEP); }
function shakeOffset(T) { const cs = def.cameraShake; if (!cs || !cs.enabled) return null; const t = T - eventTime(cs.event) - (cs.startDelay || 0); if (t < 0 || t > cs.duration) return null;
  const k = cs.amplitude * Math.pow(1 - t / cs.duration, 2); const f = cs.frequency; return new THREE.Vector3((simNoise.n3(t * f, 1, 0) - 0.5) * 2 * k, (simNoise.n3(t * f, 7, 0) - 0.5) * 2 * k, (simNoise.n3(t * f, 13, 0) - 0.5) * 2 * k); }

function phaseName(T) { if (T < eventTime('Launch')) return 'Cast 施法'; if (T < eventTime('Impact')) return 'Travel 飞行'; if (T < eventTime('Impact') + def.timeline.impactLinger) return 'Impact 爆炸'; return '(pause)'; }
const hudTime = document.getElementById('hudTime'), hudInfo = document.getElementById('hudInfo'), scrub = document.getElementById('scrub');
let scrubbing = false;
scrub.addEventListener('input', () => { scrubbing = true; paused = true; btnPause.textContent = '▶ Play'; seek(scrub.value / 1000 * totalTime()); });
scrub.addEventListener('change', () => { scrubbing = false; });

function renderFrame() {
  updateCamera(shakeOffset(simTime));
  for (const rec of liveMaterials) { syncMaterial(rec); rec.mat.uniforms._TimeY.value = simTime; }
  for (const e of emitters) e.upload(simTime);
  updateLights(simTime);
  charGroup.visible = !!def.previewOptions.showCharacters;
  charGroup.children[0].position.copy(nodePos('Caster', 0));
  post.render(simTime);
  const count = emitters.reduce((s, e) => s + e.particles.length, 0);
  hudTime.textContent = `t = ${simTime.toFixed(2)}s / ${totalTime().toFixed(2)}s   ·   ${phaseName(simTime)}`;
  hudInfo.textContent = `particles: ${count}   emitters: ${emitters.length}`;
  if (!scrubbing) scrub.value = Math.round(simTime / totalTime() * 1000);
}
let last = performance.now();
function loop(now) {
  requestAnimationFrame(loop);
  const dt = Math.min(0.1, (now - last) / 1000); last = now;
  try { if (!paused) { acc += dt * (def.previewOptions.timeScale ?? 1); let guard = 0; while (acc >= STEP && guard++ < 10) { stepSim(STEP); acc -= STEP; } if (guard >= 10) acc = 0; }
    renderFrame(); } catch (err) { reportError(err.stack || err); paused = true; }
}

// ---------------------------------------------------------------- GUI (auto-generated from the definition)
const ENUMS = {
  renderMode: ['Billboard', 'StretchedBillboard', 'HorizontalBillboard', 'Mesh'], shapeType: ['Sphere', 'Hemisphere', 'Cone', 'Circle', 'Box'],
  simulationSpace: ['Local', 'World'], space: ['Local', 'World'], playOn: ['Cast', 'Launch', 'Impact'], event: ['None', 'Cast', 'Launch', 'Impact'], stopOn: ['None', 'Cast', 'Launch', 'Impact'],
  behavior: ['StopEmitting', 'StopEmittingAndClear'], mesh: ['Sphere', 'Quad'], animation: ['WholeSheet'], mode: null,
  fireParticleSource: ['Flipbook', 'ShaderNoise'],
};
const STRUCTURAL = new Set(['maxParticles', 'renderMode', 'mesh', 'material', 'trailMaterial', 'fireParticleSource', 'enabledTrails']);
const SKIP = new Set(['glsl', 'unity', 'unityMapping', 'customVertexStreams', 'blendMode', 'format', 'description', 'id', 'events', 'shader', 'renderQueue', 'generator']);
function range(key, v) {
  const R = { t: [0, 1], alpha: [0, 1], radiusThickness: [0, 1], dampen: [0, 1], ratio: [0, 1], probability: [0, 1], randomizeDirection: [0, 1], _DissolveAmount: [0, 1], _DissolveEdgeWidth: [0.01, 0.5],
    angle: [0, 90], arc: [0, 360], rateOverTime: [0, 400], rateOverDistance: [0, 100], maxParticles: [1, 1000, 1], startLifetime: [0, 5], lifetime: [0, 1], duration: [0, 5], startDelay: [0, 2],
    startSpeed: [0, 20], startSize: [0, 8], startRotation: [0, 360], gravityModifier: [-2, 2], radius: [0, 5], strength: [0, 5], frequency: [0, 5], scrollSpeed: [0, 5], octaves: [1, 4, 1],
    tilesX: [1, 16, 1], tilesY: [1, 16, 1], cycleCount: [1, 8, 1], startFrame: [0, 63, 1], sortingOrder: [-10, 10, 1], lengthScale: [0, 5], velocityScale: [0, 0.5], minVertexDistance: [0.01, 0.5],
    widthMultiplier: [0, 3], limit: [0, 10], drag: [0, 5], multiplier: [0, 20], radial: [-10, 10], angularVelocity: [-720, 720], v: [0, 3], amplitude: [0, 1], range: [0, 30], flicker: [0, 1],
    threshold: [0, 3], intensity: [0, 3], scatter: [0, 1], exposure: [0, 3], vignette: [0, 1], timeScale: [0, 2], castTime: [0.1, 3], travelTime: [0.1, 3], impactLinger: [0.2, 5], loopPause: [0, 3],
    arcHeight: [-2, 4], easePower: [0.3, 3], size: [32, 2048, 32], seed: [0, 100, 1], noiseScale: [0.5, 8], erosion: [0, 1.5], falloff: [0.5, 6], count: [0, 300, 1], cycles: [1, 10, 1],
    _Intensity: [0, 10], _HotBoost: [0, 10], _NoiseScale: [0, 8], _NoiseSpeed: [0, 6], _FresnelPower: [0.2, 8], _FresnelIntensity: [0, 5], _DisplacementStrength: [0, 0.5], _Opacity: [0, 2],
    _GlowIntensity: [0, 6], _GlowFalloff: [0.5, 8], _RingWidth: [0, 1], _DistortStrength: [0, 0.5], _EmberIntensity: [0, 20], _CrackSharpness: [1, 20], _Erosion: [0, 1.5], _Softness: [0.2, 6] };
  if (R[key]) return R[key]; const a = Math.abs(v) || 1; return v < 0 ? [-a * 4, a * 4] : [0, a * 4];
}
let gui = null; let rebuildTimer = null; let texTimer = null;
function scheduleRebuild() { clearTimeout(rebuildTimer); rebuildTimer = setTimeout(() => { buildEffect(); }, 60); }
function addObj(folder, obj, ctx) {
  for (const key of Object.keys(obj)) {
    if (SKIP.has(key)) continue; const v = obj[key];
    if (key === 'name' && typeof v === 'string') continue;
    const onFin = () => { if (ctx.textures) { clearTimeout(texTimer); texTimer = setTimeout(() => { buildTextures(); liveMaterials.forEach(syncMaterial); }, 50); }
      if (STRUCTURAL.has(key) || ctx.structural || (key === 'enabled' && ctx.path === 'trails')) scheduleRebuild(); };
    if (typeof v === 'number') { const [mn, mx, st] = range(key, v); folder.add(obj, key, Math.min(mn, v), Math.max(mx, v), st || 0.001).onFinishChange(onFin); }
    else if (typeof v === 'boolean') folder.add(obj, key).onFinishChange(onFin);
    else if (typeof v === 'string') {
      if (v.startsWith('#')) folder.addColor(obj, key);
      else if (key === 'material' || key === 'trailMaterial') folder.add(obj, key, Object.keys(def.materials)).onFinishChange(onFin);
      else if (key === 'parent' || key === 'from' || key === 'to') folder.add(obj, key, Object.keys(def.hierarchy)).onFinishChange(onFin);
      else if (ctx.isMaterialProps && def.textures[v]) folder.add(obj, key, Object.keys(def.textures));
      else if (key === 'mode' && ctx.path === 'blend') folder.add(obj, key, Object.keys(BLEND_PRESETS));
      else if (ENUMS[key]) folder.add(obj, key, ENUMS[key]).onFinishChange(onFin);
      else folder.add(obj, key).onFinishChange(onFin);
    }
    else if (Array.isArray(v)) {
      if (v.every(x => typeof x === 'number')) { const [mn, mx, st] = range(key, v[0]); const labels = v.length === 2 ? ['min', 'max'] : ['x', 'y', 'z', 'w'];
        v.forEach((x, i) => folder.add(v, i, Math.min(mn, x, key === 'position' || key === 'localPosition' || key === 'linear' || key === 'orbital' ? -mx : mn), Math.max(mx, x), st || 0.001).name(`${key}.${labels[i]}`).onFinishChange(onFin)); }
      else if (v.every(x => typeof x === 'object')) { const f = folder.addFolder(key); v.forEach((item, i) => { const sf = f.addFolder(`${key}[${i}]`); addObj(sf, item, { ...ctx, path: key }); sf.close(); }); f.close(); }
    }
    else if (v && typeof v === 'object') { const f = folder.addFolder(key); addObj(f, v, { ...ctx, path: key, isMaterialProps: key === 'properties' }); f.close(); }
  }
}
function buildGUI() {
  if (gui) gui.destroy();
  gui = new lil.GUI({ title: 'VFX · ' + def.name, width: 340 });
  const pv = gui.addFolder('Preview 预览'); addObj(pv, def.previewOptions, { path: 'previewOptions' });
  const play = { scrubTo: 0 }; pv.add(play, 'scrubTo', 0, 6, 0.01).name('jump to time (s)').onChange(v => { paused = true; btnPause.textContent = '▶ Play'; seek(v); });
  const tl = gui.addFolder('Timeline 时间轴 (ET skill events)'); addObj(tl, def.timeline, { path: 'timeline' }); tl.close();
  const hi = gui.addFolder('Hierarchy / Projectile'); addObj(hi, def.hierarchy, { path: 'hierarchy' }); hi.close();
  const pp = gui.addFolder('Post (URP Volume)'); addObj(pp, def.postProcess, { path: 'post' }); addObj(pp.addFolder('cameraShake'), def.cameraShake, { path: 'shake' }); pp.close();
  const lf = gui.addFolder('Lights'); def.lights.forEach(l => { const f = lf.addFolder(l.name); addObj(f, l, { path: 'light' }); f.close(); }); lf.close();
  const mf = gui.addFolder('Materials 材质 (Shader properties)'); Object.entries(def.materials).forEach(([n, m]) => { const f = mf.addFolder(`${n}  [${m.shader}]`); addObj(f.addFolder('blend'), m.blend, { path: 'blend' }); addObj(f, { properties: m.properties }, { path: 'mat', isMaterialProps: true }); f.folders.forEach(x => x.open()); f.close(); }); mf.close();
  const tf = gui.addFolder('Textures 程序化贴图 / Flipbook'); Object.entries(def.textures).forEach(([n, t]) => { const f = tf.addFolder(n); addObj(f, t, { path: 'tex', textures: true }); f.close(); }); tf.close();
  const ef = gui.addFolder('Emitters 发射器 (ParticleSystem modules)');
  def.emitters.forEach(e => { const f = ef.addFolder(e.name); addObj(f, e, { path: 'emitter' }); f.close(); });
}

// ---------------------------------------------------------------- buttons
const btnPause = document.getElementById('btnPause');
document.getElementById('btnReplay').onclick = () => { replay(); paused = false; btnPause.textContent = '❚❚ Pause'; };
btnPause.onclick = () => { paused = !paused; btnPause.textContent = paused ? '▶ Play' : '❚❚ Pause'; };
function download(name, blob) { const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 500); }
document.getElementById('btnExport').onclick = () => download((def.id || 'effect') + '.json', new Blob([JSON.stringify(def, null, 2)], { type: 'application/json' }));
const fileInput = document.getElementById('fileInput');
document.getElementById('btnImport').onclick = () => fileInput.click();
fileInput.onchange = () => { const f = fileInput.files[0]; if (!f) return; f.text().then(txt => loadDef(JSON.parse(txt))).catch(e => reportError('Import failed: ' + e.message)); fileInput.value = ''; };
document.getElementById('btnReset').onclick = () => loadDef(JSON.parse(DEFAULT_TEXT));
document.getElementById('btnTex').onclick = () => { Object.entries(textureImages).forEach(([n, { img, S }], i) => setTimeout(() => { const c = document.createElement('canvas'); c.width = c.height = S; c.getContext('2d').putImageData(new ImageData(new Uint8ClampedArray(img), S, S), 0, 0); c.toBlob(b => download(n + '.png', b)); }, i * 300)); };
function loadDef(d) {
  if (!d || !Array.isArray(d.emitters) || !d.materials) { reportError('Invalid effect JSON: needs emitters[] and materials{}'); return; }
  def = d; colorCache.clear(); errBox.textContent = ''; buildTextures(); buildEffect(); buildGUI();
}

// ---------------------------------------------------------------- boot
try {
  onResize(); buildTextures(); buildEffect(); buildGUI();
  const qs = new URLSearchParams(location.search);
  if (qs.has('t')) { seek(parseFloat(qs.get('t'))); if (qs.has('pause')) { paused = true; btnPause.textContent = '▶ Play'; } }
  if (qs.has('nogui')) gui.hide();
  renderFrame();
  window.__vfx = { seek, replay, get def() { return def; }, setPaused: (p) => { paused = p; }, renderFrame, loadDef, get emitters() { return emitters; }, ready: true,
    textureDataURL: (n) => { const { img, S } = textureImages[n]; const c = document.createElement('canvas'); c.width = c.height = S; c.getContext('2d').putImageData(new ImageData(new Uint8ClampedArray(img), S, S), 0, 0); return c.toDataURL('image/png'); } };
  requestAnimationFrame(loop);
} catch (err) { reportError(err.stack || err); }
})();
