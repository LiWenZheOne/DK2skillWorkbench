p='runtime.js'; s=open(p).read()
def rep(a,b,cnt=1):
    global s
    assert s.count(a)==cnt, (a[:80], s.count(a)); s=s.replace(a,b)
rep("""const DEFAULT_TEXT = document.getElementById('effect-fireball').textContent;
let def = JSON.parse(DEFAULT_TEXT);""", """// ---- skill library registry: effects/_shared.js, effects/manifest.js and effects/<id>.js call these ----
const registry = {};            // id -> pristine JSON text (as shipped in effects/<id>.js)
const working = {};             // id -> tweaked def kept in memory while switching skills
const SHARED = { shaderLibrary: {}, tiers: {} };
let manifest = [];
let def = null; let currentId = null;
window.VFX = {
  register(d) { if (!d || !d.id) { reportError('VFX.register: effect needs an "id"'); return; } registry[d.id] = JSON.stringify(d); },
  registerShared(s) { Object.assign(SHARED.shaderLibrary, (s && s.shaderLibrary) || {}); Object.assign(SHARED.tiers, (s && s.tiers) || {}); },
  manifest(list) { manifest = Array.isArray(list) ? list : []; },
  get registry() { return registry; }, get shared() { return SHARED; }, get list() { return manifest; },
};""")
rep("""function eventTime(name) { const tl = def.timeline; if""", """function eventNames() { return Array.from(new Set(['Cast', 'Launch', 'Impact'].concat(Object.keys((def && def.timeline.eventTimes) || {})))); }
function eventTime(name) { const tl = def.timeline; if (tl.eventTimes && tl.eventTimes[name] != null) return tl.eventTimes[name]; if""")
rep("""function totalTime() { const tl = def.timeline; return tl.castTime + tl.travelTime + tl.impactLinger + tl.loopPause; }""",
"""function totalTime() { const tl = def.timeline; let last = tl.castTime + tl.travelTime; if (tl.eventTimes) for (const v of Object.values(tl.eventTimes)) last = Math.max(last, v); return last + tl.impactLinger + tl.loopPause; }""")
rep("""const lib = def.shaderLibrary[name];""", """const lib = (def.shaderLibrary && def.shaderLibrary[name]) || SHARED.shaderLibrary[name];""")
rep("""  charGroup.children[0].position.copy(nodePos('Caster', 0));""", """  charGroup.children[0].position.copy(nodePos('Caster', 0));
  if (def.hierarchy.Target) nodePos('Target', 0, charGroup.children[1].position); else { const ip = def.hierarchy.ImpactPoint ? nodePos('ImpactPoint', 0) : new THREE.Vector3(4, 0, 0); charGroup.children[1].position.set(ip.x + 0.85, 0, ip.z); }""")
rep("""document.getElementById('fxName').textContent = def.name;""", """const me = manifest.find(m => m.id === def.id); document.getElementById('fxName').textContent = (me ? me.name + ' · ' : '') + def.name;""")
rep("""playOn: ['Cast', 'Launch', 'Impact'], event: ['None', 'Cast', 'Launch', 'Impact'], stopOn: ['None', 'Cast', 'Launch', 'Impact'],""", "role: ['cast', 'projectile', 'impact', 'groundLinger', 'decal'],")
rep("""    else if (typeof v === 'string') {
      if (v.startsWith('#')) folder.addColor(obj, key);""", """    else if (typeof v === 'string') {
      if (v.startsWith('#')) folder.addColor(obj, key);
      else if (key === 'playOn') folder.add(obj, key, eventNames()).onFinishChange(onFin);
      else if (key === 'event' || key === 'stopOn') folder.add(obj, key, ['None'].concat(eventNames())).onFinishChange(onFin);""")
rep("""function loop(now) {
  requestAnimationFrame(loop);""", """function loop(now) {
  requestAnimationFrame(loop);
  if (!def) { last = now; return; }""")
# ---- tier budget tracking
rep("""function replay() { rand = mulberry32(def.seed || 1); simTime = 0; acc = 0; emitters.forEach(e => e.reset()); }""",
"""function replay() { rand = mulberry32(def.seed || 1); simTime = 0; acc = 0; emitters.forEach(e => e.reset()); budgetLoopReset(); }""")
rep("""function stepSim(dt) { simTime += dt; if (simTime > totalTime()) { replay(); simTime = dt; } for (const e of emitters) e.step(dt, simTime); }""",
"""function stepSim(dt) { simTime += dt; if (simTime > totalTime()) { replay(); simTime = dt; } for (const e of emitters) e.step(dt, simTime); budgetTrack(); }""")
rep("""  reset() { this.particles.length = 0;""", """  reset() { this.refreshLUTs(); this.particles.length = 0;""")
rep("""  post.render(simTime);""", """  post.render(simTime); budgetUI();""")
# coverage pass in post
rep("""  function render(T) {
    const pp = def.postProcess;""", """  const covRT = new THREE.WebGLRenderTarget(96, 54, { depthBuffer: false });
  const covMat = new THREE.ShaderMaterial({ uniforms: { tSrc: { value: null }, uThreshold: { value: 1 } }, vertexShader: vs, depthTest: false, depthWrite: false,
    fragmentShader: 'uniform sampler2D tSrc; uniform float uThreshold; varying vec2 vUv; void main(){ vec3 c = texture2D(tSrc, vUv).rgb; float l = max(c.r, max(c.g, c.b)); gl_FragColor = vec4(step(uThreshold, l), clamp(l / 16.0, 0.0, 1.0), 0.0, 1.0); }' });
  const covBuf = new Uint8Array(96 * 54 * 4); let covFrame = 0; const coverage = { frac: 0, energy: 0 };
  function measureCoverage() { covMat.uniforms.tSrc.value = sceneRT.texture; covMat.uniforms.uThreshold.value = def.postProcess.bloom.threshold; pass(covMat, covRT);
    renderer.readRenderTargetPixels(covRT, 0, 0, 96, 54, covBuf); let n = 0, en = 0; for (let i = 0; i < covBuf.length; i += 4) { if (covBuf[i] > 127) n++; en += covBuf[i + 1]; }
    coverage.frac = n / (96 * 54); coverage.energy = en / (96 * 54) / 255 * 16; }
  function render(T) {
    const pp = def.postProcess;""")
rep("""    pass(comp, null);
  }
  return { setSize, render };""", """    if ((covFrame++ % 3) === 0) measureCoverage();
    pass(comp, null);
  }
  return { setSize, render, coverage, measureCoverage };""")
rep("""function seek(t) { replay(); const n = Math.round(t / STEP); for (let i = 0; i < n; i++) stepSim(STEP); }""", """function seek(t) { replay(); const n = Math.round(t / STEP); for (let i = 0; i < n; i++) stepSim(STEP); if (typeof budgetUI === 'function' && def) budgetUI(true); }""")
i = s.index("// ---------------------------------------------------------------- buttons")
s = s[:i] + open('budget.js').read() + open('tail.js').read()
open(p,'w').write(s)
