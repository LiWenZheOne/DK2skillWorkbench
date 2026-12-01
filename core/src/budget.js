// ---------------------------------------------------------------- skill tier budget (MMO light-pollution control)
// Budgets live in effects/_shared.js (VFX.registerShared({ tiers })); each effect declares "tier".
const budget = { cur: {}, peak: {}, prev: {} };
function budgetLoopReset() { budget.prev = budget.peak; budget.peak = { particles: 0, radius: 0, bloom: 0 }; }
const IMPACT_ROLES = new Set(['impact', 'groundLinger', 'decal']);
function emitterRole(e) { return e.def.role || (String(e.def.parent).startsWith('Impact') ? 'impact' : 'projectile'); }
function budgetTrack() {
  let count = 0, radius = 0; const c = def.hierarchy.ImpactPoint ? nodePos('ImpactPoint', simTime) : null; const _a = [0, 0, 0, 0];
  for (const e of emitters) { if (!e.def.enabled) continue; count += e.particles.length;
    if (!c || !IMPACT_ROLES.has(emitterRole(e))) continue;
    const local = e.def.main.simulationSpace === 'Local'; const pp = e.parentPos || c;
    for (const p of e.particles) { const n = p.age / p.life; const al = p.col[3] * (e.def.colorOverLifetime.enabled ? lut4(e.colLUT, n, _a)[3] : 1); if (al < 0.08) continue;
      const x = local ? p.pos[0] + pp.x : p.pos[0], z = local ? p.pos[2] + pp.z : p.pos[2];
      const sz = p.size * (e.def.sizeOverLifetime.enabled ? lut1(e.sizeLUT, n) : 1);
      radius = Math.max(radius, Math.hypot(x - c.x, z - c.z) + sz * 0.5); } }
  budget.cur.particles = count; budget.cur.radius = radius;
  budget.peak.particles = Math.max(budget.peak.particles || 0, count); budget.peak.radius = Math.max(budget.peak.radius || 0, radius);
}
function staticUsage() {
  const en = def.emitters.filter(e => e.enabled);
  const lightI = Math.max(0, ...def.lights.map(l => Math.max(...l.intensity.keys.map(k => k.v)) * (l.intensity.multiplier ?? 1)));
  const lightR = Math.max(0, ...def.lights.map(l => l.range));
  const linger = en.filter(e => e.role === 'groundLinger').length;
  const decalLife = Math.max(0, ...en.filter(e => e.role === 'decal').map(e => Array.isArray(e.main.startLifetime) ? e.main.startLifetime[1] : e.main.startLifetime));
  const shake = def.cameraShake && def.cameraShake.enabled ? def.cameraShake.amplitude : 0;
  return { emitters: en.length, lightI, lightR, linger, decalLife, shake, lights: def.lights.length };
}
function budgetReport() {
  const tier = SHARED.tiers[def.tier]; if (!tier) return null; const s = staticUsage();
  const peakP = Math.max(budget.peak.particles || 0, budget.prev.particles || 0), peakR = Math.max(budget.peak.radius || 0, budget.prev.radius || 0);
  budget.peak.bloom = Math.max(budget.peak.bloom || 0, post.coverage.frac); const peakB = Math.max(budget.peak.bloom, budget.prev.bloom || 0);
  const rows = [
    ['冲击半径 impact radius', peakR, tier.maxImpactRadius, 'm', 2],
    ['粒子峰值 peak particles' + (preview.instances > 1 ? ` (÷${preview.instances})` : ''), peakP / Math.max(1, preview.instances), tier.maxParticles, '', 0],
    ['发射器 emitters', s.emitters, tier.maxEmitters, '', 0],
    ['灯光强度 light intensity', s.lightI, tier.maxLightIntensity, '', 1],
    ['灯光范围 light range', s.lightR, tier.maxLightRange, 'm', 1],
    ['泛光屏占比 bloom coverage', peakB * 100, tier.maxBloomCoverage * 100, '%', 1],
    ['地面残留火 ground linger', s.linger, tier.allowGroundLinger ? 99 : 0, '', 0],
    ['焦痕时长 decal lifetime', s.decalLife, tier.allowDecal ? tier.maxDecalLifetime : 0, 's', 1],
    ['镜头震动 camera shake', s.shake, tier.allowCameraShake ? tier.maxShakeAmplitude : 0, '', 2],
  ];
  return { tier, rows, over: rows.filter(r => r[1] > r[2] + 1e-6) };
}
const budgetEl = document.getElementById('budget'); let budgetTick = 0;
function budgetHeader() {
  const sel = Object.entries(SHARED.tiers).map(([k, t]) => `<option value="${k}" ${k === def.tier ? 'selected' : ''}>${t.label || k}</option>`).join('');
  budgetEl.innerHTML = `<div class="bhead">技能等级 tier <select id="tierSel">${sel}</select></div><div id="bnote" class="bnote"></div><div id="brows"></div>`;
  const ts = document.getElementById('tierSel'); ts.onchange = () => { def.tier = ts.value; budgetUI(true); };
}
function budgetUI(force) {
  const now = performance.now(); if (!force && now - budgetTick < 250) return; budgetTick = now;
  if (!document.getElementById('brows')) budgetHeader();
  const ts = document.getElementById('tierSel'); if (ts.value !== def.tier && SHARED.tiers[def.tier]) ts.value = def.tier;
  const rowsEl = document.getElementById('brows');
  const r = budgetReport(); if (!r) { rowsEl.innerHTML = `<div class="bwarn">未知等级 tier "${def.tier}"（在 effects/_shared.js 的 tiers 里定义）</div>`; return; }
  document.getElementById('bnote').textContent = r.tier.note || '';
  rowsEl.innerHTML = r.rows.map(([n, v, max, u, d]) => { const bad = v > max + 1e-6; const lim = max >= 99 ? '允许' : max === 0 ? '禁止' : max.toFixed(d) + u;
      return `<div class="brow ${bad ? 'bad' : ''}"><span>${n}</span><span>${v.toFixed(d)}${u} / ${lim} ${bad ? '⚠' : '✓'}</span></div>`; }).join('') +
    (r.over.length ? `<div class="bwarn">⚠ 超出「${r.tier.label || def.tier}」预算 ${r.over.length} 项：${r.over.map(x => x[0].split(' ')[0]).join('、')}</div>` : `<div class="bok">✓ 在「${r.tier.label || def.tier}」预算内</div>`) +
    `<div class="bnote">半径/粒子/泛光 = 最近一次完整播放的峰值；泛光按当前镜头测得（默认镜头为准）${preview.instances > 1 ? `<br>叠放 ${preview.instances} 份：粒子按单份比较（总量 ${Math.round(r.rows[1][1] * preview.instances)}），泛光为叠放后的整屏总量` : ''}</div>`;
  window.__vfxBudget = r;
}
