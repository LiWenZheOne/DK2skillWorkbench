// 本技能特效的生成脚本（可选）：node skills/220101_致命爆发/src/build.mjs  → 覆盖 ../220101.js
// 220101 致命爆发（轮 · normal）。只做技能本体与命中表现，不含角色模型 / 动作（用户 t21u：模型和动作还没同步）。
// draft 3（t23u）：细刺光换成“钻头状螺旋疾风”，加强打击感（预备收缩、硬闪帧、垂直冲击环、螺旋碎屑、旋转顿帧）。
import fs from 'fs';
import { base, curve } from '../../../core/src/effect.mjs';
import { materials as SHARED_MATS } from '../../../core/src/shared.mjs';
const sh = (f) => fs.readFileSync(new URL('../../../core/src/shaders/' + f, import.meta.url), 'utf8').replace(/\s+$/, '').split('\n');
const OUT = new URL('../220101.js', import.meta.url);
const grad = (colorKeys, alphaKeys) => ({ colorKeys: colorKeys.map(([t, color]) => ({ t, color })), alphaKeys: alphaKeys.map(([t, alpha]) => ({ t, alpha })) });
const X = (o, extra = {}) => { const e = base(o); if (e.renderer.trailMaterial === 'M_Trail') e.renderer.trailMaterial = 'SM_Trail';
  const { name, enabled, ...rest } = e; return { name, enabled, role: extra.role, ...rest, ...(extra.helixPath ? { helixPath: extra.helixPath } : {}), ...(extra.materialOverrides ? { materialOverrides: extra.materialOverrides } : {}) }; };
const burst = (n) => ({ bursts: [{ time: 0, count: [n, n], cycles: 1, interval: 0.1, probability: 1 }] });

// ---- 几何（预览布局）。brief 只给：1 × 2 m 窄直线，身前起算。其余都是美术提案。
// draft 3：武器挂点放到胸口高度、正对目标，让钻头轴线 = 世界 +X（冲击环、螺旋碎屑都按这条轴算；Unity 里轴线 = 施法者正前方）。
const LINE_START = 0.35, LINE_LEN = 2, LINE_W = 1;          // 逻辑范围：施法者身前 0.35 m 起，长 2 m
const CHEST_Y = 1.1, TARGET_X = 1.55;                        // 目标假人：近战距离 1.55 m，胸口 1.1 m
const WEAPON = [0.45, CHEST_Y, 0];                           // Weapon_R 预览位置（不显示角色；Unity 里用武器挂点）
const END = [LINE_START + LINE_LEN, CHEST_Y, 0];             // 直线末端 x = 2.35 m（钻尖停在这里）
const PATH = [END[0] - WEAPON[0], 0, 0];                     // 1.9 m，沿 +X
const AIM = [0, 90, 0];                                      // cone +Z → +X
const HIT_FRAC = (TARGET_X - WEAPON[0]) / PATH[0];           // 钻尖走到主目标的比例
// 穿透（t22u）：打沿线所有敌人；lineTargets = 1 / 2 / 3（默认 2）
//   1：主目标 1.55 m；2：1.55 m + 2.10 m；3：1.00 + 1.55 + 2.10 m（间距 0.55 m，都在 0.35–2.35 m 直线内）
const SPACING = 0.55, LAST_X = 2.1;
const PRIMARY_X = 'lineTargets >= 3 ? 1.0 : 1.55';
// 沿线命中点 PassHit：挂在主目标胸口，Impact 后按“钻尖经过下一个目标”的间隔逐格跳（阶梯关键帧），每格打一次命中。
// 真实间隔 = 钻尖走 0.55 m 的时间（0.06 s 成形 → ≈ 17 ms）；预览按 60 Hz 步进，小于 2 帧会落错位置，所以预览取 max(真实, 34 ms)。
const STEP_V = [SPACING, 0, 0];
const PASS_I = 0.0342;
const passKeys = (I) => [0, 1, 2].flatMap(k => [{ t: k === 0 ? 0 : +(I * (k - 0.5)).toFixed(4), v: STEP_V.map(c => +(c * k).toFixed(4)) }, { t: +(I * (k + 0.5) - 0.0005 + (k === 2 ? 1 : 0)).toFixed(4), v: STEP_V.map(c => +(c * k).toFixed(4)) }]);
const PASS_I_EXPR = `Math.max(thrustDuration * ${SPACING} / ${PATH[0].toFixed(4)}, 0.0342)`;

// ---- 技能参数（提案）
const P = { windup: 0.1, thrustDuration: 0.06, holdDuration: 0.12, unwindDuration: 0.16, spinRate: 6, bladeColor: '#e6f6ff', sigilSize: 0.7, residueDuration: 0.6, lineTargets: 2, hitOnly: 0 };
const TEAR = 0.16;                                            // 钻头散掉后，暗钢撕裂再留 0.16 s
const drillLife = (p) => p.thrustDuration + p.holdDuration + p.unwindDuration + TEAR;
const tLaunch = P.windup, tImpact = +(P.windup + P.thrustDuration * HIT_FRAC).toFixed(3);
const BLADE = '#e6f6ff', STARBLUE = '#9fd0ff', STEEL = '#7fa8b8', STEEL_DARK = '#2e3a42';

// ---- 专属 shader（全部程序化，不需要贴图）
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
  '    float d = abs(fract(ang * 5.0) - 0.5) * 2.0;',
  '    float wedge = 1.0 - smoothstep(0.0, 0.10 * (1.0 - r) + 0.012, d * r);',
  '    float rays = wedge * step(0.08, r) * (1.0 - smoothstep(0.55 * grow, 0.62 * grow + 0.01, r));',
  '    float ring = exp(-pow((r - _RingRadius * mix(0.7, 1.0, grow)) * 30.0, 2.0));',
  '    float gaps = step(0.28, fract(ang * 6.0 + vSeed * 3.0));',
  '    float m = clamp(rays + ring * gaps * 0.7, 0.0, 1.0) * (1.0 - smoothstep(0.92, 1.0, r));',
  '    float a = m * vColor.a;',
  '    gl_FragColor = vec4(vColor.rgb * a * _Intensity, a);',
  '}'];
const drillFrag = [
  '// ===== VFX/220101_SpiralDrill : FRAGMENT -> URP particle shader, Blend One OneMinusSrcAlpha (premultiplied), ZWrite Off =====',
  '// 螺旋疾风钻头（美术提案）。一张 Stretched Billboard 面片铺满整条直线：vUv.y 0 = 武器端，1 = 钻尖；vUv.x = 横截面。',
  '// 3 条扭转的风带 = 绕轴螺旋的侧视投影 x = R·cos(θ)，θ = 2π·turns·u − spin·t + k·120°；朝镜头一侧（sin θ > 0）更亮。',
  '// 生命分段（vAge = AgePercent）：0 → _Form 钻尖从武器冲到直线末端（成形）；→ _HoldEnd 满长度高速旋转；→ _UnwindEnd 风带松开变粗、',
  '// 断成一截截风痕并淡出；→ 1 只剩一线暗钢撕裂（预乘 Alpha：同一张面片既能加亮风带，也能压暗背景，不另开发射器）。',
  '// 顿帧：主目标命中后旋转停 _Stop 秒（_ImpT = 命中时刻，秒），模拟 hit-stop；不动镜头。',
  'uniform float _Intensity;', 'uniform float _Form;', 'uniform float _HoldEnd;', 'uniform float _UnwindEnd;', 'uniform float _Life;', 'uniform float _ImpT;', 'uniform float _Stop;',
  'uniform float _Spin;', 'uniform float _Turns;', 'uniform vec3 _RibbonColor;', 'uniform vec3 _CoreColor;', 'uniform vec3 _DarkColor;',
  'varying vec2 vUv;', 'varying vec4 vColor;', 'varying float vAge;',
  'void main() {',
  '    float u = vUv.y;',
  '    float x = (vUv.x - 0.5) * 2.0;',
  '    float t = vAge * _Life;',
  '    float front = clamp(vAge / _Form, 0.0, 1.0);                       // 钻尖位置',
  '    float un = clamp((vAge - _HoldEnd) / max(1e-4, _UnwindEnd - _HoldEnd), 0.0, 1.0);   // 松开 0..1',
  '    float tear = clamp((vAge - _HoldEnd) / max(1e-4, 1.0 - _HoldEnd), 0.0, 1.0);        // 撕裂淡出 0..1',
  '    if (u > front + 0.002) discard;',
  '    // 轮廓：圆柱 + 尖锥钻头（末端 18%）+ 武器端收口；松开时变粗',
  '    float prof = clamp((front - u) / 0.18, 0.0, 1.0);',
  '    float R = 0.82 * mix(prof, sqrt(prof), 0.35) * smoothstep(0.0, 0.05, u) * (1.0 + un * 0.35);',
  '    float ts = t - clamp(t - _ImpT, 0.0, _Stop);                       // 命中顿帧：旋转停一下',
  '    float ph = 6.2831853 * _Spin * ts;',
  '    float emis = 0.0;',
  '    for (int k = 0; k < 3; k++) {',
  '        float th = 6.2831853 * _Turns * u - ph + float(k) * 2.0943951 - un * 2.5 * u;',
  '        float cx = R * cos(th);',
  '        float facing = smoothstep(-0.35, 0.35, sin(th));',
  '        float w = (0.05 + 0.11 * abs(sin(th))) * max(R, 0.08);',
  '        float rib = exp(-pow((x - cx) / w, 2.0)) * mix(0.3, 1.0, facing);',
  '        float dash = smoothstep(0.25, 0.6, fract(u * 6.0 + float(k) * 0.37 + ph * 0.08));',
  '        emis += rib * mix(1.0, dash, smoothstep(0.0, 0.45, un));',
  '    }',
  '    float alive = 1.0 - smoothstep(0.35, 1.0, un);',
  '    float core = exp(-x * x / max(1e-3, 0.06 * R * R)) * 0.45 * step(0.001, R) * (1.0 - un);',
  '    float tip = exp(-pow((u - front) * 30.0, 2.0)) * exp(-x * x * 40.0) * mix(1.6, 0.7, step(0.999, front)) * (1.0 - un);',
  '    float inside = 1.0 - smoothstep(R * 0.75, R + 0.02, abs(x));',
  '    float dark = inside * 0.6 * (1.0 - tear);',
  '    vec3 col = (_RibbonColor * emis * alive + _CoreColor * (core + tip)) * _Intensity * vColor.a;',
  '    float a = clamp(dark * vColor.a, 0.0, 1.0);',
  '    gl_FragColor = vec4(_DarkColor * a + col, a);',
  '}'];
const ringVert = ['// Mesh 模式（Quad）：粒子位置 / 缩放 / rotation.y 由 ParticleSystemRenderer 处理；这里只是标准变换。', 'varying vec2 vUv;',
  'void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }'];
const ringFrag = [
  '// ===== VFX/220101_ShockRing : FRAGMENT -> URP particle shader (Mesh Quad, 垂直于钻头轴线), Blend One One, ZWrite Off, ZTest Always =====',
  '// 径向冲击环：一圈锐利细环 + 一层很淡的内盘。半径扩张靠 sizeOverLifetime，淡出靠 colorOverLifetime（_ParticleColor = 粒子颜色）。',
  'uniform float _Intensity;', 'uniform vec4 _ParticleColor;', 'varying vec2 vUv;',
  'void main() {',
  '    vec2 p = (vUv - 0.5) * 2.0;',
  '    float r = length(p);',
  '    float ring = exp(-pow((r - 0.86) * 16.0, 2.0));',
  '    float inner = (1.0 - smoothstep(0.0, 0.86, r)) * 0.12;',
  '    float a = clamp((ring + inner) * _ParticleColor.a, 0.0, 1.0);',
  '    gl_FragColor = vec4(_ParticleColor.rgb * a * _Intensity, a);',
  '}'];
const pvert = ['// Shared particle vertex stage (see shaderLibrary.VFXParticleVertex).', '#include "VFXParticleVertex"'];
const addMat = (shader, props, frag, extra = {}) => Object.assign({ shader, blend: { mode: 'Additive', src: 'One', dst: 'One' }, zWrite: false, cull: 'Off', renderQueue: 'Transparent',
  properties: props, glsl: { vertex: pvert, fragment: frag } }, extra);
const DRILL_W = 0.5;                                          // 面片宽 0.5 m；风带最大半径 0.82 × 0.25 ≈ 0.2 m → 钻身直径约 0.4 m

const drillU = (p) => { const L = drillLife(p); return { _Form: p.thrustDuration / L, _HoldEnd: (p.thrustDuration + p.holdDuration) / L, _UnwindEnd: (p.thrustDuration + p.holdDuration + p.unwindDuration) / L, _Life: L, _ImpT: p.thrustDuration * HIT_FRAC }; };
const D0 = drillU(P);

const emitters = [
  // 1 蓄势（缩短到 0.10 s）：刃尖四芒星先张开，最后 0.03 s 猛地“捏”成一个亮点（预备动作），然后出钻
  X({ name: 'Cast_Glint', parent: 'Weapon_R', playOn: 'Cast',
    main: { startLifetime: [P.windup, P.windup], startSize: [0.6, 0.6], startRotation: [0, 0], startColor: { min: P.bladeColor, max: P.bladeColor, alpha: 0.9 }, maxParticles: 1, simulationSpace: 'Local' },
    emission: burst(1), shape: { enabled: false },
    colorOverLifetime: { enabled: true, gradient: grad([[0, STARBLUE], [0.6, '#ffffff'], [1, '#ffffff']], [[0, 0], [0.35, 0.75], [0.7, 0.9], [1, 1]]) },
    sizeOverLifetime: { enabled: true, curve: curve([[0, 0.3], [0.6, 1.1], [0.72, 1.15], [1, 0.12]]) },
    renderer: { renderMode: 'Billboard', material: 'M_220101_StarGlint', sortingOrder: 6 } }, { role: 'cast', materialOverrides: { _Intensity: 1.0, _Stretch: 1.3 } }),
  // 2 螺旋疾风钻头：一张面片（专属 shader）——0.06 s 从武器冲到直线末端成形，满长度旋转 0.12 s，再 0.16 s 松开断成风痕，最后一线暗钢撕裂
  X({ name: 'Drill_Core', parent: 'LineEnd', playOn: 'Launch',
    main: { startLifetime: [drillLife(P), drillLife(P)], startSpeed: [0.01, 0.01], startSize: [DRILL_W, DRILL_W], startRotation: [0, 0], startColor: { min: '#ffffff', max: '#ffffff', alpha: 1 }, maxParticles: 1, simulationSpace: 'World' },
    emission: burst(1), shape: { shapeType: 'Cone', angle: 0, radius: 0, rotation: AIM },
    renderer: { renderMode: 'StretchedBillboard', material: 'M_220101_SpiralDrill', sortingOrder: 5, lengthScale: +(PATH[0] / DRILL_W).toFixed(3), velocityScale: 0 } },
    { role: 'projectile', materialOverrides: { _Intensity: 1.25, _Spin: P.spinRate, _Turns: 4, _Stop: 0.035, ...D0 } }),
  // 3 绕轴高速旋转的风痕：HelixPath，3 股，每颗 0.1 s 从武器沿螺旋冲到钻尖（半径 0.2 m，钻尖处收到 0.05 m），成形 + 旋转期间持续发
  X({ name: 'Drill_Streaks', parent: 'Weapon_R', playOn: 'Launch',
    main: { duration: P.thrustDuration + P.holdDuration, looping: false, startLifetime: [0.105, 0.105], startSpeed: [0, 0], startSize: [0.03, 0.045], startColor: { min: P.bladeColor, max: STARBLUE, alpha: 1 }, maxParticles: 24, simulationSpace: 'World' },
    emission: { enabled: true, rateOverTime: 130, bursts: [{ time: 0, count: [3, 3], cycles: 1, interval: 0.1, probability: 1 }] }, shape: { enabled: false },
    colorOverLifetime: { enabled: true, gradient: grad([[0, '#ffffff'], [0.6, STARBLUE], [1, STEEL]], [[0, 0], [0.12, 1], [0.75, 0.8], [1, 0]]) },
    renderer: { renderMode: 'StretchedBillboard', material: 'SM_Spark', sortingOrder: 7, lengthScale: 1, velocityScale: 0.012 } },
    { role: 'projectile', materialOverrides: { _Intensity: 1.3 }, helixPath: { enabled: true, target: 'LineEnd', axisFrom: 'Weapon_R', axisControl: null, pullOn: 'Launch', minHold: 0, stagger: 0,
      durationStart: 0.1, durationEnd: 0.1, accelWindow: 1, turns: 1.4, startRadius: 0.2, endRadius: 0.05, radiusShrinkOverTime: 0, radiusPower: 6, spinPower: 1, strands: 3, strandJitter: 0.35,
      spinRate: P.spinRate, spinRateAccel: 0, travelPower: 1, blendIn: 0.06, endSizeScale: 0.5, fadeOutStart: 0.8, clockwise: false } }),
  // 4 每个被钻穿的目标：硬闪帧（共用 Hit_Common，短闪满亮度停 2 帧再掐掉 = 顿帧感）+ 沿钻头方向甩出的螺旋碎屑；repeat 次数 = 直线内目标数
  { preset: 'Hit_Common', name: 'Impact_Hit', parent: 'PassHit', playOn: 'Impact', role: 'impact', repeat: { count: P.lineTargets, interval: PASS_I },
    override: { main: { startColor: { min: P.bladeColor, max: '#fff0dc', alpha: 1 } } } },
  // 5 每个目标：垂直于钻头轴线的径向冲击环（Mesh Quad，绕 Y 转 90° 立在 YZ 平面），0.14 s 从 0.25 m 扩到 1.0 m
  X({ name: 'Impact_Ring', parent: 'PassHit', playOn: 'Impact',
    main: { startLifetime: [0.14, 0.14], startSize: [1.0, 1.0], startRotation: [90, 90], startColor: { min: BLADE, max: BLADE, alpha: 1 }, maxParticles: 4, simulationSpace: 'World' },
    emission: { enabled: true, bursts: [{ time: 0, count: [1, 1], cycles: P.lineTargets, interval: PASS_I, probability: 1 }] }, shape: { enabled: false },
    colorOverLifetime: { enabled: true, gradient: grad([[0, '#ffffff'], [0.4, STARBLUE], [1, STEEL]], [[0, 1], [0.25, 0.9], [1, 0]]) },
    sizeOverLifetime: { enabled: true, curve: curve([[0, 0.25], [0.35, 0.8], [1, 1]]) },
    renderer: { renderMode: 'Mesh', mesh: 'Quad', material: 'M_220101_ShockRing', sortingOrder: 8 } }, { role: 'impact', materialOverrides: { _Intensity: 1.1 } }),
  // 6 主目标加强：沿轴拉长的穿刺星，满亮度停 0.035 s 再掉（顿帧），ZTest Always
  X({ name: 'Impact_PierceStar', parent: 'TargetChest', playOn: 'Impact',
    main: { startLifetime: [0.12, 0.12], startSize: [1.1, 1.1], startColor: { min: '#ffffff', max: '#ffffff', alpha: 1 }, maxParticles: 1, simulationSpace: 'Local' },
    emission: burst(1), shape: { enabled: false },
    colorOverLifetime: { enabled: true, gradient: grad([[0, '#ffffff'], [0.4, '#ffffff'], [1, STARBLUE]], [[0, 1], [0.3, 1], [0.42, 0.5], [1, 0]]) },
    sizeOverLifetime: { enabled: true, curve: curve([[0, 1], [0.3, 1.05], [1, 1.15]]) },
    renderer: { renderMode: 'Billboard', material: 'M_220101_StarGlintTop', sortingOrder: 9 } }, { role: 'impact', materialOverrides: { _Intensity: 1.35, _Stretch: 2.4 } }),
  // 7 主目标：螺旋碎晶 10 片，从穿出侧沿钻头方向甩出，同时绕轴旋转（orbital X），阻尼快停
  X({ name: 'Impact_Shards', parent: 'TargetChest', playOn: 'Impact',
    main: { startLifetime: [0.22, 0.36], startSpeed: [2.6, 4], startSize: [0.04, 0.065], startColor: { min: P.bladeColor, max: STARBLUE, alpha: 1 }, maxParticles: 12, simulationSpace: 'World' },
    emission: burst(10), shape: { shapeType: 'Cone', angle: 28, radius: 0.12, radiusThickness: 0.2, rotation: AIM, position: [0.25, 0, 0] },
    velocityOverLifetime: { enabled: true, linear: [0, 0, 0], orbital: [22, 0, 0], radial: 0, space: 'World' },
    limitVelocityOverLifetime: { enabled: true, limit: 1, dampen: 0, drag: 6 },
    colorOverLifetime: { enabled: true, gradient: grad([[0, '#ffffff'], [0.5, STARBLUE], [1, STEEL]], [[0, 1], [1, 0]]) },
    sizeOverLifetime: { enabled: true, curve: curve([[0, 1], [1, 0.3]]) },
    renderer: { renderMode: 'StretchedBillboard', material: 'SM_Spark', sortingOrder: 7, lengthScale: 2, velocityScale: 0.04 } }, { role: 'impact', materialOverrides: { _Intensity: 1.6 } }),
  // 8 主目标：魔灵碎星印（断环 + 五道裂纹），0.06 s 裂开、0.55 s 淡出
  X({ name: 'Impact_Sigil', parent: 'TargetChest', playOn: 'Impact',
    main: { startDelay: 0.03, startLifetime: [0.55, 0.55], startSize: [P.sigilSize, P.sigilSize], startColor: { min: STARBLUE, max: STARBLUE, alpha: 0.75 }, maxParticles: 1, simulationSpace: 'Local' },
    emission: burst(1), shape: { enabled: false },
    colorOverLifetime: { enabled: true, gradient: grad([[0, '#ffffff'], [0.25, STARBLUE], [1, STEEL]], [[0, 1], [0.3, 0.75], [1, 0]]) },
    sizeOverLifetime: { enabled: true, curve: curve([[0, 0.85], [0.2, 1], [1, 1.04]]) },
    renderer: { renderMode: 'Billboard', material: 'M_220101_ShatterSigil', sortingOrder: 6 } }, { role: 'impact', materialOverrides: { _Intensity: 0.8 } }),
  // 9 主目标：伤口飘起 4 缕暗钢魔气（压暗 + 极淡冷光）
  X({ name: 'Linger_Residue', parent: 'TargetChest', playOn: 'Impact',
    main: { startDelay: 0.06, startLifetime: [P.residueDuration * 0.75, P.residueDuration], startSpeed: [0.1, 0.25], startSize: [0.16, 0.26], startRotation: [0, 360], startColor: { min: STEEL_DARK, max: '#1a2026', alpha: 1 }, maxParticles: 6, simulationSpace: 'World' },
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
const cast = ['Cast_Glint', 'Drill_Core', 'Drill_Streaks'];
const tL = 'hitOnly >= 0.5 ? 0.02 : windup', tI = `((hitOnly >= 0.5 ? 0.02 : windup) + thrustDuration * ((${PRIMARY_X}) - ${WEAPON[0]}) / ${PATH[0].toFixed(4)})`;
const LIFE = 'thrustDuration + holdDuration + unwindDuration + ' + TEAR;
const DM = 'emitters[Drill_Core].materialOverrides.';
const paramBindings = [
  B('timeline.eventTimes.Launch', tL), B('timeline.eventTimes.Impact', tI),
  B('timeline.phases[2].at', `${tL} + thrustDuration`), B('timeline.phases[3].at', `${tL} + thrustDuration + holdDuration`), B('timeline.phases[4].at', `${tI} + residueDuration`),
  ...cast.map(n => B(`emitters[${n}].enabled`, 'hitOnly < 0.5')),
  B('emitters[Cast_Glint].main.startLifetime.0', 'windup'), B('emitters[Cast_Glint].main.startLifetime.1', 'windup'),
  B('emitters[Drill_Core].main.startLifetime.0', LIFE), B('emitters[Drill_Core].main.startLifetime.1', LIFE),
  B(DM + '_Form', `thrustDuration / (${LIFE})`), B(DM + '_HoldEnd', `(thrustDuration + holdDuration) / (${LIFE})`), B(DM + '_UnwindEnd', `(thrustDuration + holdDuration + unwindDuration) / (${LIFE})`),
  B(DM + '_Life', LIFE), B(DM + '_ImpT', `thrustDuration * ((${PRIMARY_X}) - ${WEAPON[0]}) / ${PATH[0].toFixed(4)}`), B(DM + '_Spin', 'spinRate'),
  B('emitters[Drill_Streaks].main.duration', 'thrustDuration + holdDuration'), B('emitters[Drill_Streaks].helixPath.spinRate', 'spinRate'),
  ...['Cast_Glint'].flatMap(n => [B(`emitters[${n}].main.startColor.min`, 'bladeColor'), B(`emitters[${n}].main.startColor.max`, 'bladeColor')]),
  ...['Impact_Hit/Flash', 'Impact_Hit/Sparks', 'Impact_Ring'].flatMap(k => [B(`emitters[${k}].emission.bursts.0.cycles`, 'lineTargets'), B(`emitters[${k}].emission.bursts.0.interval`, PASS_I_EXPR)]),
  B('hierarchy.Target.position.0', PRIMARY_X), B('hierarchy.ImpactGround.position.0', PRIMARY_X),
  ...passKeys(1).slice(1).map((k, i) => B(`hierarchy.PassHit.anim.0.keys.${i + 1}.t`, `${PASS_I_EXPR} * ${(k.t).toFixed(4)}`)),
  B('actors.0.position.0', PRIMARY_X), B('labels[1].text', `'主目标 @ ' + (${PRIMARY_X}).toFixed(2) + ' m（第一个被钻穿：完整命中）'`),
  B('actors.1.position.0', 'lineTargets >= 3 ? 1.55 : 2.1'), B('actors.1.position.1', 'lineTargets >= 2 ? 0 : -20'),
  B('labels[4].position.0', 'lineTargets >= 3 ? 1.55 : 2.1'), B('labels[4].text', "'沿线目标 @ ' + (lineTargets >= 3 ? '1.55' : '2.10') + ' m（硬闪 + 冲击环 + 碎屑）'"), B('labels[4].position.1', 'lineTargets >= 2 ? 2.6 : -20'),
  B('actors.2.position.1', 'lineTargets >= 3 ? 0 : -20'), B('labels[5].position.1', 'lineTargets >= 3 ? 3.0 : -20'),
  // 共用 Hit_Common 的本技能覆盖：短闪换 ZTest Always 材质（在身体里也看得见）、满亮度停 2 帧再掐掉（硬闪帧）；火花改成沿钻头方向甩出的螺旋碎屑
  B('emitters[Impact_Hit/Flash].renderer.material', "'M_220101_HitGlowTop'"), B('emitters[Impact_Hit/Flash].main.startSize.0', '0.85'), B('emitters[Impact_Hit/Flash].main.startSize.1', '0.85'),
  B('emitters[Impact_Hit/Flash].main.startLifetime.0', '0.1'), B('emitters[Impact_Hit/Flash].main.startLifetime.1', '0.1'),
  B('emitters[Impact_Hit/Flash].colorOverLifetime.gradient', "({ colorKeys: [{ t: 0, color: '#ffffff' }, { t: 1, color: '#ffffff' }], alphaKeys: [{ t: 0, alpha: 1 }, { t: 0.34, alpha: 1 }, { t: 0.45, alpha: 0.3 }, { t: 1, alpha: 0 }] })"),
  B('emitters[Impact_Hit/Flash].sizeOverLifetime.curve', "({ multiplier: 1, keys: [{ t: 0, v: 1 }, { t: 0.34, v: 1 }, { t: 1, v: 0.7 }] })"),
  B('emitters[Impact_Hit/Sparks].shape', `({ enabled: true, shapeType: 'Cone', angle: 30, radius: 0.1, radiusThickness: 0.3, arc: 360, rotation: [${AIM}], position: [0.2, 0, 0] })`),
  B('emitters[Impact_Hit/Sparks].velocityOverLifetime', "({ enabled: true, linear: [0, 0, 0], orbital: [22, 0, 0], radial: 0, space: 'World' })"),
  B('emitters[Impact_Hit/Sparks].main.startSpeed.0', '1.8'), B('emitters[Impact_Hit/Sparks].main.startSpeed.1', '3.2'), B('emitters[Impact_Hit/Sparks].main.gravityModifier', '0.2'),
  B('emitters[Impact_Hit/Sparks].emission.bursts.0.count', '[7, 9]'),
  B('emitters[Impact_Hit/Flash].main.startColor.min', 'bladeColor'), B('emitters[Impact_Hit/Sparks].main.startColor.min', 'bladeColor'),
  B('emitters[Impact_Sigil].main.startSize.0', 'sigilSize'), B('emitters[Impact_Sigil].main.startSize.1', 'sigilSize'),
  B('emitters[Linger_Residue].main.startLifetime.0', 'residueDuration * 0.75'), B('emitters[Linger_Residue].main.startLifetime.1', 'residueDuration'),
];

const r3 = (a) => a.map(v => +v.toFixed(3));
const def = {
  format: 'vfx-def/1.0', id: '220101', name: '致命爆发 Lethal Burst', skill: '220101', tier: 'normal', vfxStatus: 'draft',
  description: '轮·主攻（normal，提案）。只做技能本体和命中，不含角色模型 / 动作。刃尖四芒星 0.10 s 蓄势并在出手前猛地收成一点 → 一根钻头状螺旋疾风（3 条扭转风带 + 绕轴高速旋转的风痕 + 尖锐钻尖，直径约 0.4 m）0.06 s 从武器冲到 1 × 2 m 直线末端成形，满长度旋转 0.12 s，再 0.16 s 松开断成风痕，留一线暗钢撕裂 → 穿透：每个被钻穿的目标一记硬闪帧 + 垂直于轴线的冲击环 + 沿钻头方向甩出的螺旋碎屑；第一个（主目标）再加穿刺星、碎晶、魔灵碎星印和暗钢魔气残留。无灯光、无震屏、无贴花。时间与表现均为美术提案；机制只按 brief：战轮击出长 2 m、宽 1 m 的窄直线冲击，打沿线敌人。',
  unityMapping: {
    target: 'Unity URP 2022.3, Shuriken ParticleSystem + hand-written HLSL; ET skill timeline events',
    units: 'meters, seconds, degrees; colours sRGB hex. Y-up right-handed (three.js) -> Unity: negate Z.',
    events: 'timeline.eventTimes = ET 技能事件（相对 Cast 的秒数，提案）：Cast（开始蓄势）/ Launch（出钻，动作出手帧）/ Impact（钻尖到达主目标 = 伤害结算帧；命中表现只在结算命中时播放）。',
    attachPoints: 'Weapon_R = 主手武器尖端挂点（战轮刃口；预览里没有角色，放在胸口高度 [0.45, 1.1, 0]，让钻头轴线水平）；TargetChest = 目标 Chest 挂点；LineEnd = 沿施法者正前方、直线末端（身前 0.35 + 2 m）的空节点，钻尖停在这里；ImpactPoint = 直线中心（冲击半径按直线量，t23u）；Area0 = 逻辑直线中心（只用于预览）。',
    drill: 'Drill_Core：1 颗粒子挂 LineEnd，Stretched Billboard（lengthScale × startSize = 直线长 1.9 m，宽 0.5 m），速度极小但方向 = 施法者正前方，所以面片从 LineEnd 向后铺到武器；专属 shader M_220101_SpiralDrill 用 AgePercent 分段画成形 / 旋转 / 松开 / 撕裂（_Form/_HoldEnd/_UnwindEnd 是生命比例，由技能参数算出）。Unity 可以照搬，或换成一个沿轴线缩放的圆柱 Mesh + 同一个 shader（uv.y 沿轴）。Drill_Streaks：HelixPath = 沿 Weapon_R→LineEnd 轴的 3 股螺旋，Unity 里用脚本或 Velocity over Lifetime Orbital(Z) + 沿轴线速度近似。',
    pierceHits: '穿透：服务器命中列表按距离排序。第 1 个 = 主目标（Impact_PierceStar / Impact_Hit / Impact_Ring / Impact_Shards / Impact_Sigil / Linger_Residue 挂 Chest）；第 2 个起只生成 Impact_Hit + Impact_Ring（挂各自 Chest），延迟 = (距离 − 主目标距离) ÷ 钻尖速度（1.9 m / thrustDuration）。预览里的 PassHit 阶梯节点只是在一个发射器里模拟多个目标，Unity 不需要。Impact_Ring = Mesh Quad，startRotation Y 90°，使环面垂直于施法者正前方。',
    materials: 'M_220101_StarGlint / M_220101_StarGlintTop（ZTest Always）/ M_220101_ShatterSigil（ZTest Always）/ M_220101_SpiralDrill（预乘 Alpha）/ M_220101_ShockRing（Mesh，ZTest Always）是本技能专属的程序化 shader，GLSL 在 materials[].glsl，按注释翻译成 URP HLSL。vAge/vSeed = Custom Vertex Streams AgePercent / StableRandom.x。',
    hitOnly: 'skillParams.hitOnly / lineTargets 只是预览开关，Unity 不需要。',
    curves: 'Curve keys linear. Gradient keys = GradientColorKey/AlphaKey.',
  },
  seed: 2201,
  timeline: { castTime: 0, travelTime: 0, impactLinger: P.residueDuration, loopPause: 0.7, events: ['Cast', 'Launch', 'Impact'],
    eventTimes: { Cast: 0, Launch: tLaunch, Impact: tImpact },
    phases: [{ name: '1 蓄势 Cast（刃尖星光 → 收缩）', at: 0 }, { name: '2 出钻 Launch（螺旋疾风成形）', event: 'Launch' }, { name: '3 满长度旋转 + 命中（硬闪·冲击环·碎屑·碎星印）', at: tLaunch + P.thrustDuration },
      { name: '4 松开 → 风痕 + 暗钢撕裂', at: tLaunch + P.thrustDuration + P.holdDuration }, { name: '(循环间隔)', at: tImpact + P.residueDuration }] },
  hierarchy: {
    Caster: { position: [0, 0, 0] },
    Weapon_R: { parent: 'Caster', localPosition: WEAPON },
    LineEnd: { position: r3(END) },
    PassHit: { parent: 'TargetChest', localPosition: [0, 0, 0], anim: [{ event: 'Impact', note: '沿线命中点：每过一个目标跳一格（阶梯帧），第 0 格 = 主目标', keys: passKeys(PASS_I) }] },
    Target: { position: [TARGET_X, 0, 0] },
    TargetChest: { parent: 'Target', localPosition: [0, CHEST_Y, 0] },
    ImpactPoint: { position: [LINE_START + LINE_LEN / 2, CHEST_Y, 0] },   // 冲击半径按直线量（t23u）：从直线中心量
    Area0: { position: [LINE_START + LINE_LEN / 2, 0.02, 0] },
    ImpactGround: { position: [TARGET_X, 0.02, 0] },
  },
  skillParams: P,
  skillParamsMeta: {
    windup: { label: '蓄势时长（到出钻）', unit: 's', min: 0.05, max: 0.3, step: 0.01 },
    thrustDuration: { label: '钻头成形时间（钻尖走完直线）', unit: 's', min: 0.04, max: 0.12, step: 0.01 },
    holdDuration: { label: '满长度旋转（保持）', unit: 's', min: 0.06, max: 0.2, step: 0.01 },
    unwindDuration: { label: '松开 → 风痕', unit: 's', min: 0.08, max: 0.3, step: 0.01 },
    spinRate: { label: '旋转速度', unit: '圈/s', min: 2, max: 9, step: 0.5, note: '预览 60 Hz：> 9 圈/s 三条风带会出现频闪倒转' },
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
    M_220101_SpiralDrill: addMat('VFX/220101_SpiralDrill', { _Intensity: 1.25, _Form: D0._Form, _HoldEnd: D0._HoldEnd, _UnwindEnd: D0._UnwindEnd, _Life: D0._Life, _ImpT: D0._ImpT, _Stop: 0.035, _Spin: P.spinRate, _Turns: 4,
      _RibbonColor: '#bfe0ff', _CoreColor: '#ffffff', _DarkColor: '#10161c' }, drillFrag, { blend: { mode: 'Premultiplied', src: 'One', dst: 'OneMinusSrcAlpha' }, unity: '预乘 Alpha（Blend One OneMinusSrcAlpha）：风带加亮、钻身和撕裂压暗，同一张面片。' }),
    M_220101_ShockRing: { shader: 'VFX/220101_ShockRing', blend: { mode: 'Additive', src: 'One', dst: 'One' }, zWrite: false, zTest: 'Always', cull: 'Off', renderQueue: 'Transparent', properties: { _Intensity: 1.1 },
      glsl: { vertex: ringVert, fragment: ringFrag }, unity: 'Mesh 渲染（Quad），环面垂直于钻头轴线；ZTest Always。' },
    M_220101_StarGlint: addMat('VFX/220101_StarGlint', { _Intensity: 0.9, _Stretch: 1.2 }, starFrag),
    M_220101_HitGlowTop: { ...SHARED_MATS.SM_Glow, properties: { ...SHARED_MATS.SM_Glow.properties, _Intensity: 1.8 }, zTest: 'Always', unity: '= 共用 SM_Glow，只把 ZTest 改成 Always：穿透时短闪在目标身体里面，不这样会被假人 / 模型挡住。' },
    M_220101_StarGlintTop: addMat('VFX/220101_StarGlint', { _Intensity: 1.1, _Stretch: 2.2 }, starFrag, { zTest: 'Always', unity: 'ZTest Always：穿刺星贴在目标身上，0.1 s 极短，不被目标模型挡住。' }),
    M_220101_ShatterSigil: addMat('VFX/220101_ShatterSigil', { _Intensity: 0.8, _RingRadius: 0.72 }, sigilFrag, { zTest: 'Always', unity: 'ZTest Always：碎星印贴在目标胸口，低 α，0.55 s。' }),
  },
  actors: [{ kind: 'enemy', position: [TARGET_X, 0, 0], facing: Math.PI }, { kind: 'enemy', position: [LAST_X, 0, 0], facing: Math.PI }, { kind: 'enemy', position: [LAST_X, -20, 0], facing: Math.PI }, { kind: 'enemy', position: [1.55, 0, -1.5], facing: 3.1 }],
  labels: [{ text: '武器 Weapon_R（不显示角色）', node: 'Weapon_R', offset: [0, 0.35, 0], cls: 'me' }, { text: '主目标 @ 1.55 m', node: 'Target', offset: [0, 2.15, 0] },
    { text: '1 × 2 m 直线（身前起，占位）', position: [LINE_START + LINE_LEN / 2, 0.05, 0.85], cls: 'area damage' }, { text: '界外（直线外不受击）', position: [1.55, 2.1, -1.5] }, { text: '沿线目标 @ 2.10 m（硬闪 + 冲击环 + 碎屑）', position: [LAST_X, 2.6, 0] }, { text: '沿线目标 @ 2.10 m（硬闪 + 冲击环 + 碎屑）', position: [LAST_X, -20, 0] }],
  previewCamera: { target: [1.4, 0.95, 0], dist: 4.4, el: 50, az: -18 },
  emitters,
};
fs.writeFileSync(OUT, `// skills/220101_致命爆发/220101.js — 致命爆发（轮 · normal · vfxStatus = draft）
// 由 skills/220101_致命爆发/src/build.mjs 生成（node 运行）；也可以在预览器里调好后 "Export effect file" 覆盖保存。
// 只做技能本体与命中（模型 / 动作未同步）。draft 3：螺旋疾风钻头。时间、颜色、数量均为美术提案；机制只按 brief：1 × 2 m 窄直线，打沿线敌人。
VFX.register(
${JSON.stringify(def, null, 2)}
);
`);
console.log('wrote', decodeURI(OUT.pathname), emitters.length, 'emitter entries; impact at', tImpact, 's');
