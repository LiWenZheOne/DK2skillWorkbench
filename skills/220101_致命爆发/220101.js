// skills/220101_致命爆发/220101.js — 致命爆发（轮 · normal · vfxStatus = draft）
// 由 skills/220101_致命爆发/src/build.mjs 生成（node 运行）；也可以在预览器里调好后 "Export effect file" 覆盖保存。
// 只做技能本体与命中（模型 / 动作未同步）。draft 4b：乱流风锥钻（概念 img/concept/v5）。时间、颜色、数量均为美术提案；机制只按 brief：1 × 2 m 窄直线，打沿线敌人。
VFX.register(
{
  "format": "vfx-def/1.0",
  "id": "220101",
  "name": "致命爆发 Lethal Burst",
  "skill": "220101",
  "tier": "normal",
  "vfxStatus": "draft",
  "description": "轮·主攻（normal，提案）。只做技能本体和命中，不含角色模型 / 动作。draft 4 = 概念 v5「乱流风锥钻」：0.07 s 刃口前一小股气流内收 → 一个几乎透明的气压锥（口宽约 0.9 m、尖细）0.06 s 从武器冲到 1 × 2 m 直线末端，锥内 2 股光滑连续的主螺旋 + 1 股淡线绕轴旋转、越近锥尖半径越小螺距越密（钻头），四周细风丝 / 小涡旋，淡黄尘成团贴锥口和边缘，锥下贴地扫起一层薄尘，锥尖撕碎 → 满长度转 0.08 s，再 0.12 s 松开成零碎风丝、0.1 s 淡完 → 穿透：每个被钻穿的目标一圈裹身小旋风 + 向后甩出的碎风片；第一个（主目标）再加不规则淡尘团和身后卷起的风丝涡旋。全部 Alpha / 预乘混合，无叠加发光、无泛光、无灯光、无震屏、无贴花。时间与表现均为美术提案；机制只按 brief：战轮击出长 2 m、宽 1 m 的窄直线冲击，打沿线敌人。",
  "unityMapping": {
    "target": "Unity URP 2022.3, Shuriken ParticleSystem + hand-written HLSL; ET skill timeline events",
    "units": "meters, seconds, degrees; colours sRGB hex. Y-up right-handed (three.js) -> Unity: negate Z.",
    "events": "timeline.eventTimes = ET 技能事件（相对 Cast 的秒数，提案）：Cast（开始蓄势）/ Launch（出钻，动作出手帧）/ Impact（锥尖到达主目标 = 伤害结算帧；命中表现只在结算命中时播放）。",
    "attachPoints": "Weapon_R = 主手武器尖端挂点（战轮刃口；预览里没有角色，放在胸口高度 [0.45, 1.1, 0]，让锥轴水平）；TargetChest = 目标 Chest 挂点；LineEnd = 沿施法者正前方、直线末端（身前 0.35 + 2 m）的空节点，锥尖停在这里；SweepGround = 武器与 LineEnd 中点正下方的地面点（贴地薄尘）；ImpactPoint = 直线中心（冲击半径按直线量，t23u）；Area0 = 逻辑直线中心（只用于预览）。",
    "drill": "Drill_WindCone：1 颗粒子挂 LineEnd，Stretched Billboard（lengthScale × startSize = 直线长 1.9 m，宽 1.0 m），速度极小但方向 = 施法者正前方，所以面片从 LineEnd 向后铺到武器；专属 shader M_220101_WindDrill 用 AgePercent 分段画成形 / 旋转 / 松开 / 淡出（_Form/_HoldEnd/_UnwindEnd 是生命比例，由技能参数算出）。Unity 可以照搬，或换成沿轴线缩放的圆锥 Mesh + 同一个 shader（uv.y 沿轴）；想要真折射可以在 URP 里加 _CameraOpaqueTexture 扰动（预览器不支持，见 README 待确认）。Drill_HelixWisps：HelixPath = 沿 Weapon_R→LineEnd 轴的 3 股螺旋，Unity 里用脚本或 Velocity over Lifetime Orbital(Z) + 沿轴线速度近似。",
    "pierceHits": "穿透：服务器命中列表按距离排序。第 1 个 = 主目标（Hit_Whirl / Hit_WindShreds / Hit_DustPuff / Hit_PrimaryCurls 挂 Chest）；第 2 个起只生成 Hit_Whirl + Hit_WindShreds（挂各自 Chest），延迟 = (距离 − 主目标距离) ÷ 锥尖速度（1.9 m / thrustDuration）。预览里的 PassHit 阶梯节点只是在一个发射器里模拟多个目标，Unity 不需要。Hit_Whirl = Horizontal Billboard（平躺在胸口高度，和身体相交）。",
    "materials": "M_220101_WindDrill / M_220101_WindStreak / M_220101_WindCurl / M_220101_Whirl / M_220101_GroundSweep 是本技能专属的程序化 shader（预乘 Alpha：Blend One OneMinusSrcAlpha），GLSL 在 materials[].glsl，按注释翻译成 URP HLSL；尘团用共用 SM_Smoke（Alpha Blend）。vAge/vSeed = Custom Vertex Streams AgePercent / StableRandom.x。",
    "hitOnly": "skillParams.hitOnly / lineTargets 只是预览开关，Unity 不需要。",
    "curves": "Curve keys linear. Gradient keys = GradientColorKey/AlphaKey."
  },
  "seed": 2201,
  "timeline": {
    "castTime": 0,
    "travelTime": 0,
    "impactLinger": 0.4,
    "loopPause": 0.7,
    "events": [
      "Cast",
      "Launch",
      "Impact"
    ],
    "eventTimes": {
      "Cast": 0,
      "Launch": 0.07,
      "Impact": 0.128
    },
    "phases": [
      {
        "name": "1 蓄势 Cast（刃口前气流内收）",
        "at": 0
      },
      {
        "name": "2 出钻 Launch（风锥 0.06 s 成形，锥尖经过主目标 = Impact）",
        "event": "Launch"
      },
      {
        "name": "3 峰值：满长度旋转 + 命中（小旋风·碎风片·淡尘团）",
        "at": 0.13
      },
      {
        "name": "4 松开 → 零碎风丝，尘落",
        "at": 0.21000000000000002
      },
      {
        "name": "(散完 / 循环间隔)",
        "at": 0.43
      }
    ]
  },
  "hierarchy": {
    "Caster": {
      "position": [
        0,
        0,
        0
      ]
    },
    "Weapon_R": {
      "parent": "Caster",
      "localPosition": [
        0.45,
        1.1,
        0
      ]
    },
    "LineEnd": {
      "position": [
        2.35,
        1.1,
        0
      ]
    },
    "SweepGround": {
      "position": [
        1.4,
        0.03,
        0
      ]
    },
    "PassHit": {
      "parent": "TargetChest",
      "localPosition": [
        0,
        0,
        0
      ],
      "anim": [
        {
          "event": "Impact",
          "note": "沿线命中点：每过一个目标跳一格（阶梯帧），第 0 格 = 主目标",
          "keys": [
            {
              "t": 0,
              "v": [
                0,
                0,
                0
              ]
            },
            {
              "t": 0.0166,
              "v": [
                0,
                0,
                0
              ]
            },
            {
              "t": 0.0171,
              "v": [
                0.55,
                0,
                0
              ]
            },
            {
              "t": 0.0508,
              "v": [
                0.55,
                0,
                0
              ]
            },
            {
              "t": 0.0513,
              "v": [
                1.1,
                0,
                0
              ]
            },
            {
              "t": 1.085,
              "v": [
                1.1,
                0,
                0
              ]
            }
          ]
        }
      ]
    },
    "Target": {
      "position": [
        2.3,
        0,
        0
      ]
    },
    "TargetChest": {
      "parent": "Target",
      "localPosition": [
        0,
        1.1,
        0
      ]
    },
    "ImpactPoint": {
      "position": [
        1.35,
        1.1,
        0
      ]
    },
    "Area0": {
      "position": [
        1.35,
        0.02,
        0
      ]
    },
    "ImpactGround": {
      "position": [
        2.3,
        0.02,
        0
      ]
    }
  },
  "skillParams": {
    "windup": 0.07,
    "thrustDuration": 0.06,
    "holdDuration": 0.08,
    "unwindDuration": 0.12,
    "spinRate": 6,
    "windAlpha": 1,
    "dustAmount": 1,
    "lineTargets": 1,
    "showOutOfBounds": 0,
    "hitOnly": 0
  },
  "skillParamsMeta": {
    "windup": {
      "label": "蓄势时长（气流内收 → 出钻）",
      "unit": "s",
      "min": 0.04,
      "max": 0.2,
      "step": 0.01
    },
    "thrustDuration": {
      "label": "风锥成形时间（锥尖走完直线）",
      "unit": "s",
      "min": 0.04,
      "max": 0.12,
      "step": 0.01
    },
    "holdDuration": {
      "label": "满长度旋转（保持）",
      "unit": "s",
      "min": 0.04,
      "max": 0.2,
      "step": 0.01
    },
    "unwindDuration": {
      "label": "松开 → 零碎风丝",
      "unit": "s",
      "min": 0.06,
      "max": 0.3,
      "step": 0.01
    },
    "spinRate": {
      "label": "螺旋旋转速度",
      "unit": "圈/s",
      "min": 2,
      "max": 9,
      "step": 0.5,
      "note": "预览 60 Hz：> 9 圈/s 三股风线会出现频闪倒转"
    },
    "windAlpha": {
      "label": "风线浓度（α 倍数）",
      "min": 0.4,
      "max": 1.6,
      "step": 0.05
    },
    "dustAmount": {
      "label": "黄尘浓度（α 倍数）",
      "min": 0,
      "max": 2,
      "step": 0.05
    },
    "lineTargets": {
      "label": "直线内目标数（预览排布，1–3）",
      "min": 1,
      "max": 3,
      "step": 1,
      "note": "按 brief 打沿线所有敌人；第一个 = 主目标"
    },
    "showOutOfBounds": {
      "label": "显示界外假人（1 = 显示，直线外 2.9 m / 侧后 1.6 m）",
      "min": 0,
      "max": 1,
      "step": 1,
      "note": "默认隐藏，免得挡住侧视镜头"
    },
    "hitOnly": {
      "label": "只看命中（1 = 只播命中段，预览用）",
      "min": 0,
      "max": 1,
      "step": 1
    }
  },
  "paramBindings": [
    {
      "path": "timeline.eventTimes.Launch",
      "expr": "hitOnly >= 0.5 ? 0.02 : windup"
    },
    {
      "path": "timeline.eventTimes.Impact",
      "expr": "((hitOnly >= 0.5 ? 0.02 : windup) + thrustDuration * (((lineTargets >= 3 ? 1.0 : (lineTargets >= 2 ? 1.55 : 2.3))) - 0.45) / 1.9000)"
    },
    {
      "path": "timeline.phases[2].at",
      "expr": "hitOnly >= 0.5 ? 0.02 : windup + thrustDuration"
    },
    {
      "path": "timeline.phases[3].at",
      "expr": "hitOnly >= 0.5 ? 0.02 : windup + thrustDuration + holdDuration"
    },
    {
      "path": "timeline.phases[4].at",
      "expr": "hitOnly >= 0.5 ? 0.02 : windup + thrustDuration + holdDuration + unwindDuration + 0.1"
    },
    {
      "path": "emitters[Cast_AirGather].enabled",
      "expr": "hitOnly < 0.5"
    },
    {
      "path": "emitters[Drill_WindCone].enabled",
      "expr": "hitOnly < 0.5"
    },
    {
      "path": "emitters[Drill_HelixWisps].enabled",
      "expr": "hitOnly < 0.5"
    },
    {
      "path": "emitters[Drill_PeelCurls].enabled",
      "expr": "hitOnly < 0.5"
    },
    {
      "path": "emitters[Drill_EdgeDust].enabled",
      "expr": "hitOnly < 0.5"
    },
    {
      "path": "emitters[Ground_DustSweep].enabled",
      "expr": "hitOnly < 0.5"
    },
    {
      "path": "emitters[Cast_AirGather].main.startLifetime.0",
      "expr": "windup"
    },
    {
      "path": "emitters[Cast_AirGather].main.startLifetime.1",
      "expr": "windup"
    },
    {
      "path": "emitters[Drill_WindCone].main.startLifetime.0",
      "expr": "thrustDuration + holdDuration + unwindDuration + 0.1"
    },
    {
      "path": "emitters[Drill_WindCone].main.startLifetime.1",
      "expr": "thrustDuration + holdDuration + unwindDuration + 0.1"
    },
    {
      "path": "emitters[Drill_WindCone].materialOverrides._Form",
      "expr": "thrustDuration / (thrustDuration + holdDuration + unwindDuration + 0.1)"
    },
    {
      "path": "emitters[Drill_WindCone].materialOverrides._HoldEnd",
      "expr": "(thrustDuration + holdDuration) / (thrustDuration + holdDuration + unwindDuration + 0.1)"
    },
    {
      "path": "emitters[Drill_WindCone].materialOverrides._UnwindEnd",
      "expr": "(thrustDuration + holdDuration + unwindDuration) / (thrustDuration + holdDuration + unwindDuration + 0.1)"
    },
    {
      "path": "emitters[Drill_WindCone].materialOverrides._Life",
      "expr": "thrustDuration + holdDuration + unwindDuration + 0.1"
    },
    {
      "path": "emitters[Drill_WindCone].materialOverrides._Spin",
      "expr": "spinRate"
    },
    {
      "path": "emitters[Drill_WindCone].materialOverrides._Intensity",
      "expr": "windAlpha"
    },
    {
      "path": "emitters[Drill_WindCone].materialOverrides._Dust",
      "expr": "dustAmount"
    },
    {
      "path": "emitters[Drill_HelixWisps].main.duration",
      "expr": "thrustDuration + holdDuration"
    },
    {
      "path": "emitters[Drill_HelixWisps].helixPath.spinRate",
      "expr": "spinRate"
    },
    {
      "path": "emitters[Drill_PeelCurls].main.duration",
      "expr": "thrustDuration + holdDuration"
    },
    {
      "path": "emitters[Ground_DustSweep].materialOverrides._Form",
      "expr": "thrustDuration * 1.3 / 0.4"
    },
    {
      "path": "emitters[Ground_DustSweep].main.startColor.alpha",
      "expr": "0.2 * dustAmount"
    },
    {
      "path": "emitters[Drill_EdgeDust].main.startColor.alpha",
      "expr": "0.13 * dustAmount"
    },
    {
      "path": "emitters[Hit_DustPuff].main.startColor.alpha",
      "expr": "0.13 * dustAmount"
    },
    {
      "path": "emitters[Hit_Whirl].emission.bursts.0.cycles",
      "expr": "lineTargets"
    },
    {
      "path": "emitters[Hit_Whirl].emission.bursts.0.interval",
      "expr": "Math.max(thrustDuration * 0.55 / 1.9000, 0.0342)"
    },
    {
      "path": "emitters[Hit_WindShreds].emission.bursts.0.cycles",
      "expr": "lineTargets"
    },
    {
      "path": "emitters[Hit_WindShreds].emission.bursts.0.interval",
      "expr": "Math.max(thrustDuration * 0.55 / 1.9000, 0.0342)"
    },
    {
      "path": "hierarchy.Target.position.0",
      "expr": "(lineTargets >= 3 ? 1.0 : (lineTargets >= 2 ? 1.55 : 2.3))"
    },
    {
      "path": "hierarchy.ImpactGround.position.0",
      "expr": "(lineTargets >= 3 ? 1.0 : (lineTargets >= 2 ? 1.55 : 2.3))"
    },
    {
      "path": "hierarchy.PassHit.anim.0.keys.1.t",
      "expr": "Math.max(thrustDuration * 0.55 / 1.9000, 0.0342) * 0.4995"
    },
    {
      "path": "hierarchy.PassHit.anim.0.keys.2.t",
      "expr": "Math.max(thrustDuration * 0.55 / 1.9000, 0.0342) * 0.5000"
    },
    {
      "path": "hierarchy.PassHit.anim.0.keys.3.t",
      "expr": "Math.max(thrustDuration * 0.55 / 1.9000, 0.0342) * 1.4995"
    },
    {
      "path": "hierarchy.PassHit.anim.0.keys.4.t",
      "expr": "Math.max(thrustDuration * 0.55 / 1.9000, 0.0342) * 1.5000"
    },
    {
      "path": "hierarchy.PassHit.anim.0.keys.5.t",
      "expr": "Math.max(thrustDuration * 0.55 / 1.9000, 0.0342) * 3.4995"
    },
    {
      "path": "actors.0.position.0",
      "expr": "(lineTargets >= 3 ? 1.0 : (lineTargets >= 2 ? 1.55 : 2.3))"
    },
    {
      "path": "labels[1].text",
      "expr": "'主目标 @ ' + ((lineTargets >= 3 ? 1.0 : (lineTargets >= 2 ? 1.55 : 2.3))).toFixed(2) + ' m（第一个被钻穿：完整命中）'"
    },
    {
      "path": "actors.1.position.0",
      "expr": "lineTargets >= 3 ? 1.55 : 2.1"
    },
    {
      "path": "actors.1.position.1",
      "expr": "lineTargets >= 2 ? 0 : -20"
    },
    {
      "path": "labels[4].position.0",
      "expr": "lineTargets >= 3 ? 1.55 : 2.1"
    },
    {
      "path": "labels[4].text",
      "expr": "'沿线目标 @ ' + (lineTargets >= 3 ? '1.55' : '2.10') + ' m（小旋风 + 碎风片，较轻）'"
    },
    {
      "path": "labels[4].position.1",
      "expr": "lineTargets >= 2 ? 2.6 : -20"
    },
    {
      "path": "actors.2.position.1",
      "expr": "lineTargets >= 3 ? 0 : -20"
    },
    {
      "path": "actors.3.position.1",
      "expr": "showOutOfBounds >= 0.5 ? 0 : -20"
    },
    {
      "path": "labels[3].position.1",
      "expr": "showOutOfBounds >= 0.5 ? 2.0 : -20"
    },
    {
      "path": "labels[5].position.1",
      "expr": "lineTargets >= 3 ? 3.0 : -20"
    }
  ],
  "previewOptions": {
    "fireParticleSource": "Flipbook",
    "showCharacters": false,
    "timeScale": 1
  },
  "postProcess": {
    "bloom": {
      "threshold": 0.9,
      "intensity": 0.6,
      "scatter": 0.6
    },
    "exposure": 1,
    "vignette": 0.35
  },
  "cameraShake": {
    "enabled": false,
    "event": "Impact",
    "startDelay": 0,
    "amplitude": 0,
    "frequency": 20,
    "duration": 0.2
  },
  "lights": [],
  "textures": {},
  "materials": {
    "M_220101_WindDrill": {
      "shader": "VFX/220101_WindDrill",
      "blend": {
        "mode": "Premultiplied",
        "src": "One",
        "dst": "OneMinusSrcAlpha"
      },
      "zWrite": false,
      "cull": "Off",
      "renderQueue": "Transparent",
      "properties": {
        "_Intensity": 1,
        "_Form": 0.16666666666666666,
        "_HoldEnd": 0.38888888888888895,
        "_UnwindEnd": 0.7222222222222223,
        "_Life": 0.36,
        "_Spin": 6,
        "_Turns": 1.45,
        "_Mouth": 0.94,
        "_Dust": 1,
        "_WindColor": "#cfc8b6",
        "_DustColor": "#a8895a"
      },
      "glsl": {
        "vertex": [
          "// Shared particle vertex stage (see shaderLibrary.VFXParticleVertex).",
          "#include \"VFXParticleVertex\""
        ],
        "fragment": [
          "// ===== VFX/220101_WindDrill : FRAGMENT -> URP particle shader, Blend One OneMinusSrcAlpha (premultiplied), ZWrite Off =====",
          "// 风锥钻（概念 v5）。一张 Stretched Billboard 面片铺满整条直线：vUv.y 0 = 武器端（锥口），1 = 锥尖；vUv.x = 横截面（±0.5 m）。",
          "// 层次（全部低 α，浅灰风色 + 淡赭黄尘，没有任何加亮核心）：",
          "//   1 锥边：两条毛边断续的细线，口宽尖细（半径 _Mouth → 0）；2 汇聚风线：6 条贴着锥面向锥尖收拢的细线，断续、向前流动；",
          "//   3 螺旋钻：3 股绕轴风线 x = r·cos(θ)，θ = 2π·_Turns·(−ln(1 − 0.94 s)) − 2π·_Spin·t + k·120° → 越近锥尖圈越密（钻头）；",
          "//     每股粗细随噪声变化、带断口（gap）、毛边分叉（fray）、轻微抖动；第 3 股更淡；朝镜头一侧（sin θ > 0）更实；",
          "//   4 细风丝 / 小涡旋：噪声场的等值线，只在锥内和锥边附近、稀疏；5 黄尘：边缘和锥口成团成缕的淡尘 + 零星砂粒；",
          "//   6 锥尖撕碎：前沿被噪声打碎、拖出几根碎丝。",
          "// 生命分段（vAge = AgePercent）：0 → _Form 锥尖从武器冲到直线末端；→ _HoldEnd 满长度旋转；→ _UnwindEnd 螺旋松开、断口变多、锥变粗；→ 1 风丝淡出，尘最后散。",
          "#include \"VFXNoise\"",
          "uniform float _Intensity; uniform float _Form; uniform float _HoldEnd; uniform float _UnwindEnd; uniform float _Life;",
          "uniform float _Spin; uniform float _Turns; uniform float _Mouth; uniform float _Dust;",
          "uniform vec3 _WindColor; uniform vec3 _DustColor;",
          "varying vec2 vUv; varying vec4 vColor; varying float vAge; varying float vSeed;",
          "float ln1(float d, float w) { return exp(-(d * d) / max(1e-6, w * w)); }",
          "void main() {",
          "    float u = vUv.y;",
          "    float x = (vUv.x - 0.5) * 2.0;",
          "    float t = vAge * _Life;",
          "    float front = clamp(vAge / _Form, 0.0, 1.0);",
          "    float un = clamp((vAge - _HoldEnd) / max(1e-4, _UnwindEnd - _HoldEnd), 0.0, 1.0);",
          "    float fade = clamp((vAge - _UnwindEnd) / max(1e-4, 1.0 - _UnwindEnd), 0.0, 1.0);",
          "    float sd = vSeed * 13.0;",
          "    // 锥尖撕碎：前沿锯齿",
          "    float tn = vfx_noise3(vec3(x * 7.0, t * 25.0, sd));",
          "    float fr = front * (1.0 + (tn - 0.5) * 0.06);",
          "    if (u > fr + 0.035) discard;",
          "    float s = clamp(u / max(fr, 1e-3), 0.0, 1.0);",
          "    float R = _Mouth * pow(1.0 - s, 1.0) * (0.6 + 0.4 * sqrt(front)) * (1.0 + un * 0.3);",
          "    float wob = (vfx_noise3(vec3(u * 1.5, t * 3.0, sd + 2.0)) - 0.5) * 0.03 * (1.0 - s);   // 轴线只做很慢的轻微摆动",
          "    float xx = x - wob;",
          "    float ax = abs(xx);",
          "    float side = xx >= 0.0 ? 1.0 : -1.0;",
          "    // 1 锥边（毛边、断续、很淡）",
          "    float en = vfx_fbm(vec3(u * 6.0 - t * 6.0, side * 3.0, sd));",
          "    float edge = ln1(ax - R - (en - 0.5) * 0.07, 0.012 + 0.02 * en) * smoothstep(0.38, 0.62, en) * 0.55;",
          "    float haze = (1.0 - smoothstep(R * 0.7, R * 1.05, ax)) * (0.35 + 0.65 * vfx_fbm(vec3(u * 3.0 - t * 4.0, xx * 2.0, sd + 11.0))) * 0.06;   // 锥内极淡的气压雾，让锥形“软”地读出来",
          "    edge += ln1(ax - R * 1.08 - (en - 0.5) * 0.1, 0.008) * smoothstep(0.55, 0.75, en) * 0.25;   // 第二层更淡的外边",
          "    edge *= 1.0 - 0.6 * smoothstep(0.6, 1.0, s);   // 锥尖处边线汇到一起会显亮，压一下",
          "    // 2 汇聚风线",
          "    float streaks = 0.0;",
          "    for (int i = 0; i < 6; i++) {",
          "        float fi = float(i);",
          "        float sf = -0.86 + fi * 0.345 + (vfx_noise3(vec3(fi * 3.1, u * 2.0, sd)) - 0.5) * 0.18;",
          "        float n = vfx_noise3(vec3(u * 5.0 - t * 16.0, fi * 7.3, sd + 3.0));",
          "        streaks += ln1(xx - R * sf, 0.006 + 0.007 * n) * smoothstep(0.5, 0.8, n) * (0.08 + 0.06 * fract(fi * 0.618));",
          "    }",
          "    // 3 螺旋钻：2 股主线（相差 180°，光滑连续）+ 1 股淡线（90°）。半径和螺距平滑地向锥尖收；",
          "    //   主线不做逐段抖动，只有：锥口 / 锥尖两头毛边分叉、少数几处断口（低频噪声，每股约 1–2 处）。",
          "    float hel = 0.0;",
          "    float ph = 6.2831853 * _Spin * t;",
          "    float tw = _Turns * (0.8 * s - log(1.0 - 0.94 * s));",
          "    float rh = R * 0.84;",
          "    for (int k = 0; k < 3; k++) {",
          "        float fk = float(k);",
          "        float off = k == 0 ? 0.0 : (k == 1 ? 3.14159265 : 1.5707963);",
          "        float th = 6.2831853 * tw - ph + off - un * 2.5 * s;",
          "        float cx = rh * cos(th);",
          "        float face = 0.3 + 0.7 * smoothstep(-0.5, 0.5, sin(th));               // 朝镜头半圈实、背面淡",
          "        float w = (0.012 + 0.016 * (1.0 - s)) * (0.55 + 0.45 * abs(sin(th)));   // 平滑变细：锥口粗、锥尖细",
          "        float body = ln1(xx - cx, w) + ln1(xx - cx, w * 2.6) * 0.22;           // 实芯 + 柔边",
          "        float gn = vfx_noise3(vec3(s * 2.2 + fk * 7.0, sd + fk, t * 1.5));",
          "        float gap = smoothstep(0.16 + 0.45 * un, 0.26 + 0.45 * un, gn);       // 少数断口，松开时变多",
          "        float ends = smoothstep(0.0, 0.12, s) * (1.0 - smoothstep(0.86, 1.0, s));",
          "        float split = ln1(xx - cx - w * 2.2 * side, w * 0.45) * (1.0 - ends) * smoothstep(0.5, 0.7, vfx_noise3(vec3(s * 10.0, fk * 3.0, sd)));   // 两头毛边",
          "        float wgt = k == 2 ? 0.28 : 1.0;",
          "        hel += (body * mix(0.5, 1.0, ends) + split * 0.5) * gap * face * wgt;",
          "    }",
          "    float tipZone = smoothstep(0.85, 1.0, s);",
          "    hel *= mix(1.0, 0.4 + 0.6 * smoothstep(0.3, 0.6, tn), tipZone);",
          "    // 4 细风丝 / 小涡旋（噪声等值线，稀疏）",
          "    float fn = vfx_fbm(vec3(u * 4.0 - t * 8.0, xx * 2.2, sd * 0.7 + t * 2.0));",
          "    float fil = 1.0 - smoothstep(0.0, 0.03, abs(fract(fn * 4.0) - 0.5));",
          "    float near = 1.0 - smoothstep(R * 0.85, R * 1.5 + 0.06, ax);",
          "    fil *= near * smoothstep(0.36, 0.62, vfx_noise3(vec3(u * 3.0, xx * 3.0, sd + 5.0 + t * 3.0))) * 0.14;",
          "    // 6 锥尖碎丝：超过前沿的几根短丝",
          "    float over = clamp((u - fr) / 0.035, 0.0, 1.0);",
          "    float tear = ln1(xx - (tn - 0.5) * 0.12, 0.008) * (1.0 - over) * step(fr, u) * 0.5 + ln1(xx + 0.05 - (tn - 0.5) * 0.2, 0.006) * (1.0 - over) * step(fr, u) * 0.3;",
          "    // 5 黄尘：锥口和边缘成团成缕，零星砂粒",
          "    float dn = vfx_fbm(vec3(u * 8.0 - t * 5.0, xx * 6.0, sd + 9.0));",
          "    float streak = vfx_noise3(vec3(u * 2.5 - t * 4.0, xx * 16.0, sd + 4.0));",
          "    float band = ln1(ax - R * 0.95, 0.07 + 0.1 * (1.0 - s));",
          "    float mouthM = mix(0.35, 1.0, pow(1.0 - s, 1.5));",
          "    float dust = band * smoothstep(0.46, 0.78, dn) * mix(0.5, 1.0, streak) * mouthM * 0.45;",
          "    vec2 gc = vec2(u * 95.0, xx * 30.0);",
          "    vec2 gi = floor(gc); vec2 gf = fract(gc) - 0.5;",
          "    float gh = vfx_hash31(vec3(gi, sd));",
          "    float grit = step(0.975, gh) * (1.0 - smoothstep(0.12, 0.3, length(gf))) * (band + 0.3 * near) * 0.45;",
          "    // 合成：风 = 浅灰，尘 = 淡赭黄。α 都很低，结果只比背景亮一点",
          "    float form = smoothstep(0.0, 0.2, vAge / _Form) * smoothstep(0.0, 0.05 + 0.08 * en, u);   // 锥口不留硬边",
          "    float windA = clamp((edge + haze + streaks + hel * 0.75 + fil + tear * 0.5) * form * (1.0 - fade) * (1.0 - 0.35 * un), 0.0, 1.0) * 0.62 * _Intensity * vColor.a;",
          "    float dustA = clamp((dust + grit) * form * (1.0 - 0.75 * fade), 0.0, 1.0) * _Dust * vColor.a;",
          "    float a = windA + dustA * (1.0 - windA);",
          "    vec3 col = _WindColor * windA + _DustColor * dustA * (1.0 - windA);",
          "    gl_FragColor = vec4(col, a);",
          "}"
        ]
      },
      "unity": "预乘 Alpha（Blend One OneMinusSrcAlpha）：同一张面片画风线（浅灰）和黄尘（赭黄），都不加亮，只是半透明盖在背景上。"
    },
    "M_220101_WindStreak": {
      "shader": "VFX/220101_WindStreak",
      "blend": {
        "mode": "Premultiplied",
        "src": "One",
        "dst": "OneMinusSrcAlpha"
      },
      "zWrite": false,
      "cull": "Off",
      "renderQueue": "Transparent",
      "properties": {
        "_Intensity": 1,
        "_Bend": 0.4
      },
      "glsl": {
        "vertex": [
          "// Shared particle vertex stage (see shaderLibrary.VFXParticleVertex).",
          "#include \"VFXParticleVertex\""
        ],
        "fragment": [
          "// ===== VFX/220101_WindStreak : FRAGMENT -> URP particle shader, Blend One OneMinusSrcAlpha (premultiplied), ZWrite Off =====",
          "// 一根细风丝（Stretched Billboard）：两头尖、中间略粗，带噪声断口和一点弯；vSeed 让每根形状不同。颜色 = 粒子颜色（风灰或尘黄），α 很低。",
          "#include \"VFXNoise\"",
          "uniform float _Intensity; uniform float _Bend;",
          "varying vec2 vUv; varying vec4 vColor; varying float vSeed; varying float vAge;",
          "void main() {",
          "    float v = vUv.y;",
          "    float x = (vUv.x - 0.5) * 2.0;",
          "    float c = sin(v * 3.14159) * _Bend * (vSeed - 0.5) * 2.0;",
          "    float w = 0.12 + 0.28 * sin(v * 3.14159);",
          "    float n = vfx_noise3(vec3(v * 6.0, vSeed * 17.0, vAge * 3.0));",
          "    float l = exp(-pow((x - c) / w, 2.0)) * smoothstep(0.0, 0.25, v) * smoothstep(1.0, 0.6, v) * smoothstep(0.25, 0.5, n);",
          "    float l2 = exp(-pow((x - c - 0.45) / (w * 0.4), 2.0)) * smoothstep(0.6, 0.85, n) * 0.5;   // 毛边分叉",
          "    float a = clamp((l + l2) * vColor.a * _Intensity, 0.0, 1.0);",
          "    gl_FragColor = vec4(vColor.rgb * a, a);",
          "}"
        ]
      }
    },
    "M_220101_WindCurl": {
      "shader": "VFX/220101_WindCurl",
      "blend": {
        "mode": "Premultiplied",
        "src": "One",
        "dst": "OneMinusSrcAlpha"
      },
      "zWrite": false,
      "cull": "Off",
      "renderQueue": "Transparent",
      "properties": {
        "_Intensity": 1
      },
      "glsl": {
        "vertex": [
          "// Shared particle vertex stage (see shaderLibrary.VFXParticleVertex).",
          "#include \"VFXParticleVertex\""
        ],
        "fragment": [
          "// ===== VFX/220101_WindCurl : FRAGMENT -> URP particle shader, Blend One OneMinusSrcAlpha (premultiplied), ZWrite Off =====",
          "// 小涡旋 / 卷起的风丝（Billboard）：一段向内卷的螺线，生命前 40% 画出来、后 60% 从尾巴开始擦掉；粗细不均、带断口。",
          "#include \"VFXNoise\"",
          "uniform float _Intensity;",
          "varying vec2 vUv; varying vec4 vColor; varying float vSeed; varying float vAge;",
          "void main() {",
          "    vec2 p = (vUv - 0.5) * 2.0;",
          "    float r = length(p);",
          "    float ang = atan(p.y, p.x) / 6.2831853 + 0.5;            // 0..1",
          "    float a = 0.0;",
          "    for (int k = 0; k < 2; k++) {                              // 螺线两圈：r = 0.25 + 0.55 · (ang + k) / 2",
          "        float g = (ang + float(k)) / 2.0;",
          "        float rs = 0.22 + 0.62 * g;",
          "        float drawn = step(g, smoothstep(0.0, 0.4, vAge)) * step(smoothstep(0.4, 1.0, vAge) * 0.9, g);",
          "        float n = vfx_noise3(vec3(g * 9.0, vSeed * 11.0, 0.0));",
          "        float w = 0.03 + 0.05 * n * g;",
          "        a += exp(-pow((r - rs) / w, 2.0)) * drawn * smoothstep(0.25, 0.45, n);",
          "    }",
          "    a = clamp(a * vColor.a * _Intensity, 0.0, 1.0) * (1.0 - smoothstep(0.92, 1.0, r));",
          "    gl_FragColor = vec4(vColor.rgb * a, a);",
          "}"
        ]
      }
    },
    "M_220101_Whirl": {
      "shader": "VFX/220101_Whirl",
      "blend": {
        "mode": "Premultiplied",
        "src": "One",
        "dst": "OneMinusSrcAlpha"
      },
      "zWrite": false,
      "cull": "Off",
      "renderQueue": "Transparent",
      "properties": {
        "_Intensity": 1,
        "_DustColor": "#a8895a"
      },
      "glsl": {
        "vertex": [
          "// Shared particle vertex stage (see shaderLibrary.VFXParticleVertex).",
          "#include \"VFXParticleVertex\""
        ],
        "fragment": [
          "// ===== VFX/220101_Whirl : FRAGMENT -> URP particle shader (Horizontal Billboard，平躺在目标胸口高度), Blend One OneMinusSrcAlpha, ZWrite Off =====",
          "// 裹住目标的小旋风：3 段断开的螺旋弧（半径 0.5 → 0.9，粗细不均），一部分弧沾一点淡黄尘。平面和目标身体相交 → 前半圈在身前、后半圈被身体挡住。",
          "// 旋转靠 rotationOverLifetime（iRot），扩张靠 sizeOverLifetime，淡出靠 colorOverLifetime。",
          "#include \"VFXNoise\"",
          "uniform float _Intensity; uniform vec3 _DustColor;",
          "varying vec2 vUv; varying vec4 vColor; varying float vSeed; varying float vAge;",
          "void main() {",
          "    vec2 p = (vUv - 0.5) * 2.0;",
          "    float r = length(p);",
          "    float ang = atan(p.y, p.x) / 6.2831853 + 0.5;",
          "    float wind = 0.0, dust = 0.0;",
          "    for (int k = 0; k < 3; k++) {",
          "        float fk = float(k);",
          "        float g = fract(ang + fk * 0.37 + vSeed);",
          "        float rs = 0.5 + fk * 0.16 + g * 0.1 + vAge * 0.06;",
          "        float n = vfx_noise3(vec3(g * 7.0 + fk * 5.0, vSeed * 9.0, vAge * 2.0));",
          "        float w = 0.012 + 0.035 * n;",
          "        float arc = smoothstep(0.15, 0.3, g) * smoothstep(0.92, 0.65, g) * smoothstep(0.36, 0.56, n);",
          "        float l = exp(-pow((r - rs) / w, 2.0)) * arc;",
          "        wind += l * (k == 2 ? 0.5 : 1.0);",
          "        dust += exp(-pow((r - rs - 0.04) / (w * 3.0), 2.0)) * arc * smoothstep(0.6, 0.85, vfx_noise3(vec3(g * 15.0, fk, vSeed * 3.0))) * 0.35;",
          "    }",
          "    float wa = clamp(wind * vColor.a * _Intensity, 0.0, 1.0);",
          "    float da = clamp(dust * vColor.a, 0.0, 1.0) * (1.0 - wa);",
          "    gl_FragColor = vec4(vColor.rgb * wa + _DustColor * da, wa + da);",
          "}"
        ]
      },
      "unity": "Horizontal Billboard，平躺在胸口高度；ZTest 正常，让前半圈在身前、后半圈被身体挡住（“裹住”）。"
    },
    "M_220101_GroundSweep": {
      "shader": "VFX/220101_GroundSweep",
      "blend": {
        "mode": "Premultiplied",
        "src": "One",
        "dst": "OneMinusSrcAlpha"
      },
      "zWrite": false,
      "cull": "Off",
      "renderQueue": "Transparent-5",
      "properties": {
        "_Intensity": 1,
        "_Form": 0.19,
        "_Life": 0.4
      },
      "glsl": {
        "vertex": [
          "// Shared particle vertex stage (see shaderLibrary.VFXParticleVertex).",
          "#include \"VFXParticleVertex\""
        ],
        "fragment": [
          "// ===== VFX/220101_GroundSweep : FRAGMENT -> URP particle shader (Horizontal Billboard，贴地), Blend One OneMinusSrcAlpha, ZWrite Off =====",
          "// 锥下贴地扫起的一层薄尘：沿 +X 拉长的条状噪声，口宽（武器下方）尖细（直线末端），从武器端向前铺开（_Form），之后被风吹散淡出。",
          "#include \"VFXNoise\"",
          "uniform float _Intensity; uniform float _Form; uniform float _Life;",
          "varying vec2 vUv; varying vec4 vColor; varying float vSeed; varying float vAge;",
          "void main() {",
          "    float u = vUv.x;                       // 0 = 武器下方，1 = 直线末端",
          "    float z = (vUv.y - 0.5) * 2.0;",
          "    float t = vAge * _Life;",
          "    float front = clamp(vAge / _Form, 0.0, 1.0);",
          "    float hw = mix(0.75, 0.12, u) * (1.0 + vAge * 0.4);",
          "    float m = (1.0 - smoothstep(hw * 0.5, hw, abs(z))) * smoothstep(0.0, 0.08, u) * (1.0 - smoothstep(front - 0.1, front, u));",
          "    float n = vfx_fbm(vec3(u * 3.0 - t * 2.5, z * 9.0, vSeed * 7.0));",
          "    float s = vfx_noise3(vec3(u * 1.5 - t * 3.0, z * 22.0, vSeed * 3.0));",
          "    float a = m * smoothstep(0.45, 0.8, n) * mix(0.4, 1.0, s) * vColor.a * _Intensity;",
          "    gl_FragColor = vec4(vColor.rgb * a, a);",
          "}"
        ]
      }
    }
  },
  "actors": [
    {
      "kind": "enemy",
      "position": [
        2.3,
        0,
        0
      ],
      "facing": 3.141592653589793
    },
    {
      "kind": "enemy",
      "position": [
        2.1,
        0,
        0
      ],
      "facing": 3.141592653589793
    },
    {
      "kind": "enemy",
      "position": [
        2.1,
        -20,
        0
      ],
      "facing": 3.141592653589793
    },
    {
      "kind": "enemy",
      "position": [
        2.9,
        -20,
        -1.6
      ],
      "facing": 3.1
    }
  ],
  "labels": [
    {
      "text": "武器 Weapon_R（不显示角色）",
      "node": "Weapon_R",
      "offset": [
        0,
        0.35,
        0
      ],
      "cls": "me"
    },
    {
      "text": "主目标 @ 2.30 m",
      "node": "Target",
      "offset": [
        0,
        2.15,
        0
      ]
    },
    {
      "text": "1 × 2 m 直线（身前起，占位）",
      "position": [
        1.35,
        0.05,
        0.85
      ],
      "cls": "area damage"
    },
    {
      "text": "界外假人（直线外，不受击）",
      "position": [
        2.9,
        -20,
        -1.6
      ]
    },
    {
      "text": "沿线目标 @ 2.10 m（小旋风 + 碎风片，较轻）",
      "position": [
        2.1,
        2.6,
        0
      ]
    },
    {
      "text": "沿线目标 @ 2.10 m（小旋风 + 碎风片，较轻）",
      "position": [
        2.1,
        -20,
        0
      ]
    }
  ],
  "previewCamera": {
    "target": [
      1.45,
      1,
      0
    ],
    "dist": 3.2,
    "el": 24,
    "az": -20
  },
  "emitters": [
    {
      "name": "Cast_AirGather",
      "enabled": true,
      "role": "cast",
      "parent": "Weapon_R",
      "playOn": "Cast",
      "stopOn": {
        "event": "None",
        "behavior": "StopEmitting"
      },
      "main": {
        "duration": 1,
        "looping": false,
        "startDelay": 0,
        "startLifetime": [
          0.07,
          0.07
        ],
        "startSpeed": [
          0,
          0
        ],
        "startSize": [
          0.03,
          0.05
        ],
        "startRotation": [
          0,
          0
        ],
        "startColor": {
          "min": "#cfc8b6",
          "max": "#9e9888",
          "alpha": 0.55
        },
        "gravityModifier": 0,
        "simulationSpace": "World",
        "maxParticles": 8
      },
      "emission": {
        "enabled": true,
        "rateOverTime": 0,
        "rateOverDistance": 0,
        "bursts": [
          {
            "time": 0,
            "count": [
              6,
              6
            ],
            "cycles": 1,
            "interval": 0.1,
            "probability": 1
          }
        ]
      },
      "shape": {
        "enabled": true,
        "shapeType": "Sphere",
        "radius": 0.42,
        "radiusThickness": 0.15,
        "angle": 25,
        "arc": 360,
        "boxSize": [
          1,
          1,
          1
        ],
        "position": [
          0.12,
          0,
          0
        ],
        "rotation": [
          0,
          0,
          0
        ],
        "randomizeDirection": 0
      },
      "inheritVelocity": {
        "enabled": false,
        "mode": "Initial",
        "multiplier": 0
      },
      "velocityOverLifetime": {
        "enabled": true,
        "linear": [
          0,
          0,
          0
        ],
        "orbital": [
          0,
          0,
          0
        ],
        "radial": -5.5,
        "space": "World"
      },
      "limitVelocityOverLifetime": {
        "enabled": false,
        "limit": 1,
        "dampen": 0,
        "drag": 0
      },
      "colorOverLifetime": {
        "enabled": true,
        "gradient": {
          "colorKeys": [
            {
              "t": 0,
              "color": "#ffffff"
            },
            {
              "t": 1,
              "color": "#ffffff"
            }
          ],
          "alphaKeys": [
            {
              "t": 0,
              "alpha": 0
            },
            {
              "t": 0.4,
              "alpha": 1
            },
            {
              "t": 1,
              "alpha": 0.2
            }
          ]
        }
      },
      "sizeOverLifetime": {
        "enabled": true,
        "curve": {
          "multiplier": 1,
          "keys": [
            {
              "t": 0,
              "v": 1
            },
            {
              "t": 1,
              "v": 1
            }
          ]
        }
      },
      "rotationOverLifetime": {
        "enabled": false,
        "angularVelocity": [
          0,
          0
        ]
      },
      "noise": {
        "enabled": false,
        "strength": 0.5,
        "frequency": 1,
        "scrollSpeed": 0.5,
        "octaves": 2,
        "damping": true
      },
      "textureSheetAnimation": {
        "enabled": false,
        "mode": "Grid",
        "tilesX": 1,
        "tilesY": 1,
        "animation": "WholeSheet",
        "frameOverTime": {
          "multiplier": 1,
          "keys": [
            {
              "t": 0,
              "v": 0
            },
            {
              "t": 1,
              "v": 1
            }
          ]
        },
        "startFrame": [
          0,
          0
        ],
        "cycleCount": 1,
        "flipbookBlending": true
      },
      "trails": {
        "enabled": false,
        "mode": "Particles",
        "ratio": 1,
        "lifetime": 0.3,
        "minVertexDistance": 0.05,
        "widthMultiplier": 1,
        "widthOverTrail": {
          "multiplier": 1,
          "keys": [
            {
              "t": 0,
              "v": 1
            },
            {
              "t": 1,
              "v": 0
            }
          ]
        },
        "inheritParticleColor": true,
        "colorOverTrail": {
          "colorKeys": [
            {
              "t": 0,
              "color": "#ffffff"
            },
            {
              "t": 1,
              "color": "#ffffff"
            }
          ],
          "alphaKeys": [
            {
              "t": 0,
              "alpha": 1
            },
            {
              "t": 1,
              "alpha": 0
            }
          ]
        }
      },
      "renderer": {
        "renderMode": "StretchedBillboard",
        "mesh": "Quad",
        "material": "M_220101_WindStreak",
        "trailMaterial": "SM_Trail",
        "blendMode": "Additive",
        "sortingOrder": 6,
        "lengthScale": 3,
        "velocityScale": 0.03,
        "customVertexStreams": [
          "Position",
          "Color",
          "UV",
          "UV2",
          "AnimBlend",
          "AgePercent",
          "StableRandom.x"
        ]
      },
      "materialOverrides": {
        "_Intensity": 1,
        "_Bend": 0.5
      }
    },
    {
      "name": "Drill_WindCone",
      "enabled": true,
      "role": "projectile",
      "parent": "LineEnd",
      "playOn": "Launch",
      "stopOn": {
        "event": "None",
        "behavior": "StopEmitting"
      },
      "main": {
        "duration": 1,
        "looping": false,
        "startDelay": 0,
        "startLifetime": [
          0.36,
          0.36
        ],
        "startSpeed": [
          0.01,
          0.01
        ],
        "startSize": [
          1,
          1
        ],
        "startRotation": [
          0,
          0
        ],
        "startColor": {
          "min": "#ffffff",
          "max": "#ffffff",
          "alpha": 1
        },
        "gravityModifier": 0,
        "simulationSpace": "World",
        "maxParticles": 1
      },
      "emission": {
        "enabled": true,
        "rateOverTime": 0,
        "rateOverDistance": 0,
        "bursts": [
          {
            "time": 0,
            "count": [
              1,
              1
            ],
            "cycles": 1,
            "interval": 0.1,
            "probability": 1
          }
        ]
      },
      "shape": {
        "enabled": true,
        "shapeType": "Cone",
        "radius": 0,
        "radiusThickness": 1,
        "angle": 0,
        "arc": 360,
        "boxSize": [
          1,
          1,
          1
        ],
        "position": [
          0,
          0,
          0
        ],
        "rotation": [
          0,
          90,
          0
        ],
        "randomizeDirection": 0
      },
      "inheritVelocity": {
        "enabled": false,
        "mode": "Initial",
        "multiplier": 0
      },
      "velocityOverLifetime": {
        "enabled": false,
        "linear": [
          0,
          0,
          0
        ],
        "orbital": [
          0,
          0,
          0
        ],
        "radial": 0,
        "space": "World"
      },
      "limitVelocityOverLifetime": {
        "enabled": false,
        "limit": 1,
        "dampen": 0,
        "drag": 0
      },
      "colorOverLifetime": {
        "enabled": true,
        "gradient": {
          "colorKeys": [
            {
              "t": 0,
              "color": "#fff3d6"
            },
            {
              "t": 0.12,
              "color": "#ffc46b"
            },
            {
              "t": 0.38,
              "color": "#ff6a1c"
            },
            {
              "t": 0.7,
              "color": "#9c2208"
            },
            {
              "t": 1,
              "color": "#2a0702"
            }
          ],
          "alphaKeys": [
            {
              "t": 0,
              "alpha": 0
            },
            {
              "t": 0.08,
              "alpha": 1
            },
            {
              "t": 0.6,
              "alpha": 0.75
            },
            {
              "t": 1,
              "alpha": 0
            }
          ]
        }
      },
      "sizeOverLifetime": {
        "enabled": true,
        "curve": {
          "multiplier": 1,
          "keys": [
            {
              "t": 0,
              "v": 1
            },
            {
              "t": 1,
              "v": 1
            }
          ]
        }
      },
      "rotationOverLifetime": {
        "enabled": false,
        "angularVelocity": [
          0,
          0
        ]
      },
      "noise": {
        "enabled": false,
        "strength": 0.5,
        "frequency": 1,
        "scrollSpeed": 0.5,
        "octaves": 2,
        "damping": true
      },
      "textureSheetAnimation": {
        "enabled": false,
        "mode": "Grid",
        "tilesX": 1,
        "tilesY": 1,
        "animation": "WholeSheet",
        "frameOverTime": {
          "multiplier": 1,
          "keys": [
            {
              "t": 0,
              "v": 0
            },
            {
              "t": 1,
              "v": 1
            }
          ]
        },
        "startFrame": [
          0,
          0
        ],
        "cycleCount": 1,
        "flipbookBlending": true
      },
      "trails": {
        "enabled": false,
        "mode": "Particles",
        "ratio": 1,
        "lifetime": 0.3,
        "minVertexDistance": 0.05,
        "widthMultiplier": 1,
        "widthOverTrail": {
          "multiplier": 1,
          "keys": [
            {
              "t": 0,
              "v": 1
            },
            {
              "t": 1,
              "v": 0
            }
          ]
        },
        "inheritParticleColor": true,
        "colorOverTrail": {
          "colorKeys": [
            {
              "t": 0,
              "color": "#ffffff"
            },
            {
              "t": 1,
              "color": "#ffffff"
            }
          ],
          "alphaKeys": [
            {
              "t": 0,
              "alpha": 1
            },
            {
              "t": 1,
              "alpha": 0
            }
          ]
        }
      },
      "renderer": {
        "renderMode": "StretchedBillboard",
        "mesh": "Quad",
        "material": "M_220101_WindDrill",
        "trailMaterial": "SM_Trail",
        "blendMode": "Additive",
        "sortingOrder": 5,
        "lengthScale": 1.9,
        "velocityScale": 0,
        "customVertexStreams": [
          "Position",
          "Color",
          "UV",
          "UV2",
          "AnimBlend",
          "AgePercent",
          "StableRandom.x"
        ]
      },
      "materialOverrides": {
        "_Intensity": 1,
        "_Spin": 6,
        "_Turns": 1.45,
        "_Mouth": 0.94,
        "_Dust": 1,
        "_Form": 0.16666666666666666,
        "_HoldEnd": 0.38888888888888895,
        "_UnwindEnd": 0.7222222222222223,
        "_Life": 0.36
      }
    },
    {
      "name": "Drill_HelixWisps",
      "enabled": true,
      "role": "projectile",
      "parent": "Weapon_R",
      "playOn": "Launch",
      "stopOn": {
        "event": "None",
        "behavior": "StopEmitting"
      },
      "main": {
        "duration": 0.14,
        "looping": false,
        "startDelay": 0,
        "startLifetime": [
          0.12,
          0.12
        ],
        "startSpeed": [
          0,
          0
        ],
        "startSize": [
          0.02,
          0.04
        ],
        "startRotation": [
          0,
          0
        ],
        "startColor": {
          "min": "#cfc8b6",
          "max": "#9e9888",
          "alpha": 0.18
        },
        "gravityModifier": 0,
        "simulationSpace": "World",
        "maxParticles": 26
      },
      "emission": {
        "enabled": true,
        "rateOverTime": 110,
        "rateOverDistance": 0,
        "bursts": [
          {
            "time": 0,
            "count": [
              3,
              3
            ],
            "cycles": 1,
            "interval": 0.1,
            "probability": 1
          }
        ]
      },
      "shape": {
        "enabled": false,
        "shapeType": "Sphere",
        "radius": 0.2,
        "radiusThickness": 1,
        "angle": 25,
        "arc": 360,
        "boxSize": [
          1,
          1,
          1
        ],
        "position": [
          0,
          0,
          0
        ],
        "rotation": [
          0,
          0,
          0
        ],
        "randomizeDirection": 0
      },
      "inheritVelocity": {
        "enabled": false,
        "mode": "Initial",
        "multiplier": 0
      },
      "velocityOverLifetime": {
        "enabled": false,
        "linear": [
          0,
          0,
          0
        ],
        "orbital": [
          0,
          0,
          0
        ],
        "radial": 0,
        "space": "World"
      },
      "limitVelocityOverLifetime": {
        "enabled": false,
        "limit": 1,
        "dampen": 0,
        "drag": 0
      },
      "colorOverLifetime": {
        "enabled": true,
        "gradient": {
          "colorKeys": [
            {
              "t": 0,
              "color": "#ffffff"
            },
            {
              "t": 1,
              "color": "#ffffff"
            }
          ],
          "alphaKeys": [
            {
              "t": 0,
              "alpha": 0
            },
            {
              "t": 0.15,
              "alpha": 1
            },
            {
              "t": 0.7,
              "alpha": 0.7
            },
            {
              "t": 1,
              "alpha": 0
            }
          ]
        }
      },
      "sizeOverLifetime": {
        "enabled": true,
        "curve": {
          "multiplier": 1,
          "keys": [
            {
              "t": 0,
              "v": 1
            },
            {
              "t": 1,
              "v": 1
            }
          ]
        }
      },
      "rotationOverLifetime": {
        "enabled": false,
        "angularVelocity": [
          0,
          0
        ]
      },
      "noise": {
        "enabled": false,
        "strength": 0.5,
        "frequency": 1,
        "scrollSpeed": 0.5,
        "octaves": 2,
        "damping": true
      },
      "textureSheetAnimation": {
        "enabled": false,
        "mode": "Grid",
        "tilesX": 1,
        "tilesY": 1,
        "animation": "WholeSheet",
        "frameOverTime": {
          "multiplier": 1,
          "keys": [
            {
              "t": 0,
              "v": 0
            },
            {
              "t": 1,
              "v": 1
            }
          ]
        },
        "startFrame": [
          0,
          0
        ],
        "cycleCount": 1,
        "flipbookBlending": true
      },
      "trails": {
        "enabled": false,
        "mode": "Particles",
        "ratio": 1,
        "lifetime": 0.3,
        "minVertexDistance": 0.05,
        "widthMultiplier": 1,
        "widthOverTrail": {
          "multiplier": 1,
          "keys": [
            {
              "t": 0,
              "v": 1
            },
            {
              "t": 1,
              "v": 0
            }
          ]
        },
        "inheritParticleColor": true,
        "colorOverTrail": {
          "colorKeys": [
            {
              "t": 0,
              "color": "#ffffff"
            },
            {
              "t": 1,
              "color": "#ffffff"
            }
          ],
          "alphaKeys": [
            {
              "t": 0,
              "alpha": 1
            },
            {
              "t": 1,
              "alpha": 0
            }
          ]
        }
      },
      "renderer": {
        "renderMode": "StretchedBillboard",
        "mesh": "Quad",
        "material": "M_220101_WindStreak",
        "trailMaterial": "SM_Trail",
        "blendMode": "Additive",
        "sortingOrder": 7,
        "lengthScale": 2,
        "velocityScale": 0.012,
        "customVertexStreams": [
          "Position",
          "Color",
          "UV",
          "UV2",
          "AnimBlend",
          "AgePercent",
          "StableRandom.x"
        ]
      },
      "helixPath": {
        "enabled": true,
        "target": "LineEnd",
        "axisFrom": "Weapon_R",
        "axisControl": null,
        "pullOn": "Launch",
        "minHold": 0,
        "stagger": 0,
        "durationStart": 0.11,
        "durationEnd": 0.11,
        "accelWindow": 1,
        "turns": 1.6,
        "startRadius": 0.32,
        "endRadius": 0.03,
        "radiusShrinkOverTime": 0,
        "radiusPower": 1.2,
        "spinPower": 1.4,
        "strands": 3,
        "strandJitter": 0.5,
        "spinRate": 6,
        "spinRateAccel": 0,
        "travelPower": 1,
        "blendIn": 0.05,
        "endSizeScale": 0.4,
        "fadeOutStart": 0.75,
        "clockwise": false
      },
      "materialOverrides": {
        "_Intensity": 1,
        "_Bend": 0.35
      }
    },
    {
      "name": "Drill_PeelCurls",
      "enabled": true,
      "role": "projectile",
      "parent": "Weapon_R",
      "playOn": "Launch",
      "stopOn": {
        "event": "None",
        "behavior": "StopEmitting"
      },
      "main": {
        "duration": 0.14,
        "looping": false,
        "startDelay": 0.02,
        "startLifetime": [
          0.16,
          0.28
        ],
        "startSpeed": [
          0.3,
          0.9
        ],
        "startSize": [
          0.07,
          0.14
        ],
        "startRotation": [
          0,
          360
        ],
        "startColor": {
          "min": "#cfc8b6",
          "max": "#9e9888",
          "alpha": 0.16
        },
        "gravityModifier": 0,
        "simulationSpace": "World",
        "maxParticles": 14
      },
      "emission": {
        "enabled": true,
        "rateOverTime": 60,
        "rateOverDistance": 0,
        "bursts": []
      },
      "shape": {
        "enabled": true,
        "shapeType": "Box",
        "radius": 0.2,
        "radiusThickness": 1,
        "angle": 25,
        "arc": 360,
        "boxSize": [
          1.5,
          0.5,
          0.45
        ],
        "position": [
          0.75,
          0,
          0
        ],
        "rotation": [
          0,
          0,
          0
        ],
        "randomizeDirection": 1
      },
      "inheritVelocity": {
        "enabled": false,
        "mode": "Initial",
        "multiplier": 0
      },
      "velocityOverLifetime": {
        "enabled": true,
        "linear": [
          -0.6,
          0.15,
          0
        ],
        "orbital": [
          0,
          0,
          0
        ],
        "radial": 0,
        "space": "World"
      },
      "limitVelocityOverLifetime": {
        "enabled": false,
        "limit": 1,
        "dampen": 0,
        "drag": 0
      },
      "colorOverLifetime": {
        "enabled": true,
        "gradient": {
          "colorKeys": [
            {
              "t": 0,
              "color": "#ffffff"
            },
            {
              "t": 1,
              "color": "#ffffff"
            }
          ],
          "alphaKeys": [
            {
              "t": 0,
              "alpha": 0
            },
            {
              "t": 0.2,
              "alpha": 1
            },
            {
              "t": 1,
              "alpha": 0
            }
          ]
        }
      },
      "sizeOverLifetime": {
        "enabled": true,
        "curve": {
          "multiplier": 1,
          "keys": [
            {
              "t": 0,
              "v": 0.7
            },
            {
              "t": 1,
              "v": 1.3
            }
          ]
        }
      },
      "rotationOverLifetime": {
        "enabled": true,
        "angularVelocity": [
          -360,
          360
        ]
      },
      "noise": {
        "enabled": true,
        "strength": 0.6,
        "frequency": 2.5,
        "scrollSpeed": 1.2,
        "octaves": 2,
        "damping": true
      },
      "textureSheetAnimation": {
        "enabled": false,
        "mode": "Grid",
        "tilesX": 1,
        "tilesY": 1,
        "animation": "WholeSheet",
        "frameOverTime": {
          "multiplier": 1,
          "keys": [
            {
              "t": 0,
              "v": 0
            },
            {
              "t": 1,
              "v": 1
            }
          ]
        },
        "startFrame": [
          0,
          0
        ],
        "cycleCount": 1,
        "flipbookBlending": true
      },
      "trails": {
        "enabled": false,
        "mode": "Particles",
        "ratio": 1,
        "lifetime": 0.3,
        "minVertexDistance": 0.05,
        "widthMultiplier": 1,
        "widthOverTrail": {
          "multiplier": 1,
          "keys": [
            {
              "t": 0,
              "v": 1
            },
            {
              "t": 1,
              "v": 0
            }
          ]
        },
        "inheritParticleColor": true,
        "colorOverTrail": {
          "colorKeys": [
            {
              "t": 0,
              "color": "#ffffff"
            },
            {
              "t": 1,
              "color": "#ffffff"
            }
          ],
          "alphaKeys": [
            {
              "t": 0,
              "alpha": 1
            },
            {
              "t": 1,
              "alpha": 0
            }
          ]
        }
      },
      "renderer": {
        "renderMode": "Billboard",
        "mesh": "Quad",
        "material": "M_220101_WindCurl",
        "trailMaterial": "SM_Trail",
        "blendMode": "Additive",
        "sortingOrder": 6,
        "lengthScale": 1,
        "velocityScale": 0,
        "customVertexStreams": [
          "Position",
          "Color",
          "UV",
          "UV2",
          "AnimBlend",
          "AgePercent",
          "StableRandom.x"
        ]
      },
      "materialOverrides": {
        "_Intensity": 1
      }
    },
    {
      "name": "Drill_EdgeDust",
      "enabled": true,
      "role": "projectile",
      "parent": "Weapon_R",
      "playOn": "Launch",
      "stopOn": {
        "event": "None",
        "behavior": "StopEmitting"
      },
      "main": {
        "duration": 0.08,
        "looping": false,
        "startDelay": 0,
        "startLifetime": [
          0.22,
          0.32
        ],
        "startSpeed": [
          2,
          5.5
        ],
        "startSize": [
          0.24,
          0.46
        ],
        "startRotation": [
          0,
          360
        ],
        "startColor": {
          "min": "#a8895a",
          "max": "#7d6a4c",
          "alpha": 0.13
        },
        "gravityModifier": 0,
        "simulationSpace": "World",
        "maxParticles": 12
      },
      "emission": {
        "enabled": true,
        "rateOverTime": 70,
        "rateOverDistance": 0,
        "bursts": [
          {
            "time": 0,
            "count": [
              3,
              3
            ],
            "cycles": 1,
            "interval": 0.1,
            "probability": 1
          }
        ]
      },
      "shape": {
        "enabled": true,
        "shapeType": "Cone",
        "radius": 0.22,
        "radiusThickness": 0.25,
        "angle": 16,
        "arc": 360,
        "boxSize": [
          1,
          1,
          1
        ],
        "position": [
          0,
          0,
          0
        ],
        "rotation": [
          0,
          90,
          0
        ],
        "randomizeDirection": 0
      },
      "inheritVelocity": {
        "enabled": false,
        "mode": "Initial",
        "multiplier": 0
      },
      "velocityOverLifetime": {
        "enabled": false,
        "linear": [
          0,
          0,
          0
        ],
        "orbital": [
          0,
          0,
          0
        ],
        "radial": 0,
        "space": "World"
      },
      "limitVelocityOverLifetime": {
        "enabled": true,
        "limit": 8,
        "dampen": 0,
        "drag": 7
      },
      "colorOverLifetime": {
        "enabled": true,
        "gradient": {
          "colorKeys": [
            {
              "t": 0,
              "color": "#ffffff"
            },
            {
              "t": 1,
              "color": "#d8d0c0"
            }
          ],
          "alphaKeys": [
            {
              "t": 0,
              "alpha": 0
            },
            {
              "t": 0.15,
              "alpha": 1
            },
            {
              "t": 0.6,
              "alpha": 0.6
            },
            {
              "t": 1,
              "alpha": 0
            }
          ]
        }
      },
      "sizeOverLifetime": {
        "enabled": true,
        "curve": {
          "multiplier": 1,
          "keys": [
            {
              "t": 0,
              "v": 0.6
            },
            {
              "t": 1,
              "v": 1.7
            }
          ]
        }
      },
      "rotationOverLifetime": {
        "enabled": true,
        "angularVelocity": [
          -60,
          60
        ]
      },
      "noise": {
        "enabled": true,
        "strength": 0.3,
        "frequency": 2,
        "scrollSpeed": 0.8,
        "octaves": 2,
        "damping": true
      },
      "textureSheetAnimation": {
        "enabled": true,
        "mode": "Grid",
        "tilesX": 4,
        "tilesY": 4,
        "animation": "WholeSheet",
        "frameOverTime": {
          "multiplier": 1,
          "keys": [
            {
              "t": 0,
              "v": 0
            },
            {
              "t": 1,
              "v": 0.15
            }
          ]
        },
        "startFrame": [
          0,
          15
        ],
        "cycleCount": 1,
        "flipbookBlending": true
      },
      "trails": {
        "enabled": false,
        "mode": "Particles",
        "ratio": 1,
        "lifetime": 0.3,
        "minVertexDistance": 0.05,
        "widthMultiplier": 1,
        "widthOverTrail": {
          "multiplier": 1,
          "keys": [
            {
              "t": 0,
              "v": 1
            },
            {
              "t": 1,
              "v": 0
            }
          ]
        },
        "inheritParticleColor": true,
        "colorOverTrail": {
          "colorKeys": [
            {
              "t": 0,
              "color": "#ffffff"
            },
            {
              "t": 1,
              "color": "#ffffff"
            }
          ],
          "alphaKeys": [
            {
              "t": 0,
              "alpha": 1
            },
            {
              "t": 1,
              "alpha": 0
            }
          ]
        }
      },
      "renderer": {
        "renderMode": "Billboard",
        "mesh": "Quad",
        "material": "SM_Smoke",
        "trailMaterial": "SM_Trail",
        "blendMode": "AlphaBlended",
        "sortingOrder": 4,
        "lengthScale": 1,
        "velocityScale": 0,
        "customVertexStreams": [
          "Position",
          "Color",
          "UV",
          "UV2",
          "AnimBlend",
          "AgePercent",
          "StableRandom.x"
        ]
      },
      "materialOverrides": {
        "_ShadowColor": "#3a3226",
        "_GlowIntensity": 0
      }
    },
    {
      "name": "Ground_DustSweep",
      "enabled": true,
      "role": "projectile",
      "parent": "SweepGround",
      "playOn": "Launch",
      "stopOn": {
        "event": "None",
        "behavior": "StopEmitting"
      },
      "main": {
        "duration": 1,
        "looping": false,
        "startDelay": 0,
        "startLifetime": [
          0.4,
          0.4
        ],
        "startSpeed": [
          0,
          0
        ],
        "startSize": [
          1,
          1
        ],
        "startRotation": [
          0,
          0
        ],
        "startColor": {
          "min": "#a8895a",
          "max": "#a8895a",
          "alpha": 0.2
        },
        "gravityModifier": 0,
        "simulationSpace": "World",
        "maxParticles": 1,
        "startSize3D": [
          1.9000000000000001,
          1,
          0.9
        ]
      },
      "emission": {
        "enabled": true,
        "rateOverTime": 0,
        "rateOverDistance": 0,
        "bursts": [
          {
            "time": 0,
            "count": [
              1,
              1
            ],
            "cycles": 1,
            "interval": 0.1,
            "probability": 1
          }
        ]
      },
      "shape": {
        "enabled": false,
        "shapeType": "Sphere",
        "radius": 0.2,
        "radiusThickness": 1,
        "angle": 25,
        "arc": 360,
        "boxSize": [
          1,
          1,
          1
        ],
        "position": [
          0,
          0,
          0
        ],
        "rotation": [
          0,
          0,
          0
        ],
        "randomizeDirection": 0
      },
      "inheritVelocity": {
        "enabled": false,
        "mode": "Initial",
        "multiplier": 0
      },
      "velocityOverLifetime": {
        "enabled": false,
        "linear": [
          0,
          0,
          0
        ],
        "orbital": [
          0,
          0,
          0
        ],
        "radial": 0,
        "space": "World"
      },
      "limitVelocityOverLifetime": {
        "enabled": false,
        "limit": 1,
        "dampen": 0,
        "drag": 0
      },
      "colorOverLifetime": {
        "enabled": true,
        "gradient": {
          "colorKeys": [
            {
              "t": 0,
              "color": "#ffffff"
            },
            {
              "t": 1,
              "color": "#ffffff"
            }
          ],
          "alphaKeys": [
            {
              "t": 0,
              "alpha": 0
            },
            {
              "t": 0.1,
              "alpha": 1
            },
            {
              "t": 0.55,
              "alpha": 0.7
            },
            {
              "t": 1,
              "alpha": 0
            }
          ]
        }
      },
      "sizeOverLifetime": {
        "enabled": true,
        "curve": {
          "multiplier": 1,
          "keys": [
            {
              "t": 0,
              "v": 1
            },
            {
              "t": 1,
              "v": 1
            }
          ]
        }
      },
      "rotationOverLifetime": {
        "enabled": false,
        "angularVelocity": [
          0,
          0
        ]
      },
      "noise": {
        "enabled": false,
        "strength": 0.5,
        "frequency": 1,
        "scrollSpeed": 0.5,
        "octaves": 2,
        "damping": true
      },
      "textureSheetAnimation": {
        "enabled": false,
        "mode": "Grid",
        "tilesX": 1,
        "tilesY": 1,
        "animation": "WholeSheet",
        "frameOverTime": {
          "multiplier": 1,
          "keys": [
            {
              "t": 0,
              "v": 0
            },
            {
              "t": 1,
              "v": 1
            }
          ]
        },
        "startFrame": [
          0,
          0
        ],
        "cycleCount": 1,
        "flipbookBlending": true
      },
      "trails": {
        "enabled": false,
        "mode": "Particles",
        "ratio": 1,
        "lifetime": 0.3,
        "minVertexDistance": 0.05,
        "widthMultiplier": 1,
        "widthOverTrail": {
          "multiplier": 1,
          "keys": [
            {
              "t": 0,
              "v": 1
            },
            {
              "t": 1,
              "v": 0
            }
          ]
        },
        "inheritParticleColor": true,
        "colorOverTrail": {
          "colorKeys": [
            {
              "t": 0,
              "color": "#ffffff"
            },
            {
              "t": 1,
              "color": "#ffffff"
            }
          ],
          "alphaKeys": [
            {
              "t": 0,
              "alpha": 1
            },
            {
              "t": 1,
              "alpha": 0
            }
          ]
        }
      },
      "renderer": {
        "renderMode": "HorizontalBillboard",
        "mesh": "Quad",
        "material": "M_220101_GroundSweep",
        "trailMaterial": "SM_Trail",
        "blendMode": "Additive",
        "sortingOrder": -1,
        "lengthScale": 1,
        "velocityScale": 0,
        "customVertexStreams": [
          "Position",
          "Color",
          "UV",
          "UV2",
          "AnimBlend",
          "AgePercent",
          "StableRandom.x"
        ]
      },
      "materialOverrides": {
        "_Intensity": 1,
        "_Form": 0.195,
        "_Life": 0.4
      }
    },
    {
      "name": "Hit_Whirl",
      "enabled": true,
      "role": "impact",
      "parent": "PassHit",
      "playOn": "Impact",
      "stopOn": {
        "event": "None",
        "behavior": "StopEmitting"
      },
      "main": {
        "duration": 1,
        "looping": false,
        "startDelay": 0,
        "startLifetime": [
          0.26,
          0.32
        ],
        "startSpeed": [
          0,
          0
        ],
        "startSize": [
          0.85,
          1
        ],
        "startRotation": [
          0,
          360
        ],
        "startColor": {
          "min": "#cfc8b6",
          "max": "#9e9888",
          "alpha": 0.7
        },
        "gravityModifier": 0,
        "simulationSpace": "World",
        "maxParticles": 6,
        "startSize3D": [
          1,
          1,
          1
        ]
      },
      "emission": {
        "enabled": true,
        "rateOverTime": 0,
        "rateOverDistance": 0,
        "bursts": [
          {
            "time": 0,
            "count": [
              2,
              2
            ],
            "cycles": 1,
            "interval": 0.0342,
            "probability": 1
          }
        ]
      },
      "shape": {
        "enabled": true,
        "shapeType": "Box",
        "radius": 0.2,
        "radiusThickness": 1,
        "angle": 25,
        "arc": 360,
        "boxSize": [
          0.05,
          0.5,
          0.05
        ],
        "position": [
          0,
          0.05,
          0
        ],
        "rotation": [
          0,
          0,
          0
        ],
        "randomizeDirection": 0
      },
      "inheritVelocity": {
        "enabled": false,
        "mode": "Initial",
        "multiplier": 0
      },
      "velocityOverLifetime": {
        "enabled": false,
        "linear": [
          0,
          0,
          0
        ],
        "orbital": [
          0,
          0,
          0
        ],
        "radial": 0,
        "space": "World"
      },
      "limitVelocityOverLifetime": {
        "enabled": false,
        "limit": 1,
        "dampen": 0,
        "drag": 0
      },
      "colorOverLifetime": {
        "enabled": true,
        "gradient": {
          "colorKeys": [
            {
              "t": 0,
              "color": "#ffffff"
            },
            {
              "t": 1,
              "color": "#ffffff"
            }
          ],
          "alphaKeys": [
            {
              "t": 0,
              "alpha": 0
            },
            {
              "t": 0.12,
              "alpha": 1
            },
            {
              "t": 0.5,
              "alpha": 0.6
            },
            {
              "t": 1,
              "alpha": 0
            }
          ]
        }
      },
      "sizeOverLifetime": {
        "enabled": true,
        "curve": {
          "multiplier": 1,
          "keys": [
            {
              "t": 0,
              "v": 0.7
            },
            {
              "t": 0.3,
              "v": 1
            },
            {
              "t": 1,
              "v": 1.15
            }
          ]
        }
      },
      "rotationOverLifetime": {
        "enabled": true,
        "angularVelocity": [
          -900,
          -700
        ]
      },
      "noise": {
        "enabled": false,
        "strength": 0.5,
        "frequency": 1,
        "scrollSpeed": 0.5,
        "octaves": 2,
        "damping": true
      },
      "textureSheetAnimation": {
        "enabled": false,
        "mode": "Grid",
        "tilesX": 1,
        "tilesY": 1,
        "animation": "WholeSheet",
        "frameOverTime": {
          "multiplier": 1,
          "keys": [
            {
              "t": 0,
              "v": 0
            },
            {
              "t": 1,
              "v": 1
            }
          ]
        },
        "startFrame": [
          0,
          0
        ],
        "cycleCount": 1,
        "flipbookBlending": true
      },
      "trails": {
        "enabled": false,
        "mode": "Particles",
        "ratio": 1,
        "lifetime": 0.3,
        "minVertexDistance": 0.05,
        "widthMultiplier": 1,
        "widthOverTrail": {
          "multiplier": 1,
          "keys": [
            {
              "t": 0,
              "v": 1
            },
            {
              "t": 1,
              "v": 0
            }
          ]
        },
        "inheritParticleColor": true,
        "colorOverTrail": {
          "colorKeys": [
            {
              "t": 0,
              "color": "#ffffff"
            },
            {
              "t": 1,
              "color": "#ffffff"
            }
          ],
          "alphaKeys": [
            {
              "t": 0,
              "alpha": 1
            },
            {
              "t": 1,
              "alpha": 0
            }
          ]
        }
      },
      "renderer": {
        "renderMode": "HorizontalBillboard",
        "mesh": "Quad",
        "material": "M_220101_Whirl",
        "trailMaterial": "SM_Trail",
        "blendMode": "Additive",
        "sortingOrder": 8,
        "lengthScale": 1,
        "velocityScale": 0,
        "customVertexStreams": [
          "Position",
          "Color",
          "UV",
          "UV2",
          "AnimBlend",
          "AgePercent",
          "StableRandom.x"
        ]
      },
      "materialOverrides": {
        "_Intensity": 1
      }
    },
    {
      "name": "Hit_WindShreds",
      "enabled": true,
      "role": "impact",
      "parent": "PassHit",
      "playOn": "Impact",
      "stopOn": {
        "event": "None",
        "behavior": "StopEmitting"
      },
      "main": {
        "duration": 1,
        "looping": false,
        "startDelay": 0,
        "startLifetime": [
          0.14,
          0.24
        ],
        "startSpeed": [
          1.8,
          3
        ],
        "startSize": [
          0.025,
          0.045
        ],
        "startRotation": [
          0,
          0
        ],
        "startColor": {
          "min": "#cfc8b6",
          "max": "#9e9888",
          "alpha": 0.5
        },
        "gravityModifier": 0,
        "simulationSpace": "World",
        "maxParticles": 14
      },
      "emission": {
        "enabled": true,
        "rateOverTime": 0,
        "rateOverDistance": 0,
        "bursts": [
          {
            "time": 0,
            "count": [
              3,
              4
            ],
            "cycles": 1,
            "interval": 0.0342,
            "probability": 1
          }
        ]
      },
      "shape": {
        "enabled": true,
        "shapeType": "Cone",
        "radius": 0.18,
        "radiusThickness": 0.5,
        "angle": 38,
        "arc": 360,
        "boxSize": [
          1,
          1,
          1
        ],
        "position": [
          0.15,
          0,
          0
        ],
        "rotation": [
          0,
          90,
          0
        ],
        "randomizeDirection": 0
      },
      "inheritVelocity": {
        "enabled": false,
        "mode": "Initial",
        "multiplier": 0
      },
      "velocityOverLifetime": {
        "enabled": false,
        "linear": [
          0,
          0,
          0
        ],
        "orbital": [
          0,
          0,
          0
        ],
        "radial": 0,
        "space": "World"
      },
      "limitVelocityOverLifetime": {
        "enabled": true,
        "limit": 6,
        "dampen": 0,
        "drag": 6
      },
      "colorOverLifetime": {
        "enabled": true,
        "gradient": {
          "colorKeys": [
            {
              "t": 0,
              "color": "#ffffff"
            },
            {
              "t": 1,
              "color": "#ffffff"
            }
          ],
          "alphaKeys": [
            {
              "t": 0,
              "alpha": 1
            },
            {
              "t": 0.5,
              "alpha": 0.7
            },
            {
              "t": 1,
              "alpha": 0
            }
          ]
        }
      },
      "sizeOverLifetime": {
        "enabled": true,
        "curve": {
          "multiplier": 1,
          "keys": [
            {
              "t": 0,
              "v": 1
            },
            {
              "t": 1,
              "v": 1
            }
          ]
        }
      },
      "rotationOverLifetime": {
        "enabled": false,
        "angularVelocity": [
          0,
          0
        ]
      },
      "noise": {
        "enabled": true,
        "strength": 0.8,
        "frequency": 3,
        "scrollSpeed": 1.5,
        "octaves": 2,
        "damping": true
      },
      "textureSheetAnimation": {
        "enabled": false,
        "mode": "Grid",
        "tilesX": 1,
        "tilesY": 1,
        "animation": "WholeSheet",
        "frameOverTime": {
          "multiplier": 1,
          "keys": [
            {
              "t": 0,
              "v": 0
            },
            {
              "t": 1,
              "v": 1
            }
          ]
        },
        "startFrame": [
          0,
          0
        ],
        "cycleCount": 1,
        "flipbookBlending": true
      },
      "trails": {
        "enabled": false,
        "mode": "Particles",
        "ratio": 1,
        "lifetime": 0.3,
        "minVertexDistance": 0.05,
        "widthMultiplier": 1,
        "widthOverTrail": {
          "multiplier": 1,
          "keys": [
            {
              "t": 0,
              "v": 1
            },
            {
              "t": 1,
              "v": 0
            }
          ]
        },
        "inheritParticleColor": true,
        "colorOverTrail": {
          "colorKeys": [
            {
              "t": 0,
              "color": "#ffffff"
            },
            {
              "t": 1,
              "color": "#ffffff"
            }
          ],
          "alphaKeys": [
            {
              "t": 0,
              "alpha": 1
            },
            {
              "t": 1,
              "alpha": 0
            }
          ]
        }
      },
      "renderer": {
        "renderMode": "StretchedBillboard",
        "mesh": "Quad",
        "material": "M_220101_WindStreak",
        "trailMaterial": "SM_Trail",
        "blendMode": "Additive",
        "sortingOrder": 8,
        "lengthScale": 2.5,
        "velocityScale": 0.05,
        "customVertexStreams": [
          "Position",
          "Color",
          "UV",
          "UV2",
          "AnimBlend",
          "AgePercent",
          "StableRandom.x"
        ]
      },
      "materialOverrides": {
        "_Intensity": 1,
        "_Bend": 0.7
      }
    },
    {
      "name": "Hit_DustPuff",
      "enabled": true,
      "role": "impact",
      "parent": "TargetChest",
      "playOn": "Impact",
      "stopOn": {
        "event": "None",
        "behavior": "StopEmitting"
      },
      "main": {
        "duration": 1,
        "looping": false,
        "startDelay": 0,
        "startLifetime": [
          0.26,
          0.36
        ],
        "startSpeed": [
          0.4,
          1
        ],
        "startSize": [
          0.3,
          0.5
        ],
        "startRotation": [
          0,
          360
        ],
        "startColor": {
          "min": "#a8895a",
          "max": "#7d6a4c",
          "alpha": 0.13
        },
        "gravityModifier": 0,
        "simulationSpace": "World",
        "maxParticles": 7
      },
      "emission": {
        "enabled": true,
        "rateOverTime": 0,
        "rateOverDistance": 0,
        "bursts": [
          {
            "time": 0,
            "count": [
              6,
              6
            ],
            "cycles": 1,
            "interval": 0.1,
            "probability": 1
          }
        ]
      },
      "shape": {
        "enabled": true,
        "shapeType": "Cone",
        "radius": 0.25,
        "radiusThickness": 0.6,
        "angle": 55,
        "arc": 360,
        "boxSize": [
          1,
          1,
          1
        ],
        "position": [
          -0.05,
          -0.15,
          0
        ],
        "rotation": [
          0,
          90,
          0
        ],
        "randomizeDirection": 0
      },
      "inheritVelocity": {
        "enabled": false,
        "mode": "Initial",
        "multiplier": 0
      },
      "velocityOverLifetime": {
        "enabled": true,
        "linear": [
          0.3,
          -0.1,
          0
        ],
        "orbital": [
          0,
          0,
          0
        ],
        "radial": 0,
        "space": "World"
      },
      "limitVelocityOverLifetime": {
        "enabled": true,
        "limit": 4,
        "dampen": 0,
        "drag": 4
      },
      "colorOverLifetime": {
        "enabled": true,
        "gradient": {
          "colorKeys": [
            {
              "t": 0,
              "color": "#ffffff"
            },
            {
              "t": 1,
              "color": "#d0c8b8"
            }
          ],
          "alphaKeys": [
            {
              "t": 0,
              "alpha": 0
            },
            {
              "t": 0.12,
              "alpha": 1
            },
            {
              "t": 0.5,
              "alpha": 0.6
            },
            {
              "t": 1,
              "alpha": 0
            }
          ]
        }
      },
      "sizeOverLifetime": {
        "enabled": true,
        "curve": {
          "multiplier": 1,
          "keys": [
            {
              "t": 0,
              "v": 0.5
            },
            {
              "t": 1,
              "v": 1.6
            }
          ]
        }
      },
      "rotationOverLifetime": {
        "enabled": true,
        "angularVelocity": [
          -50,
          50
        ]
      },
      "noise": {
        "enabled": true,
        "strength": 0.25,
        "frequency": 1.5,
        "scrollSpeed": 0.6,
        "octaves": 2,
        "damping": true
      },
      "textureSheetAnimation": {
        "enabled": true,
        "mode": "Grid",
        "tilesX": 4,
        "tilesY": 4,
        "animation": "WholeSheet",
        "frameOverTime": {
          "multiplier": 1,
          "keys": [
            {
              "t": 0,
              "v": 0
            },
            {
              "t": 1,
              "v": 0.15
            }
          ]
        },
        "startFrame": [
          0,
          15
        ],
        "cycleCount": 1,
        "flipbookBlending": true
      },
      "trails": {
        "enabled": false,
        "mode": "Particles",
        "ratio": 1,
        "lifetime": 0.3,
        "minVertexDistance": 0.05,
        "widthMultiplier": 1,
        "widthOverTrail": {
          "multiplier": 1,
          "keys": [
            {
              "t": 0,
              "v": 1
            },
            {
              "t": 1,
              "v": 0
            }
          ]
        },
        "inheritParticleColor": true,
        "colorOverTrail": {
          "colorKeys": [
            {
              "t": 0,
              "color": "#ffffff"
            },
            {
              "t": 1,
              "color": "#ffffff"
            }
          ],
          "alphaKeys": [
            {
              "t": 0,
              "alpha": 1
            },
            {
              "t": 1,
              "alpha": 0
            }
          ]
        }
      },
      "renderer": {
        "renderMode": "Billboard",
        "mesh": "Quad",
        "material": "SM_Smoke",
        "trailMaterial": "SM_Trail",
        "blendMode": "AlphaBlended",
        "sortingOrder": 4,
        "lengthScale": 1,
        "velocityScale": 0,
        "customVertexStreams": [
          "Position",
          "Color",
          "UV",
          "UV2",
          "AnimBlend",
          "AgePercent",
          "StableRandom.x"
        ]
      },
      "materialOverrides": {
        "_ShadowColor": "#3a3226",
        "_GlowIntensity": 0
      }
    },
    {
      "name": "Hit_PrimaryCurls",
      "enabled": true,
      "role": "impact",
      "parent": "TargetChest",
      "playOn": "Impact",
      "stopOn": {
        "event": "None",
        "behavior": "StopEmitting"
      },
      "main": {
        "duration": 1,
        "looping": false,
        "startDelay": 0,
        "startLifetime": [
          0.2,
          0.3
        ],
        "startSpeed": [
          0.35,
          0.8
        ],
        "startSize": [
          0.14,
          0.24
        ],
        "startRotation": [
          0,
          360
        ],
        "startColor": {
          "min": "#cfc8b6",
          "max": "#9e9888",
          "alpha": 0.3
        },
        "gravityModifier": 0,
        "simulationSpace": "World",
        "maxParticles": 6
      },
      "emission": {
        "enabled": true,
        "rateOverTime": 0,
        "rateOverDistance": 0,
        "bursts": [
          {
            "time": 0,
            "count": [
              5,
              5
            ],
            "cycles": 1,
            "interval": 0.1,
            "probability": 1
          }
        ]
      },
      "shape": {
        "enabled": true,
        "shapeType": "Cone",
        "radius": 0.3,
        "radiusThickness": 0.5,
        "angle": 60,
        "arc": 360,
        "boxSize": [
          1,
          1,
          1
        ],
        "position": [
          0.1,
          0.05,
          0
        ],
        "rotation": [
          0,
          90,
          0
        ],
        "randomizeDirection": 0
      },
      "inheritVelocity": {
        "enabled": false,
        "mode": "Initial",
        "multiplier": 0
      },
      "velocityOverLifetime": {
        "enabled": false,
        "linear": [
          0,
          0,
          0
        ],
        "orbital": [
          0,
          0,
          0
        ],
        "radial": 0,
        "space": "World"
      },
      "limitVelocityOverLifetime": {
        "enabled": true,
        "limit": 3,
        "dampen": 0,
        "drag": 4
      },
      "colorOverLifetime": {
        "enabled": true,
        "gradient": {
          "colorKeys": [
            {
              "t": 0,
              "color": "#ffffff"
            },
            {
              "t": 1,
              "color": "#ffffff"
            }
          ],
          "alphaKeys": [
            {
              "t": 0,
              "alpha": 0
            },
            {
              "t": 0.15,
              "alpha": 1
            },
            {
              "t": 1,
              "alpha": 0
            }
          ]
        }
      },
      "sizeOverLifetime": {
        "enabled": true,
        "curve": {
          "multiplier": 1,
          "keys": [
            {
              "t": 0,
              "v": 0.7
            },
            {
              "t": 1,
              "v": 1.3
            }
          ]
        }
      },
      "rotationOverLifetime": {
        "enabled": true,
        "angularVelocity": [
          -420,
          420
        ]
      },
      "noise": {
        "enabled": false,
        "strength": 0.5,
        "frequency": 1,
        "scrollSpeed": 0.5,
        "octaves": 2,
        "damping": true
      },
      "textureSheetAnimation": {
        "enabled": false,
        "mode": "Grid",
        "tilesX": 1,
        "tilesY": 1,
        "animation": "WholeSheet",
        "frameOverTime": {
          "multiplier": 1,
          "keys": [
            {
              "t": 0,
              "v": 0
            },
            {
              "t": 1,
              "v": 1
            }
          ]
        },
        "startFrame": [
          0,
          0
        ],
        "cycleCount": 1,
        "flipbookBlending": true
      },
      "trails": {
        "enabled": false,
        "mode": "Particles",
        "ratio": 1,
        "lifetime": 0.3,
        "minVertexDistance": 0.05,
        "widthMultiplier": 1,
        "widthOverTrail": {
          "multiplier": 1,
          "keys": [
            {
              "t": 0,
              "v": 1
            },
            {
              "t": 1,
              "v": 0
            }
          ]
        },
        "inheritParticleColor": true,
        "colorOverTrail": {
          "colorKeys": [
            {
              "t": 0,
              "color": "#ffffff"
            },
            {
              "t": 1,
              "color": "#ffffff"
            }
          ],
          "alphaKeys": [
            {
              "t": 0,
              "alpha": 1
            },
            {
              "t": 1,
              "alpha": 0
            }
          ]
        }
      },
      "renderer": {
        "renderMode": "Billboard",
        "mesh": "Quad",
        "material": "M_220101_WindCurl",
        "trailMaterial": "SM_Trail",
        "blendMode": "Additive",
        "sortingOrder": 7,
        "lengthScale": 1,
        "velocityScale": 0,
        "customVertexStreams": [
          "Position",
          "Color",
          "UV",
          "UV2",
          "AnimBlend",
          "AgePercent",
          "StableRandom.x"
        ]
      },
      "materialOverrides": {
        "_Intensity": 1
      }
    },
    {
      "preset": "Area_Ground",
      "name": "Logic_Line",
      "parent": "Area0",
      "playOn": "Cast",
      "role": "area",
      "override": {
        "main": {
          "startLifetime": [
            30,
            30
          ],
          "startSize3D": [
            2,
            1,
            1
          ]
        },
        "colorOverLifetime": {
          "gradient": {
            "colorKeys": [
              {
                "t": 0,
                "color": "#ffffff"
              },
              {
                "t": 1,
                "color": "#ffffff"
              }
            ],
            "alphaKeys": [
              {
                "t": 0,
                "alpha": 1
              },
              {
                "t": 1,
                "alpha": 1
              }
            ]
          }
        },
        "materialOverrides": {
          "_Shape": 1,
          "_MainColor": "#7fa8b8",
          "_EdgeColor": "#c8d2d8",
          "_FillAlpha": 0.05,
          "_EdgeAlpha": 0.25,
          "_EdgeWidth": 0.06
        }
      }
    }
  ]
}
);
