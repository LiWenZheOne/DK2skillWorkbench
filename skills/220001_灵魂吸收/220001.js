// skills/220001_灵魂吸收/220001.js — 灵魂吸收（通用 · normal · vfxStatus = approved）
// 由 skills/220001_灵魂吸收/src/build.mjs 生成（node 运行）；也可以在预览器里调好后 "Export effect file" 覆盖保存。
// 时间、颜色、数量均为美术提案；机制只按 brief：3 m 内合格怪物尸体，魂流回到施法者，回蓝并消耗尸体。
VFX.register(
{
  "format": "vfx-def/1.0",
  "id": "220001",
  "name": "灵魂吸收 Soul Absorb",
  "skill": "220001",
  "tier": "normal",
  "vfxStatus": "approved",
  "description": "通用·辅助（normal）。对 3 m 内合格怪物尸体施放：施法者跨步抬手（右手高举到尸体一侧上方），手下起一个淡淡的螺旋吸口；尸体身上缓缓升起白色灵魂，自下而上卷进一条近乎竖直的螺旋，越转越快、越收越细，尸体随之消散；最后螺旋坍缩成一点进入手心，轻轻一闪，施法者身上一下克制的回蓝反馈。一次性施放、可被打断（Collapse 前打断：螺旋散开、尸体恢复、不回蓝）；回蓝在 Collapse 结算。全程低亮、无灯光、无残留。时间与表现均为美术提案（brief 只规定 3 m、来源/流向/尸体消失）。",
  "unityMapping": {
    "target": "Unity URP 2022.3, Shuriken ParticleSystem + hand-written HLSL; ET skill timeline events",
    "units": "meters, seconds, degrees; colours sRGB hex. Y-up right-handed (three.js) -> Unity: negate Z.",
    "events": "timeline.eventTimes = ET 技能事件：Cast(开始施法) / Rise(灵魂开始升起) / Pull(开始牵引) / Collapse(螺旋坍缩进手 = 结算回蓝，回蓝反馈同帧播放)。eventTimes 是相对 Cast 的秒数（提案）。一次性施放，不是引导。",
    "interrupt": "Interrupt（ET 打断事件，只在 Collapse 之前有效；之后忽略）：按各发射器 onInterrupt 处理 —— Clear = ps.Stop(true, StopEmittingAndClear)；Scatter = ps.Stop(true, StopEmitting) + VFXHelixAttractor 切到 scatter 模式：停止螺旋，给每颗粒子 velocity = random*scatterSpeed + (returnTo - pos)*returnStrength，按 drag 衰减，alpha 在 durationMin–max 秒内淡到 0 后 remainingLifetime = 0；Fade = 停止并在 duration 内淡出；playOn = Interrupt 的发射器（Interrupt_Puff）此刻 Play。尸体：props[].animate[].onInterrupt —— 从打断时刻的当前值在 duration 内平滑回到 to（_Dissolve → 0，尸体恢复完整，不消耗）。cancels 中的事件（Collapse）取消：坍缩、回蓝反馈与回蓝结算都不发生。",
    "attachPoints": "Hand_R = 施法者右手挂点（跨步抬手后在尸体一侧上方约 1.9 m 高）；Chest = 施法者胸口；HandVortexMouth = Hand_R 下方 0.32 m 的空节点（螺旋吸口朝下对着尸体）；Corpse = 尸体根节点；SoulGather = 尸体上方 0.55 m（螺旋轴起点）；SoulApex = 尸体上方 1.3 m、略偏向施法者（贝塞尔控制点：灵魂先竖直上升，再弯进高举的手）。",
    "pose": "hierarchy.*.anim 是预览用占位动作（跨步 + 抬手），Unity 里由角色施法动画驱动挂点，不需要移植 anim；只需保证动画在 Pull 之前把手抬到位（≈0.5 s），Collapse 后收手，打断时放下。",
    "helixPath": "自定义模块，Shuriken 没有。Unity 做法：给该 ParticleSystem 挂脚本 VFXHelixAttractor（LateUpdate 里 GetParticles/SetParticles，模拟空间 World）。每颗粒子：pullT = max(eventTime(pullOn) + rand*stagger, spawnTime + minHold)；到 pullT 时记录 P0(当前世界坐标)、θ0 = randomSeed*2π、dur = lerp(durationStart, durationEnd, k)、R0 = startRadius*lerp(1, 1-radiusShrinkOverTime, k)，其中 k = clamp01((pullT-eventTime(pullOn))/accelWindow) —— 存进 CustomData（Custom1 = P0.xyz + pullT，Custom2 = θ0, dur, R0）。之后 u = (t-pullT)/dur（u≥1 时 remainingLifetime=0 杀掉）；s = u^travelPower；A = axisFrom 世界坐标，B = target 世界坐标（每帧取，跟随手）；n = normalize(B-A)，轴 = axisFrom→target 的直线，或经过 axisControl 的二次贝塞尔 Bez(s)（本技能：自下而上竖直升起再弯进手），n = 轴切线；e1 = normalize(cross(n, Z))（|n.z|>0.9 时改用 X），e2 = cross(e1, n)；helix 中心用 Bez(s) 代替 A + (B-A)*s；R = lerp(R0, endRadius, s^radiusPower)；θ0 按 strands 分股（strand = floor(seed*strands)，θ0 = strand/strands*2π + jitter）；φ = 2π*(spinRate*τ + ½*spinRateAccel*τ²)，τ = t - eventTime(pullOn)（整条螺旋随时间越转越快）；θ = θ0 + 2π*turns*s^spinPower + φ；helix = A + (B-A)*s + R*(cosθ*e1 + sinθ*e2)；position = lerp(P0, helix, smoothstep(0, blendIn, u))；size *= lerp(1, endSizeScale, s)；alpha *= 1 - smoothstep(fadeOutStart, 1, u)。角速度 dθ/dt 随 s 增大（spinPower>1 且 travelPower>1），半径同时收小 = “越转越快、越转越小”。原生近似（不推荐）：velocityOverLifetime.orbital(绕轴) 曲线递增 + radial 负值曲线 + 朝手心的 linear/External Force，无法精确收进移动中的手。",
    "props": "props[] 不是粒子：Corpse 是怪物尸体本身（预览里用低模人形占位）。在 Unity 里给尸体的 SkinnedMeshRenderer 用 VFX/CorpseDissolve（或在原材质上加同样的 clip + 边缘），用 MaterialPropertyBlock 按 animate[] 的事件/时长驱动 _DrainGlow 与 _Dissolve；_Dissolve 到 1 后由逻辑回收尸体（尸体被消耗）。",
    "skillParams": "skillParams 是给策划/美术调的少数几个旋钮；paramBindings 用表达式把它们写进具体字段（预览器在加载和改参数时执行）。Unity 侧把 skillParams 做成特效控制器的 Inspector 字段，按同样的表达式在 Awake/Play 时写入各模块。",
    "curves": "Curve keys linear. Gradient keys = GradientColorKey/AlphaKey.",
    "textures": "ST_Glow / ST_Smoke 为程序化贴图，用 “Export textures PNG” 导出。"
  },
  "seed": 2201,
  "timeline": {
    "castTime": 0,
    "travelTime": 0,
    "impactLinger": 0.7,
    "loopPause": 0.6,
    "events": [
      "Cast",
      "Rise",
      "Pull",
      "Collapse",
      "Interrupt"
    ],
    "eventTimes": {
      "Cast": 0,
      "Rise": 0.25,
      "Pull": 0.85,
      "Collapse": 1.85
    },
    "phases": [
      {
        "name": "1 施放 Cast（手心螺旋起）",
        "at": 0
      },
      {
        "name": "2 升腾 Rise（灵魂从尸体升起）",
        "event": "Rise"
      },
      {
        "name": "3 牵引 Pull（螺旋吸取·尸体消散）",
        "event": "Pull"
      },
      {
        "name": "4 坍缩 Collapse（进手·此刻结算回蓝）",
        "event": "Collapse"
      },
      {
        "name": "(循环间隔)",
        "at": 2.55
      }
    ],
    "interrupt": {
      "event": "Interrupt",
      "validBefore": "Collapse",
      "cancels": [
        "Collapse"
      ],
      "note": "服务器打断（移动、受控、目标尸体失效等）在 Collapse 之前任意时刻触发 Interrupt：螺旋散开 0.3–0.4 s 内淡出（灵魂飘回尸体方向），手心螺旋立即断掉并留一小团消散的星雾，尸体溶解在 0.35 s 内倒回完整（尸体不被消耗），Collapse 被取消 → 不播坍缩、不播回蓝、不回蓝。Collapse 之后 Interrupt 无效（已结算）。预览：工具栏「⛔ 打断」或参数 autoInterruptAt。",
      "perEmitter": {
        "Cast_HandVortex": "Clear（立即清空）+ Interrupt_Puff",
        "Rise_SoulWisps": "Scatter → 飘回尸体并淡出",
        "Rise_SoulMotes": "Scatter → 飘回尸体并淡出",
        "Collapse_Point": "Fade 0.15 s",
        "Collapse_Pop": "不播（Collapse 取消）",
        "Collapse_Specks": "不播（Collapse 取消）",
        "Restore_Mana": "不播（Collapse 取消）",
        "props.Corpse": "_Dissolve / _DrainGlow 0.35 s 倒回 0"
      }
    }
  },
  "hierarchy": {
    "CastOrigin": {
      "position": [
        0,
        0,
        0
      ]
    },
    "Caster": {
      "position": [
        0,
        0,
        0
      ],
      "anim": [
        {
          "event": "Cast",
          "note": "跨步：0–0.4 s 向尸体迈出 stepDistance",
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
              "t": 0.4,
              "v": [
                0.7,
                0,
                0
              ]
            }
          ]
        }
      ]
    },
    "Shoulder_R": {
      "parent": "Caster",
      "localPosition": [
        0.05,
        1.45,
        0.22
      ]
    },
    "Hand_R": {
      "parent": "Caster",
      "localPosition": [
        0.35,
        0.95,
        0.3
      ],
      "anim": [
        {
          "event": "Cast",
          "note": "抬手：0.1–0.5 s 右手抬到高处、伸向尸体上方；打断时 0.35 s 放下",
          "keys": [
            {
              "t": 0.1,
              "v": [
                0,
                0,
                0
              ]
            },
            {
              "t": 0.5,
              "v": [
                0.2,
                0.95,
                -0.08
              ]
            }
          ],
          "onInterrupt": {
            "to": [
              0,
              0,
              0
            ],
            "duration": 0.35
          }
        },
        {
          "event": "Collapse",
          "note": "收手：坍缩后 0.25–0.65 s 放下",
          "keys": [
            {
              "t": 0.25,
              "v": [
                0,
                0,
                0
              ]
            },
            {
              "t": 0.65,
              "v": [
                -0.2,
                -0.95,
                0.08
              ]
            }
          ]
        }
      ]
    },
    "HandVortexMouth": {
      "parent": "Hand_R",
      "localPosition": [
        0.04,
        -0.32,
        0
      ]
    },
    "Chest": {
      "parent": "Caster",
      "localPosition": [
        0,
        1.15,
        0
      ]
    },
    "Corpse": {
      "position": [
        2,
        0,
        0
      ]
    },
    "SoulGather": {
      "parent": "Corpse",
      "localPosition": [
        0,
        0.55,
        0
      ]
    },
    "SoulApex": {
      "parent": "Corpse",
      "localPosition": [
        -0.2,
        1.3,
        0
      ]
    },
    "ImpactPoint": {
      "parent": "Caster",
      "localPosition": [
        0,
        1.15,
        0
      ]
    },
    "ImpactGround": {
      "position": [
        1,
        0.02,
        0
      ]
    }
  },
  "skillParams": {
    "castDistance": 2,
    "stepDistance": 0.7,
    "riseDuration": 0.6,
    "pullDuration": 1,
    "spiralTurns": 2,
    "startRadius": 0.5,
    "endRadius": 0.02,
    "spinAcceleration": 2.5,
    "soulCount": 32,
    "soulColor": "#e4efff",
    "dissolveDuration": 0.85,
    "autoInterruptAt": 0
  },
  "skillParamsMeta": {
    "castDistance": {
      "label": "施法距离（尸体位置）",
      "unit": "m",
      "min": 0.8,
      "max": 3,
      "step": 0.05,
      "note": "brief：3 m 内"
    },
    "stepDistance": {
      "label": "跨步距离（朝尸体）",
      "unit": "m",
      "min": 0,
      "max": 1.2,
      "step": 0.05
    },
    "riseDuration": {
      "label": "升腾时长",
      "unit": "s",
      "min": 0.2,
      "max": 1.5,
      "step": 0.05
    },
    "pullDuration": {
      "label": "牵引时长（到坍缩）",
      "unit": "s",
      "min": 0.4,
      "max": 2,
      "step": 0.05
    },
    "spiralTurns": {
      "label": "螺旋圈数",
      "min": 0.5,
      "max": 6,
      "step": 0.25
    },
    "startRadius": {
      "label": "螺旋起始半径",
      "unit": "m",
      "min": 0.1,
      "max": 1.2,
      "step": 0.01
    },
    "endRadius": {
      "label": "螺旋末端半径",
      "unit": "m",
      "min": 0,
      "max": 0.3,
      "step": 0.01
    },
    "spinAcceleration": {
      "label": "旋转加速",
      "unit": "圈/s²",
      "min": 0,
      "max": 8,
      "step": 0.1
    },
    "soulCount": {
      "label": "灵魂数量（光点；絮状 = 1/4）",
      "min": 10,
      "max": 80,
      "step": 1
    },
    "soulColor": {
      "label": "灵魂颜色"
    },
    "dissolveDuration": {
      "label": "尸体消散时长",
      "unit": "s",
      "min": 0.3,
      "max": 2,
      "step": 0.05
    },
    "autoInterruptAt": {
      "label": "自动打断时间（0 = 关，截图/测试用）",
      "unit": "s",
      "min": 0,
      "max": 2.4,
      "step": 0.01
    }
  },
  "paramBindings": [
    {
      "path": "hierarchy.Corpse.position.0",
      "expr": "castDistance"
    },
    {
      "path": "hierarchy.ImpactGround.position.0",
      "expr": "castDistance / 2"
    },
    {
      "path": "previewCamera.target.0",
      "expr": "castDistance / 2 + 0.3"
    },
    {
      "path": "hierarchy.Caster.anim.0.keys.1.v.0",
      "expr": "stepDistance"
    },
    {
      "path": "labels[1].position.0",
      "expr": "castDistance"
    },
    {
      "path": "labels[1].text",
      "expr": "'尸体 @ ' + castDistance.toFixed(1) + ' m（合格怪物尸体）'"
    },
    {
      "path": "timeline.eventTimes.Pull",
      "expr": "0.25 + riseDuration"
    },
    {
      "path": "timeline.eventTimes.Collapse",
      "expr": "0.25 + riseDuration + pullDuration"
    },
    {
      "path": "timeline.phases[4].at",
      "expr": "0.25 + riseDuration + pullDuration + 0.7"
    },
    {
      "path": "emitters[Cast_HandVortex].helixPath.accelWindow",
      "expr": "0.25 + riseDuration + pullDuration"
    },
    {
      "path": "emitters[Cast_HandVortex].helixPath.spinRateAccel",
      "expr": "spinAcceleration * 0.6"
    },
    {
      "path": "emitters[Rise_SoulMotes].main.duration",
      "expr": "riseDuration + pullDuration * 0.25"
    },
    {
      "path": "emitters[Rise_SoulMotes].emission.rateOverTime",
      "expr": "soulCount / (riseDuration + pullDuration * 0.25)"
    },
    {
      "path": "emitters[Rise_SoulMotes].main.maxParticles",
      "expr": "soulCount + 10"
    },
    {
      "path": "emitters[Rise_SoulMotes].main.startColor.min",
      "expr": "soulColor"
    },
    {
      "path": "emitters[Rise_SoulMotes].main.startColor.max",
      "expr": "soulColor"
    },
    {
      "path": "emitters[Rise_SoulMotes].helixPath.turns",
      "expr": "spiralTurns"
    },
    {
      "path": "emitters[Rise_SoulMotes].helixPath.startRadius",
      "expr": "startRadius"
    },
    {
      "path": "emitters[Rise_SoulMotes].helixPath.endRadius",
      "expr": "endRadius"
    },
    {
      "path": "emitters[Rise_SoulMotes].helixPath.spinRateAccel",
      "expr": "spinAcceleration"
    },
    {
      "path": "emitters[Rise_SoulMotes].helixPath.minHold",
      "expr": "Math.min(0.25, pullDuration * 0.2)"
    },
    {
      "path": "emitters[Rise_SoulMotes].helixPath.stagger",
      "expr": "pullDuration * 0.3"
    },
    {
      "path": "emitters[Rise_SoulMotes].helixPath.durationStart",
      "expr": "pullDuration * 0.7"
    },
    {
      "path": "emitters[Rise_SoulMotes].helixPath.durationEnd",
      "expr": "pullDuration * 0.35"
    },
    {
      "path": "emitters[Rise_SoulMotes].helixPath.accelWindow",
      "expr": "pullDuration * 0.5"
    },
    {
      "path": "emitters[Rise_SoulWisps].main.duration",
      "expr": "riseDuration + pullDuration * 0.25"
    },
    {
      "path": "emitters[Rise_SoulWisps].emission.rateOverTime",
      "expr": "soulCount / 4 / (riseDuration + pullDuration * 0.25)"
    },
    {
      "path": "emitters[Rise_SoulWisps].main.maxParticles",
      "expr": "Math.ceil(soulCount / 4) + 4"
    },
    {
      "path": "emitters[Rise_SoulWisps].main.startColor.min",
      "expr": "soulColor"
    },
    {
      "path": "emitters[Rise_SoulWisps].main.startColor.max",
      "expr": "soulColor"
    },
    {
      "path": "emitters[Rise_SoulWisps].helixPath.turns",
      "expr": "spiralTurns * 0.7"
    },
    {
      "path": "emitters[Rise_SoulWisps].helixPath.startRadius",
      "expr": "startRadius * 1.1"
    },
    {
      "path": "emitters[Rise_SoulWisps].helixPath.endRadius",
      "expr": "endRadius"
    },
    {
      "path": "emitters[Rise_SoulWisps].helixPath.spinRateAccel",
      "expr": "spinAcceleration"
    },
    {
      "path": "emitters[Rise_SoulWisps].helixPath.minHold",
      "expr": "Math.min(0.25, pullDuration * 0.2)"
    },
    {
      "path": "emitters[Rise_SoulWisps].helixPath.stagger",
      "expr": "pullDuration * 0.3"
    },
    {
      "path": "emitters[Rise_SoulWisps].helixPath.durationStart",
      "expr": "pullDuration * 0.7"
    },
    {
      "path": "emitters[Rise_SoulWisps].helixPath.durationEnd",
      "expr": "pullDuration * 0.35"
    },
    {
      "path": "emitters[Rise_SoulWisps].helixPath.accelWindow",
      "expr": "pullDuration * 0.5"
    },
    {
      "path": "emitters[Collapse_Point].main.startDelay",
      "expr": "pullDuration * 0.35"
    },
    {
      "path": "emitters[Collapse_Point].main.startLifetime.0",
      "expr": "pullDuration * 0.65 + 0.06"
    },
    {
      "path": "emitters[Collapse_Point].main.startLifetime.1",
      "expr": "pullDuration * 0.65 + 0.06"
    },
    {
      "path": "emitters[Collapse_Point].main.startColor.min",
      "expr": "soulColor"
    },
    {
      "path": "emitters[Collapse_Point].main.startColor.max",
      "expr": "soulColor"
    },
    {
      "path": "props[Corpse].animate.0.duration",
      "expr": "riseDuration"
    },
    {
      "path": "props[Corpse].animate.1.duration",
      "expr": "dissolveDuration"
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
    "event": "Collapse",
    "startDelay": 0,
    "amplitude": 0,
    "frequency": 20,
    "duration": 0.2
  },
  "lights": [],
  "textures": {},
  "materials": {
    "M_SoulTrail": {
      "shader": "VFX/TrailAdditive",
      "blend": {
        "mode": "Additive",
        "src": "One",
        "dst": "One"
      },
      "zWrite": false,
      "cull": "Off",
      "renderQueue": "Transparent",
      "properties": {
        "_Intensity": 0.6,
        "_Softness": 1.8
      },
      "glsl": {
        "vertex": [
          "// ===== VFX/TrailAdditive : VERTEX  ->  URP: Unity's trail module builds the ribbon on the CPU =====",
          "// Port as: OUT.positionCS = TransformWorldToHClip(IN.positionOS.xyz); OUT.color = IN.color; OUT.uv = IN.uv;",
          "attribute vec4 tColor;",
          "varying vec4 vColor;",
          "varying vec2 vUv;",
          "void main() {",
          "    vColor = tColor;",
          "    vUv = uv;                          // x: along trail (0 head .. 1 tail), y: across",
          "    gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.0);",
          "}"
        ],
        "fragment": [
          "// ===== VFX/TrailAdditive : FRAGMENT  ->  Blend One One, ZWrite Off (assign as renderer.trailMaterial) =====",
          "uniform float _Intensity;",
          "uniform float _Softness;",
          "varying vec4 vColor;",
          "varying vec2 vUv;",
          "void main() {",
          "    float across = 1.0 - abs(vUv.y * 2.0 - 1.0);",
          "    float a = pow(across, _Softness) * vColor.a;",
          "    gl_FragColor = vec4(vColor.rgb * _Intensity * a, a);",
          "}"
        ]
      }
    }
  },
  "props": [
    {
      "name": "Corpse",
      "node": "Corpse",
      "mesh": "CorpseBody",
      "rotationY": 20,
      "material": "SM_CorpseDissolve",
      "animate": [
        {
          "property": "_DrainGlow",
          "event": "Rise",
          "startDelay": 0,
          "duration": 0.6,
          "from": 0,
          "to": 1,
          "power": 1,
          "onInterrupt": {
            "to": 0,
            "duration": 0.35
          }
        },
        {
          "property": "_Dissolve",
          "event": "Pull",
          "startDelay": 0.05,
          "duration": 0.85,
          "from": 0,
          "to": 1,
          "power": 1.2,
          "onInterrupt": {
            "to": 0,
            "duration": 0.35
          }
        }
      ]
    }
  ],
  "actors": [
    {
      "kind": "caster",
      "node": "Caster"
    },
    {
      "kind": "limb",
      "fromNode": "Shoulder_R",
      "toNode": "Hand_R",
      "toOffset": [
        0,
        0.09,
        0
      ]
    }
  ],
  "labels": [
    {
      "text": "施法者 1.8 m",
      "node": "Caster",
      "offset": [
        0,
        2.3,
        0
      ],
      "cls": "me"
    },
    {
      "text": "尸体 @ 2.0 m（合格怪物尸体）",
      "position": [
        2,
        0.1,
        0.95
      ]
    },
    {
      "text": "Hand_R",
      "node": "Hand_R",
      "offset": [
        0,
        0.3,
        0
      ]
    },
    {
      "text": "施法距离 3 m",
      "position": [
        0,
        0.05,
        3.3
      ],
      "cls": "area range"
    }
  ],
  "previewCamera": {
    "target": [
      1.3,
      0.9,
      0
    ],
    "dist": 9.5,
    "el": 50
  },
  "emitters": [
    {
      "name": "Cast_HandVortex",
      "enabled": true,
      "role": "cast",
      "parent": "HandVortexMouth",
      "playOn": "Cast",
      "stopOn": {
        "event": "Collapse",
        "behavior": "StopEmittingAndClear"
      },
      "main": {
        "duration": 5,
        "looping": false,
        "startDelay": 0.35,
        "startLifetime": [
          3,
          3
        ],
        "startSpeed": [
          0,
          0
        ],
        "startSize": [
          0.025,
          0.04
        ],
        "startRotation": [
          0,
          0
        ],
        "startColor": {
          "min": "#9fd0ff",
          "max": "#c4d0ff",
          "alpha": 0.55
        },
        "gravityModifier": 0,
        "simulationSpace": "World",
        "maxParticles": 24
      },
      "emission": {
        "enabled": true,
        "rateOverTime": 16,
        "rateOverDistance": 0,
        "bursts": []
      },
      "shape": {
        "enabled": true,
        "shapeType": "Circle",
        "radius": 0.26,
        "radiusThickness": 0.25,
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
          -90,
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
              "t": 0.04,
              "alpha": 1
            },
            {
              "t": 1,
              "alpha": 1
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
        "lifetime": 0.06,
        "minVertexDistance": 0.02,
        "widthMultiplier": 0.7,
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
        "material": "SM_Glow",
        "trailMaterial": "M_SoulTrail",
        "blendMode": "Additive",
        "sortingOrder": 5,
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
      "helixPath": {
        "enabled": true,
        "target": "Hand_R",
        "axisFrom": "HandVortexMouth",
        "axisControl": null,
        "pullOn": "Cast",
        "minHold": 0,
        "stagger": 0,
        "durationStart": 0.6,
        "durationEnd": 0.22,
        "accelWindow": 1.85,
        "turns": 1.25,
        "startRadius": 0.26,
        "endRadius": 0,
        "radiusShrinkOverTime": 0.45,
        "radiusPower": 1,
        "spinPower": 1.3,
        "strands": 3,
        "strandJitter": 0.3,
        "spinRate": 0.8,
        "spinRateAccel": 1.5,
        "travelPower": 1.5,
        "blendIn": 0.05,
        "endSizeScale": 0.4,
        "fadeOutStart": 0.85,
        "clockwise": false
      },
      "materialOverrides": {
        "_Intensity": 0.7
      },
      "onInterrupt": {
        "action": "Clear"
      }
    },
    {
      "name": "Rise_SoulWisps",
      "enabled": true,
      "role": "projectile",
      "parent": "Corpse",
      "playOn": "Rise",
      "stopOn": {
        "event": "Collapse",
        "behavior": "StopEmittingAndClear"
      },
      "main": {
        "duration": 0.85,
        "looping": false,
        "startDelay": 0,
        "startLifetime": [
          4,
          4
        ],
        "startSpeed": [
          0,
          0
        ],
        "startSize": [
          0.36,
          0.55
        ],
        "startRotation": [
          0,
          0
        ],
        "startColor": {
          "min": "#e4efff",
          "max": "#e4efff",
          "alpha": 0.55
        },
        "gravityModifier": 0,
        "simulationSpace": "World",
        "maxParticles": 16
      },
      "emission": {
        "enabled": true,
        "rateOverTime": 9.411764705882353,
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
          1.6,
          0.12,
          0.45
        ],
        "position": [
          0,
          0.5,
          0
        ],
        "rotation": [
          0,
          20,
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
          0.45,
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
              "t": 0.08,
              "alpha": 1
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
              "v": 0.4
            },
            {
              "t": 0.1,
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
        "strength": 0.12,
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
              "v": 0.25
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
        "renderMode": "StretchedBillboard",
        "mesh": "Quad",
        "material": "SM_SoulWisp",
        "trailMaterial": "M_SoulTrail",
        "blendMode": "Additive",
        "sortingOrder": 4,
        "lengthScale": 1.4,
        "velocityScale": 0.06,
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
        "target": "Hand_R",
        "axisFrom": "SoulGather",
        "axisControl": "SoulApex",
        "pullOn": "Pull",
        "minHold": 0.2,
        "stagger": 0.3,
        "durationStart": 0.7,
        "durationEnd": 0.35,
        "accelWindow": 0.5,
        "turns": 1.4,
        "startRadius": 0.55,
        "endRadius": 0.02,
        "radiusShrinkOverTime": 0.35,
        "radiusPower": 0.8,
        "spinPower": 1.6,
        "strands": 3,
        "strandJitter": 0.5,
        "spinRate": 0.6,
        "spinRateAccel": 2.5,
        "travelPower": 1.7,
        "blendIn": 0.3,
        "endSizeScale": 0.15,
        "fadeOutStart": 0.8,
        "clockwise": false
      },
      "materialOverrides": {
        "_Intensity": 0.7
      },
      "onInterrupt": {
        "action": "Scatter",
        "scatterSpeed": 0.3,
        "returnTo": "SoulGather",
        "returnStrength": 0.9,
        "drag": 2.5,
        "durationMin": 0.32,
        "durationMax": 0.4
      }
    },
    {
      "name": "Rise_SoulMotes",
      "enabled": true,
      "role": "projectile",
      "parent": "Corpse",
      "playOn": "Rise",
      "stopOn": {
        "event": "Collapse",
        "behavior": "StopEmittingAndClear"
      },
      "main": {
        "duration": 0.85,
        "looping": false,
        "startDelay": 0,
        "startLifetime": [
          4,
          4
        ],
        "startSpeed": [
          0,
          0
        ],
        "startSize": [
          0.05,
          0.08
        ],
        "startRotation": [
          0,
          0
        ],
        "startColor": {
          "min": "#e4efff",
          "max": "#e4efff",
          "alpha": 0.9
        },
        "gravityModifier": 0,
        "simulationSpace": "World",
        "maxParticles": 42
      },
      "emission": {
        "enabled": true,
        "rateOverTime": 37.64705882352941,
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
          1.6,
          0.12,
          0.45
        ],
        "position": [
          0,
          0.5,
          0
        ],
        "rotation": [
          0,
          20,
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
          0.55,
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
              "t": 0.06,
              "alpha": 1
            },
            {
              "t": 1,
              "alpha": 1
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
        "enabled": true,
        "strength": 0.15,
        "frequency": 1.5,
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
        "lifetime": 0.05,
        "minVertexDistance": 0.03,
        "widthMultiplier": 1.3,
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
        "material": "SM_Glow",
        "trailMaterial": "M_SoulTrail",
        "blendMode": "Additive",
        "sortingOrder": 5,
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
      "helixPath": {
        "enabled": true,
        "target": "Hand_R",
        "axisFrom": "SoulGather",
        "axisControl": "SoulApex",
        "pullOn": "Pull",
        "minHold": 0.2,
        "stagger": 0.3,
        "durationStart": 0.7,
        "durationEnd": 0.35,
        "accelWindow": 0.5,
        "turns": 2,
        "startRadius": 0.5,
        "endRadius": 0.02,
        "radiusShrinkOverTime": 0.35,
        "radiusPower": 0.8,
        "spinPower": 1.6,
        "strands": 3,
        "strandJitter": 0.5,
        "spinRate": 0.6,
        "spinRateAccel": 2.5,
        "travelPower": 1.7,
        "blendIn": 0.3,
        "endSizeScale": 0.2,
        "fadeOutStart": 0.8,
        "clockwise": false
      },
      "materialOverrides": {
        "_Intensity": 1
      },
      "onInterrupt": {
        "action": "Scatter",
        "scatterSpeed": 0.6,
        "returnTo": "SoulGather",
        "returnStrength": 0.9,
        "drag": 2.5,
        "durationMin": 0.3,
        "durationMax": 0.4
      }
    },
    {
      "name": "Collapse_Point",
      "enabled": true,
      "role": "impact",
      "parent": "Hand_R",
      "playOn": "Pull",
      "stopOn": {
        "event": "None",
        "behavior": "StopEmitting"
      },
      "main": {
        "duration": 1,
        "looping": false,
        "startDelay": 0.35,
        "startLifetime": [
          0.71,
          0.71
        ],
        "startSpeed": [
          0,
          0
        ],
        "startSize": [
          0.3,
          0.3
        ],
        "startRotation": [
          0,
          0
        ],
        "startColor": {
          "min": "#e4efff",
          "max": "#e4efff",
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
              "t": 0.3,
              "alpha": 0.7
            },
            {
              "t": 0.9,
              "alpha": 1
            },
            {
              "t": 1,
              "alpha": 0.6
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
              "v": 0.4
            },
            {
              "t": 0.7,
              "v": 1
            },
            {
              "t": 0.9,
              "v": 0.35
            },
            {
              "t": 1,
              "v": 0.08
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
        "material": "SM_GlowOverlay",
        "trailMaterial": "M_SoulTrail",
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
      },
      "onInterrupt": {
        "action": "Fade",
        "durationMin": 0.15,
        "durationMax": 0.15
      }
    },
    {
      "name": "Collapse_Pop",
      "enabled": true,
      "role": "impact",
      "parent": "Hand_R",
      "playOn": "Collapse",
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
          0.38,
          0.38
        ],
        "startRotation": [
          0,
          0
        ],
        "startColor": {
          "min": "#ffffff",
          "max": "#ffffff",
          "alpha": 0.8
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
              "t": 0.35,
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
        "material": "SM_GlowOverlay",
        "trailMaterial": "M_SoulTrail",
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
      "name": "Collapse_Specks",
      "enabled": true,
      "role": "impact",
      "parent": "Hand_R",
      "playOn": "Collapse",
      "stopOn": {
        "event": "None",
        "behavior": "StopEmitting"
      },
      "main": {
        "duration": 1,
        "looping": false,
        "startDelay": 0,
        "startLifetime": [
          0.15,
          0.25
        ],
        "startSpeed": [
          0.8,
          1.4
        ],
        "startSize": [
          0.02,
          0.035
        ],
        "startRotation": [
          0,
          0
        ],
        "startColor": {
          "min": "#e8f4ff",
          "max": "#9fd0ff",
          "alpha": 1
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
        "radius": 0.04,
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
        "enabled": true,
        "limit": 1,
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
              "color": "#b8c4ff"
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
        "renderMode": "Billboard",
        "mesh": "Quad",
        "material": "SM_Glow",
        "trailMaterial": "M_SoulTrail",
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
        "_Intensity": 0.9
      }
    },
    {
      "preset": "Mana_Restore",
      "name": "Restore_Mana",
      "parent": "Chest",
      "playOn": "Collapse",
      "role": "impact"
    },
    {
      "name": "Interrupt_Puff",
      "enabled": true,
      "role": "cast",
      "parent": "HandVortexMouth",
      "playOn": "Interrupt",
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
          0.32
        ],
        "startSpeed": [
          0.3,
          0.7
        ],
        "startSize": [
          0.06,
          0.1
        ],
        "startRotation": [
          0,
          0
        ],
        "startColor": {
          "min": "#9fd0ff",
          "max": "#c4d0ff",
          "alpha": 0.5
        },
        "gravityModifier": 0,
        "simulationSpace": "World",
        "maxParticles": 10
      },
      "emission": {
        "enabled": true,
        "rateOverTime": 0,
        "rateOverDistance": 0,
        "bursts": [
          {
            "time": 0,
            "count": [
              8,
              8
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
        "radius": 0.12,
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
          0.22,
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
        "enabled": true,
        "limit": 1,
        "dampen": 0,
        "drag": 3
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
              "color": "#8a98c8"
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
              "v": 1.4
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
        "material": "SM_Glow",
        "trailMaterial": "M_SoulTrail",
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
        "_Intensity": 0.7
      }
    },
    {
      "preset": "Area_Ground",
      "name": "Logic_CastRange",
      "parent": "CastOrigin",
      "playOn": "Cast",
      "role": "area",
      "override": {
        "main": {
          "startLifetime": [
            30,
            30
          ],
          "startSize3D": [
            6,
            1,
            6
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
                "alpha": 0
              },
              {
                "t": 0.01,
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
          "_Shape": 2,
          "_MainColor": "#505050",
          "_EdgeColor": "#b8b0a0",
          "_FillAlpha": 0,
          "_EdgeAlpha": 0.35,
          "_EdgeWidth": 0.06
        }
      }
    }
  ]
}
);
