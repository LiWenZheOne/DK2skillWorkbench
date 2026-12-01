// ---------------------------------------------------------------- shared presets, actors, crowd, labels, skill registry & placeholders
const SKILLS = { faction: null, classes: [], skills: [], generalQuestions: [] };
const preview = { instances: 1, crowd: false, grid: true, camEl: 55 };
function deepMerge(a, b) { if (Array.isArray(b) || typeof b !== 'object' || b === null) return b; const o = (a && typeof a === 'object' && !Array.isArray(a)) ? { ...a } : {};
  for (const [k, v] of Object.entries(b)) o[k] = (v && typeof v === 'object' && !Array.isArray(v)) ? deepMerge(o[k], v) : v; return o; }
// emitter { preset:'Hit_Common', name, parent, playOn, startDelay?, repeat?:{count, interval}, override?:{...} } -> N full emitters
function expandPresets(d) {
  const out = [];
  for (const e of d.emitters) {
    if (!e.preset) { out.push(e); continue; }
    const p = SHARED.emitterPresets[e.preset]; if (!p) { reportError('未知 preset: ' + e.preset); continue; }
    for (const sub of p.emitters) {
      let x = deepMerge(JSON.parse(JSON.stringify(sub)), e.override || {});
      x.name = e.name + '/' + sub.name; x.fromPreset = e.preset; x.parent = e.parent; x.playOn = e.playOn || x.playOn; if (e.stopOn) x.stopOn = e.stopOn; if (e.enabled === false) x.enabled = false;
      if (e.startDelay) x.main.startDelay = (x.main.startDelay || 0) + e.startDelay;
      if (e.repeat) x.emission.bursts = x.emission.bursts.map(b => ({ ...b, cycles: e.repeat.count, interval: e.repeat.interval }));
      if (e.role) x.role = e.role;
      out.push(x);
    }
  }
  d.emitters = out; return d;
}
// --- actors (1.8 m capsules) + crowd + metre grid + labels
const actorGroup = new THREE.Group(); scene.add(actorGroup);
const crowdGroup = new THREE.Group(); scene.add(crowdGroup);
const capsuleGeo = new THREE.CapsuleGeometry(0.3, 1.2, 4, 12); // 0.3 radius -> total height 1.8 m
const ACTOR_COL = { caster: 0x4a7fb0, enemy: 0xa04030, ally: 0x3fa890, corpse: 0x6a6460, summon: 0xc08040 };
function actorMesh(kind, scale = 1) {
  const c = ACTOR_COL[kind] || 0x888888; const m = new THREE.Mesh(capsuleGeo, new THREE.MeshStandardMaterial({ color: c, roughness: 0.8, emissive: c, emissiveIntensity: 0.12 }));
  const g = new THREE.Group(); g.add(m); m.position.y = 0.9;
  if (kind === 'corpse') { m.rotation.z = Math.PI / 2; m.position.y = 0.3; }
  const nose = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.08, 0.08), new THREE.MeshStandardMaterial({ color: 0xddd0b0 })); nose.position.set(0.3, 1.55, 0); if (kind !== 'corpse') g.add(nose); // facing marker (+X)
  g.scale.setScalar(scale); return g;
}
let liveActors = [];
function buildActors() {
  actorGroup.clear(); liveActors = []; (def.actors || []).forEach(a => {
    if (a.kind === 'limb') { const c = ACTOR_COL[a.color || 'caster'] || 0x4a7fb0;
      const mat = new THREE.MeshStandardMaterial({ color: c, roughness: 0.8, emissive: c, emissiveIntensity: 0.12 }); const cyl = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.065, 1, 8), mat); actorGroup.add(cyl);
      const hand = new THREE.Mesh(new THREE.SphereGeometry(0.075, 12, 8), new THREE.MeshStandardMaterial({ color: 0xc8b8a0, roughness: 0.7 })); actorGroup.add(hand);
      const rec = { a, cyl, hand }; liveActors.push(rec); updateActor(rec, 0); return; }
    const g = actorMesh(a.kind, a.scale || 1); if (a.position) g.position.fromArray(a.position); if (a.facing) g.rotation.y = a.facing; actorGroup.add(g); const rec = { a, g }; liveActors.push(rec); updateActor(rec, 0); });
}
const _af = new THREE.Vector3(), _at = new THREE.Vector3(), _ad = new THREE.Vector3(), _up = new THREE.Vector3(0, 1, 0);
function updateActor(rec, T) { const a = rec.a;
  if (a.kind === 'limb') { if (a.fromNode) nodePos(a.fromNode, T, _af); else _af.fromArray(a.from); if (a.toNode) nodePos(a.toNode, T, _at); else _at.fromArray(a.to);
    if (a.toOffset) _at.add(_ad.fromArray(a.toOffset));
    _ad.copy(_at).sub(_af); const len = _ad.length() || 1e-3; rec.cyl.position.copy(_af).addScaledVector(_ad, 0.5); rec.cyl.quaternion.setFromUnitVectors(_up, _ad.normalize()); rec.cyl.scale.set(1, len, 1); rec.hand.position.copy(_at); return; }
  if (a.node) { nodePos(a.node, T, rec.g.position); rec.g.position.y = 0; } }
function updateActors(T) { for (const r of liveActors) if (r.a.node || r.a.kind === 'limb') updateActor(r, T); }
function focusPoint() { for (const n of ['ImpactGround', 'Ground', 'ImpactPoint']) if (def.hierarchy[n]) { const p = nodePos(n, 0); p.y = 0; return p; } return new THREE.Vector3(); }
function buildCrowd() {
  crowdGroup.clear(); if (!preview.crowd) return; const r = mulberry32(2020); const f = focusPoint();
  for (let i = 0; i < 20; i++) { const kind = i % 2 ? 'enemy' : 'ally'; const a = r() * Math.PI * 2, d = 1.2 + r() * 6.5; const g = actorMesh(kind, 0.97 + r() * 0.06);
    g.position.set(f.x + Math.cos(a) * d, 0, f.z + Math.sin(a) * d); g.rotation.y = r() * 6.28; g.children[0].material.emissiveIntensity = 0.05; crowdGroup.add(g); }
}
const grid = new THREE.GridHelper(40, 40, 0x6a5840, 0x2e2820); grid.position.y = 0.012; grid.material.transparent = true; grid.material.opacity = 0.45; grid.material.depthWrite = false; scene.add(grid);
const labelsEl = document.getElementById('labels'); let labelEls = [];
function buildLabels() { labelsEl.innerHTML = ''; labelEls = (def.labels || []).map(l => { const d = document.createElement('div'); d.className = 'lbl ' + (l.cls || ''); d.textContent = l.text; labelsEl.appendChild(d); return { d, l, p: new THREE.Vector3().fromArray(l.position || [0, 0, 0]) }; }); }
function updateLabels() { const w = window.innerWidth, h = window.innerHeight; const v = new THREE.Vector3();
  for (const { d, l, p } of labelEls) { if (l.node) { nodePos(l.node, simTime, p); if (l.offset) p.add(v.fromArray(l.offset)); } v.copy(p).project(camera); const vis = v.z < 1; d.style.display = vis ? 'block' : 'none'; d.style.left = ((v.x + 1) / 2 * w) + 'px'; d.style.top = ((1 - v.y) / 2 * h) + 'px'; } }

// --- placeholder effect from a registry skill (true logic range at metre scale)
const AREA_COL = { damage: ['#8a3414', '#ff7a3a'], control: ['#2a5a80', '#a8dcff'], heal: ['#1f7a70', '#8af0e0'], reveal: ['#7a5a22', '#e8c070'], buff: ['#7a5a22', '#e8c070'], range: ['#505050', '#b8b0a0'], neutral: ['#6a5a40', '#d0bc90'] };
const CLASS_HIT = { '通用': '#cfe4ff', '轮': '#d8f0ff', '火': '#ffb070', '土': '#e8c890', '水': '#b8e8ff' };
const isRangeArea = (a) => a.effect === 'range';
function buildPlaceholderDef(sk) {
  const m = sk.mechanics || {}; const tg = sk.targeting || [];
  const hasRange = typeof m.castRange === 'number';
  const selfArea = (sk.areas || []).find(a => a.anchor === 'caster' && a.effect !== 'range' && a.radius);
  const fwd = (sk.areas || []).find(a => a.anchor === 'casterForward' && a.kind === 'rect');
  const D = hasRange ? (m.castRangeMin ? (m.castRangeMin + m.castRange) / 2 : m.castRange * 0.85) : selfArea ? selfArea.radius * 0.6 : fwd ? 0.35 + fwd.size[1] * 0.6 : 6;
  const H = { Caster: { position: [0, 0, 0] }, CastPoint: { parent: 'Caster', localPosition: [0.5, 1.4, 0] },
    Target: { position: [D, 0, 0] }, TargetChest: { position: [D, 1.1, 0] }, Ground: { position: [D, 0.02, 0] },
    Ally: { position: [3.5, 0, 2.5] }, AllyChest: { position: [3.5, 1.1, 2.5] }, Summon: { position: [1.6, 0, -1.8] } };
  const actors = [{ kind: 'caster', position: [0, 0, 0] }]; const labels = [{ text: '施法者 1.8 m', position: [0, 2.15, 0], cls: 'me' }];
  const anchorPos = (a) => a === 'caster' ? [0, 0.02, 0] : a === 'target' || a === 'ground' ? [D, 0.02, 0] : a === 'ally' ? [3.5, 0.02, 2.5] : a === 'summon' ? [1.6, 0.02, -1.8] : [0, 0.02, 0];
  if (tg.includes('enemy') && !tg.includes('ground') || (tg.includes('enemy') && tg.includes('ground'))) { actors.push({ kind: 'enemy', position: [D, 0, 0], facing: Math.PI }); labels.push({ text: hasRange || selfArea || fwd ? `目标 @ ${D.toFixed(1)} m` : '目标（示意距离 6 m）', position: [D, 2.15, 0] }); }
  else if (tg.includes('ground')) labels.push({ text: hasRange ? `落点 @ ${D.toFixed(1)} m` : '落点（示意距离 6 m）', position: [D, 0.3, 0] });
  if (tg.includes('corpse')) { actors.push({ kind: 'corpse', position: [D, 0, 0] }); labels.push({ text: '尸体', position: [D, 0.9, 0] }); }
  if (tg.includes('ally')) { actors.push({ kind: 'ally', position: [3.5, 0, 2.5] }); labels.push({ text: '队友', position: [3.5, 2.15, 2.5] }); }
  if (sk.mechanics.summonDuration) { actors.push({ kind: 'summon', position: [1.6, 0, -1.8], scale: 0.75 }); labels.push({ text: '召唤物（位置示意）', position: [1.6, 1.7, -1.8] }); }
  const emitters = []; const hitNodes = []; let maxR = D; const life = typeof m.duration === 'number' ? m.duration : typeof m.summonDuration === 'number' ? Math.min(m.summonDuration, 6) : 2.5;
  const castT = 0.4, travelT = 0.4;
  (sk.areas || []).forEach((a, i) => {
    const node = 'Area' + i; let pos = anchorPos(a.anchor); let size3 = [1, 1, 1]; let shape = 0;
    if (a.kind === 'circle' || a.kind === 'ring') { size3 = [a.radius * 2, 1, a.radius * 2]; shape = a.kind === 'ring' ? 2 : 0; maxR = Math.max(maxR, a.radius + Math.abs(pos[0])); }
    else if (a.kind === 'rect') { const [W, L] = a.size; size3 = a.anchor === 'casterForward' ? [L, 1, W] : [W, 1, L]; shape = 1; if (a.anchor === 'casterForward') pos = [0.35 + L / 2, 0.02, 0]; maxR = Math.max(maxR, Math.abs(pos[0]) + L / 2); }
    else if (a.kind === 'line') { size3 = [a.length, 1, a.width || 0.2]; shape = 1; pos = [0.35 + a.length / 2, 0.02, 0]; maxR = Math.max(maxR, a.length); }
    H[node] = { position: pos }; if (!isRangeArea(a) && !H.ImpactGround) { H.ImpactGround = { position: [pos[0], 0.02, pos[2]] }; H.ImpactPoint = { position: [pos[0], 1.0, pos[2]] }; }
    const [fill, edge] = AREA_COL[a.effect] || AREA_COL.neutral; const isRange = a.effect === 'range';
    const L = isRange ? 30 : life;
    emitters.push({ preset: 'Area_Ground', name: 'Logic_' + i + '_' + a.effect, parent: node, playOn: isRange ? 'Cast' : 'Impact', role: 'area',
      override: { main: { startLifetime: [L, L], startSize3D: size3 }, colorOverLifetime: { gradient: { colorKeys: [{ t: 0, color: '#ffffff' }, { t: 1, color: '#ffffff' }], alphaKeys: [{ t: 0, alpha: 0 }, { t: Math.min(0.2, 0.25 / L), alpha: 1 }, { t: Math.max(0.8, 1 - 0.5 / L), alpha: 1 }, { t: 1, alpha: 0 }] } },
        materialOverrides: { _Shape: shape, _MainColor: fill, _EdgeColor: edge, _FillAlpha: isRange || shape === 2 ? 0 : 0.22, _EdgeAlpha: isRange ? 0.4 : 0.5, _EdgeWidth: shape === 2 ? 0.08 : 0.18 } } });
    const lx = a.kind === 'rect' || a.kind === 'line' ? pos[0] : pos[0]; const lz = a.kind === 'rect' || a.kind === 'line' ? pos[2] + size3[2] / 2 + 0.35 : pos[2] + (a.radius || 0) + 0.3;
    labels.push({ text: a.label, position: [lx, 0.05, lz], cls: 'area ' + a.effect });
    // a few extra enemies to read the boundary: inside + just outside
    if (!isRange && (a.effect === 'damage' || a.effect === 'control') && (a.kind === 'circle' || a.kind === 'rect')) {
      const r = a.kind === 'circle' ? a.radius : Math.min(size3[0], size3[2]) / 2;
      const in1 = [pos[0] + r * 0.55, 0, pos[2] - r * 0.5], in2 = [pos[0] - r * 0.4, 0, pos[2] + r * 0.6];
      const big = r >= 1.0; const outX = a.anchor === 'casterForward' ? pos[0] : pos[0] + r + 0.7, outZ = a.anchor === 'casterForward' ? pos[2] + r + 0.9 : pos[2] + 0.4;
      if (big) actors.push({ kind: 'enemy', position: in1, facing: 2.5 }, { kind: 'enemy', position: in2, facing: -0.7 });
      actors.push({ kind: 'enemy', position: [outX, 0, outZ], facing: 3.1 });
      if (a.effect === 'damage' && big) hitNodes.push([in1[0], 1.1, in1[2]], [in2[0], 1.1, in2[2]]);
      labels.push({ text: '界外', position: [outX, 2.1, outZ] });
      if (sk.id === '220408') actors.push({ kind: 'ally', position: [-2.5, 0, 2.2] }, { kind: 'ally', position: [-1.5, 0, -3] });
    }
  });
  // common hit preset with the real hit/tick/wave count: on the locked target, and on enemies standing inside damage areas
  const count = m.hits || m.waves || (m.tick && typeof m.duration === 'number' ? Math.round(m.duration / m.tick) : 1);
  const span = typeof m.duration === 'number' ? m.duration : 0; const interval = count > 1 ? (m.tick || span / count) : 0.1;
  const hitAt = [];
  if (tg.includes('enemy')) hitAt.push([D, 1.1, 0]);
  hitNodes.forEach(p => { if (!hitAt.some(q => Math.hypot(q[0] - p[0], q[2] - p[2]) < 0.1)) hitAt.push(p); });
  hitAt.forEach((p, k) => { H['Hit' + k] = { position: p };
    emitters.push({ preset: 'Hit_Common', name: 'Hit' + k, parent: 'Hit' + k, playOn: 'Impact', startDelay: k * 0.03, repeat: { count, interval }, override: { main: { startColor: { min: CLASS_HIT[sk.class] || '#ffffff', max: '#ffffff', alpha: 1 } } } }); });
  if (!H.ImpactGround) { H.ImpactGround = { position: [D, 0.02, 0] }; H.ImpactPoint = { position: [D, 1.0, 0] }; }
  const tl = { castTime: castT, travelTime: travelT, impactLinger: Math.max(life, 1.5) + 0.3, loopPause: 0.6 };
  return { format: 'vfx-def/1.0', id: sk.id, name: sk.name, placeholder: true, tier: (sk.tier && sk.tier.proposal) || 'normal', skill: sk.id,
    description: '占位：只显示真实逻辑范围与人物比例，尚未设计特效。', seed: 1, timeline: tl, hierarchy: H, actors, labels,
    previewOptions: { fireParticleSource: 'Flipbook', showCharacters: false, timeScale: 1 }, postProcess: { bloom: { threshold: 0.9, intensity: 0.85, scatter: 0.7 }, exposure: 1, vignette: 0.35 },
    cameraShake: { enabled: false, event: 'Impact', startDelay: 0, amplitude: 0, frequency: 20, duration: 0.3 }, lights: [], textures: {}, materials: {}, shaderLibrary: {}, emitters, previewCamera: { target: [D / 2, 0.8, 0], dist: Math.max(13, maxR * (selfArea ? 3.2 : 2.4)) } };
}
// --- skill card
const cardEl = document.getElementById('card');
const esc = (s) => String(s).replace(/[&<>]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]));
const NUM_LABEL = { castRange: '施法距离 m', castRangeMin: '最近距离 m', radius: '范围半径 m', rect: '方形 宽×长 m', duration: '持续 s', tick: '跳/间隔 s', hits: '段数', waves: '波数', orbs: '数量', orbitRadius: '环绕半径 m',
  summonDuration: '存在 s', attackInterval: '攻击间隔 s', attackRange: '索敌 m', chargeTime: '蓄力 s', channelTime: '引导 s', burnDuration: '灼烧 s', shieldMaxDuration: '护盾最长 s', attackerSlow: '攻击者减速 s',
  slowDuration: '减速 s', slow: '减速', freezeDuration: '冻结 s', freezeDurationPvP: '冻结 PvP s', rootDuration: '定身', rootDurationPvP: '定身 PvP', dashDistance: '冲刺 m', pathWidth: '路径宽 m', distance: '距离 m',
  startFx: '起点表现 s', endFx: '终点表现 s', armorBreakDuration: '破防 s', pulseInterval: '周期 s', pulseRadius: '周期半径 m', revealLevel: '反隐等级', maxCount: '同时数量', spreadRadius: '传染半径 m', spreadMaxTargets: '传染上限',
  spreadRounds: '传播轮数', attackSpeedDown: '降攻速', debuffDuration: '减益 s', healInterval: '治疗间隔 s', healRadius: '治疗半径 m', restore: '恢复', moveSpeedBonus: '移速', shareRatio: '分担', stopBelowMana: '停止阈值' };
function showCard(sk) {
  if (!sk) { cardEl.style.display = 'none'; return; } cardEl.style.display = 'block';
  const m = sk.mechanics || {}; const nums = Object.entries(m).filter(([k]) => k !== 'text').map(([k, v]) => `<span class="num">${NUM_LABEL[k] || k}: <b>${Array.isArray(v) ? v.join(' × ') : esc(v)}</b></span>`).join('');
  const cls = SKILLS.classes.find(c => c.key === sk.class);
  cardEl.innerHTML = `<details open><summary><b>${sk.id} ${esc(sk.name)}</b> · ${esc(cls ? cls.label : sk.class)}</summary>
    <div class="badges"><span class="bd st">${esc(sk.workStatus || sk.status)}</span><span class="bd">负责人 ${esc(sk.owner || '未领取')}</span><span class="bd vs">VFX: ${sk.vfxStatus}</span><span class="bd">策划：${esc(sk.status)}</span>${sk.folder ? `<a class="bd" style="color:inherit" href="${VFX_ROOT}${encodeURI(sk.folder)}/README.md" target="_blank">文档</a>` : ''}${sk.tier ? `<span class="bd tr">等级 ${sk.tier.proposal}（${sk.tier.note}）</span>` : ''}${def && def.placeholder ? '<span class="bd ph">占位：真实逻辑范围</span>' : ''}</div>
    <div class="see">玩家看到：${esc(sk.playerSees)}</div>
    <ul>${(m.text || []).map(t => `<li>${esc(t)}</li>`).join('')}</ul><div class="nums">${nums}</div>
    ${sk.focus ? `<div class="focus">设计重点：${esc(sk.focus)}</div>` : ''}${sk.reuse.length ? `<div class="reuse">可复用：${sk.reuse.join('、')}</div>` : ''}
    ${sk.exclusiveGroup ? `<div class="excl">互斥：${esc(sk.exclusiveGroup)}</div>` : ''}${sk.notes ? `<div class="reuse">备注：${esc(sk.notes)}</div>` : ''}
    ${sk.openQuestions.length ? `<div class="q">${sk.openQuestions.map(q => `<div>${esc(q)}</div>`).join('')}</div>` : ''}</details>`;
}
