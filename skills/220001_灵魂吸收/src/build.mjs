// Builds effects/220001.js — 灵魂吸收 (通用, normal). Source of truth for the first designed 魔灵 skill.
import fs from 'fs';
// 本技能特效的生成脚本（可选）：node skills/220001_灵魂吸收/src/build.mjs  → 覆盖 ../220001.js
import { base, curve } from '../../../core/src/effect.mjs';
const sh = (f) => fs.readFileSync(new URL('../../../core/src/shaders/' + f, import.meta.url), 'utf8').replace(/\s+$/, '').split('\n');
const OUT = new URL('../220001.js', import.meta.url);
const grad = (colorKeys, alphaKeys) => ({ colorKeys: colorKeys.map(([t, color]) => ({ t, color })), alphaKeys: alphaKeys.map(([t, alpha]) => ({ t, alpha })) });
const X = (o, extra = {}) => { const e = base(o); e.renderer.trailMaterial = (o.renderer && o.renderer.trailMaterial) || 'M_SoulTrail';
  const { name, enabled, ...rest } = e; return { name, enabled, role: extra.role, ...rest, ...(extra.helixPath ? { helixPath: extra.helixPath } : {}), ...(extra.materialOverrides ? { materialOverrides: extra.materialOverrides } : {}), ...(extra.onInterrupt ? { onInterrupt: extra.onInterrupt } : {}) }; };

// default parameter values (提案) — paramBindings below re-derive everything from these
const P = { castDistance: 2.0, stepDistance: 0.7, riseDuration: 0.6, pullDuration: 1.0, spiralTurns: 2.0, startRadius: 0.5, endRadius: 0.02, spinAcceleration: 2.5, soulCount: 32, soulColor: '#e4efff', dissolveDuration: 0.85, autoInterruptAt: 0 };
const RISE_AT = 0.25, LINGER = 0.7;
const RAISE = [0.2, 0.95, -0.08];   // Hand_R offset: rest (arm down-forward) -> raised high above the corpse side
const tPull = RISE_AT + P.riseDuration, tCol = tPull + P.pullDuration;
const emitDur = P.riseDuration + P.pullDuration * 0.25;
const helix = (o) => Object.assign({ enabled: true, target: 'Hand_R', axisFrom: 'SoulGather', axisControl: 'SoulApex', pullOn: 'Pull', minHold: Math.min(0.25, P.pullDuration * 0.2), stagger: P.pullDuration * 0.3,
  durationStart: P.pullDuration * 0.7, durationEnd: P.pullDuration * 0.35, accelWindow: P.pullDuration * 0.5, turns: P.spiralTurns, startRadius: P.startRadius, endRadius: P.endRadius,
  radiusShrinkOverTime: 0.35, radiusPower: 0.8, spinPower: 1.6, strands: 3, strandJitter: 0.5, spinRate: 0.6, spinRateAccel: P.spinAcceleration, travelPower: 1.7, blendIn: 0.3, endSizeScale: 0.2, fadeOutStart: 0.8, clockwise: false }, o);
const corpseBox = { shapeType: 'Box', boxSize: [1.6, 0.12, 0.45], position: [0, 0.5, 0], rotation: [0, 20, 0] };

const emitters = [
  X({ name: 'Cast_HandVortex', parent: 'HandVortexMouth', playOn: 'Cast', stopOn: { event: 'Collapse', behavior: 'StopEmittingAndClear' },
    main: { duration: 5, startDelay: 0.35, startLifetime: [3, 3], startSize: [0.025, 0.04], startColor: { min: '#9fd0ff', max: '#c4d0ff', alpha: 0.55 }, maxParticles: 24, simulationSpace: 'World' },
    emission: { rateOverTime: 16 }, shape: { shapeType: 'Circle', radius: 0.26, radiusThickness: 0.25, rotation: [-90, 0, 0] },
    colorOverLifetime: { enabled: true, gradient: grad([[0, '#ffffff'], [1, '#ffffff']], [[0, 0], [0.04, 1], [1, 1]]) }, sizeOverLifetime: { enabled: false },
    trails: { enabled: true, lifetime: 0.06, minVertexDistance: 0.02, widthMultiplier: 0.7 },
    renderer: { renderMode: 'Billboard', material: 'SM_Glow', sortingOrder: 5 } },
    { role: 'cast', materialOverrides: { _Intensity: 0.7 }, onInterrupt: { action: 'Clear' },
      helixPath: helix({ axisFrom: 'HandVortexMouth', axisControl: null, pullOn: 'Cast', minHold: 0, stagger: 0, durationStart: 0.6, durationEnd: 0.22, accelWindow: tCol, turns: 1.25, startRadius: 0.26, endRadius: 0,
        radiusShrinkOverTime: 0.45, radiusPower: 1, spinPower: 1.3, strands: 3, strandJitter: 0.3, spinRate: 0.8, spinRateAccel: P.spinAcceleration * 0.6, travelPower: 1.5, blendIn: 0.05, endSizeScale: 0.4, fadeOutStart: 0.85 }) }),
  X({ name: 'Rise_SoulWisps', parent: 'Corpse', playOn: 'Rise', stopOn: { event: 'Collapse', behavior: 'StopEmittingAndClear' },
    main: { duration: emitDur, startLifetime: [4, 4], startSize: [0.36, 0.55], startColor: { min: P.soulColor, max: P.soulColor, alpha: 0.55 }, maxParticles: 16, simulationSpace: 'World' },
    emission: { rateOverTime: P.soulCount / 4 / emitDur }, shape: corpseBox,
    velocityOverLifetime: { enabled: true, linear: [0, 0.45, 0], space: 'World' }, noise: { enabled: true, strength: 0.12, frequency: 1.2, scrollSpeed: 0.4 },
    colorOverLifetime: { enabled: true, gradient: grad([[0, '#ffffff'], [1, '#ffffff']], [[0, 0], [0.08, 1], [1, 1]]) },
    sizeOverLifetime: { enabled: true, curve: curve([[0, 0.4], [0.1, 1], [1, 1]]) },
    textureSheetAnimation: { enabled: true, tilesX: 4, tilesY: 4, startFrame: [0, 15], frameOverTime: curve([[0, 0], [1, 0.25]]) },
    renderer: { renderMode: 'StretchedBillboard', material: 'SM_SoulWisp', sortingOrder: 4, lengthScale: 1.4, velocityScale: 0.06 } },
    { role: 'projectile', materialOverrides: { _Intensity: 0.7 }, onInterrupt: { action: 'Scatter', scatterSpeed: 0.3, returnTo: 'SoulGather', returnStrength: 0.9, drag: 2.5, durationMin: 0.32, durationMax: 0.4 }, helixPath: helix({ turns: P.spiralTurns * 0.7, startRadius: P.startRadius * 1.1, endSizeScale: 0.15 }) }),
  X({ name: 'Rise_SoulMotes', parent: 'Corpse', playOn: 'Rise', stopOn: { event: 'Collapse', behavior: 'StopEmittingAndClear' },
    main: { duration: emitDur, startLifetime: [4, 4], startSize: [0.05, 0.08], startColor: { min: P.soulColor, max: P.soulColor, alpha: 0.9 }, maxParticles: P.soulCount + 10, simulationSpace: 'World' },
    emission: { rateOverTime: P.soulCount / emitDur }, shape: corpseBox,
    velocityOverLifetime: { enabled: true, linear: [0, 0.55, 0], space: 'World' }, noise: { enabled: true, strength: 0.15, frequency: 1.5, scrollSpeed: 0.5 },
    colorOverLifetime: { enabled: true, gradient: grad([[0, '#ffffff'], [1, '#ffffff']], [[0, 0], [0.06, 1], [1, 1]]) }, sizeOverLifetime: { enabled: false },
    trails: { enabled: true, lifetime: 0.05, minVertexDistance: 0.03, widthMultiplier: 1.3 },
    renderer: { renderMode: 'Billboard', material: 'SM_Glow', sortingOrder: 5 } },
    { role: 'projectile', materialOverrides: { _Intensity: 1.0 }, onInterrupt: { action: 'Scatter', scatterSpeed: 0.6, returnTo: 'SoulGather', returnStrength: 0.9, drag: 2.5, durationMin: 0.3, durationMax: 0.4 }, helixPath: helix({}) }),
  X({ name: 'Collapse_Point', parent: 'Hand_R', playOn: 'Pull',
    main: { startDelay: P.pullDuration * 0.35, startLifetime: [P.pullDuration * 0.65 + 0.06, P.pullDuration * 0.65 + 0.06], startSize: [0.3, 0.3], startColor: { min: P.soulColor, max: P.soulColor, alpha: 0.75 }, maxParticles: 1, simulationSpace: 'Local' },
    emission: { bursts: [{ time: 0, count: [1, 1], cycles: 1, interval: 0.1, probability: 1 }] }, shape: { enabled: false },
    colorOverLifetime: { enabled: true, gradient: grad([[0, '#ffffff'], [1, '#ffffff']], [[0, 0], [0.3, 0.7], [0.9, 1], [1, 0.6]]) },
    sizeOverLifetime: { enabled: true, curve: curve([[0, 0.4], [0.7, 1], [0.9, 0.35], [1, 0.08]]) },
    renderer: { renderMode: 'Billboard', material: 'SM_GlowOverlay', sortingOrder: 6 } }, { role: 'impact', materialOverrides: { _Intensity: 1.0 }, onInterrupt: { action: 'Fade', durationMin: 0.15, durationMax: 0.15 } }),
  X({ name: 'Collapse_Pop', parent: 'Hand_R', playOn: 'Collapse',
    main: { startLifetime: [0.12, 0.12], startSize: [0.38, 0.38], startColor: { min: '#ffffff', max: '#ffffff', alpha: 0.8 }, maxParticles: 1, simulationSpace: 'Local' },
    emission: { bursts: [{ time: 0, count: [1, 1], cycles: 1, interval: 0.1, probability: 1 }] }, shape: { enabled: false },
    colorOverLifetime: { enabled: true, gradient: grad([[0, '#ffffff'], [1, '#ffffff']], [[0, 1], [1, 0]]) },
    sizeOverLifetime: { enabled: true, curve: curve([[0, 0.3], [0.35, 1], [1, 1.1]]) },
    renderer: { renderMode: 'Billboard', material: 'SM_GlowOverlay', sortingOrder: 7 } }, { role: 'impact', materialOverrides: { _Intensity: 1.0 } }),
  X({ name: 'Collapse_Specks', parent: 'Hand_R', playOn: 'Collapse',
    main: { startLifetime: [0.15, 0.25], startSpeed: [0.8, 1.4], startSize: [0.02, 0.035], startColor: { min: '#e8f4ff', max: '#9fd0ff', alpha: 1 }, maxParticles: 8, simulationSpace: 'World' },
    emission: { bursts: [{ time: 0, count: [6, 6], cycles: 1, interval: 0.1, probability: 1 }] }, shape: { shapeType: 'Sphere', radius: 0.04 },
    limitVelocityOverLifetime: { enabled: true, limit: 1, dampen: 0, drag: 4 },
    colorOverLifetime: { enabled: true, gradient: grad([[0, '#ffffff'], [1, '#b8c4ff']], [[0, 1], [1, 0]]) }, sizeOverLifetime: { enabled: true, curve: curve([[0, 1], [1, 0.3]]) },
    renderer: { renderMode: 'Billboard', material: 'SM_Glow', sortingOrder: 7 } }, { role: 'impact', materialOverrides: { _Intensity: 0.9 } }),
  { preset: 'Mana_Restore', name: 'Restore_Mana', parent: 'Chest', playOn: 'Collapse', role: 'impact' },
  X({ name: 'Interrupt_Puff', parent: 'HandVortexMouth', playOn: 'Interrupt',
    main: { startLifetime: [0.2, 0.32], startSpeed: [0.3, 0.7], startSize: [0.06, 0.1], startColor: { min: '#9fd0ff', max: '#c4d0ff', alpha: 0.5 }, maxParticles: 10, simulationSpace: 'World' },
    emission: { bursts: [{ time: 0, count: [8, 8], cycles: 1, interval: 0.1, probability: 1 }] }, shape: { shapeType: 'Sphere', radius: 0.12, position: [0, 0.22, 0] },
    limitVelocityOverLifetime: { enabled: true, limit: 1, dampen: 0, drag: 3 },
    colorOverLifetime: { enabled: true, gradient: grad([[0, '#ffffff'], [1, '#8a98c8']], [[0, 0.9], [1, 0]]) }, sizeOverLifetime: { enabled: true, curve: curve([[0, 0.5], [1, 1.4]]) },
    renderer: { renderMode: 'Billboard', material: 'SM_Glow', sortingOrder: 6 } }, { role: 'cast', materialOverrides: { _Intensity: 0.7 } }),
  { preset: 'Area_Ground', name: 'Logic_CastRange', parent: 'CastOrigin', playOn: 'Cast', role: 'area',
    override: { main: { startLifetime: [30, 30], startSize3D: [6, 1, 6] }, colorOverLifetime: { gradient: grad([[0, '#ffffff'], [1, '#ffffff']], [[0, 0], [0.01, 1], [1, 1]]) },
      materialOverrides: { _Shape: 2, _MainColor: '#505050', _EdgeColor: '#b8b0a0', _FillAlpha: 0, _EdgeAlpha: 0.35, _EdgeWidth: 0.06 } } },
];

const H = (d) => d; const helixKeys = ['Rise_SoulMotes', 'Rise_SoulWisps'];
const B = (path, expr) => ({ path, expr });
const paramBindings = [
  B('hierarchy.Corpse.position.0', 'castDistance'), B('hierarchy.ImpactGround.position.0', 'castDistance / 2'), B('previewCamera.target.0', 'castDistance / 2 + 0.3'), B('hierarchy.Caster.anim.0.keys.1.v.0', 'stepDistance'),
  B('labels[1].position.0', 'castDistance'), B('labels[1].text', "'尸体 @ ' + castDistance.toFixed(1) + ' m（合格怪物尸体）'"),
  B('timeline.eventTimes.Pull', `${RISE_AT} + riseDuration`), B('timeline.eventTimes.Collapse', `${RISE_AT} + riseDuration + pullDuration`),
  B('timeline.phases[4].at', `${RISE_AT} + riseDuration + pullDuration + ${LINGER}`),
  B('emitters[Cast_HandVortex].helixPath.accelWindow', `${RISE_AT} + riseDuration + pullDuration`), B('emitters[Cast_HandVortex].helixPath.spinRateAccel', 'spinAcceleration * 0.6'),
  ...helixKeys.flatMap(n => { const k = n === 'Rise_SoulWisps'; const cnt = k ? 'soulCount / 4' : 'soulCount'; return [
    B(`emitters[${n}].main.duration`, 'riseDuration + pullDuration * 0.25'), B(`emitters[${n}].emission.rateOverTime`, `${cnt} / (riseDuration + pullDuration * 0.25)`),
    B(`emitters[${n}].main.maxParticles`, k ? 'Math.ceil(soulCount / 4) + 4' : 'soulCount + 10'),
    B(`emitters[${n}].main.startColor.min`, 'soulColor'), B(`emitters[${n}].main.startColor.max`, 'soulColor'),
    B(`emitters[${n}].helixPath.turns`, k ? 'spiralTurns * 0.7' : 'spiralTurns'), B(`emitters[${n}].helixPath.startRadius`, k ? 'startRadius * 1.1' : 'startRadius'),
    B(`emitters[${n}].helixPath.endRadius`, 'endRadius'), B(`emitters[${n}].helixPath.spinRateAccel`, 'spinAcceleration'),
    B(`emitters[${n}].helixPath.minHold`, 'Math.min(0.25, pullDuration * 0.2)'), B(`emitters[${n}].helixPath.stagger`, 'pullDuration * 0.3'),
    B(`emitters[${n}].helixPath.durationStart`, 'pullDuration * 0.7'), B(`emitters[${n}].helixPath.durationEnd`, 'pullDuration * 0.35'), B(`emitters[${n}].helixPath.accelWindow`, 'pullDuration * 0.5') ]; }),
  B('emitters[Collapse_Point].main.startDelay', 'pullDuration * 0.35'), B('emitters[Collapse_Point].main.startLifetime.0', 'pullDuration * 0.65 + 0.06'), B('emitters[Collapse_Point].main.startLifetime.1', 'pullDuration * 0.65 + 0.06'),
  B('emitters[Collapse_Point].main.startColor.min', 'soulColor'), B('emitters[Collapse_Point].main.startColor.max', 'soulColor'),
  B('props[Corpse].animate.0.duration', 'riseDuration'), B('props[Corpse].animate.1.duration', 'dissolveDuration'),
];

const def = {
  format: 'vfx-def/1.0', id: '220001', name: '灵魂吸收 Soul Absorb', skill: '220001', tier: 'normal', vfxStatus: 'approved',
  description: '通用·辅助（normal）。对 3 m 内合格怪物尸体施放：施法者跨步抬手（右手高举到尸体一侧上方），手下起一个淡淡的螺旋吸口；尸体身上缓缓升起白色灵魂，自下而上卷进一条近乎竖直的螺旋，越转越快、越收越细，尸体随之消散；最后螺旋坍缩成一点进入手心，轻轻一闪，施法者身上一下克制的回蓝反馈。一次性施放、可被打断（Collapse 前打断：螺旋散开、尸体恢复、不回蓝）；回蓝在 Collapse 结算。全程低亮、无灯光、无残留。时间与表现均为美术提案（brief 只规定 3 m、来源/流向/尸体消失）。',
  unityMapping: {
    target: 'Unity URP 2022.3, Shuriken ParticleSystem + hand-written HLSL; ET skill timeline events',
    units: 'meters, seconds, degrees; colours sRGB hex. Y-up right-handed (three.js) -> Unity: negate Z.',
    events: 'timeline.eventTimes = ET 技能事件：Cast(开始施法) / Rise(灵魂开始升起) / Pull(开始牵引) / Collapse(螺旋坍缩进手 = 结算回蓝，回蓝反馈同帧播放)。eventTimes 是相对 Cast 的秒数（提案）。一次性施放，不是引导。',
    interrupt: 'Interrupt（ET 打断事件，只在 Collapse 之前有效；之后忽略）：按各发射器 onInterrupt 处理 —— Clear = ps.Stop(true, StopEmittingAndClear)；Scatter = ps.Stop(true, StopEmitting) + VFXHelixAttractor 切到 scatter 模式：停止螺旋，给每颗粒子 velocity = random*scatterSpeed + (returnTo - pos)*returnStrength，按 drag 衰减，alpha 在 durationMin–max 秒内淡到 0 后 remainingLifetime = 0；Fade = 停止并在 duration 内淡出；playOn = Interrupt 的发射器（Interrupt_Puff）此刻 Play。尸体：props[].animate[].onInterrupt —— 从打断时刻的当前值在 duration 内平滑回到 to（_Dissolve → 0，尸体恢复完整，不消耗）。cancels 中的事件（Collapse）取消：坍缩、回蓝反馈与回蓝结算都不发生。',
    attachPoints: 'Hand_R = 施法者右手挂点（跨步抬手后在尸体一侧上方约 1.9 m 高）；Chest = 施法者胸口；HandVortexMouth = Hand_R 下方 0.32 m 的空节点（螺旋吸口朝下对着尸体）；Corpse = 尸体根节点；SoulGather = 尸体上方 0.55 m（螺旋轴起点）；SoulApex = 尸体上方 1.3 m、略偏向施法者（贝塞尔控制点：灵魂先竖直上升，再弯进高举的手）。',
    pose: 'hierarchy.*.anim 是预览用占位动作（跨步 + 抬手），Unity 里由角色施法动画驱动挂点，不需要移植 anim；只需保证动画在 Pull 之前把手抬到位（≈0.5 s），Collapse 后收手，打断时放下。',
    helixPath: '自定义模块，Shuriken 没有。Unity 做法：给该 ParticleSystem 挂脚本 VFXHelixAttractor（LateUpdate 里 GetParticles/SetParticles，模拟空间 World）。每颗粒子：pullT = max(eventTime(pullOn) + rand*stagger, spawnTime + minHold)；到 pullT 时记录 P0(当前世界坐标)、θ0 = randomSeed*2π、dur = lerp(durationStart, durationEnd, k)、R0 = startRadius*lerp(1, 1-radiusShrinkOverTime, k)，其中 k = clamp01((pullT-eventTime(pullOn))/accelWindow) —— 存进 CustomData（Custom1 = P0.xyz + pullT，Custom2 = θ0, dur, R0）。之后 u = (t-pullT)/dur（u≥1 时 remainingLifetime=0 杀掉）；s = u^travelPower；A = axisFrom 世界坐标，B = target 世界坐标（每帧取，跟随手）；n = normalize(B-A)，轴 = axisFrom→target 的直线，或经过 axisControl 的二次贝塞尔 Bez(s)（本技能：自下而上竖直升起再弯进手），n = 轴切线；e1 = normalize(cross(n, Z))（|n.z|>0.9 时改用 X），e2 = cross(e1, n)；helix 中心用 Bez(s) 代替 A + (B-A)*s；R = lerp(R0, endRadius, s^radiusPower)；θ0 按 strands 分股（strand = floor(seed*strands)，θ0 = strand/strands*2π + jitter）；φ = 2π*(spinRate*τ + ½*spinRateAccel*τ²)，τ = t - eventTime(pullOn)（整条螺旋随时间越转越快）；θ = θ0 + 2π*turns*s^spinPower + φ；helix = A + (B-A)*s + R*(cosθ*e1 + sinθ*e2)；position = lerp(P0, helix, smoothstep(0, blendIn, u))；size *= lerp(1, endSizeScale, s)；alpha *= 1 - smoothstep(fadeOutStart, 1, u)。角速度 dθ/dt 随 s 增大（spinPower>1 且 travelPower>1），半径同时收小 = “越转越快、越转越小”。原生近似（不推荐）：velocityOverLifetime.orbital(绕轴) 曲线递增 + radial 负值曲线 + 朝手心的 linear/External Force，无法精确收进移动中的手。',
    props: 'props[] 不是粒子：Corpse 是怪物尸体本身（预览里用低模人形占位）。在 Unity 里给尸体的 SkinnedMeshRenderer 用 VFX/CorpseDissolve（或在原材质上加同样的 clip + 边缘），用 MaterialPropertyBlock 按 animate[] 的事件/时长驱动 _DrainGlow 与 _Dissolve；_Dissolve 到 1 后由逻辑回收尸体（尸体被消耗）。',
    skillParams: 'skillParams 是给策划/美术调的少数几个旋钮；paramBindings 用表达式把它们写进具体字段（预览器在加载和改参数时执行）。Unity 侧把 skillParams 做成特效控制器的 Inspector 字段，按同样的表达式在 Awake/Play 时写入各模块。',
    curves: 'Curve keys linear. Gradient keys = GradientColorKey/AlphaKey.',
    textures: 'ST_Glow / ST_Smoke 为程序化贴图，用 “Export textures PNG” 导出。',
  },
  seed: 2201,
  timeline: { castTime: 0, travelTime: 0, impactLinger: LINGER, loopPause: 0.6, events: ['Cast', 'Rise', 'Pull', 'Collapse', 'Interrupt'],
    eventTimes: { Cast: 0, Rise: RISE_AT, Pull: tPull, Collapse: tCol },
    phases: [{ name: '1 施放 Cast（手心螺旋起）', at: 0 }, { name: '2 升腾 Rise（灵魂从尸体升起）', event: 'Rise' }, { name: '3 牵引 Pull（螺旋吸取·尸体消散）', event: 'Pull' },
      { name: '4 坍缩 Collapse（进手·此刻结算回蓝）', event: 'Collapse' }, { name: '(循环间隔)', at: tCol + LINGER }],
    interrupt: { event: 'Interrupt', validBefore: 'Collapse', cancels: ['Collapse'],
      note: '服务器打断（移动、受控、目标尸体失效等）在 Collapse 之前任意时刻触发 Interrupt：螺旋散开 0.3–0.4 s 内淡出（灵魂飘回尸体方向），手心螺旋立即断掉并留一小团消散的星雾，尸体溶解在 0.35 s 内倒回完整（尸体不被消耗），Collapse 被取消 → 不播坍缩、不播回蓝、不回蓝。Collapse 之后 Interrupt 无效（已结算）。预览：工具栏「⛔ 打断」或参数 autoInterruptAt。',
      perEmitter: { Cast_HandVortex: 'Clear（立即清空）+ Interrupt_Puff', Rise_SoulWisps: 'Scatter → 飘回尸体并淡出', Rise_SoulMotes: 'Scatter → 飘回尸体并淡出', Collapse_Point: 'Fade 0.15 s',
        Collapse_Pop: '不播（Collapse 取消）', Collapse_Specks: '不播（Collapse 取消）', Restore_Mana: '不播（Collapse 取消）', 'props.Corpse': '_Dissolve / _DrainGlow 0.35 s 倒回 0' } } },
  hierarchy: {
    CastOrigin: { position: [0, 0, 0] },
    Caster: { position: [0, 0, 0], anim: [{ event: 'Cast', note: '跨步：0–0.4 s 向尸体迈出 stepDistance', keys: [{ t: 0, v: [0, 0, 0] }, { t: 0.4, v: [P.stepDistance, 0, 0] }] }] },
    Shoulder_R: { parent: 'Caster', localPosition: [0.05, 1.45, 0.22] },
    Hand_R: { parent: 'Caster', localPosition: [0.35, 0.95, 0.3], anim: [
      { event: 'Cast', note: '抬手：0.1–0.5 s 右手抬到高处、伸向尸体上方；打断时 0.35 s 放下', keys: [{ t: 0.1, v: [0, 0, 0] }, { t: 0.5, v: RAISE }], onInterrupt: { to: [0, 0, 0], duration: 0.35 } },
      { event: 'Collapse', note: '收手：坍缩后 0.25–0.65 s 放下', keys: [{ t: 0.25, v: [0, 0, 0] }, { t: 0.65, v: RAISE.map(x => -x) }] }] },
    HandVortexMouth: { parent: 'Hand_R', localPosition: [0.04, -0.32, 0] },
    Chest: { parent: 'Caster', localPosition: [0, 1.15, 0] },
    Corpse: { position: [P.castDistance, 0, 0] },
    SoulGather: { parent: 'Corpse', localPosition: [0, 0.55, 0] },
    SoulApex: { parent: 'Corpse', localPosition: [-0.2, 1.3, 0] },
    ImpactPoint: { parent: 'Caster', localPosition: [0, 1.15, 0] },
    ImpactGround: { position: [P.castDistance / 2, 0.02, 0] },
  },
  skillParams: P,
  skillParamsMeta: {
    castDistance: { label: '施法距离（尸体位置）', unit: 'm', min: 0.8, max: 3, step: 0.05, note: 'brief：3 m 内' },
    stepDistance: { label: '跨步距离（朝尸体）', unit: 'm', min: 0, max: 1.2, step: 0.05 },
    riseDuration: { label: '升腾时长', unit: 's', min: 0.2, max: 1.5, step: 0.05 },
    pullDuration: { label: '牵引时长（到坍缩）', unit: 's', min: 0.4, max: 2, step: 0.05 },
    spiralTurns: { label: '螺旋圈数', min: 0.5, max: 6, step: 0.25 },
    startRadius: { label: '螺旋起始半径', unit: 'm', min: 0.1, max: 1.2, step: 0.01 },
    endRadius: { label: '螺旋末端半径', unit: 'm', min: 0, max: 0.3, step: 0.01 },
    spinAcceleration: { label: '旋转加速', unit: '圈/s²', min: 0, max: 8, step: 0.1 },
    soulCount: { label: '灵魂数量（光点；絮状 = 1/4）', min: 10, max: 80, step: 1 },
    soulColor: { label: '灵魂颜色' },
    dissolveDuration: { label: '尸体消散时长', unit: 's', min: 0.3, max: 2, step: 0.05 },
    autoInterruptAt: { label: '自动打断时间（0 = 关，截图/测试用）', unit: 's', min: 0, max: 2.4, step: 0.01 },
  },
  paramBindings,
  previewOptions: { fireParticleSource: 'Flipbook', showCharacters: false, timeScale: 1 },
  postProcess: { bloom: { threshold: 0.9, intensity: 0.6, scatter: 0.6 }, exposure: 1, vignette: 0.35 },
  cameraShake: { enabled: false, event: 'Collapse', startDelay: 0, amplitude: 0, frequency: 20, duration: 0.2 },
  lights: [],
  textures: {},
  materials: {
    M_SoulTrail: { shader: 'VFX/TrailAdditive', blend: { mode: 'Additive', src: 'One', dst: 'One' }, zWrite: false, cull: 'Off', renderQueue: 'Transparent',
      properties: { _Intensity: 0.6, _Softness: 1.8 }, glsl: { vertex: sh('Trail.vert'), fragment: sh('Trail.frag') } },
  },
  props: [{ name: 'Corpse', node: 'Corpse', mesh: 'CorpseBody', rotationY: 20, material: 'SM_CorpseDissolve',
    animate: [{ property: '_DrainGlow', event: 'Rise', startDelay: 0, duration: P.riseDuration, from: 0, to: 1, power: 1, onInterrupt: { to: 0, duration: 0.35 } },
      { property: '_Dissolve', event: 'Pull', startDelay: 0.05, duration: P.dissolveDuration, from: 0, to: 1, power: 1.2, onInterrupt: { to: 0, duration: 0.35 } }] }],
  actors: [{ kind: 'caster', node: 'Caster' }, { kind: 'limb', fromNode: 'Shoulder_R', toNode: 'Hand_R', toOffset: [0, 0.09, 0] }],
  labels: [{ text: '施法者 1.8 m', node: 'Caster', offset: [0, 2.3, 0], cls: 'me' }, { text: '尸体 @ 2.0 m（合格怪物尸体）', position: [P.castDistance, 0.1, 0.95] },
    { text: 'Hand_R', node: 'Hand_R', offset: [0, 0.3, 0] }, { text: '施法距离 3 m', position: [0, 0.05, 3.3], cls: 'area range' }],
  previewCamera: { target: [P.castDistance / 2 + 0.3, 0.9, 0], dist: 9.5, el: 50 },
  emitters,
};
fs.writeFileSync(OUT, `// skills/220001_灵魂吸收/220001.js — 灵魂吸收（通用 · normal · vfxStatus = approved）
// 由 skills/220001_灵魂吸收/src/build.mjs 生成（node 运行）；也可以在预览器里调好后 "Export effect file" 覆盖保存。
// 时间、颜色、数量均为美术提案；机制只按 brief：3 m 内合格怪物尸体，魂流回到施法者，回蓝并消耗尸体。
VFX.register(
${JSON.stringify(def, null, 2)}
);
`);
console.log('wrote', OUT.pathname, emitters.length, 'emitters');
