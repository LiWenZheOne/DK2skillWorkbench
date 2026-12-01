// Content of effects/_shared.js: shader chunks, tier budgets, shared textures/materials, emitter presets, asset plan.
import fs from 'fs';
import { base, curve } from './effect.mjs';
const sh = (f) => fs.readFileSync(new URL('./shaders/' + f, import.meta.url), 'utf8').replace(/\s+$/, '').split('\n');
const fade = (inT, outT) => ({ colorKeys: [{ t: 0, color: '#ffffff' }, { t: 1, color: '#ffffff' }], alphaKeys: [{ t: 0, alpha: 0 }, { t: inT, alpha: 1 }, { t: outT, alpha: 1 }, { t: 1, alpha: 0 }] });
const strip = (e) => { delete e.parent; delete e.playOn; return e; };
const pvert = ['// Shared particle vertex stage (see shaderLibrary.VFXParticleVertex).', '#include "VFXParticleVertex"'];

export const tiers = {
  normal:   { label: '普通 normal',   note: '大多数技能（左键主攻、常规技能）：克制、小范围，不污染画面', maxImpactRadius: 1.6, maxParticles: 160, maxEmitters: 10, maxLightIntensity: 2.5, maxLightRange: 5,  maxBloomCoverage: 0.006, allowGroundLinger: false, allowDecal: true, maxDecalLifetime: 1.5, allowCameraShake: false, maxShakeAmplitude: 0 },
  advanced: { label: '进阶 advanced', note: '高阶技能：可以更有规模，仍按技能规则收束', maxImpactRadius: 3.0, maxParticles: 320, maxEmitters: 14, maxLightIntensity: 5,   maxLightRange: 8,  maxBloomCoverage: 0.015, allowGroundLinger: false, allowDecal: true, maxDecalLifetime: 2.5, allowCameraShake: true,  maxShakeAmplitude: 0.08 },
  ultimate: { label: '终极 ultimate', note: '少数大招（提案：焚天火雨、冰冻地平线）：允许华丽、残留与震屏', maxImpactRadius: 8.5, maxParticles: 700, maxEmitters: 20, maxLightIntensity: 14,  maxLightRange: 14, maxBloomCoverage: 0.04,  allowGroundLinger: true,  allowDecal: true, maxDecalLifetime: 4.0, allowCameraShake: true,  maxShakeAmplitude: 0.25 },
};
export const textures = {
  ST_Glow: { generator: 'radialGlow', size: 128, falloff: 2.2 },
  ST_Spark: { generator: 'spark', size: 64, falloff: 1.6 },
  ST_Smoke: { generator: 'smokeFlipbook', size: 256, tilesX: 4, tilesY: 4, seed: 7, noiseScale: 2.4, erosion: 0.6, unity: 'R=self-shadow A=density 4x4' },
};
const add = (tex, I, hot, hb) => ({ shader: 'VFX/ParticleAdditive', blend: { mode: 'Additive', src: 'One', dst: 'One' }, zWrite: false, cull: 'Off', renderQueue: 'Transparent',
  properties: { _MainTex: tex, _Intensity: I, _HotColor: hot, _HotBoost: hb }, glsl: { vertex: pvert, fragment: sh('ParticleAdditive.frag') } });
export const materials = {
  SM_Glow: add('ST_Glow', 1.2, '#fff4dc', 1.0),
  SM_Spark: add('ST_Spark', 3.5, '#fff4dc', 2.0),
  SM_GlowOverlay: Object.assign(add('ST_Glow', 1.0, '#fff4dc', 0.5), { zTest: 'Always', unity: 'ZTest Always：贴在角色身上的柔光（回蓝、增益一闪）不被自身模型挡住。只用于极短、低 α 的反馈。' }),
  SM_Smoke: { shader: 'VFX/ParticleSmoke', blend: { mode: 'AlphaBlended', src: 'SrcAlpha', dst: 'OneMinusSrcAlpha' }, zWrite: false, cull: 'Off', renderQueue: 'Transparent',
    properties: { _MainTex: 'ST_Smoke', _ShadowColor: '#060504', _GlowColor: '#000000', _GlowIntensity: 0, _GlowFalloff: 4, _Opacity: 1 }, glsl: { vertex: pvert, fragment: sh('ParticleSmoke.frag') } },
  SM_Trail: { shader: 'VFX/TrailAdditive', blend: { mode: 'Additive', src: 'One', dst: 'One' }, zWrite: false, cull: 'Off', renderQueue: 'Transparent',
    properties: { _Intensity: 2.5, _Softness: 1.5 }, glsl: { vertex: sh('Trail.vert'), fragment: sh('Trail.frag') } },
  SM_SoulWisp: { shader: 'VFX/SoulWisp', blend: { mode: 'Additive', src: 'One', dst: 'One' }, zWrite: false, cull: 'Off', renderQueue: 'Transparent',
    properties: { _MainTex: 'ST_Smoke', _Intensity: 0.6, _CoreColor: '#eef6ff', _CoreBoost: 0.25 }, glsl: { vertex: pvert, fragment: sh('SoulWisp.frag') },
    unity: '魔灵·灵魂丝絮（220001 灵魂吸收首用；复活、精灵类可复用）。StretchedBillboard + 烟雾 flipbook 帧随机。' },
  SM_CorpseDissolve: { shader: 'VFX/CorpseDissolve', blend: { mode: 'AlphaBlended', src: 'SrcAlpha', dst: 'OneMinusSrcAlpha' }, zWrite: true, cull: 'Back', renderQueue: 'AlphaTest',
    properties: { _BaseColor: '#3a3430', _EdgeColor: '#dcecff', _Dissolve: 0, _EdgeWidth: 0.05, _EdgeIntensity: 0.35, _NoiseScale: 3.2, _HeightBias: 0.35, _DrainGlow: 0 },
    glsl: { vertex: sh('CorpseDissolve.vert'), fragment: sh('CorpseDissolve.frag') },
    unity: '尸体被消耗：套在怪物尸体自身的 SkinnedMeshRenderer 上（换材质或 MaterialPropertyBlock 动画 _Dissolve / _DrainGlow），不是粒子。' },
  SM_GroundArea: { shader: 'VFX/GroundArea', blend: { mode: 'Premultiplied', src: 'One', dst: 'OneMinusSrcAlpha' }, zWrite: false, cull: 'Off', renderQueue: 'Transparent-10',
    properties: { _MainColor: '#8a3414', _EdgeColor: '#ff7a3a', _Shape: 0, _EdgeWidth: 0.22, _EdgeSoftness: 0.45, _FillAlpha: 0.22, _EdgeAlpha: 0.7, _Intensity: 1.0, _NoiseScale: 1.3, _NoiseAmount: 0.6, _FlowSpeed: 0.25 },
    glsl: { vertex: pvert, fragment: sh('GroundArea.frag') } },
};
const P = (o) => { const e = strip(base(o)); if (e.renderer.trailMaterial === 'M_Trail') e.renderer.trailMaterial = 'SM_Trail'; return e; };
export const emitterPresets = {
  Area_Ground: { status: 'implemented', note: '通用贴地逻辑范围：圆 / 方 / 只描边。尺寸用 main.startSize3D [宽, 1, 长] 米，严格等于逻辑范围；颜色与形状用 materialOverrides。Unity：URP Decal Projector 或贴地 Quad + 同一 shader。',
    emitters: [P({ name: 'Area', role: 'area', main: { startLifetime: [5, 5], startSize: [1, 1], startSize3D: [3, 1, 3], maxParticles: 1, simulationSpace: 'World' },
      emission: { bursts: [{ time: 0, count: [1, 1], cycles: 1, interval: 0.1, probability: 1 }] }, shape: { enabled: false },
      colorOverLifetime: { gradient: fade(0.06, 0.9) }, sizeOverLifetime: { enabled: false },
      renderer: { renderMode: 'HorizontalBillboard', material: 'SM_GroundArea', blendMode: 'Premultiplied', sortingOrder: -2 } })] },
  Hit_Common: { status: 'implemented', note: '通用受击：一次短闪 + 少量火花，0.15 s 内结束。startColor 按职业着色（override.main.startColor）。多段/每跳用 repeat {count, interval}。挂点：目标 Chest。',
    emitters: [
      P({ name: 'Flash', role: 'impact', main: { startLifetime: [0.12, 0.12], startSize: [0.9, 0.9], startColor: { min: '#fff2dc', max: '#ffffff', alpha: 1 }, maxParticles: 4 },
        emission: { bursts: [{ time: 0, count: [1, 1], cycles: 1, interval: 0.1, probability: 1 }] }, shape: { enabled: false },
        colorOverLifetime: { gradient: { colorKeys: [{ t: 0, color: '#ffffff' }, { t: 1, color: '#ffffff' }], alphaKeys: [{ t: 0, alpha: 0.9 }, { t: 1, alpha: 0 }] } },
        sizeOverLifetime: { curve: curve([[0, 0.5], [0.3, 1], [1, 1.05]]) }, renderer: { material: 'SM_Glow', sortingOrder: 6 } }),
      P({ name: 'Sparks', role: 'impact', main: { startLifetime: [0.15, 0.3], startSpeed: [2, 4], startSize: [0.025, 0.045], startColor: { min: '#fff2dc', max: '#ffffff', alpha: 1 }, gravityModifier: 0.5, maxParticles: 40 },
        emission: { bursts: [{ time: 0, count: [6, 8], cycles: 1, interval: 0.1, probability: 1 }] }, shape: { shapeType: 'Sphere', radius: 0.15 },
        limitVelocityOverLifetime: { enabled: true, limit: 1, dampen: 0, drag: 3 },
        colorOverLifetime: { gradient: { colorKeys: [{ t: 0, color: '#ffffff' }, { t: 1, color: '#ffffff' }], alphaKeys: [{ t: 0, alpha: 1 }, { t: 1, alpha: 0 }] } },
        sizeOverLifetime: { curve: curve([[0, 1], [1, 0.4]]) }, renderer: { renderMode: 'StretchedBillboard', material: 'SM_Spark', sortingOrder: 6, velocityScale: 0.04 } }) ] },
  Hit_Crit: { status: 'implemented', note: '通用暴击：比 Hit_Common 大一号的白闪 + 4 道短促白色射线。魔法暴击 220012、火之祈祷 220106 复用。',
    emitters: [
      P({ name: 'Flash', role: 'impact', main: { startLifetime: [0.16, 0.16], startSize: [1.4, 1.4], startColor: { min: '#ffffff', max: '#ffffff', alpha: 1 }, maxParticles: 4 },
        emission: { bursts: [{ time: 0, count: [1, 1], cycles: 1, interval: 0.1, probability: 1 }] }, shape: { enabled: false },
        colorOverLifetime: { gradient: { colorKeys: [{ t: 0, color: '#ffffff' }, { t: 1, color: '#ffffff' }], alphaKeys: [{ t: 0, alpha: 1 }, { t: 1, alpha: 0 }] } },
        sizeOverLifetime: { curve: curve([[0, 0.4], [0.25, 1], [1, 1.1]]) }, renderer: { material: 'SM_Glow', sortingOrder: 7 } }),
      P({ name: 'Streaks', role: 'impact', main: { startLifetime: [0.1, 0.14], startSpeed: [7, 9], startSize: [0.05, 0.07], maxParticles: 16 },
        emission: { bursts: [{ time: 0, count: [4, 4], cycles: 1, interval: 0.1, probability: 1 }] }, shape: { shapeType: 'Sphere', radius: 0.05 },
        colorOverLifetime: { gradient: { colorKeys: [{ t: 0, color: '#ffffff' }, { t: 1, color: '#ffffff' }], alphaKeys: [{ t: 0, alpha: 1 }, { t: 1, alpha: 0 }] } },
        renderer: { renderMode: 'StretchedBillboard', material: 'SM_Spark', sortingOrder: 7, lengthScale: 3, velocityScale: 0.05 } }),
      P({ name: 'Sparks', role: 'impact', main: { startLifetime: [0.2, 0.4], startSpeed: [3, 6], startSize: [0.03, 0.05], gravityModifier: 0.6, maxParticles: 40 },
        emission: { bursts: [{ time: 0, count: [12, 14], cycles: 1, interval: 0.1, probability: 1 }] }, shape: { shapeType: 'Sphere', radius: 0.15 },
        limitVelocityOverLifetime: { enabled: true, limit: 1, dampen: 0, drag: 3 },
        colorOverLifetime: { gradient: { colorKeys: [{ t: 0, color: '#ffffff' }, { t: 1, color: '#ffd8a0' }], alphaKeys: [{ t: 0, alpha: 1 }, { t: 1, alpha: 0 }] } },
        renderer: { renderMode: 'StretchedBillboard', material: 'SM_Spark', sortingOrder: 7, velocityScale: 0.04 } }) ] },
  Embers_Low: { status: 'implemented', note: '低密度余烬（地面火、灼烧状态）：循环、每秒约 6 颗、低亮。shape.boxSize 跟逻辑范围缩放；stopOn 平滑停止（StopEmitting，已发出的自然消失）。',
    emitters: [P({ name: 'Embers', role: 'impact', main: { looping: true, duration: 1, startLifetime: [1.0, 1.6], startSpeed: [0.1, 0.3], startSize: [0.02, 0.04], startColor: { min: '#ffb070', max: '#ff6a2a', alpha: 0.8 }, gravityModifier: -0.05, maxParticles: 20 },
      emission: { rateOverTime: 6 }, shape: { shapeType: 'Box', boxSize: [3, 3, 0.1], rotation: [-90, 0, 0] }, noise: { enabled: true, strength: 0.3, frequency: 1 },
      colorOverLifetime: { gradient: { colorKeys: [{ t: 0, color: '#ffffff' }, { t: 1, color: '#802000' }], alphaKeys: [{ t: 0, alpha: 0 }, { t: 0.2, alpha: 1 }, { t: 1, alpha: 0 }] } },
      renderer: { material: 'SM_Glow', sortingOrder: 4 } })] },
  Dust_Puff: { status: 'implemented', note: '贴地尘土一圈（土系、沙之祈祷、落石）：8 团低矮扬尘，向外推开后沉降。shape.radius 跟范围缩放。',
    emitters: [P({ name: 'Dust', role: 'impact', main: { startLifetime: [0.6, 1.0], startSpeed: [0.6, 1.4], startSize: [0.5, 0.9], startRotation: [0, 360], startColor: { min: '#6a5a48', max: '#4a3e32', alpha: 1 }, maxParticles: 16 },
      emission: { bursts: [{ time: 0, count: [8, 8], cycles: 1, interval: 0.1, probability: 1 }] }, shape: { shapeType: 'Circle', radius: 0.6, radiusThickness: 0.3, rotation: [-90, 0, 0] },
      limitVelocityOverLifetime: { enabled: true, limit: 0.2, dampen: 0, drag: 2.5 }, velocityOverLifetime: { enabled: true, linear: [0, 0.25, 0] },
      colorOverLifetime: { gradient: { colorKeys: [{ t: 0, color: '#ffffff' }, { t: 1, color: '#ffffff' }], alphaKeys: [{ t: 0, alpha: 0 }, { t: 0.15, alpha: 0.5 }, { t: 1, alpha: 0 }] } },
      sizeOverLifetime: { curve: curve([[0, 0.6], [1, 1.5]]) }, textureSheetAnimation: { enabled: true, tilesX: 4, tilesY: 4, startFrame: [0, 3] },
      renderer: { material: 'SM_Smoke', blendMode: 'AlphaBlended', sortingOrder: 1 } })] },
  Mana_Restore: { status: 'implemented', note: '回蓝反馈（220001 灵魂吸收首用）：胸口一下极淡法力蓝紫柔光 + 14 颗星点从脚边向上收拢，0.6 s 内结束，克制、不发灯光。挂点：施法者 Chest。',
    emitters: [
      P({ name: 'Glow', role: 'impact', main: { startLifetime: [0.4, 0.4], startSize: [0.95, 0.95], startColor: { min: '#8fa0ff', max: '#b4dcff', alpha: 0.45 }, maxParticles: 2 },
        emission: { bursts: [{ time: 0, count: [1, 1], cycles: 1, interval: 0.1, probability: 1 }] }, shape: { enabled: false },
        colorOverLifetime: { gradient: { colorKeys: [{ t: 0, color: '#ffffff' }, { t: 1, color: '#ffffff' }], alphaKeys: [{ t: 0, alpha: 0 }, { t: 0.25, alpha: 1 }, { t: 1, alpha: 0 }] } },
        sizeOverLifetime: { curve: curve([[0, 0.6], [1, 1]]) }, renderer: { material: 'SM_GlowOverlay', sortingOrder: 5 } }),
      P({ name: 'Stars', role: 'impact', main: { startLifetime: [0.5, 0.7], startSpeed: [0, 0], startSize: [0.06, 0.08], startColor: { min: '#b4dcff', max: '#8c9cff', alpha: 0.95 }, maxParticles: 16, simulationSpace: 'Local' },
        emission: { bursts: [{ time: 0, count: [14, 14], cycles: 1, interval: 0.1, probability: 1 }] }, shape: { shapeType: 'Circle', radius: 0.5, radiusThickness: 0.15, rotation: [-90, 0, 0], position: [0, -0.95, 0] },
        velocityOverLifetime: { enabled: true, linear: [0, 2.0, 0], radial: -0.3, space: 'Local' },
        colorOverLifetime: { gradient: { colorKeys: [{ t: 0, color: '#ffffff' }, { t: 1, color: '#b8c4ff' }], alphaKeys: [{ t: 0, alpha: 0 }, { t: 0.2, alpha: 1 }, { t: 1, alpha: 0 }] } },
        sizeOverLifetime: { curve: curve([[0, 1], [1, 0.4]]) }, renderer: { material: 'SM_Glow', sortingOrder: 5 } }) ] },
  StarDissolve: { status: 'implemented', note: '星光消散/聚拢（魔灵通用语言，参考 220004 瞬间移动）：人形范围内的细小星点上浮消散。聚拢版：velocityOverLifetime.radial 取负。',
    emitters: [P({ name: 'Stars', role: 'impact', main: { startLifetime: [0.4, 0.8], startSpeed: [0.1, 0.4], startSize: [0.04, 0.08], startColor: { min: '#e8f4ff', max: '#9fd0ff', alpha: 1 }, maxParticles: 50 },
      emission: { bursts: [{ time: 0, count: [36, 40], cycles: 1, interval: 0.1, probability: 1 }] }, shape: { shapeType: 'Sphere', radius: 0.45, position: [0, 0.9, 0] },
      velocityOverLifetime: { enabled: true, linear: [0, 0.6, 0] },
      colorOverLifetime: { gradient: { colorKeys: [{ t: 0, color: '#ffffff' }, { t: 1, color: '#9fc8ff' }], alphaKeys: [{ t: 0, alpha: 0 }, { t: 0.15, alpha: 1 }, { t: 1, alpha: 0 }] } },
      sizeOverLifetime: { curve: curve([[0, 1], [1, 0.3]]) }, renderer: { material: 'SM_Glow', sortingOrder: 5 } })] },
};
// Planned shared assets (not implemented yet — designed when the first skill that needs them is made)
export const assetPlan = {
  Slow_Status: { status: 'planned', for: ['220104', '220207', '220402', '220403', '220408'], note: '通用减速：脚下一圈低亮冷色/灰色拖拽环 + 极少量下沉颗粒，持续期间低亮。' },
  ManaShield_Hit: { status: 'planned', for: ['220003'], note: '通用法力盾受击：受击方向一片蓝紫星光六角纹一闪即逝；与水之壁障（水膜）、火焰护体（火盾）区分。' },
  FrostMist: { status: 'planned', for: ['220402', '220408'], note: '贴地冷雾：极低、慢流动、硬边薄冰贴花配合。' },
  WaterRipple: { status: 'planned', for: ['220403', '220406'], note: '水波：受击水纹（挂在受术者身上）/ 地面治疗波（柔和扩散环）。' },
  Burn_Status: { status: 'planned', for: ['220206', '220290'], note: '身上灼烧：Chest/四肢挂点的小火舌 + Embers_Low，低亮。' },
  Stealth_Visible: { status: 'planned', for: ['220303', '220306'], note: '被合法看见的隐身角色：共用半透明状态（沿用现有可见性规则，非新设计）。' },
  Shield_Absorb_Break: { status: 'planned', for: ['220207', '220403'], note: '吸收盾：吸收一闪 / 真正破盾碎裂 / 自然到期淡出 三种结束反馈。' },
};
export const shared = { shaderLibrary: { VFXNoise: sh('VFXNoise.glsl'), VFXParticleVertex: sh('VFXParticleVertex.glsl') }, tiers, textures, materials, emitterPresets, assetPlan };
