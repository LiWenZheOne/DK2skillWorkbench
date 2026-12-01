p='runtime.js'; s=open(p).read()
def rep(a,b,cnt=1):
    global s
    assert s.count(a)>=1, 'missing: '+a[:80]
    s=s.replace(a,b,cnt)
# spawn time + helix random
rep("trail: e.trails.enabled && rand() < e.trails.ratio ? [] : null, cur: [0, 0, 0], curVel: [0, 0, 0] });",
    "trail: e.trails.enabled && rand() < e.trails.ratio ? [] : null, cur: [0, 0, 0], curVel: [0, 0, 0], spawnT: this.curT || 0, hr: e.helixPath && e.helixPath.enabled ? rand() : 0 });")
rep("step(dt, T0) { const T = T0 - this.inst.tOff;", "step(dt, T0) { const T = T0 - this.inst.tOff; this.curT = T;")
rep("      if (rol.enabled) p.rot += p.rotV * dt;\n", "      if (rol.enabled) p.rot += p.rotV * dt;\n      if (e.helixPath && e.helixPath.enabled && !helixStep(this, p, T, dt, pp)) { this.particles.splice(i, 1); continue; }\n")
# path multipliers in upload
rep("a.size.array[k] = p.size * (useSize ? lut1(this.sizeLUT, n) : 1);", "a.size.array[k] = p.size * (useSize ? lut1(this.sizeLUT, n) : 1) * (p.hS ?? 1);")
rep("a.col.array[k * 4 + 3] = p.col[3] * c[3];", "a.col.array[k * 4 + 3] = p.col[3] * c[3] * (p.hA ?? 1);")
rep("this.tCol[v * 4 + 3] = p.col[3] * pc2[3] * tc[3];", "this.tCol[v * 4 + 3] = p.col[3] * pc2[3] * tc[3] * (p.hA ?? 1);")
# props
rep("buildLights(); buildActors();", "buildLights(); buildActors(); buildProps();")
rep("  for (const e of emitters) e.upload(simTime);\n", "  for (const e of emitters) e.upload(simTime);\n  updateProps(simTime);\n")
# phases
rep("function phaseName(T) {", "function phaseName(T) { const ph = def.timeline.phases; if (ph) { let nm = '(pause)'; for (const x of ph) if (T >= (x.at != null ? x.at : eventTime(x.event))) nm = x.name; return nm; }")
# params: apply on load, GUI folder first
rep("  expandPresets(d); d.hierarchy = d.hierarchy || {};", "  expandPresets(d); d.hierarchy = d.hierarchy || {}; applyBindings(d);")
rep("orbit.dist = d.previewCamera.dist; }", "orbit.dist = d.previewCamera.dist; if (d.previewCamera.el != null) orbit.el = d.previewCamera.el * DEG; if (d.previewCamera.az != null) orbit.az = d.previewCamera.az * DEG; }")
rep("  gui = new lil.GUI({ title: 'VFX · ' + def.name, width: 340 });\n", "  gui = new lil.GUI({ title: 'VFX · ' + def.name, width: 340 });\n  addSkillParamsGUI();\n")
rep("const SKIP = new Set(['actors',", "const SKIP = new Set(['props', 'skillParams', 'skillParamsMeta', 'paramBindings', 'phases', 'helixPathNote', 'actors',")
rep("_NoiseAmount: [0, 1], _FlowSpeed: [0, 2],", "_NoiseAmount: [0, 1], _FlowSpeed: [0, 2], _Dissolve: [0, 1], _EdgeIntensity: [0, 3], _HeightBias: [0, 1], _DrainGlow: [0, 1], _CoreBoost: [0, 2], turns: [0, 8], startRadius: [0, 2], endRadius: [0, 1], spinPower: [0.5, 4], travelPower: [0.5, 4], radiusPower: [0.3, 4], durationStart: [0.05, 3], durationEnd: [0.05, 3], stagger: [0, 2], minHold: [0, 2], accelWindow: [0.05, 3], blendIn: [0, 1], endSizeScale: [0, 2], fadeOutStart: [0, 1], radiusShrinkOverTime: [0, 1], strands: [0, 8, 1], strandJitter: [0, 3], spinRate: [0, 6], spinRateAccel: [0, 12], scatterSpeed: [0, 3], returnStrength: [0, 4], durationMin: [0.05, 1], durationMax: [0.05, 1], autoInterruptAt: [0, 3],")
rep("role: ['cast', 'projectile', 'impact', 'groundLinger', 'decal'],", "role: ['cast', 'projectile', 'impact', 'groundLinger', 'decal', 'area'],")
rep("transparent: true, depthWrite: !!mdef.zWrite, depthTest: true,", "transparent: true, depthWrite: !!mdef.zWrite, depthTest: mdef.zTest !== 'Always',")
rep("function eventTime(name) { const tl = def.timeline;", "function eventTime(name) { if (name === 'Interrupt') return interruptTime(); const ic = def.timeline.interrupt; if (ic && (ic.cancels || []).includes(name) && interruptTime() < Infinity) return Infinity; return baseEventTime(name); }\nfunction baseEventTime(name) { const tl = def.timeline;")
rep("function eventNames() { return Array.from(new Set(['Cast', 'Launch', 'Impact'].concat(Object.keys((def && def.timeline.eventTimes) || {})))); }", "function eventNames() { return Array.from(new Set(['Cast', 'Launch', 'Impact'].concat(Object.keys((def && def.timeline.eventTimes) || {})).concat(def && def.timeline.interrupt ? ['Interrupt'] : []))); }")
rep("if (e.stopOn && e.stopOn.event !== 'None' && !this.stopped && T >= eventTime(e.stopOn.event)) {", "if (e.onInterrupt && !this.intr && T >= eventTime('Interrupt')) { this.intr = true; applyInterrupt(this, T, pp); }\n    if (e.stopOn && e.stopOn.event !== 'None' && !this.stopped && T >= eventTime(e.stopOn.event)) {")
rep("this.fired = new Set(); this.lastParent = null; }", "this.fired = new Set(); this.lastParent = null; this.intr = false; }")
rep("      if (e.helixPath && e.helixPath.enabled && !helixStep(this, p, T, dt, pp)) { this.particles.splice(i, 1); continue; }\n", "      if (p.sc) { if (!scatterStep(p, T, dt)) { this.particles.splice(i, 1); continue; } }\n      else if (e.helixPath && e.helixPath.enabled && !helixStep(this, p, T, dt, pp)) { this.particles.splice(i, 1); continue; }\n")
rep("function phaseName(T) {", "function phaseName(T) { if (T >= interruptTime()) return '⛔ 打断 Interrupt @ ' + interruptTime().toFixed(2) + 's';", 1)
rep("function stepSim(dt) { simTime += dt; if (simTime > totalTime()) { replay(); simTime = dt; }", "function stepSim(dt) { simTime += dt; if (simTime > totalTime()) { preview.interruptAt = null; replay(); simTime = dt; }")
rep("document.getElementById('btnReplay').onclick = () => { replay();", "document.getElementById('btnReplay').onclick = () => { preview.interruptAt = null; replay();")
rep("if (!this.started && T >= eventTime(e.playOn)", "if (!this.started && !this.intr && T >= eventTime(e.playOn)")
rep("function nodePos(name, t, out) {\n  out = out || new THREE.Vector3(); const n = def.hierarchy[name]; if (!n) return out.set(0, 0, 0);", "function nodePos(name, t, out) { out = nodePosBase(name, t, out); const n = def.hierarchy[name]; if (n && n.anim) addNodeAnim(n, t, out); return out; }\nfunction nodePosBase(name, t, out) {\n  out = out || new THREE.Vector3(); const n = def.hierarchy[name]; if (!n) return out.set(0, 0, 0);")
rep("const SKIP = new Set(['props',", "const SKIP = new Set(['anim', 'props',")
i = s.index("// ---------------------------------------------------------------- buttons")
s = s[:i] + open('fx3_runtime.js').read() + s[i:]
open(p,'w').write(s)
print('patch3 ok')
