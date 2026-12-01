p='runtime.js'; s=open(p).read()
def rep(a,b,cnt=1):
    global s
    assert s.count(a)==cnt, (a[:90], s.count(a)); s=s.replace(a,b)
rep("""  registerShared(s) { Object.assign(SHARED.shaderLibrary, (s && s.shaderLibrary) || {}); Object.assign(SHARED.tiers, (s && s.tiers) || {}); },""",
"""  registerShared(s) { for (const k of ['shaderLibrary', 'tiers', 'materials', 'textures', 'emitterPresets', 'assetPlan']) { SHARED[k] = SHARED[k] || {}; Object.assign(SHARED[k], (s && s[k]) || {}); } },
  registerSkills(d) { Object.assign(SKILLS, d || {}); },""")
rep("const SHARED = { shaderLibrary: {}, tiers: {} };", "const SHARED = { shaderLibrary: {}, tiers: {}, materials: {}, textures: {}, emitterPresets: {}, assetPlan: {} };")
# textures: merged + cached
rep("function buildTextures() { for (const [n, t] of Object.entries(def.textures)) genTexture(n, t); }",
"""const texKeys = {};
function buildTextures() { const all = Object.assign({}, SHARED.textures, def.textures); for (const [n, t] of Object.entries(all)) { const k = JSON.stringify(t); if (texKeys[n] === k && textures[n]) continue; texKeys[n] = k; genTexture(n, t); } }""")
rep("scene.fog = new THREE.FogExp2(0x030304, 0.06);", "scene.fog = new THREE.FogExp2(0x030304, 0.035);")
# materials: shared lookup + overrides + _Size3D
rep("""function makeMaterial(name) {
  const mdef = def.materials[name]; if (!mdef) { reportError('missing material ' + name); return makeMaterial('M_Glow'); }""",
"""function matDef(name) { return def.materials[name] || SHARED.materials[name]; }
function makeMaterial(name, overrides) {
  const mdef = matDef(name); if (!mdef) { reportError('missing material ' + name); return makeMaterial('SM_Glow'); }""")
rep("_Tiles: { value: new THREE.Vector2(1, 1) }, _ParticleColor:", "_Tiles: { value: new THREE.Vector2(1, 1) }, _Size3D: { value: new THREE.Vector3(1, 1, 1) }, _ParticleColor:")
rep("const rec = { mat, mdef, name }; syncMaterial(rec);", "const rec = { mat, mdef, name, overrides: overrides || null }; syncMaterial(rec);")
rep("const { mat } = rec; const mdef = def.materials[rec.name]; if (!mdef) return; rec.mdef = mdef;", "const { mat } = rec; const mdef = matDef(rec.name); if (!mdef) return; rec.mdef = mdef;")
rep("""    if (isTexProp(k, v)) u.value = textures[v] || null; else if (typeof v === 'string') { const c = hexLin(v); u.value.set(c[0], c[1], c[2]); } else u.value = v; }""",
"""    if (isTexProp(k, v)) u.value = textures[v] || null; else if (typeof v === 'string') { const c = hexLin(v); u.value.set(c[0], c[1], c[2]); } else u.value = v; }
  if (rec.overrides) for (const [k, v] of Object.entries(rec.overrides)) { const u = mat.uniforms[k]; if (!u) continue; if (typeof v === 'string' && v.startsWith('#')) { const c = hexLin(v); u.value.set(c[0], c[1], c[2]); } else if (typeof v === 'number') u.value = v; }""")
rep("makeMaterial(r.material)); m.visible = false;", "makeMaterial(r.material, e.materialOverrides)); m.visible = false;")
rep("this.mat = makeMaterial(r.material); this.mesh", "this.mat = makeMaterial(r.material, e.materialOverrides); this.mesh")
rep("      u._Tiles.value.set(tsa.enabled ? tsa.tilesX : 1, tsa.enabled ? tsa.tilesY : 1);", "      u._Tiles.value.set(tsa.enabled ? tsa.tilesX : 1, tsa.enabled ? tsa.tilesY : 1);\n      const s3 = e.main.startSize3D || [1, 1, 1]; u._Size3D.value.set(s3[0], s3[1], s3[2]);")
# instances
rep("  constructor(edef) { this.def = edef; this.particles = []; this.build(); this.reset(); }", "  constructor(edef, inst) { this.def = edef; this.inst = inst || { offset: new THREE.Vector3(), tOff: 0, primary: true }; this.particles = []; this.build(); this.reset(); }")
rep("""  step(dt, T) {""", """  step(dt, T0) { const T = T0 - this.inst.tOff;""")
rep("""    const pp = nodePos(e.parent, T, new THREE.Vector3()); const ppPrev = nodePos(e.parent, T - dt, new THREE.Vector3());""",
"""    const pp = nodePos(e.parent, T, new THREE.Vector3()).add(this.inst.offset); const ppPrev = nodePos(e.parent, T - dt, new THREE.Vector3()).add(this.inst.offset);""")
rep("  emitters = def.emitters.map(ed => new Emitter(ed)); buildLights(); replay();",
"""  const ir = mulberry32(777); const N = Math.max(1, preview.instances | 0); const f = focusPoint();
  for (let k = 0; k < N; k++) { const inst = k === 0 ? { offset: new THREE.Vector3(), tOff: 0, primary: true } : { offset: new THREE.Vector3((ir() - 0.5) * 12, 0, (ir() - 0.5) * 12), tOff: ir() * 0.8, primary: false };
    for (const ed of def.emitters) emitters.push(new Emitter(ed, inst)); }
  buildLights(); buildActors(); buildCrowd(); buildLabels(); replay();""")
rep("  charGroup.visible = !!def.previewOptions.showCharacters;", "  charGroup.visible = !!def.previewOptions.showCharacters; grid.visible = preview.grid; updateLabels(); for (let i = 1; i < envGroup.children.length; i++) envGroup.children[i].visible = !def.placeholder;")
# budget: per-instance centre, exclude 'area'
rep("const local = e.def.main.simulationSpace === 'Local'; const pp = e.parentPos || c;", "const local = e.def.main.simulationSpace === 'Local'; const pp = e.parentPos || c; const cx = c.x + e.inst.offset.x, cz = c.z + e.inst.offset.z;")
rep("radius = Math.max(radius, Math.hypot(x - c.x, z - c.z) + sz * 0.5); } }", "radius = Math.max(radius, Math.hypot(x - cx, z - cz) + sz * 0.5); } }")
rep("const en = def.emitters.filter(e => e.enabled);", "const en = def.emitters.filter(e => e.enabled && e.role !== 'area');")
# GUI ranges / skip
rep("_DissolveAmount: [0, 1], _DissolveEdgeWidth: [0.01, 0.5],", "_DissolveAmount: [0, 1], _DissolveEdgeWidth: [0.01, 0.5], _Shape: [0, 2, 1], _EdgeWidth: [0.02, 1], _EdgeSoftness: [0, 1], _FillAlpha: [0, 1], _EdgeAlpha: [0, 1], _NoiseAmount: [0, 1], _FlowSpeed: [0, 2],")
rep("const SKIP = new Set(['glsl',", "const SKIP = new Set(['actors', 'labels', 'previewCamera', 'fromPreset', 'placeholder', 'skill', 'glsl',")
# export: inline shared materials/textures used
rep("function exportJSONText() { const d = JSON.parse(JSON.stringify(def));", """function exportJSONText() { const d = JSON.parse(JSON.stringify(def));
  for (const e of d.emitters) for (const mn of [e.renderer.material, e.renderer.trailMaterial]) if (mn && !d.materials[mn] && SHARED.materials[mn]) d.materials[mn] = JSON.parse(JSON.stringify(SHARED.materials[mn]));
  for (const m of Object.values(d.materials)) for (const v of Object.values(m.properties)) if (typeof v === 'string' && SHARED.textures[v] && !d.textures[v]) d.textures[v] = SHARED.textures[v];""")
rep("function usedIncludes(d) {", "function usedIncludes(d) { d = Object.assign({}, d, { materials: Object.assign({}, SHARED.materials, d.materials) });")
# loadDef: expand presets, camera, card
rep("  d.tier = d.tier || 'normal'; colorCache.clear();", """  expandPresets(d); d.hierarchy = d.hierarchy || {};
  if (d.previewCamera) { orbit.target.fromArray(d.previewCamera.target); orbit.dist = d.previewCamera.dist; } else { orbit.target.set(1.0, 0.8, 0); orbit.dist = 15; }
  showCard(SKILLS.skills.find(s => s.id === (d.skill || d.id)));
  d.tier = d.tier || 'normal'; colorCache.clear();""")
i = s.index("// ---------------------------------------------------------------- buttons")
s = s[:i] + open('molin_runtime.js').read() + s[i:]
# selection + boot
a = s.index("function selectEffect(id, done) {"); b = s.index("if (document.readyState === 'complete') boot();")
s = s[:a] + open('select_boot.js').read() + s[b:]
open(p,'w').write(s)
