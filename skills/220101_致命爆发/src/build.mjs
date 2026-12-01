// 本技能特效的生成脚本（可选）：node skills/220101_致命爆发/src/build.mjs  → 覆盖 ../220101.js
// 220101 致命爆发（轮 · normal）。只做技能本体与命中表现，不含角色模型 / 动作（用户 t21u：模型和动作还没同步）。
import fs from 'fs';
import { base, curve } from '../../../core/src/effect.mjs';
import { materials as SHARED_MATS } from '../../../core/src/shared.mjs';
const sh = (f) => fs.readFileSync(new URL('../../../core/src/shaders/' + f, import.meta.url), 'utf8').replace(/\s+$/, '').split('\n');
const OUT = new URL('../220101.js', import.meta.url);
const grad = (colorKeys, alphaKeys) => ({ colorKeys: colorKeys.map(([t, color]) => ({ t, color })), alphaKeys: alphaKeys.map(([t, alpha]) => ({ t, alpha })) });
const X = (o, extra = {}) => { const e = base(o); if (e.renderer.trailMaterial === 'M_Trail') e.renderer.trailMaterial = 'SM_Trail';
  const { name, enabled, ...rest } = e; return { name, enabled, role: extra.role, ...rest, ...(extra.materialOverrides ? { materialOverrides: extra.materialOverrides } : {}) }; };
const burst = (n) => ({ bursts: [{ time: 0, count: [n, n], cycles: 1, interval: 0.1, probability: 1 }] });

// ---- 几何（预览布局）。brief 只给：1 × 2 m 窄直线，身前起算（待确认）。其余都是美术提案。
const LINE_START = 0.35, LINE_LEN = 2, LINE_W = 1;          // 逻辑范围：施法者身前 0.35 m 起，长 2 m（与占位一致）
const WEAPON = [0.45, 1.25, 0.15];                          // Weapon_R 预览位置（不显示角色；Unity 里用武器挂点）
const TARGET_X = 1.55, CHEST_Y = 1.1;                       // 目标假人：近战距离 1.55 m，胸口 1.1 m
const END = [LINE_START + LINE_LEN, 0, 0];                  // 直线末端 x = 2.35 m
const slope = (CHEST_Y - WEAPON[1]) / (TARGET_X - WEAPON[0]);
END[1] = WEAPON[1] + slope * (END[0] - WEAPON[0]); END[2] = WEAPON[2] + (0 - WEAPON[2]) / (TARGET_X - WEAPON[0]) * (END[0] - WEAPON[0]);
const PATH = [END[0] - WEAPON[0], END[1] - WEAPON[1], END[2] - WEAPON[2]];
const AIM = [+(Math.asin(-PATH[1] / Math.hypot(...PATH)) * 180 / Math.PI).toFixed(2), +(Math.atan2(PATH[0], PATH[2]) * 180 / Math.PI).toFixed(2), 0];   // cone +Z → 刺痕方向
const HIT_FRAC = (TARGET_X - WEAPON[0]) / PATH[0];          // 刺尖走到目标的比例
// 穿透（用户 t22u 定：按 brief 打沿线所有敌人）。预览目标排布：lineTargets = 1 / 2 / 3（默认 2）
//   1：主目标 1.55 m；2：主目标 1.55 m + 第二个 2.1 m；3：主目标 1.0 m + 1.55 m + 2.1 m（间距 0.55 m，都在 0.35–2.35 m 直线内）
const SPACING = 0.55, LAST_X = 2.1;
const tipAt = (x) => (x - WEAPON[0]) / PATH[0];             // 刺尖到 x 的时间比例（× thrustDuration）
const PRIMARY_X = 'lineTargets >= 3 ? 1.0 : 1.55';
// 沿线命中点 PassHit：挂在主目标胸口，Impact 后按“刺尖经过下一个目标”的间隔逐格跳到下一个目标（阶梯关键帧），
// Hit_Common 每次 burst 正好落在当前目标上。真实间隔 = 刺尖走 0.55 m 的时间（0.08 s 刺击 ≈ 23 ms）；
// 预览按 60 Hz 步进，间隔小于 2 帧会错位，所以预览里取 max(真实间隔, 34 ms)。Unity：服务器每个命中目标一条 Hit 事件，各自生成即可。
const STEP_V = PATH.map(c => +(c * SPACING / PATH[0]).toFixed(4));
const PASS_I = Math.max(0.08 /* = P.thrustDuration 默认 */ * SPACING / PATH[0], 0.0342);
const passKeys = (I) => [0, 1, 2].flatMap(k => [{ t: k === 0 ? 0 : +(I * (k - 0.5)).toFixed(4), v: STEP_V.map(c => +(c * k).toFixed(4)) }, { t: +(I * (k + 0.5) - 0.0005 + (k === 2 ? 1 : 0)).toFixed(4), v: STEP_V.map(c => +(c * k).toFixed(4)) }]);
const PASS_I_EXPR = `Math.max(thrustDuration * ${SPACING} / ${PATH[0].toFixed(4)}, 0.0342)`;

// ---- 技能参数（提案）
const P = { windup: 0.16, thrustDuration: 0.08, bladeColor: '#e6f6ff', sigilSize: 0.7, residueDuration: 0.7, lineTargets: 2, hitOnly: 0 };
const tLaunch = P.windup, tImpact = +(P.windup + P.thrustDuration * HIT_FRAC).toFixed(3);
const BLADE = '#e6f6ff', STARBLUE = '#9fd0ff', STEEL = '#7fa8b8', STEEL_DARK = '#2e3a42', SPARK_WARM = '#ffd9a0';

// ---- 专属 shader：四芒星闪（蓄势 / 穿刺）与 魔灵碎星印（命中印记）。都是程序化，不需要贴图。
const starFrag = [
  '// ===== VFX/220101_StarGlint : FRAGMENT -> URP particle shader, Blend One One, ZWrite Off =====',
  '// 程序化四芒星：沿 uv.x 的长芒（突刺方向）+ 短竖芒 + 小核。_Stretch 控制长芒长度。',
  'uniform float _Intensity;', 'uniform float _Stretch;',
  'varying vec2 vUv;', 'varying vec4 vColor;',
  'void main() {',
  '    vec2 p = (vUv - 0.5) * 2.0;',
  '    float h = exp(-abs(p.y) * 38.0) * exp(-abs(p.x) * (4.0 / _Stretch));',
  '    float v = exp(-abs(p.x) * 34.0) * exp(-abs(p.y) * 7.0) * 0.55;',
  '    float core = exp(-dot(p, p) * 26.0) * 0.8;',
  '    float m = clamp(h + v + core, 0.0, 1.0) * (1.0 - smoothstep(0.85, 1.0, length(p)));',
  '    float a = m * vColor.a;',
  '    gl_FragColor = vec4(vColor.rgb * a * _Intensity, a);',
  '}'];
const sigilFrag = [
  '// ===== VFX/220101_ShatterSigil : FRAGMENT -> URP particle shader, Blend One One, ZWrite Off, ZTest Always =====',
  '// 魔灵碎星印（美术提案）：断开的细环 + 5 道从中心炸开的尖裂纹，裂纹在生命前 18% 由内向外长出，之后整体淡出。',
  '// vAge = AgePercent（Custom Vertex Stream），vSeed = StableRandom.x（每次命中裂纹角度不同）。',
  'uniform float _Intensity;', 'uniform float _RingRadius;',
  'varying vec2 vUv;', 'varying vec4 vColor;', 'varying float vAge;', 'varying float vSeed;',
  'void main() {',
  '    vec2 p = (vUv - 0.5) * 2.0;',
  '    float r = length(p);',
  '    float ang = atan(p.y, p.x) / 6.2831853 + 0.5 + vSeed;',
  '    float grow = smoothstep(0.0, 0.18, vAge);',
  '    // 5 道尖裂纹：楔形，越往外越细',
  '    float d = abs(fract(ang * 5.0) - 0.5) * 2.0;',
  '    float wedge = 1.0 - smoothstep(0.0, 0.10 * (1.0 - r) + 0.012, d * r);',
  '    float rays = wedge * step(0.08, r) * (1.0 - smoothstep(0.55 * grow, 0.62 * grow + 0.01, r));',
  '    // 断环：6 段，段间留缺口',
  '    float ring = exp(-pow((r - _RingRadius * mix(0.7, 1.0, grow)) * 30.0, 2.0));',
  '    float gaps = step(0.28, fract(ang * 6.0 + vSeed * 3.0));',
  '    float m = clamp(rays + ring * gaps * 0.7, 0.0, 1.0) * (1.0 - smoothstep(0.92, 1.0, r));',
  '    float a = m * vColor.a;',
  '    gl_FragColor = vec4(vColor.rgb * a * _Intensity, a);',
  '}'];
const pvert = ['// Shared particle vertex stage (see shaderLibrary.VFXParticleVertex).', '#include "VFXParticleVertex"'];
const addMat = (shader, props, frag, extra = {}) => Object.assign({ shader, blend: { mode: 'Additive', src: 'One', dst: 'One' }, zWrite: false, cull: 'Off', renderQueue: 'Transparent',
  properties: props, glsl: { vertex: pvert, fragment: frag } }, extra);

const emitters = [
  // 1 蓄势：武器尖端一点冷白四芒星，0.16 s 内由小变亮（暗示“刃上聚光”），突刺瞬间收掉
  X({ name: 'Cast_Glint', parent: 'Weapon_R', playOn: 'Cast',
    main: { startDelay: 0.02, startLifetime: [P.windup, P.windup], startSize: [0.55, 0.55], startRotation: [0, 0], startColor: { min: P.bladeColor, max: P.bladeColor, alpha: 0.85 }, maxParticles: 1, simulationSpace: 'Local' },
    emission: burst(1), shape: { enabled: false },
    colorOverLifetime: { enabled: true, gradient: grad([[0, STARBLUE], [0.8, '#ffffff'], [1, '#ffffff']], [[0, 0], [0.6, 0.7], [0.9, 1], [1, 0]]) },
    sizeOverLifetime: { enabled: true, curve: curve([[0, 0.25], [0.85, 1], [1, 0.6]]) },
    renderer: { renderMode: 'Billboard', material: 'M_220101_StarGlint', sortingOrder: 6 } }, { role: 'cast', materialOverrides: { _Intensity: 0.9, _Stretch: 1.2 } }),
  // 2 突刺：一根冷白刺光沿直线 0.08 s 走完 1.9 m（穿过目标到直线末端），身后拖一道极细刃光
  X({ name: 'Launch_Pierce', parent: 'Weapon_R', playOn: 'Launch',
    main: { startLifetime: [P.thrustDuration, P.thrustDuration], startSize: [0.09, 0.09], startColor: { min: P.bladeColor, max: P.bladeColor, alpha: 1 }, maxParticles: 1, simulationSpace: 'World' },
    emission: burst(1), shape: { enabled: false },
    velocityOverLifetime: { enabled: true, linear: PATH.map(v => +(v / P.thrustDuration).toFixed(3)), space: 'World' },
    colorOverLifetime: { enabled: true, gradient: grad([[0, '#ffffff'], [1, P.bladeColor]], [[0, 1], [0.85, 1], [1, 0]]) }, sizeOverLifetime: { enabled: false },
    trails: { enabled: true, ratio: 1, lifetime: 0.14, minVertexDistance: 0.03, widthMultiplier: 0.55, widthOverTrail: curve([[0, 1], [1, 0]]),
      colorOverTrail: grad([[0, '#ffffff'], [0.4, STARBLUE], [1, STEEL]], [[0, 0.9], [1, 0]]) },
    renderer: { renderMode: 'StretchedBillboard', material: 'SM_Spark', trailMaterial: 'SM_Trail', sortingOrder: 7, lengthScale: 3, velocityScale: 0.025 } }, { role: 'projectile', materialOverrides: { _Intensity: 2.2 } }),
  // 3 暗裂：刺痕后面一道窄窄的暗钢色“撕裂”（魔灵的暗面，Alpha 混合，压暗而不是加亮），0.4 s 收窄淡出
  X({ name: 'Launch_DarkRift', parent: 'LineEnd', playOn: 'Launch',
    main: { startDelay: 0.03, startLifetime: [0.42, 0.42], startSpeed: [0.01, 0.01], startSize: [0.24, 0.24], startRotation: [0, 0], startColor: { min: '#1a2129', max: '#0c1014', alpha: 1 }, maxParticles: 1, simulationSpace: 'World' },
    emission: burst(1), shape: { shapeType: 'Cone', angle: 0, radius: 0, rotation: AIM },
    colorOverLifetime: { enabled: true, gradient: grad([[0, '#ffffff'], [1, '#ffffff']], [[0, 0], [0.1, 0.85], [0.5, 0.55], [1, 0]]) },
    sizeOverLifetime: { enabled: true, curve: curve([[0, 1], [1, 0.55]]) },
    textureSheetAnimation: { enabled: true, tilesX: 4, tilesY: 4, startFrame: [3, 3], frameOverTime: curve([[0, 0], [1, 0]]), flipbookBlending: false },
    renderer: { renderMode: 'StretchedBillboard', material: 'SM_Smoke', blendMode: 'AlphaBlended', sortingOrder: 2, lengthScale: +(Math.hypot(...PATH) / 0.24 * 0.95).toFixed(2), velocityScale: 0 } }, { role: 'projectile', materialOverrides: { _GlowColor: '#5f86a8', _GlowIntensity: 0.9, _GlowFalloff: 1.5 } }),
  // 4 命中（共用 Hit_Common，刃光着色）：每个被刺穿的目标 0.12 s 短闪 + 6–8 颗碎火花
  // 4b 穿透：同一个 Hit_Common 挂在刺尖上，刺尖每经过一个目标打一次（主目标 + 后面每个），repeat 次数 = 直线内目标数
  { preset: 'Hit_Common', name: 'Impact_Hit', parent: 'PassHit', playOn: 'Impact', role: 'impact', repeat: { count: P.lineTargets, interval: +PASS_I.toFixed(4) },
    override: { main: { startColor: { min: P.bladeColor, max: '#fff0dc', alpha: 0.8 } } } },
  // 5 穿刺星：沿突刺方向拉长的四芒星，0.1 s，ZTest Always（不被目标身体挡住）
  X({ name: 'Impact_PierceStar', parent: 'TargetChest', playOn: 'Impact',
    main: { startLifetime: [0.1, 0.1], startSize: [0.9, 0.9], startColor: { min: '#ffffff', max: '#ffffff', alpha: 1 }, maxParticles: 1, simulationSpace: 'Local' },
    emission: burst(1), shape: { enabled: false },
    colorOverLifetime: { enabled: true, gradient: grad([[0, '#ffffff'], [1, STARBLUE]], [[0, 1], [1, 0]]) },
    sizeOverLifetime: { enabled: true, curve: curve([[0, 0.6], [0.3, 1], [1, 1.1]]) },
    renderer: { renderMode: 'Billboard', material: 'M_220101_StarGlintTop', sortingOrder: 8 } }, { role: 'impact', materialOverrides: { _Intensity: 1.1, _Stretch: 2.2 } }),
  // 6 碎片：9 片冷白→星蓝的细碎晶片，从伤口向突刺方向（穿出侧）锥形迸出，阻尼快停；带 1/4 暖色短火花（轮的金属感）
  X({ name: 'Impact_Shards', parent: 'TargetChest', playOn: 'Impact',
    main: { startLifetime: [0.2, 0.34], startSpeed: [4, 7], startSize: [0.04, 0.065], startColor: { min: P.bladeColor, max: STARBLUE, alpha: 1 }, maxParticles: 12, simulationSpace: 'World' },
    emission: burst(9), shape: { shapeType: 'Cone', angle: 32, radius: 0.04, rotation: [0, 90, 0], position: [0.28, 0, 0] },
    limitVelocityOverLifetime: { enabled: true, limit: 1, dampen: 0, drag: 5 },
    colorOverLifetime: { enabled: true, gradient: grad([[0, '#ffffff'], [0.5, STARBLUE], [1, STEEL]], [[0, 1], [1, 0]]) },
    sizeOverLifetime: { enabled: true, curve: curve([[0, 1], [1, 0.3]]) },
    renderer: { renderMode: 'StretchedBillboard', material: 'SM_Spark', sortingOrder: 7, lengthScale: 2, velocityScale: 0.04 } }, { role: 'impact', materialOverrides: { _Intensity: 1.6 } }),
  // 7 碎星印：目标身上一枚 0.7 m 的断环 + 五道裂纹（魔灵印记，美术提案），0.06 s 长出、0.55 s 淡出
  X({ name: 'Impact_Sigil', parent: 'TargetChest', playOn: 'Impact',
    main: { startDelay: 0.02, startLifetime: [0.55, 0.55], startSize: [P.sigilSize, P.sigilSize], startColor: { min: STARBLUE, max: STARBLUE, alpha: 0.75 }, maxParticles: 1, simulationSpace: 'Local' },
    emission: burst(1), shape: { enabled: false },
    colorOverLifetime: { enabled: true, gradient: grad([[0, '#ffffff'], [0.25, STARBLUE], [1, STEEL]], [[0, 1], [0.3, 0.75], [1, 0]]) },
    sizeOverLifetime: { enabled: true, curve: curve([[0, 0.85], [0.2, 1], [1, 1.04]]) },
    renderer: { renderMode: 'Billboard', material: 'M_220101_ShatterSigil', sortingOrder: 6 } }, { role: 'impact', materialOverrides: { _Intensity: 0.8 } }),
  // 8 残留：伤口飘起 4 缕暗钢色魔气，0.7 s 散掉（不发光，只压暗一点）
  X({ name: 'Linger_Residue', parent: 'TargetChest', playOn: 'Impact',
    main: { startDelay: 0.05, startLifetime: [P.residueDuration * 0.75, P.residueDuration], startSpeed: [0.1, 0.25], startSize: [0.16, 0.26], startRotation: [0, 360], startColor: { min: STEEL_DARK, max: '#1a2026', alpha: 1 }, maxParticles: 6, simulationSpace: 'World' },
    emission: burst(4), shape: { shapeType: 'Sphere', radius: 0.08 },
    velocityOverLifetime: { enabled: true, linear: [0.12, 0.28, 0], space: 'World' },
    rotationOverLifetime: { enabled: true, angularVelocity: [-40, 40] }, noise: { enabled: true, strength: 0.15, frequency: 1.2, scrollSpeed: 0.4 },
    colorOverLifetime: { enabled: true, gradient: grad([[0, '#ffffff'], [1, '#bbbbbb']], [[0, 0], [0.15, 0.6], [1, 0]]) },
    sizeOverLifetime: { enabled: true, curve: curve([[0, 0.6], [1, 1.6]]) },
    textureSheetAnimation: { enabled: true, tilesX: 4, tilesY: 4, startFrame: [0, 15], frameOverTime: curve([[0, 0], [1, 0.2]]) },
    renderer: { renderMode: 'Billboard', material: 'SM_Smoke', blendMode: 'AlphaBlended', sortingOrder: 3 } }, { role: 'impact', materialOverrides: { _GlowColor: '#5f86a8', _GlowIntensity: 0.8, _GlowFalloff: 2 } }),
  // 逻辑范围（只在预览里显示，不进游戏）：1 × 2 m 直线
  { preset: 'Area_Ground', name: 'Logic_Line', parent: 'Area0', playOn: 'Cast', role: 'area',
    override: { main: { startLifetime: [30, 30], startSize3D: [LINE_LEN, 1, LINE_W] }, colorOverLifetime: { gradient: grad([[0, '#ffffff'], [1, '#ffffff']], [[0, 1], [1, 1]]) },
      materialOverrides: { _Shape: 1, _MainColor: STEEL, _EdgeColor: '#c8d2d8', _FillAlpha: 0.06, _EdgeAlpha: 0.3, _EdgeWidth: 0.06 } } },
];

const B = (path, expr) => ({ path, expr });
const cast = ['Cast_Glint', 'Launch_Pierce', 'Launch_DarkRift'];
const tL = 'hitOnly >= 0.5 ? 0.02 : windup', tI = `((hitOnly >= 0.5 ? 0.02 : windup) + thrustDuration * ((${PRIMARY_X}) - ${WEAPON[0]}) / ${PATH[0].toFixed(4)})`;
const paramBindings = [
  B('timeline.eventTimes.Launch', tL), B('timeline.eventTimes.Impact', tI),
  B('timeline.phases[3].at', `${tI} + 0.15`), B('timeline.phases[4].at', `${tI} + residueDuration`),
  ...cast.map(n => B(`emitters[${n}].enabled`, 'hitOnly < 0.5')),
  B('emitters[Cast_Glint].main.startLifetime.0', 'windup'), B('emitters[Cast_Glint].main.startLifetime.1', 'windup'),
  B('emitters[Launch_Pierce].main.startLifetime.0', 'thrustDuration'), B('emitters[Launch_Pierce].main.startLifetime.1', 'thrustDuration'),
  ...[0, 1, 2].map(i => B(`emitters[Launch_Pierce].velocityOverLifetime.linear.${i}`, `${PATH[i].toFixed(4)} / thrustDuration`)),
  ...['Cast_Glint', 'Launch_Pierce'].flatMap(n => [B(`emitters[${n}].main.startColor.min`, 'bladeColor'), B(`emitters[${n}].main.startColor.max`, 'bladeColor')]),
  ...['Flash', 'Sparks'].flatMap(k => [B(`emitters[Impact_Hit/${k}].emission.bursts.0.cycles`, 'lineTargets'), B(`emitters[Impact_Hit/${k}].emission.bursts.0.interval`, PASS_I_EXPR)]),
  B('hierarchy.Target.position.0', PRIMARY_X), B('hierarchy.ImpactGround.position.0', PRIMARY_X),
  ...passKeys(1).slice(1).map((k, i) => B(`hierarchy.PassHit.anim.0.keys.${i + 1}.t`, `${PASS_I_EXPR} * ${(k.t).toFixed(4)}`)),
  B('actors.0.position.0', PRIMARY_X), B('labels[1].text', `'主目标 @ ' + (${PRIMARY_X}).toFixed(2) + ' m（第一个被刺中：完整命中）'`),
  B('actors.1.position.0', 'lineTargets >= 3 ? 1.55 : 2.1'), B('actors.1.position.1', 'lineTargets >= 2 ? 0 : -20'),
  B('labels[4].position.0', 'lineTargets >= 3 ? 1.55 : 2.1'), B('labels[4].text', "'沿线目标 @ ' + (lineTargets >= 3 ? '1.55' : '2.10') + ' m（短闪 + 碎火花）'"), B('labels[4].position.1', 'lineTargets >= 2 ? 2.6 : -20'),
  B('actors.2.position.1', 'lineTargets >= 3 ? 0 : -20'), B('labels[5].position.1', 'lineTargets >= 3 ? 3.0 : -20'),
  B('emitters[Impact_Hit/Flash].renderer.material', "'M_220101_HitGlowTop'"), B('emitters[Impact_Hit/Flash].main.startSize.0', '0.8'), B('emitters[Impact_Hit/Flash].main.startSize.1', '0.8'),
  B('emitters[Impact_Hit/Sparks].main.startSpeed.0', '1.4'), B('emitters[Impact_Hit/Sparks].main.startSpeed.1', '2.6'),   // 碎火花收短：沿线 3 目标时冲击半径仍 < 1.6 m
  B('emitters[Impact_Hit/Flash].main.startColor.min', 'bladeColor'), B('emitters[Impact_Hit/Sparks].main.startColor.min', 'bladeColor'),
  B('emitters[Impact_Sigil].main.startSize.0', 'sigilSize'), B('emitters[Impact_Sigil].main.startSize.1', 'sigilSize'),
  B('emitters[Linger_Residue].main.startLifetime.0', 'residueDuration * 0.75'), B('emitters[Linger_Residue].main.startLifetime.1', 'residueDuration'),
];

const r3 = (a) => a.map(v => +v.toFixed(3));
const def = {
  format: 'vfx-def/1.0', id: '220101', name: '致命爆发 Lethal Burst', skill: '220101', tier: 'normal', vfxStatus: 'draft',
  description: '轮·主攻单体（normal，提案）。只做技能本体和命中，不含角色模型 / 动作。武器尖端 0.16 s 冷白四芒星蓄势 → 一根冷白刺光沿 1 × 2 m 窄直线 0.08 s 刺穿（身后极细刃光 + 一道暗钢色“撕裂”）→ 命中：刃光短闪 + 拉长的穿刺星 + 9 片星蓝碎晶向穿出方向迸出 + 一枚魔灵碎星印（断环 + 五道裂纹）→ 0.7 s 暗钢色魔气残留。无灯光、无震屏、无贴花。时间与表现均为美术提案；机制只按 brief：战轮击出长 2 m、宽 1 m 的窄直线冲击，打沿线敌人。',
  unityMapping: {
    target: 'Unity URP 2022.3, Shuriken ParticleSystem + hand-written HLSL; ET skill timeline events',
    units: 'meters, seconds, degrees; colours sRGB hex. Y-up right-handed (three.js) -> Unity: negate Z.',
    events: 'timeline.eventTimes = ET 技能事件（相对 Cast 的秒数，提案）：Cast（开始蓄势）/ Launch（出刺，动作出手帧）/ Impact（刺尖到达目标 = 伤害结算帧；命中表现只在结算命中时播放）。',
    attachPoints: 'Weapon_R = 主手武器尖端挂点（战轮刃口；预览里没有角色，放在 [0.45, 1.25, 0.15]）；TargetChest = 目标 Chest 挂点；LineEnd = 沿施法者正前方、直线末端（身前 0.35 + 2 m）的空节点，暗裂从这里向后拉到武器；Area0 = 逻辑直线中心（只用于预览）。',
    pierce: 'Launch_Pierce：1 颗粒子，World 空间，velocityOverLifetime.linear = (LineEnd - Weapon_R) / thrustDuration（Unity 里在 Play 前按实际挂点算一次，或用脚本把粒子沿 Weapon_R→LineEnd 插值），renderMode Stretched Billboard，Trails 模块 lifetime 0.1。',
    darkRift: 'Launch_DarkRift：Alpha Blended 的暗色拉长面片，从 LineEnd 向 Weapon_R 方向铺满整条刺痕（Stretched Billboard，lengthScale 让长度 ≈ 刺痕长度；Unity 可改成一张 Mesh 面片沿刺痕方向缩放）。它压暗背景而不是加亮，不计入泛光。',
    materials: 'M_220101_StarGlint / M_220101_StarGlintTop（ZTest Always）/ M_220101_ShatterSigil（ZTest Always）是本技能专属的程序化 shader，GLSL 在 materials[].glsl，按注释翻译成 URP HLSL。vAge/vSeed = Custom Vertex Streams AgePercent / StableRandom.x。',
    hitOnly: 'skillParams.hitOnly 只是预览开关（只看命中段），Unity 不需要。',
    curves: 'Curve keys linear. Gradient keys = GradientColorKey/AlphaKey.',
  },
  seed: 2201,
  timeline: { castTime: 0, travelTime: 0, impactLinger: P.residueDuration, loopPause: 0.6, events: ['Cast', 'Launch', 'Impact'],
    eventTimes: { Cast: 0, Launch: tLaunch, Impact: tImpact },
    phases: [{ name: '1 蓄势 Cast（刃尖星光）', at: 0 }, { name: '2 突刺 Launch（刺光沿直线）', event: 'Launch' }, { name: '3 命中 Impact（穿刺·碎晶·碎星印）', event: 'Impact' },
      { name: '4 残留（魔气散去）', at: tImpact + 0.15 }, { name: '(循环间隔)', at: tImpact + P.residueDuration }] },
  hierarchy: {
    Caster: { position: [0, 0, 0] },
    Weapon_R: { parent: 'Caster', localPosition: WEAPON },
    LineEnd: { position: r3(END) },
    PassHit: { parent: 'TargetChest', localPosition: [0, 0, 0], anim: [{ event: 'Impact', note: '沿线命中点：每过一个目标跳一格（阶梯帧），第 0 格 = 主目标', keys: passKeys(PASS_I) }] },
    Target: { position: [TARGET_X, 0, 0] },
    TargetChest: { parent: 'Target', localPosition: [0, CHEST_Y, 0] },
    ImpactPoint: { parent: 'Target', localPosition: [0, CHEST_Y, 0] },
    Area0: { position: [LINE_START + LINE_LEN / 2, 0.02, 0] },
    ImpactGround: { position: [TARGET_X, 0.02, 0] },
  },
  skillParams: P,
  skillParamsMeta: {
    windup: { label: '蓄势时长（到出刺）', unit: 's', min: 0.05, max: 0.4, step: 0.01 },
    thrustDuration: { label: '刺光走完直线的时间', unit: 's', min: 0.04, max: 0.2, step: 0.01 },
    bladeColor: { label: '刃光颜色' },
    sigilSize: { label: '碎星印大小', unit: 'm', min: 0.3, max: 1.0, step: 0.02 },
    residueDuration: { label: '残留时长', unit: 's', min: 0.3, max: 1.2, step: 0.05 },
    lineTargets: { label: '直线内目标数（预览排布，1–3）', min: 1, max: 3, step: 1, note: '按 brief 打沿线所有敌人；第一个 = 主目标' },
    hitOnly: { label: '只看命中（1 = 只播命中段，预览用）', min: 0, max: 1, step: 1 },
  },
  paramBindings,
  previewOptions: { fireParticleSource: 'Flipbook', showCharacters: false, timeScale: 1 },
  postProcess: { bloom: { threshold: 0.9, intensity: 0.6, scatter: 0.6 }, exposure: 1, vignette: 0.35 },
  cameraShake: { enabled: false, event: 'Impact', startDelay: 0, amplitude: 0, frequency: 20, duration: 0.2 },
  lights: [],
  textures: {},
  materials: {
    M_220101_StarGlint: addMat('VFX/220101_StarGlint', { _Intensity: 0.9, _Stretch: 1.2 }, starFrag),
    M_220101_HitGlowTop: { ...SHARED_MATS.SM_Glow, zTest: 'Always', unity: '= 共用 SM_Glow，只把 ZTest 改成 Always：穿透时短闪在目标身体里面，不这样会被假人 / 模型挡住。' },
    M_220101_StarGlintTop: addMat('VFX/220101_StarGlint', { _Intensity: 1.1, _Stretch: 2.2 }, starFrag, { zTest: 'Always', unity: 'ZTest Always：穿刺星贴在目标身上，0.1 s 极短，不被目标模型挡住。' }),
    M_220101_ShatterSigil: addMat('VFX/220101_ShatterSigil', { _Intensity: 0.8, _RingRadius: 0.72 }, sigilFrag, { zTest: 'Always', unity: 'ZTest Always：碎星印贴在目标胸口，低 α，0.55 s。' }),
  },
  actors: [{ kind: 'enemy', position: [TARGET_X, 0, 0], facing: Math.PI }, { kind: 'enemy', position: [LAST_X, 0, 0], facing: Math.PI }, { kind: 'enemy', position: [LAST_X, -20, 0], facing: Math.PI }, { kind: 'enemy', position: [1.55, 0, -1.5], facing: 3.1 }],
  labels: [{ text: '武器 Weapon_R（不显示角色）', node: 'Weapon_R', offset: [0, 0.35, 0], cls: 'me' }, { text: '目标假人 @ 1.55 m', node: 'Target', offset: [0, 2.15, 0] },
    { text: '1 × 2 m 直线（身前起，占位）', position: [LINE_START + LINE_LEN / 2, 0.05, 0.85], cls: 'area damage' }, { text: '界外（直线外不受击）', position: [1.55, 2.1, -1.5] }, { text: '沿线目标 @ 2.10 m（短闪 + 碎火花）', position: [LAST_X, 2.6, 0] }, { text: '沿线目标 @ 2.10 m（短闪 + 碎火花）', position: [LAST_X, -20, 0] }],
  previewCamera: { target: [1.45, 0.8, -0.4], dist: 5.0, el: 64 },
  emitters,
};
fs.writeFileSync(OUT, `// skills/220101_致命爆发/220101.js — 致命爆发（轮 · normal · vfxStatus = draft）
// 由 skills/220101_致命爆发/src/build.mjs 生成（node 运行）；也可以在预览器里调好后 "Export effect file" 覆盖保存。
// 只做技能本体与命中（模型 / 动作未同步）。时间、颜色、数量均为美术提案；机制只按 brief：1 × 2 m 窄直线，打沿线敌人。
VFX.register(
${JSON.stringify(def, null, 2)}
);
`);
console.log('wrote', decodeURI(OUT.pathname), emitters.length, 'emitter entries; impact at', tImpact, 's');
