// skills/220101_致命爆发/220101.js — 致命爆发（轮 · normal · vfxStatus = draft）
// 由 skills/220101_致命爆发/src/build.mjs 生成（node 运行）；也可以在预览器里调好后 "Export effect file" 覆盖保存。
// 只做技能本体与命中（模型 / 动作未同步）。时间、颜色、数量均为美术提案；机制只按 brief：1 × 2 m 窄直线，打沿线敌人。
VFX.register(
{
  "format": "vfx-def/1.0",
  "id": "220101",
  "name": "致命爆发 Lethal Burst",
  "skill": "220101",
  "tier": "normal",
  "vfxStatus": "draft",
  "description": "轮·主攻单体（normal，提案）。只做技能本体和命中，不含角色模型 / 动作。武器尖端 0.16 s 冷白四芒星蓄势 → 一根冷白刺光沿 1 × 2 m 窄直线 0.08 s 刺穿（身后极细刃光 + 一道暗钢色“撕裂”）→ 命中：刃光短闪 + 拉长的穿刺星 + 9 片星蓝碎晶向穿出方向迸出 + 一枚魔灵碎星印（断环 + 五道裂纹）→ 0.7 s 暗钢色魔气残留。无灯光、无震屏、无贴花。时间与表现均为美术提案；机制只按 brief：战轮击出长 2 m、宽 1 m 的窄直线冲击，打沿线敌人。",
  "unityMapping": {
    "target": "Unity URP 2022.3, Shuriken ParticleSystem + hand-written HLSL; ET skill timeline events",
    "units": "meters, seconds, degrees; colours sRGB hex. Y-up right-handed (three.js) -> Unity: negate Z.",
    "events": "timeline.eventTimes = ET 技能事件（相对 Cast 的秒数，提案）：Cast（开始蓄势）/ Launch（出刺，动作出手帧）/ Impact（刺尖到达目标 = 伤害结算帧；命中表现只在结算命中时播放）。",
    "attachPoints": "Weapon_R = 主手武器尖端挂点（战轮刃口；预览里没有角色，放在 [0.45, 1.25, 0.15]）；TargetChest = 目标 Chest 挂点；LineEnd = 沿施法者正前方、直线末端（身前 0.35 + 2 m）的空节点，暗裂从这里向后拉到武器；Area0 = 逻辑直线中心（只用于预览）。",
    "pierce": "Launch_Pierce：1 颗粒子，World 空间，velocityOverLifetime.linear = (LineEnd - Weapon_R) / thrustDuration（Unity 里在 Play 前按实际挂点算一次，或用脚本把粒子沿 Weapon_R→LineEnd 插值），renderMode Stretched Billboard，Trails 模块 lifetime 0.1。",
    "darkRift": "Launch_DarkRift：Alpha Blended 的暗色拉长面片，从 LineEnd 向 Weapon_R 方向铺满整条刺痕（Stretched Billboard，lengthScale 让长度 ≈ 刺痕长度；Unity 可改成一张 Mesh 面片沿刺痕方向缩放）。它压暗背景而不是加亮，不计入泛光。",
    "materials": "M_220101_StarGlint / M_220101_StarGlintTop（ZTest Always）/ M_220101_ShatterSigil（ZTest Always）是本技能专属的程序化 shader，GLSL 在 materials[].glsl，按注释翻译成 URP HLSL。vAge/vSeed = Custom Vertex Streams AgePercent / StableRandom.x。",
    "hitOnly": "skillParams.hitOnly 只是预览开关（只看命中段），Unity 不需要。",
    "curves": "Curve keys linear. Gradient keys = GradientColorKey/AlphaKey."
  },
  "seed": 2201,
  "timeline": {
    "castTime": 0,
    "travelTime": 0,
    "impactLinger": 0.7,
    "loopPause": 0.6,
    "events": [
      "Cast",
      "Launch",
      "Impact"
    ],
    "eventTimes": {
      "Cast": 0,
      "Launch": 0.16,
      "Impact": 0.206
    },
    "phases": [
      {
        "name": "1 蓄势 Cast（刃尖星光）",
        "at": 0
      },
      {
        "name": "2 突刺 Launch（刺光沿直线）",
        "event": "Launch"
      },
      {
        "name": "3 命中 Impact（穿刺·碎晶·碎星印）",
        "event": "Impact"
      },
      {
        "name": "4 残留（魔气散去）",
        "at": 0.356
      },
      {
        "name": "(循环间隔)",
        "at": 0.9059999999999999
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
        1.25,
        0.15
      ]
    },
    "LineEnd": {
      "position": [
        2.35,
        0.991,
        -0.109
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
                -0.075,
                -0.075
              ]
            },
            {
              "t": 0.0508,
              "v": [
                0.55,
                -0.075,
                -0.075
              ]
            },
            {
              "t": 0.0513,
              "v": [
                1.1,
                -0.15,
                -0.15
              ]
            },
            {
              "t": 1.085,
              "v": [
                1.1,
                -0.15,
                -0.15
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
      "parent": "Target",
      "localPosition": [
        0,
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
    "windup": 0.16,
    "thrustDuration": 0.08,
    "bladeColor": "#e6f6ff",
    "sigilSize": 0.7,
    "residueDuration": 0.7,
    "lineTargets": 2,
    "hitOnly": 0
  },
  "skillParamsMeta": {
    "windup": {
      "label": "蓄势时长（到出刺）",
      "unit": "s",
      "min": 0.05,
      "max": 0.4,
      "step": 0.01
    },
    "thrustDuration": {
      "label": "刺光走完直线的时间",
      "unit": "s",
      "min": 0.04,
      "max": 0.2,
      "step": 0.01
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
      "path": "timeline.phases[3].at",
      "expr": "((hitOnly >= 0.5 ? 0.02 : windup) + thrustDuration * ((lineTargets >= 3 ? 1.0 : 1.55) - 0.45) / 1.9000) + 0.15"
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
      "path": "emitters[Launch_Pierce].enabled",
      "expr": "hitOnly < 0.5"
    },
    {
      "path": "emitters[Launch_DarkRift].enabled",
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
      "path": "emitters[Launch_Pierce].main.startLifetime.0",
      "expr": "thrustDuration"
    },
    {
      "path": "emitters[Launch_Pierce].main.startLifetime.1",
      "expr": "thrustDuration"
    },
    {
      "path": "emitters[Launch_Pierce].velocityOverLifetime.linear.0",
      "expr": "1.9000 / thrustDuration"
    },
    {
      "path": "emitters[Launch_Pierce].velocityOverLifetime.linear.1",
      "expr": "-0.2591 / thrustDuration"
    },
    {
      "path": "emitters[Launch_Pierce].velocityOverLifetime.linear.2",
      "expr": "-0.2591 / thrustDuration"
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
      "path": "emitters[Launch_Pierce].main.startColor.min",
      "expr": "bladeColor"
    },
    {
      "path": "emitters[Launch_Pierce].main.startColor.max",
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
      "expr": "'主目标 @ ' + (lineTargets >= 3 ? 1.0 : 1.55).toFixed(2) + ' m（第一个被刺中：完整命中）'"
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
      "expr": "'沿线目标 @ ' + (lineTargets >= 3 ? '1.55' : '2.10') + ' m（短闪 + 碎火花）'"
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
      "expr": "0.8"
    },
    {
      "path": "emitters[Impact_Hit/Flash].main.startSize.1",
      "expr": "0.8"
    },
    {
      "path": "emitters[Impact_Hit/Sparks].main.startSpeed.0",
      "expr": "1.4"
    },
    {
      "path": "emitters[Impact_Hit/Sparks].main.startSpeed.1",
      "expr": "2.6"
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
        "_Intensity": 1.2,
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
          "    // 5 道尖裂纹：楔形，越往外越细",
          "    float d = abs(fract(ang * 5.0) - 0.5) * 2.0;",
          "    float wedge = 1.0 - smoothstep(0.0, 0.10 * (1.0 - r) + 0.012, d * r);",
          "    float rays = wedge * step(0.08, r) * (1.0 - smoothstep(0.55 * grow, 0.62 * grow + 0.01, r));",
          "    // 断环：6 段，段间留缺口",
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
      "text": "目标假人 @ 1.55 m",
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
      "text": "沿线目标 @ 2.10 m（短闪 + 碎火花）",
      "position": [
        2.1,
        2.6,
        0
      ]
    },
    {
      "text": "沿线目标 @ 2.10 m（短闪 + 碎火花）",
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
      0.8,
      -0.4
    ],
    "dist": 5,
    "el": 64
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
        "startDelay": 0.02,
        "startLifetime": [
          0.16,
          0.16
        ],
        "startSpeed": [
          0,
          0
        ],
        "startSize": [
          0.55,
          0.55
        ],
        "startRotation": [
          0,
          0
        ],
        "startColor": {
          "min": "#e6f6ff",
          "max": "#e6f6ff",
          "alpha": 0.85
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
              "t": 0.8,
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
              "t": 0.6,
              "alpha": 0.7
            },
            {
              "t": 0.9,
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
              "v": 0.25
            },
            {
              "t": 0.85,
              "v": 1
            },
            {
              "t": 1,
              "v": 0.6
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
        "_Intensity": 0.9,
        "_Stretch": 1.2
      }
    },
    {
      "name": "Launch_Pierce",
      "enabled": true,
      "role": "projectile",
      "parent": "Weapon_R",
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
          0.08,
          0.08
        ],
        "startSpeed": [
          0,
          0
        ],
        "startSize": [
          0.09,
          0.09
        ],
        "startRotation": [
          0,
          0
        ],
        "startColor": {
          "min": "#e6f6ff",
          "max": "#e6f6ff",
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
        "enabled": true,
        "linear": [
          23.75,
          -3.239,
          -3.239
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
              "color": "#e6f6ff"
            }
          ],
          "alphaKeys": [
            {
              "t": 0,
              "alpha": 1
            },
            {
              "t": 0.85,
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
        "enabled": false,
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
        "enabled": true,
        "mode": "Particles",
        "ratio": 1,
        "lifetime": 0.14,
        "minVertexDistance": 0.03,
        "widthMultiplier": 0.55,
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
              "alpha": 0.9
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
        "lengthScale": 3,
        "velocityScale": 0.025,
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
        "_Intensity": 2.2
      }
    },
    {
      "name": "Launch_DarkRift",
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
        "startDelay": 0.03,
        "startLifetime": [
          0.42,
          0.42
        ],
        "startSpeed": [
          0.01,
          0.01
        ],
        "startSize": [
          0.24,
          0.24
        ],
        "startRotation": [
          0,
          0
        ],
        "startColor": {
          "min": "#1a2129",
          "max": "#0c1014",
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
          7.69,
          97.77,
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
              "alpha": 0.85
            },
            {
              "t": 0.5,
              "alpha": 0.55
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
              "v": 0.55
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
              "v": 0
            }
          ]
        },
        "startFrame": [
          3,
          3
        ],
        "cycleCount": 1,
        "flipbookBlending": false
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
        "material": "SM_Smoke",
        "trailMaterial": "SM_Trail",
        "blendMode": "AlphaBlended",
        "sortingOrder": 2,
        "lengthScale": 7.66,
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
        "_GlowIntensity": 0.9,
        "_GlowFalloff": 1.5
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
            "alpha": 0.8
          }
        }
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
          0.1,
          0.1
        ],
        "startSpeed": [
          0,
          0
        ],
        "startSize": [
          0.9,
          0.9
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
              "t": 0.3,
              "v": 1
            },
            {
              "t": 1,
              "v": 1.1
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
        "_Intensity": 1.1,
        "_Stretch": 2.2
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
          0.2,
          0.34
        ],
        "startSpeed": [
          4,
          7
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
              9,
              9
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
        "radius": 0.04,
        "radiusThickness": 1,
        "angle": 32,
        "arc": 360,
        "boxSize": [
          1,
          1,
          1
        ],
        "position": [
          0.28,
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
        "limit": 1,
        "dampen": 0,
        "drag": 5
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
        "startDelay": 0.02,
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
        "startDelay": 0.05,
        "startLifetime": [
          0.5249999999999999,
          0.7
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
