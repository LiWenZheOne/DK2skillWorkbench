// ---------------------------------------------------------------- phase 3b: helix path, preview props, skill params
// helixPath (per emitter, World space): particles hold (normal sim) until their pull time, then follow a parametric helix
// from their current position into `target`, around the axis axisFrom -> target. Radius shrinks, spin accelerates.
const _hA = new THREE.Vector3(), _hB = new THREE.Vector3(), _hC = new THREE.Vector3();
function smooth01(a, b, x) { const t = clamp01((x - a) / Math.max(1e-5, b - a)); return t * t * (3 - 2 * t); }
function helixStep(em, p, T, dt, pp) {
  const hp = em.def.helixPath; const local = em.def.main.simulationSpace === 'Local';
  const pe = eventTime(hp.pullOn || 'Cast');
  if (!p.hx) {
    const tp = Math.max(pe + (p.hr || 0) * (hp.stagger || 0), p.spawnT + (hp.minHold || 0));
    if (T < tp) return true;
    const k = clamp01((tp - pe) / Math.max(0.01, hp.accelWindow || 1));
    const w = local ? [p.pos[0] + pp.x, p.pos[1] + pp.y, p.pos[2] + pp.z] : p.pos.slice();
    const ns = hp.strands | 0; const th0 = ns > 0 ? (Math.floor(p.seed * ns) / ns) * Math.PI * 2 + ((p.seed * ns * 7.31) % 1 - 0.5) * (hp.strandJitter || 0) : p.seed * Math.PI * 2;
    p.hx = { t0: tp, P0: w, th0, dur: Math.max(0.05, lerp(hp.durationStart, hp.durationEnd, k)), R0: hp.startRadius * lerp(1, 1 - (hp.radiusShrinkOverTime || 0), k) };
  }
  const h = p.hx; const u = (T - h.t0) / h.dur; if (u >= 1) return false;
  nodePos(hp.target, T, _hA).add(em.inst.offset); nodePos(hp.axisFrom, T, _hB).add(em.inst.offset);
  const s = Math.pow(clamp01(u), hp.travelPower || 1);
  // axis: straight axisFrom -> target, or quadratic Bezier through axisControl (e.g. rise vertically, then bend into a raised hand)
  let ax, n; const B0 = [_hB.x, _hB.y, _hB.z], B2 = [_hA.x, _hA.y, _hA.z];
  if (hp.axisControl) { const C = nodePos(hp.axisControl, T, _hC).add(em.inst.offset); const B1 = [C.x, C.y, C.z]; const a0 = (1 - s) * (1 - s), a1 = 2 * (1 - s) * s, a2 = s * s;
    ax = [0, 1, 2].map(i => a0 * B0[i] + a1 * B1[i] + a2 * B2[i]); n = norm([0, 1, 2].map(i => 2 * (1 - s) * (B1[i] - B0[i]) + 2 * s * (B2[i] - B1[i]))); }
  else { ax = [0, 1, 2].map(i => B0[i] + (B2[i] - B0[i]) * s); n = norm([B2[0] - B0[0], B2[1] - B0[1], B2[2] - B0[2]]); }
  const ref = Math.abs(n[2]) < 0.9 ? [0, 0, 1] : [1, 0, 0];             // stable reference (motion mostly in the XY plane)
  const e1 = norm([n[1] * ref[2] - n[2] * ref[1], n[2] * ref[0] - n[0] * ref[2], n[0] * ref[1] - n[1] * ref[0]]);
  const e2 = norm([e1[1] * n[2] - e1[2] * n[1], e1[2] * n[0] - e1[0] * n[2], e1[0] * n[1] - e1[1] * n[0]]);
  const R = lerp(h.R0, hp.endRadius || 0, Math.pow(s, hp.radiusPower || 1));
  const tau = Math.max(0, T - pe); const phi = Math.PI * 2 * ((hp.spinRate || 0) * tau + 0.5 * (hp.spinRateAccel || 0) * tau * tau);
  const th = (h.th0 + Math.PI * 2 * (hp.turns || 1) * Math.pow(s, hp.spinPower || 1) + phi) * (hp.clockwise ? -1 : 1);
  const c = Math.cos(th) * R, si = Math.sin(th) * R;
  const hx = [ax[0] + e1[0] * c + e2[0] * si, ax[1] + e1[1] * c + e2[1] * si, ax[2] + e1[2] * c + e2[2] * si];
  const wb = smooth01(0, hp.blendIn || 0.001, u);
  const wx = lerp(h.P0[0], hx[0], wb), wy = lerp(h.P0[1], hx[1], wb), wz = lerp(h.P0[2], hx[2], wb);
  const ox = local ? p.pos[0] + pp.x : p.pos[0], oy = local ? p.pos[1] + pp.y : p.pos[1], oz = local ? p.pos[2] + pp.z : p.pos[2];
  p.curVel[0] = (wx - ox) / dt; p.curVel[1] = (wy - oy) / dt; p.curVel[2] = (wz - oz) / dt;
  if (local) { p.pos[0] = wx - pp.x; p.pos[1] = wy - pp.y; p.pos[2] = wz - pp.z; } else { p.pos[0] = wx; p.pos[1] = wy; p.pos[2] = wz; }
  p.hS = lerp(1, hp.endSizeScale ?? 1, s); p.hA = 1 - smooth01(hp.fadeOutStart ?? 0.9, 1, u);
  return true;
}
// preview props: meshes that are NOT particles (e.g. the corpse being consumed). Material properties animated by events.
const propGroup = new THREE.Group(); scene.add(propGroup); let liveProps = [];
const PROP_GEO = {
  CorpseBody: () => { const parts = [];
    const torso = new THREE.CapsuleGeometry(0.24, 0.85, 4, 12); torso.rotateZ(Math.PI / 2); torso.translate(0, 0.24, 0); parts.push(torso);
    const head = new THREE.SphereGeometry(0.17, 16, 12); head.translate(0.78, 0.2, 0.03); parts.push(head);
    const armA = new THREE.CapsuleGeometry(0.08, 0.55, 3, 8); armA.rotateZ(Math.PI / 2); armA.rotateY(0.5); armA.translate(0.25, 0.1, 0.36); parts.push(armA);
    const armB = new THREE.CapsuleGeometry(0.08, 0.55, 3, 8); armB.rotateZ(Math.PI / 2); armB.rotateY(-0.25); armB.translate(0.15, 0.1, -0.34); parts.push(armB);
    const legA = new THREE.CapsuleGeometry(0.1, 0.7, 3, 8); legA.rotateZ(Math.PI / 2); legA.rotateY(0.12); legA.translate(-0.85, 0.11, 0.13); parts.push(legA);
    const legB = new THREE.CapsuleGeometry(0.1, 0.7, 3, 8); legB.rotateZ(Math.PI / 2); legB.rotateY(-0.2); legB.translate(-0.85, 0.11, -0.15); parts.push(legB);
    return parts; },
  Capsule: () => [new THREE.CapsuleGeometry(0.3, 1.2, 4, 12).translate(0, 0.9, 0)],
  Sphere: () => [new THREE.SphereGeometry(0.5, 24, 16)],
};
function buildProps() {
  propGroup.clear(); liveProps = [];
  for (const pd of def.props || []) { const g = new THREE.Group(); const mat = makeMaterial(pd.material, pd.materialOverrides);
    (PROP_GEO[pd.mesh] || PROP_GEO.Sphere)().forEach(geo => { const m = new THREE.Mesh(geo, mat); m.frustumCulled = false; g.add(m); });
    if (pd.rotationY) g.rotation.y = pd.rotationY * DEG; if (pd.scale) g.scale.setScalar(pd.scale);
    propGroup.add(g); liveProps.push({ pd, g, mat }); }
}
function updateProps(T) { updateActors(T);
  for (const { pd, g, mat } of liveProps) { nodePos(pd.node, T, g.position);
    const ti = eventTime('Interrupt');
    for (const an of pd.animate || []) { const u = mat.uniforms[an.property]; if (!u) continue; const t0 = baseEventTime(an.event) + (an.startDelay || 0);
      const val = (t) => lerp(an.from, an.to, Math.pow(clamp01((t - t0) / Math.max(0.001, an.duration)), an.power || 1));
      if (an.onInterrupt && T >= ti) { const v0 = val(ti); const k = smooth01(0, 1, (T - ti) / Math.max(0.001, an.onInterrupt.duration)); u.value = lerp(v0, an.onInterrupt.to, k); }
      else u.value = val(T); }
    const hideAt = pd.hideOn ? eventTime(pd.hideOn) : Infinity; g.visible = T < hideAt; }
}
// skillParams: the few designer-facing knobs. paramBindings write them into the definition (expr evaluated with the params).
function resolvePath(obj, path) { const segs = path.split('.'); let o = obj;
  for (let i = 0; i < segs.length - 1; i++) { o = stepSeg(o, segs[i]); if (o == null) return null; }
  const last = segs[segs.length - 1]; const m = /^(.+)\[(.+)\]$/.exec(last); if (m) { const arr = o[m[1]]; return { o: arr, k: /^\d+$/.test(m[2]) ? +m[2] : arr.findIndex(x => x.name === m[2]) }; }
  return { o, k: /^\d+$/.test(last) ? +last : last }; }
function stepSeg(o, seg) { const m = /^(.+)\[(.+)\]$/.exec(seg); if (!m) return o[/^\d+$/.test(seg) ? +seg : seg]; const arr = o[m[1]]; if (!arr) return null; return /^\d+$/.test(m[2]) ? arr[+m[2]] : arr.find(x => x.name === m[2]); }
function applyBindings(d) {
  if (!d.skillParams || !d.paramBindings) return; const names = Object.keys(d.skillParams), vals = names.map(n => d.skillParams[n]);
  for (const b of d.paramBindings) { try { const v = new Function(...names, 'return (' + b.expr + ');')(...vals); const r = resolvePath(d, b.path);
    if (!r || r.o == null || (typeof r.k === 'number' && r.k < 0)) { reportError('paramBindings: path not found ' + b.path); continue; } r.o[r.k] = typeof v === 'number' ? Math.round(v * 10000) / 10000 : v; }
    catch (err) { reportError('paramBindings: ' + b.path + ' — ' + err.message); } }
}
function addSkillParamsGUI() {
  if (!def.skillParams) return; const f = gui.addFolder('★ 技能参数 Skill params'); const meta = def.skillParamsMeta || {};
  const onFin = () => { applyBindings(def); buildEffect(); budget.prev = {}; gui.controllersRecursive().forEach(c => c.updateDisplay()); };
  for (const [k, v] of Object.entries(def.skillParams)) { const mt = meta[k] || {}; const label = (mt.label || k) + (mt.unit ? ` (${mt.unit})` : '');
    if (typeof v === 'number') f.add(def.skillParams, k, mt.min ?? 0, mt.max ?? Math.max(1, v * 3), mt.step ?? 0.01).name(label).onFinishChange(onFin);
    else if (typeof v === 'string' && v.startsWith('#')) f.addColor(def.skillParams, k).name(label).onFinishChange(onFin); }
  f.open(); return f;
}
window.__vfxSetParam = (k, v) => { def.skillParams[k] = v; applyBindings(def); buildEffect(); budget.prev = {}; if (gui) gui.controllersRecursive().forEach(c => c.updateDisplay()); };

// ---------------------------------------------------------------- interrupt branch (timeline.interrupt)
// Interrupt time = toolbar 打断 (preview.interruptAt) or skillParams.autoInterruptAt (>0). Only valid before timeline.interrupt.validBefore.
function interruptTime() { const ic = def && def.timeline.interrupt; if (!ic) return Infinity;
  let t = preview.interruptAt != null ? preview.interruptAt : (def.skillParams && def.skillParams.autoInterruptAt > 0 ? def.skillParams.autoInterruptAt : null);
  if (t == null) return Infinity; const vb = ic.validBefore ? baseEventTime(ic.validBefore) : Infinity; return t < vb ? t : Infinity; }
function applyInterrupt(em, T, pp) {
  const a = em.def.onInterrupt || { action: 'StopEmitting' }; em.emitting = false; em.stopped = true;
  if (a.action === 'Clear') { em.particles.length = 0; return; }
  if (a.action !== 'Scatter' && a.action !== 'Fade') return;
  const local = em.def.main.simulationSpace === 'Local'; const to = a.returnTo ? nodePos(a.returnTo, T, new THREE.Vector3()).add(em.inst.offset) : null;
  for (const p of em.particles) { p.sc = { t0: T, dur: lerp(a.durationMin ?? 0.3, a.durationMax ?? 0.4, rand()), a0: p.hA ?? 1, drag: a.drag || 0 }; p.hx = null;
    if (a.action === 'Scatter') { const r = randUnit(); const w = local ? [p.pos[0] + pp.x, p.pos[1] + pp.y, p.pos[2] + pp.z] : p.pos;
      const sp = a.scatterSpeed || 0, k = a.returnStrength || 0;
      p.vel = [r[0] * sp + (to ? (to.x - w[0]) * k : 0), r[1] * sp + (to ? (to.y - w[1]) * k : 0), r[2] * sp + (to ? (to.z - w[2]) * k : 0)]; }
    else p.vel = [0, 0, 0]; }
}
function scatterStep(p, T, dt) { const k = (T - p.sc.t0) / p.sc.dur; if (k >= 1) return false; p.hA = p.sc.a0 * (1 - k) * (1 - k * 0.3);
  if (p.sc.drag) { const f = 1 / (1 + p.sc.drag * dt); p.vel[0] *= f; p.vel[1] *= f; p.vel[2] *= f; } return true; }
document.getElementById('btnInterrupt').onclick = () => { if (!def.timeline.interrupt) { reportError('这个特效没有定义 timeline.interrupt（打断分支）'); return; }
  const t = simTime; if (t >= baseEventTime(def.timeline.interrupt.validBefore)) { hudInfo.textContent = '已过 ' + def.timeline.interrupt.validBefore + '，打断无效'; return; }
  preview.interruptAt = t; const wasPaused = paused; seek(t); paused = wasPaused; };

// ---------------------------------------------------------------- node animation (placeholder poses: step forward, raise hand ...)
// hierarchy.<node>.anim = [{ event, keys: [{ t, v: [x,y,z] }], onInterrupt?: { to: [x,y,z], duration } }]  — v is an offset added to position/localPosition.
function animTrack(tr, t) { const k = tr.keys; if (!k.length) return [0, 0, 0]; if (t <= k[0].t) return k[0].v; if (t >= k[k.length - 1].t) return k[k.length - 1].v;
  for (let i = 0; i < k.length - 1; i++) if (t <= k[i + 1].t) { const u = smooth01(k[i].t, k[i + 1].t, t); return [0, 1, 2].map(j => lerp(k[i].v[j], k[i + 1].v[j], u)); } return k[k.length - 1].v; }
function addNodeAnim(n, T, out) { const ti = eventTime('Interrupt');
  for (const tr of n.anim) { const t0 = eventTime(tr.event); let v;
    if (!(t0 < Infinity)) v = tr.keys.length ? tr.keys[0].v : [0, 0, 0];
    else if (tr.onInterrupt && T >= ti && ti >= t0) { const v0 = animTrack(tr, ti - t0); const k = smooth01(0, 1, (T - ti) / Math.max(0.001, tr.onInterrupt.duration)); v = [0, 1, 2].map(j => lerp(v0[j], tr.onInterrupt.to[j], k)); }
    else v = animTrack(tr, T - t0);
    out.x += v[0]; out.y += v[1]; out.z += v[2]; } }
