// skills/220101_致命爆发/220101.js — 致命爆发（轮 · normal · vfxStatus = draft）
// 由 skills/220101_致命爆发/src/build.mjs 生成（node 运行）；也可以在预览器里调好后 "Export effect file" 覆盖保存。
// 只做技能本体与命中（模型 / 动作未同步）。draft 3：螺旋疾风钻头。时间、颜色、数量均为美术提案；机制只按 brief：1 × 2 m 窄直线，打沿线敌人。
VFX.register(
{
  "format": "vfx-def/1.0",
  "id": "220101",
  "name": "致命爆发 Lethal Burst",
  "skill": "220101",
  "tier": "normal",
  "vfxStatus": "draft",
  "description": "轮·主攻（normal，提案）。只做技能本体和命中，不含角色模型 / 动作。刃尖四芒星 0.10 s 蓄势并在出手前猛地收成一点 → 一根钻头状螺旋疾风（3 条扭转风带 + 绕轴高速旋转的风痕 + 尖锐钻尖，直径约 0.4 m）0.06 s 从武器冲到 1 × 2 m 直线末端成形，满长度旋转 0.12 s，再 0.16 s 松开断成风痕，留一线暗钢撕裂 → 穿透：每个被钻穿的目标一记硬闪帧 + 垂直于轴线的冲击环 + 沿钻头方向甩出的螺旋碎屑；第一个（主目标）再加穿刺星、碎晶、魔灵碎星印和暗钢魔气残留。无灯光、无震屏、无贴花。时间与表现均为美术提案；机制只按 brief：战轮击出长 2 m、宽 1 m 的窄直线冲击，打沿线敌人。",
  "unityMapping": {
    "target": "Unity URP 2022.3, Shuriken ParticleSystem + hand-written HLSL; ET skill timeline events",
    "units": "meters, seconds, degrees; colours sRGB hex. Y-up right-handed (three.js) -> Unity: negate Z.",
    "events": "timeline.eventTimes = ET 技能事件（相对 Cast 的秒数，提案）：Cast（开始蓄势）/ Launch（出钻，动作出手帧）/ Impact（钻尖到达主目标 = 伤害结算帧；命中表现只在结算命中时播放）。",
    "attachPoints": "Weapon_R = 主手武器尖端挂点（战轮刃口；预览里没有角色，放在胸口高度 [0.45, 1.1, 0]，让钻头轴线水平）；TargetChest = 目标 Chest 挂点；LineEnd = 沿施法者正前方、直线末端（身前 0.35 + 2 m）的空节点，钻尖停在这里；ImpactPoint = 直线中心（冲击半径按直线量，t23u）；Area0 = 逻辑直线中心（只用于预览）。",
    "drill": "Drill_Core：1 颗粒子挂 LineEnd，Stretched Billboard（lengthScale × startSize = 直线长 1.9 m，宽 0.5 m），速度极小但方向 = 施法者正前方，所以面片从 LineEnd 向后铺到武器；专属 shader M_220101_SpiralDrill 用 AgePercent 分段画成形 / 旋转 / 松开 / 撕裂（_Form/_HoldEnd/_UnwindEnd 是生命比例，由技能参数算出）。Unity 可以照搬，或换成一个沿轴线缩放的圆柱 Mesh + 同一个 shader（uv.y 沿轴）。Drill_Streaks：HelixPath = 沿 Weapon_R→LineEnd 轴的 3 股螺旋，Unity 里用脚本或 Velocity over Lifetime Orbital(Z) + 沿轴线速度近似。",
    "pierceHits": "穿透：服务器命中列表按距离排序。第 1 个 = 主目标（Impact_PierceStar / Impact_Hit / Impact_Ring / Impact_Shards / Impact_Sigil / Linger_Residue 挂 Chest）；第 2 个起只生成 Impact_Hit + Impact_Ring（挂各自 Chest），延迟 = (距离 − 主目标距离) ÷ 钻尖速度（1.9 m / thrustDuration）。预览里的 PassHit 阶梯节点只是在一个发射器里模拟多个目标，Unity 不需要。Impact_Ring = Mesh Quad，startRotation Y 90°，使环面垂直于施法者正前方。",
    "materials": "M_220101_StarGlint / M_220101_StarGlintTop（ZTest Always）/ M_220101_ShatterSigil（ZTest Always）/ M_220101_SpiralDrill（预乘 Alpha）/ M_220101_ShockRing（Mesh，ZTest Always）是本技能专属的程序化 shader，GLSL 在 materials[].glsl，按注释翻译成 URP HLSL。vAge/vSeed = Custom Vertex Streams AgePercent / StableRandom.x。",
    "hitOnly": "skillParams.hitOnly / lineTargets 只是预览开关，Unity 不需要。",
    "curves": "Curve keys linear. Gradient keys = GradientColorKey/AlphaKey."
  },
  "seed": 2201,
  "timeline": {
    "castTime": 0,
    "travelTime": 0,
    "impactLinger": 0.6,
    "loopPause": 0.7,
    "events": [
      "Cast",
      "Launch",
      "Impact"
    ],
    "eventTimes": {
      "Cast": 0,
      "Launch": 0.1,
      "Impact": 0.135
    },
    "phases": [
      {
        "name": "1 蓄势 Cast（刃尖星光 → 收缩）",
        "at": 0
      },
      {
        "name": "2 出钻 Launch（螺旋疾风成形）",
        "event": "Launch"
      },
      {
        "name": "3 满长度旋转 + 命中（硬闪·冲击环·碎屑·碎星印）",
        "at": 0.16
      },
      {
        "name": "4 松开 → 风痕 + 暗钢撕裂",
        "at": 0.28
      },
      {
        "name": "(循环间隔)",
        "at": 0.735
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
        1.55,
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
        1.55,
        0.02,
        0
      ]
    }
  },
  "skillParams": {
    "windup": 0.1,
    "thrustDuration": 0.06,
    "holdDuration": 0.12,
    "unwindDuration": 0.16,
    "spinRate": 6,
    "bladeColor": "#e6f6ff",
    "sigilSize": 0.7,
    "residueDuration": 0.6,
    "lineTargets": 2,
    "hitOnly": 0
  },
  "skillParamsMeta": {
    "windup": {
      "label": "蓄势时长（到出钻）",
      "unit": "s",
      "min": 0.05,
      "max": 0.3,
      "step": 0.01
    },
    "thrustDuration": {
      "label": "钻头成形时间（钻尖走完直线）",
      "unit": "s",
      "min": 0.04,
      "max": 0.12,
      "step": 0.01
    },
    "holdDuration": {
      "label": "满长度旋转（保持）",
      "unit": "s",
      "min": 0.06,
      "max": 0.2,
      "step": 0.01
    },
    "unwindDuration": {
      "label": "松开 → 风痕",
      "unit": "s",
      "min": 0.08,
      "max": 0.3,
      "step": 0.01
    },
    "spinRate": {
      "label": "旋转速度",
      "unit": "圈/s",
      "min": 2,
      "max": 9,
      "step": 0.5,
      "note": "预览 60 Hz：> 9 圈/s 三条风带会出现频闪倒转"
    },
    "bladeColor": {
      "label": "刃光颜色"
    },
    "sigilSize": {
      "label": "碎星印大小",
      "unit": "m",
      "min": 0.3,
      "max": 1,
      "step": 0.02
    },
    "residueDuration": {
      "label": "残留时长",
      "unit": "s",
      "min": 0.3,
      "max": 1.2,
      "step": 0.05
    },
    "lineTargets": {
      "label": "直线内目标数（预览排布，1–3）",
      "min": 1,
      "max": 3,
      "step": 1,
      "note": "按 brief 打沿线所有敌人；第一个 = 主目标"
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
      "expr": "((hitOnly >= 0.5 ? 0.02 : windup) + thrustDuration * ((lineTargets >= 3 ? 1.0 : 1.55) - 0.45) / 1.9000)"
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
      "expr": "((hitOnly >= 0.5 ? 0.02 : windup) + thrustDuration * ((lineTargets >= 3 ? 1.0 : 1.55) - 0.45) / 1.9000) + residueDuration"
    },
    {
      "path": "emitters[Cast_Glint].enabled",
      "expr": "hitOnly < 0.5"
    },
    {
      "path": "emitters[Drill_Core].enabled",
      "expr": "hitOnly < 0.5"
    },
    {
      "path": "emitters[Drill_Streaks].enabled",
      "expr": "hitOnly < 0.5"
    },
    {
      "path": "emitters[Cast_Glint].main.startLifetime.0",
      "expr": "windup"
    },
    {
      "path": "emitters[Cast_Glint].main.startLifetime.1",
      "expr": "windup"
    },
    {
      "path": "emitters[Drill_Core].main.startLifetime.0",
      "expr": "thrustDuration + holdDuration + unwindDuration + 0.16"
    },
    {
      "path": "emitters[Drill_Core].main.startLifetime.1",
      "expr": "thrustDuration + holdDuration + unwindDuration + 0.16"
    },
    {
      "path": "emitters[Drill_Core].materialOverrides._Form",
      "expr": "thrustDuration / (thrustDuration + holdDuration + unwindDuration + 0.16)"
    },
    {
      "path": "emitters[Drill_Core].materialOverrides._HoldEnd",
      "expr": "(thrustDuration + holdDuration) / (thrustDuration + holdDuration + unwindDuration + 0.16)"
    },
    {
      "path": "emitters[Drill_Core].materialOverrides._UnwindEnd",
      "expr": "(thrustDuration + holdDuration + unwindDuration) / (thrustDuration + holdDuration + unwindDuration + 0.16)"
    },
    {
      "path": "emitters[Drill_Core].materialOverrides._Life",
      "expr": "thrustDuration + holdDuration + unwindDuration + 0.16"
    },
    {
      "path": "emitters[Drill_Core].materialOverrides._ImpT",
      "expr": "thrustDuration * ((lineTargets >= 3 ? 1.0 : 1.55) - 0.45) / 1.9000"
    },
    {
      "path": "emitters[Drill_Core].materialOverrides._Spin",
      "expr": "spinRate"
    },
    {
      "path": "emitters[Drill_Streaks].main.duration",
      "expr": "thrustDuration + holdDuration"
    },
    {
      "path": "emitters[Drill_Streaks].helixPath.spinRate",
      "expr": "spinRate"
    },
    {
      "path": "emitters[Cast_Glint].main.startColor.min",
      "expr": "bladeColor"
    },
    {
      "path": "emitters[Cast_Glint].main.startColor.max",
      "expr": "bladeColor"
    },
    {
      "path": "emitters[Impact_Hit/Flash].emission.bursts.0.cycles",
      "expr": "lineTargets"
    },
    {
      "path": "emitters[Impact_Hit/Flash].emission.bursts.0.interval",
      "expr": "Math.max(thrustDuration * 0.55 / 1.9000, 0.0342)"
    },
    {
      "path": "emitters[Impact_Hit/Sparks].emission.bursts.0.cycles",
      "expr": "lineTargets"
    },
    {
      "path": "emitters[Impact_Hit/Sparks].emission.bursts.0.interval",
      "expr": "Math.max(thrustDuration * 0.55 / 1.9000, 0.0342)"
    },
    {
      "path": "emitters[Impact_Ring].emission.bursts.0.cycles",
      "expr": "lineTargets"
    },
    {
      "path": "emitters[Impact_Ring].emission.bursts.0.interval",
      "expr": "Math.max(thrustDuration * 0.55 / 1.9000, 0.0342)"
    },
    {
      "path": "hierarchy.Target.position.0",
      "expr": "lineTargets >= 3 ? 1.0 : 1.55"
    },
    {
      "path": "hierarchy.ImpactGround.position.0",
      "expr": "lineTargets >= 3 ? 1.0 : 1.55"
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
      "expr": "lineTargets >= 3 ? 1.0 : 1.55"
    },
    {
      "path": "labels[1].text",
      "expr": "'主目标 @ ' + (lineTargets >= 3 ? 1.0 : 1.55).toFixed(2) + ' m（第一个被钻穿：完整命中）'"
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
      "expr": "'沿线目标 @ ' + (lineTargets >= 3 ? '1.55' : '2.10') + ' m（硬闪 + 冲击环 + 碎屑）'"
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
      "path": "labels[5].position.1",
      "expr": "lineTargets >= 3 ? 3.0 : -20"
    },
    {
      "path": "emitters[Impact_Hit/Flash].renderer.material",
      "expr": "'M_220101_HitGlowTop'"
    },
    {
      "path": "emitters[Impact_Hit/Flash].main.startSize.0",
      "expr": "0.85"
    },
    {
      "path": "emitters[Impact_Hit/Flash].main.startSize.1",
      "expr": "0.85"
    },
    {
      "path": "emitters[Impact_Hit/Flash].main.startLifetime.0",
      "expr": "0.1"
    },
    {
      "path": "emitters[Impact_Hit/Flash].main.startLifetime.1",
      "expr": "0.1"
    },
    {
      "path": "emitters[Impact_Hit/Flash].colorOverLifetime.gradient",
      "expr": "({ colorKeys: [{ t: 0, color: '#ffffff' }, { t: 1, color: '#ffffff' }], alphaKeys: [{ t: 0, alpha: 1 }, { t: 0.34, alpha: 1 }, { t: 0.45, alpha: 0.3 }, { t: 1, alpha: 0 }] })"
    },
    {
      "path": "emitters[Impact_Hit/Flash].sizeOverLifetime.curve",
      "expr": "({ multiplier: 1, keys: [{ t: 0, v: 1 }, { t: 0.34, v: 1 }, { t: 1, v: 0.7 }] })"
    },
    {
      "path": "emitters[Impact_Hit/Sparks].shape",
      "expr": "({ enabled: true, shapeType: 'Cone', angle: 30, radius: 0.1, radiusThickness: 0.3, arc: 360, rotation: [0,90,0], position: [0.2, 0, 0] })"
    },
    {
      "path": "emitters[Impact_Hit/Sparks].velocityOverLifetime",
      "expr": "({ enabled: true, linear: [0, 0, 0], orbital: [22, 0, 0], radial: 0, space: 'World' })"
    },
    {
      "path": "emitters[Impact_Hit/Sparks].main.startSpeed.0",
      "expr": "1.8"
    },
    {
      "path": "emitters[Impact_Hit/Sparks].main.startSpeed.1",
      "expr": "3.2"
    },
    {
      "path": "emitters[Impact_Hit/Sparks].main.gravityModifier",
      "expr": "0.2"
    },
    {
      "path": "emitters[Impact_Hit/Sparks].emission.bursts.0.count",
      "expr": "[7, 9]"
    },
    {
      "path": "emitters[Impact_Hit/Flash].main.startColor.min",
      "expr": "bladeColor"
    },
    {
      "path": "emitters[Impact_Hit/Sparks].main.startColor.min",
      "expr": "bladeColor"
    },
    {
      "path": "emitters[Impact_Sigil].main.startSize.0",
      "expr": "sigilSize"
    },
    {
      "path": "emitters[Impact_Sigil].main.startSize.1",
      "expr": "sigilSize"
    },
    {
      "path": "emitters[Linger_Residue].main.startLifetime.0",
      "expr": "residueDuration * 0.75"
    },
    {
      "path": "emitters[Linger_Residue].main.startLifetime.1",
      "expr": "residueDuration"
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
    "M_220101_SpiralDrill": {
      "shader": "VFX/220101_SpiralDrill",
      "blend": {
        "mode": "Premultiplied",
        "src": "One",
        "dst": "OneMinusSrcAlpha"
      },
      "zWrite": false,
      "cull": "Off",
      "renderQueue": "Transparent",
      "properties": {
        "_Intensity": 1.25,
        "_Form": 0.12,
        "_HoldEnd": 0.36,
        "_UnwindEnd": 0.6799999999999999,
        "_Life": 0.5,
        "_ImpT": 0.034736842105263156,
        "_Stop": 0.035,
        "_Spin": 6,
        "_Turns": 4,
        "_RibbonColor": "#bfe0ff",
        "_CoreColor": "#ffffff",
        "_DarkColor": "#10161c"
      },
      "glsl": {
        "vertex": [
          "// Shared particle vertex stage (see shaderLibrary.VFXParticleVertex).",
          "#include \"VFXParticleVertex\""
        ],
        "fragment": [
          "// ===== VFX/220101_SpiralDrill : FRAGMENT -> URP particle shader, Blend One OneMinusSrcAlpha (premultiplied), ZWrite Off =====",
          "// 螺旋疾风钻头（美术提案）。一张 Stretched Billboard 面片铺满整条直线：vUv.y 0 = 武器端，1 = 钻尖；vUv.x = 横截面。",
          "// 3 条扭转的风带 = 绕轴螺旋的侧视投影 x = R·cos(θ)，θ = 2π·turns·u − spin·t + k·120°；朝镜头一侧（sin θ > 0）更亮。",
          "// 生命分段（vAge = AgePercent）：0 → _Form 钻尖从武器冲到直线末端（成形）；→ _HoldEnd 满长度高速旋转；→ _UnwindEnd 风带松开变粗、",
          "// 断成一截截风痕并淡出；→ 1 只剩一线暗钢撕裂（预乘 Alpha：同一张面片既能加亮风带，也能压暗背景，不另开发射器）。",
          "// 顿帧：主目标命中后旋转停 _Stop 秒（_ImpT = 命中时刻，秒），模拟 hit-stop；不动镜头。",
          "uniform float _Intensity;",
          "uniform float _Form;",
          "uniform float _HoldEnd;",
          "uniform float _UnwindEnd;",
          "uniform float _Life;",
          "uniform float _ImpT;",
          "uniform float _Stop;",
          "uniform float _Spin;",
          "uniform float _Turns;",
          "uniform vec3 _RibbonColor;",
          "uniform vec3 _CoreColor;",
          "uniform vec3 _DarkColor;",
          "varying vec2 vUv;",
          "varying vec4 vColor;",
          "varying float vAge;",
          "void main() {",
          "    float u = vUv.y;",
          "    float x = (vUv.x - 0.5) * 2.0;",
          "    float t = vAge * _Life;",
          "    float front = clamp(vAge / _Form, 0.0, 1.0);                       // 钻尖位置",
          "    float un = clamp((vAge - _HoldEnd) / max(1e-4, _UnwindEnd - _HoldEnd), 0.0, 1.0);   // 松开 0..1",
          "    float tear = clamp((vAge - _HoldEnd) / max(1e-4, 1.0 - _HoldEnd), 0.0, 1.0);        // 撕裂淡出 0..1",
          "    if (u > front + 0.002) discard;",
          "    // 轮廓：圆柱 + 尖锥钻头（末端 18%）+ 武器端收口；松开时变粗",
          "    float prof = clamp((front - u) / 0.18, 0.0, 1.0);",
          "    float R = 0.82 * mix(prof, sqrt(prof), 0.35) * smoothstep(0.0, 0.05, u) * (1.0 + un * 0.35);",
          "    float ts = t - clamp(t - _ImpT, 0.0, _Stop);                       // 命中顿帧：旋转停一下",
          "    float ph = 6.2831853 * _Spin * ts;",
          "    float emis = 0.0;",
          "    for (int k = 0; k < 3; k++) {",
          "        float th = 6.2831853 * _Turns * u - ph + float(k) * 2.0943951 - un * 2.5 * u;",
          "        float cx = R * cos(th);",
          "        float facing = smoothstep(-0.35, 0.35, sin(th));",
          "        float w = (0.05 + 0.11 * abs(sin(th))) * max(R, 0.08);",
          "        float rib = exp(-pow((x - cx) / w, 2.0)) * mix(0.3, 1.0, facing);",
          "        float dash = smoothstep(0.25, 0.6, fract(u * 6.0 + float(k) * 0.37 + ph * 0.08));",
          "        emis += rib * mix(1.0, dash, smoothstep(0.0, 0.45, un));",
          "    }",
          "    float alive = 1.0 - smoothstep(0.35, 1.0, un);",
          "    float core = exp(-x * x / max(1e-3, 0.06 * R * R)) * 0.45 * step(0.001, R) * (1.0 - un);",
          "    float tip = exp(-pow((u - front) * 30.0, 2.0)) * exp(-x * x * 40.0) * mix(1.6, 0.7, step(0.999, front)) * (1.0 - un);",
          "    float inside = 1.0 - smoothstep(R * 0.75, R + 0.02, abs(x));",
          "    float dark = inside * 0.6 * (1.0 - tear);",
          "    vec3 col = (_RibbonColor * emis * alive + _CoreColor * (core + tip)) * _Intensity * vColor.a;",
          "    float a = clamp(dark * vColor.a, 0.0, 1.0);",
          "    gl_FragColor = vec4(_DarkColor * a + col, a);",
          "}"
        ]
      },
      "unity": "预乘 Alpha（Blend One OneMinusSrcAlpha）：风带加亮、钻身和撕裂压暗，同一张面片。"
    },
    "M_220101_ShockRing": {
      "shader": "VFX/220101_ShockRing",
      "blend": {
        "mode": "Additive",
        "src": "One",
        "dst": "One"
      },
      "zWrite": false,
      "zTest": "Always",
      "cull": "Off",
      "renderQueue": "Transparent",
      "properties": {
        "_Intensity": 1.1
      },
      "glsl": {
        "vertex": [
          "// Mesh 模式（Quad）：粒子位置 / 缩放 / rotation.y 由 ParticleSystemRenderer 处理；这里只是标准变换。",
          "varying vec2 vUv;",
          "void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }"
        ],
        "fragment": [
          "// ===== VFX/220101_ShockRing : FRAGMENT -> URP particle shader (Mesh Quad, 垂直于钻头轴线), Blend One One, ZWrite Off, ZTest Always =====",
          "// 径向冲击环：一圈锐利细环 + 一层很淡的内盘。半径扩张靠 sizeOverLifetime，淡出靠 colorOverLifetime（_ParticleColor = 粒子颜色）。",
          "uniform float _Intensity;",
          "uniform vec4 _ParticleColor;",
          "varying vec2 vUv;",
          "void main() {",
          "    vec2 p = (vUv - 0.5) * 2.0;",
          "    float r = length(p);",
          "    float ring = exp(-pow((r - 0.86) * 16.0, 2.0));",
          "    float inner = (1.0 - smoothstep(0.0, 0.86, r)) * 0.12;",
          "    float a = clamp((ring + inner) * _ParticleColor.a, 0.0, 1.0);",
          "    gl_FragColor = vec4(_ParticleColor.rgb * a * _Intensity, a);",
          "}"
        ]
      },
      "unity": "Mesh 渲染（Quad），环面垂直于钻头轴线；ZTest Always。"
    },
    "M_220101_StarGlint": {
      "shader": "VFX/220101_StarGlint",
      "blend": {
        "mode": "Additive",
        "src": "One",
        "dst": "One"
      },
      "zWrite": false,
      "cull": "Off",
      "renderQueue": "Transparent",
      "properties": {
        "_Intensity": 0.9,
        "_Stretch": 1.2
      },
      "glsl": {
        "vertex": [
          "// Shared particle vertex stage (see shaderLibrary.VFXParticleVertex).",
          "#include \"VFXParticleVertex\""
        ],
        "fragment": [
          "// ===== VFX/220101_StarGlint : FRAGMENT -> URP particle shader, Blend One One, ZWrite Off =====",
          "// 程序化四芒星：沿 uv.x 的长芒（突刺方向）+ 短竖芒 + 小核。_Stretch 控制长芒长度。",
          "uniform float _Intensity;",
          "uniform float _Stretch;",
          "varying vec2 vUv;",
          "varying vec4 vColor;",
          "void main() {",
          "    vec2 p = (vUv - 0.5) * 2.0;",
          "    float h = exp(-abs(p.y) * 38.0) * exp(-abs(p.x) * (4.0 / _Stretch));",
          "    float v = exp(-abs(p.x) * 34.0) * exp(-abs(p.y) * 7.0) * 0.55;",
          "    float core = exp(-dot(p, p) * 26.0) * 0.8;",
          "    float m = clamp(h + v + core, 0.0, 1.0) * (1.0 - smoothstep(0.85, 1.0, length(p)));",
          "    float a = m * vColor.a;",
          "    gl_FragColor = vec4(vColor.rgb * a * _Intensity, a);",
          "}"
        ]
      }
    },
    "M_220101_HitGlowTop": {
      "shader": "VFX/ParticleAdditive",
      "blend": {
        "mode": "Additive",
        "src": "One",
        "dst": "One"
      },
      "zWrite": false,
      "cull": "Off",
      "renderQueue": "Transparent",
      "properties": {
        "_MainTex": "ST_Glow",
        "_Intensity": 1.8,
        "_HotColor": "#fff4dc",
        "_HotBoost": 1
      },
      "glsl": {
        "vertex": [
          "// Shared particle vertex stage (see shaderLibrary.VFXParticleVertex).",
          "#include \"VFXParticleVertex\""
        ],
        "fragment": [
          "// ===== VFX/ParticleAdditive : FRAGMENT  ->  URP particle shader, Blend One One, ZWrite Off =====",
          "// _MainTex: R = intensity, A = mask (procedural flipbook atlas). Flipbook blending = lerp of 2 frames.",
          "uniform sampler2D _MainTex;           // TEXTURE2D(_MainTex); SAMPLER(sampler_MainTex);",
          "uniform float _Intensity;",
          "uniform vec3  _HotColor;              // [HDR] colour of the hottest texels",
          "uniform float _HotBoost;",
          "",
          "varying vec2  vUv0;",
          "varying vec2  vUv1;",
          "varying float vBlend;",
          "varying vec4  vColor;",
          "",
          "void main() {",
          "    // URP: half4 t = lerp(SAMPLE_TEXTURE2D(_MainTex, sampler_MainTex, uv0), SAMPLE_TEXTURE2D(..., uv1), animBlend);",
          "    vec4 t = mix(texture2D(_MainTex, vUv0), texture2D(_MainTex, vUv1), vBlend);",
          "    float m = t.r;",
          "    float a = clamp(t.a * vColor.a, 0.0, 1.0);",
          "    vec3 col = vColor.rgb * m * _Intensity + _HotColor * pow(m, 4.0) * _HotBoost * vColor.a;",
          "    gl_FragColor = vec4(col * a, a);  // premultiplied -> Blend One One",
          "}"
        ]
      },
      "zTest": "Always",
      "unity": "= 共用 SM_Glow，只把 ZTest 改成 Always：穿透时短闪在目标身体里面，不这样会被假人 / 模型挡住。"
    },
    "M_220101_StarGlintTop": {
      "shader": "VFX/220101_StarGlint",
      "blend": {
        "mode": "Additive",
        "src": "One",
        "dst": "One"
      },
      "zWrite": false,
      "cull": "Off",
      "renderQueue": "Transparent",
      "properties": {
        "_Intensity": 1.1,
        "_Stretch": 2.2
      },
      "glsl": {
        "vertex": [
          "// Shared particle vertex stage (see shaderLibrary.VFXParticleVertex).",
          "#include \"VFXParticleVertex\""
        ],
        "fragment": [
          "// ===== VFX/220101_StarGlint : FRAGMENT -> URP particle shader, Blend One One, ZWrite Off =====",
          "// 程序化四芒星：沿 uv.x 的长芒（突刺方向）+ 短竖芒 + 小核。_Stretch 控制长芒长度。",
          "uniform float _Intensity;",
          "uniform float _Stretch;",
          "varying vec2 vUv;",
          "varying vec4 vColor;",
          "void main() {",
          "    vec2 p = (vUv - 0.5) * 2.0;",
          "    float h = exp(-abs(p.y) * 38.0) * exp(-abs(p.x) * (4.0 / _Stretch));",
          "    float v = exp(-abs(p.x) * 34.0) * exp(-abs(p.y) * 7.0) * 0.55;",
          "    float core = exp(-dot(p, p) * 26.0) * 0.8;",
          "    float m = clamp(h + v + core, 0.0, 1.0) * (1.0 - smoothstep(0.85, 1.0, length(p)));",
          "    float a = m * vColor.a;",
          "    gl_FragColor = vec4(vColor.rgb * a * _Intensity, a);",
          "}"
        ]
      },
      "zTest": "Always",
      "unity": "ZTest Always：穿刺星贴在目标身上，0.1 s 极短，不被目标模型挡住。"
    },
    "M_220101_ShatterSigil": {
      "shader": "VFX/220101_ShatterSigil",
      "blend": {
        "mode": "Additive",
        "src": "One",
        "dst": "One"
      },
      "zWrite": false,
      "cull": "Off",
      "renderQueue": "Transparent",
      "properties": {
        "_Intensity": 0.8,
        "_RingRadius": 0.72
      },
      "glsl": {
        "vertex": [
          "// Shared particle vertex stage (see shaderLibrary.VFXParticleVertex).",
          "#include \"VFXParticleVertex\""
        ],
        "fragment": [
          "// ===== VFX/220101_ShatterSigil : FRAGMENT -> URP particle shader, Blend One One, ZWrite Off, ZTest Always =====",
          "// 魔灵碎星印（美术提案）：断开的细环 + 5 道从中心炸开的尖裂纹，裂纹在生命前 18% 由内向外长出，之后整体淡出。",
          "// vAge = AgePercent（Custom Vertex Stream），vSeed = StableRandom.x（每次命中裂纹角度不同）。",
          "uniform float _Intensity;",
          "uniform float _RingRadius;",
          "varying vec2 vUv;",
          "varying vec4 vColor;",
          "varying float vAge;",
          "varying float vSeed;",
          "void main() {",
          "    vec2 p = (vUv - 0.5) * 2.0;",
          "    float r = length(p);",
          "    float ang = atan(p.y, p.x) / 6.2831853 + 0.5 + vSeed;",
          "    float grow = smoothstep(0.0, 0.18, vAge);",
          "    float d = abs(fract(ang * 5.0) - 0.5) * 2.0;",
          "    float wedge = 1.0 - smoothstep(0.0, 0.10 * (1.0 - r) + 0.012, d * r);",
          "    float rays = wedge * step(0.08, r) * (1.0 - smoothstep(0.55 * grow, 0.62 * grow + 0.01, r));",
          "    float ring = exp(-pow((r - _RingRadius * mix(0.7, 1.0, grow)) * 30.0, 2.0));",
          "    float gaps = step(0.28, fract(ang * 6.0 + vSeed * 3.0));",
          "    float m = clamp(rays + ring * gaps * 0.7, 0.0, 1.0) * (1.0 - smoothstep(0.92, 1.0, r));",
          "    float a = m * vColor.a;",
          "    gl_FragColor = vec4(vColor.rgb * a * _Intensity, a);",
          "}"
        ]
      },
      "zTest": "Always",
      "unity": "ZTest Always：碎星印贴在目标胸口，低 α，0.55 s。"
    }
  },
  "actors": [
    {
      "kind": "enemy",
      "position": [
        1.55,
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
        1.55,
        0,
        -1.5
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
      "text": "主目标 @ 1.55 m",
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
      "text": "界外（直线外不受击）",
      "position": [
        1.55,
        2.1,
        -1.5
      ]
    },
    {
      "text": "沿线目标 @ 2.10 m（硬闪 + 冲击环 + 碎屑）",
      "position": [
        2.1,
        2.6,
        0
      ]
    },
    {
      "text": "沿线目标 @ 2.10 m（硬闪 + 冲击环 + 碎屑）",
      "position": [
        2.1,
        -20,
        0
      ]
    }
  ],
  "previewCamera": {
    "target": [
      1.4,
      0.95,
      0
    ],
    "dist": 4.4,
    "el": 50,
    "az": -18
  },
  "emitters": [
    {
      "name": "Cast_Glint",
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
          0.1,
          0.1
        ],
        "startSpeed": [
          0,
          0
        ],
        "startSize": [
          0.6,
          0.6
        ],
        "startRotation": [
          0,
          0
        ],
        "startColor": {
          "min": "#e6f6ff",
          "max": "#e6f6ff",
          "alpha": 0.9
        },
        "gravityModifier": 0,
        "simulationSpace": "Local",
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
              "color": "#9fd0ff"
            },
            {
              "t": 0.6,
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
              "t": 0.35,
              "alpha": 0.75
            },
            {
              "t": 0.7,
              "alpha": 0.9
            },
            {
              "t": 1,
              "alpha": 1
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
              "v": 0.3
            },
            {
              "t": 0.6,
              "v": 1.1
            },
            {
              "t": 0.72,
              "v": 1.15
            },
            {
              "t": 1,
              "v": 0.12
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
        "renderMode": "Billboard",
        "mesh": "Quad",
        "material": "M_220101_StarGlint",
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
        "_Intensity": 1,
        "_Stretch": 1.3
      }
    },
    {
      "name": "Drill_Core",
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
          0.5,
          0.5
        ],
        "startSpeed": [
          0.01,
          0.01
        ],
        "startSize": [
          0.5,
          0.5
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
        "material": "M_220101_SpiralDrill",
        "trailMaterial": "SM_Trail",
        "blendMode": "Additive",
        "sortingOrder": 5,
        "lengthScale": 3.8,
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
        "_Intensity": 1.25,
        "_Spin": 6,
        "_Turns": 4,
        "_Stop": 0.035,
        "_Form": 0.12,
        "_HoldEnd": 0.36,
        "_UnwindEnd": 0.6799999999999999,
        "_Life": 0.5,
        "_ImpT": 0.034736842105263156
      }
    },
    {
      "name": "Drill_Streaks",
      "enabled": true,
      "role": "projectile",
      "parent": "Weapon_R",
      "playOn": "Launch",
      "stopOn": {
        "event": "None",
        "behavior": "StopEmitting"
      },
      "main": {
        "duration": 0.18,
        "looping": false,
        "startDelay": 0,
        "startLifetime": [
          0.105,
          0.105
        ],
        "startSpeed": [
          0,
          0
        ],
        "startSize": [
          0.03,
          0.045
        ],
        "startRotation": [
          0,
          0
        ],
        "startColor": {
          "min": "#e6f6ff",
          "max": "#9fd0ff",
          "alpha": 1
        },
        "gravityModifier": 0,
        "simulationSpace": "World",
        "maxParticles": 24
      },
      "emission": {
        "enabled": true,
        "rateOverTime": 130,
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
              "t": 0.6,
              "color": "#9fd0ff"
            },
            {
              "t": 1,
              "color": "#7fa8b8"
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
              "t": 0.75,
              "alpha": 0.8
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
        "material": "SM_Spark",
        "trailMaterial": "SM_Trail",
        "blendMode": "Additive",
        "sortingOrder": 7,
        "lengthScale": 1,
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
        "durationStart": 0.1,
        "durationEnd": 0.1,
        "accelWindow": 1,
        "turns": 1.4,
        "startRadius": 0.2,
        "endRadius": 0.05,
        "radiusShrinkOverTime": 0,
        "radiusPower": 6,
        "spinPower": 1,
        "strands": 3,
        "strandJitter": 0.35,
        "spinRate": 6,
        "spinRateAccel": 0,
        "travelPower": 1,
        "blendIn": 0.06,
        "endSizeScale": 0.5,
        "fadeOutStart": 0.8,
        "clockwise": false
      },
      "materialOverrides": {
        "_Intensity": 1.3
      }
    },
    {
      "preset": "Hit_Common",
      "name": "Impact_Hit",
      "parent": "PassHit",
      "playOn": "Impact",
      "role": "impact",
      "repeat": {
        "count": 2,
        "interval": 0.0342
      },
      "override": {
        "main": {
          "startColor": {
            "min": "#e6f6ff",
            "max": "#fff0dc",
            "alpha": 1
          }
        }
      }
    },
    {
      "name": "Impact_Ring",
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
          0.14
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
          90,
          90
        ],
        "startColor": {
          "min": "#e6f6ff",
          "max": "#e6f6ff",
          "alpha": 1
        },
        "gravityModifier": 0,
        "simulationSpace": "World",
        "maxParticles": 4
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
            "cycles": 2,
            "interval": 0.0342,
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
              "t": 0.4,
              "color": "#9fd0ff"
            },
            {
              "t": 1,
              "color": "#7fa8b8"
            }
          ],
          "alphaKeys": [
            {
              "t": 0,
              "alpha": 1
            },
            {
              "t": 0.25,
              "alpha": 0.9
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
              "v": 0.25
            },
            {
              "t": 0.35,
              "v": 0.8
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
        "renderMode": "Mesh",
        "mesh": "Quad",
        "material": "M_220101_ShockRing",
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
        "_Intensity": 1.1
      }
    },
    {
      "name": "Impact_PierceStar",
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
          0.12,
          0.12
        ],
        "startSpeed": [
          0,
          0
        ],
        "startSize": [
          1.1,
          1.1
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
        "simulationSpace": "Local",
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
              "t": 0.4,
              "color": "#ffffff"
            },
            {
              "t": 1,
              "color": "#9fd0ff"
            }
          ],
          "alphaKeys": [
            {
              "t": 0,
              "alpha": 1
            },
            {
              "t": 0.3,
              "alpha": 1
            },
            {
              "t": 0.42,
              "alpha": 0.5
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
              "t": 0.3,
              "v": 1.05
            },
            {
              "t": 1,
              "v": 1.15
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
        "renderMode": "Billboard",
        "mesh": "Quad",
        "material": "M_220101_StarGlintTop",
        "trailMaterial": "SM_Trail",
        "blendMode": "Additive",
        "sortingOrder": 9,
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
        "_Intensity": 1.35,
        "_Stretch": 2.4
      }
    },
    {
      "name": "Impact_Shards",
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
          0.22,
          0.36
        ],
        "startSpeed": [
          2.6,
          4
        ],
        "startSize": [
          0.04,
          0.065
        ],
        "startRotation": [
          0,
          0
        ],
        "startColor": {
          "min": "#e6f6ff",
          "max": "#9fd0ff",
          "alpha": 1
        },
        "gravityModifier": 0,
        "simulationSpace": "World",
        "maxParticles": 12
      },
      "emission": {
        "enabled": true,
        "rateOverTime": 0,
        "rateOverDistance": 0,
        "bursts": [
          {
            "time": 0,
            "count": [
              10,
              10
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
        "radius": 0.12,
        "radiusThickness": 0.2,
        "angle": 28,
        "arc": 360,
        "boxSize": [
          1,
          1,
          1
        ],
        "position": [
          0.25,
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
        "enabled": true,
        "linear": [
          0,
          0,
          0
        ],
        "orbital": [
          22,
          0,
          0
        ],
        "radial": 0,
        "space": "World"
      },
      "limitVelocityOverLifetime": {
        "enabled": true,
        "limit": 1,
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
              "t": 0.5,
              "color": "#9fd0ff"
            },
            {
              "t": 1,
              "color": "#7fa8b8"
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
              "v": 0.3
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
        "material": "SM_Spark",
        "trailMaterial": "SM_Trail",
        "blendMode": "Additive",
        "sortingOrder": 7,
        "lengthScale": 2,
        "velocityScale": 0.04,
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
        "_Intensity": 1.6
      }
    },
    {
      "name": "Impact_Sigil",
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
        "startDelay": 0.03,
        "startLifetime": [
          0.55,
          0.55
        ],
        "startSpeed": [
          0,
          0
        ],
        "startSize": [
          0.7,
          0.7
        ],
        "startRotation": [
          0,
          0
        ],
        "startColor": {
          "min": "#9fd0ff",
          "max": "#9fd0ff",
          "alpha": 0.75
        },
        "gravityModifier": 0,
        "simulationSpace": "Local",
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
              "t": 0.25,
              "color": "#9fd0ff"
            },
            {
              "t": 1,
              "color": "#7fa8b8"
            }
          ],
          "alphaKeys": [
            {
              "t": 0,
              "alpha": 1
            },
            {
              "t": 0.3,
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
              "v": 0.85
            },
            {
              "t": 0.2,
              "v": 1
            },
            {
              "t": 1,
              "v": 1.04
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
        "renderMode": "Billboard",
        "mesh": "Quad",
        "material": "M_220101_ShatterSigil",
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
        "_Intensity": 0.8
      }
    },
    {
      "name": "Linger_Residue",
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
        "startDelay": 0.06,
        "startLifetime": [
          0.44999999999999996,
          0.6
        ],
        "startSpeed": [
          0.1,
          0.25
        ],
        "startSize": [
          0.16,
          0.26
        ],
        "startRotation": [
          0,
          360
        ],
        "startColor": {
          "min": "#2e3a42",
          "max": "#1a2026",
          "alpha": 1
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
              4,
              4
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
        "radius": 0.08,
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
        "enabled": true,
        "linear": [
          0.12,
          0.28,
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
              "color": "#bbbbbb"
            }
          ],
          "alphaKeys": [
            {
              "t": 0,
              "alpha": 0
            },
            {
              "t": 0.15,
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
              "v": 1.6
            }
          ]
        }
      },
      "rotationOverLifetime": {
        "enabled": true,
        "angularVelocity": [
          -40,
          40
        ]
      },
      "noise": {
        "enabled": true,
        "strength": 0.15,
        "frequency": 1.2,
        "scrollSpeed": 0.4,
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
              "v": 0.2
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
        "sortingOrder": 3,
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
        "_GlowColor": "#5f86a8",
        "_GlowIntensity": 0.8,
        "_GlowFalloff": 2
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
          "_FillAlpha": 0.06,
          "_EdgeAlpha": 0.3,
          "_EdgeWidth": 0.06
        }
      }
    }
  ]
}
);
