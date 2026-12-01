// core/shared.js — 所有技能共用（生成文件：改 core/src/shared.mjs 后运行 python core/src/build_core.py；技能负责人不要改）
//   shaderLibrary: 共享 shader 片段（材质 GLSL 里用 #include "名字" 引用；对应 Unity 的 .hlsl include）
//   tiers:         技能等级预算（预览器左上角实时检查，超出会标红）
//   textures / materials (ST_* / SM_*): 共用贴图和材质，任何技能都能直接引用名字
//   emitterPresets: 可复用发射器组（技能里写 { preset: 'Hit_Common', name, parent, playOn, repeat, override }）
//   assetPlan:     规划中、尚未实现的共用资源
// 技能自己的 shaderLibrary 里如果有同名片段，会覆盖这里的版本。
VFX.registerShared(
{
  "shaderLibrary": {
    "VFXNoise": [
      "// ===== shaderLibrary \"VFXNoise\"  ->  Unity: VFXNoise.hlsl  (#include \"VFXNoise.hlsl\") =====",
      "// GLSL -> HLSL: vec2/3/4 -> float2/3/4, fract -> frac, mix -> lerp, mod -> fmod (only used on positive values here).",
      "// Value noise + fBm. Cheap enough for mobile-ish budgets; swap for a noise texture lookup if needed.",
      "float vfx_hash31(vec3 p) {",
      "    p = fract(p * 0.3183099 + vec3(0.11, 0.17, 0.13));",
      "    p *= 17.0;",
      "    return fract(p.x * p.y * p.z * (p.x + p.y + p.z));",
      "}",
      "float vfx_noise3(vec3 x) {",
      "    vec3 i = floor(x);",
      "    vec3 f = fract(x);",
      "    f = f * f * (3.0 - 2.0 * f);",
      "    float a = vfx_hash31(i + vec3(0.0, 0.0, 0.0));",
      "    float b = vfx_hash31(i + vec3(1.0, 0.0, 0.0));",
      "    float c = vfx_hash31(i + vec3(0.0, 1.0, 0.0));",
      "    float d = vfx_hash31(i + vec3(1.0, 1.0, 0.0));",
      "    float e = vfx_hash31(i + vec3(0.0, 0.0, 1.0));",
      "    float g = vfx_hash31(i + vec3(1.0, 0.0, 1.0));",
      "    float h = vfx_hash31(i + vec3(0.0, 1.0, 1.0));",
      "    float k = vfx_hash31(i + vec3(1.0, 1.0, 1.0));",
      "    return mix(mix(mix(a, b, f.x), mix(c, d, f.x), f.y),",
      "               mix(mix(e, g, f.x), mix(h, k, f.x), f.y), f.z);",
      "}",
      "// 4-octave fBm, returns ~0..1",
      "float vfx_fbm(vec3 p) {",
      "    float v = 0.0;",
      "    float amp = 0.5;",
      "    for (int i = 0; i < 4; i++) {          // HLSL: [unroll] for (int i = 0; i < 4; i++)",
      "        v += amp * vfx_noise3(p);",
      "        p = p * 2.03 + vec3(1.7, 9.2, 3.1);",
      "        amp *= 0.5;",
      "    }",
      "    return v / 0.9375;",
      "}"
    ],
    "VFXParticleVertex": [
      "// ===== shaderLibrary \"VFXParticleVertex\"  ->  Unity URP: shared vert() of all particle shaders =====",
      "// IMPORTANT FOR PORTING: Unity's ParticleSystemRenderer expands billboards / stretched billboards /",
      "// horizontal billboards on the CPU (renderer.renderMode). In HLSL the vertex stage is just:",
      "//     OUT.positionCS = TransformWorldToHClip(IN.positionOS.xyz);   // particle verts are already world-space",
      "// The corner-expansion math below only exists because the previewer draws instanced quads. Do NOT port it.",
      "//",
      "// Per-particle attributes  ->  Unity \"Custom Vertex Streams\" (ParticleSystemRenderer.SetActiveVertexStreams):",
      "//   iColor  -> Color            (COLOR)",
      "//   uv      -> UV               (TEXCOORD0.xy)",
      "//   iFrame  -> UV2 + AnimBlend  (TEXCOORD0.zw + TEXCOORD1.x)   only when textureSheetAnimation.flipbookBlending",
      "//   iAge    -> AgePercent       (TEXCOORD1.y)",
      "//   iSeed   -> StableRandom.x   (TEXCOORD1.z)",
      "attribute vec3 iPos;",
      "attribute vec3 iVel;",
      "attribute vec4 iColor;",
      "attribute float iSize;",
      "attribute float iRot;",
      "attribute float iFrame;",
      "attribute float iAge;",
      "attribute float iSeed;",
      "",
      "uniform float _RenderMode;     // 0 Billboard, 1 StretchedBillboard, 2 HorizontalBillboard  (renderer.renderMode)",
      "uniform float _LengthScale;    // renderer.lengthScale",
      "uniform float _VelocityScale;  // renderer.velocityScale",
      "uniform vec2  _Tiles;          // textureSheetAnimation.tilesX / tilesY",
      "uniform vec3  _Size3D;         // main.startSize3D multiplier (x = width, z = length on the ground). Unity: startSize3D",
      "",
      "varying vec2  vUv;     // raw quad uv 0..1",
      "varying vec2  vUv0;    // flipbook frame N",
      "varying vec2  vUv1;    // flipbook frame N+1",
      "varying float vBlend;  // AnimBlend",
      "varying vec4  vColor;",
      "varying float vAge;",
      "varying float vSeed;",
      "varying vec3  vWorldPos;",
      "varying vec2  vSizeM;  // quad size in metres (ground areas use it for metre-accurate soft edges)",
      "",
      "vec2 vfx_frameUV(float f, vec2 uv) {",
      "    float n = _Tiles.x * _Tiles.y;",
      "    f = min(f, n - 1.0);",
      "    float col = mod(f, _Tiles.x);",
      "    float row = floor(f / _Tiles.x);              // row 0 = top of the atlas (same as Unity)",
      "    return (uv + vec2(col, _Tiles.y - 1.0 - row)) / _Tiles;",
      "}",
      "",
      "void main() {",
      "    vec2 c = position.xy;                          // quad corner, -0.5..0.5",
      "    float cs = cos(iRot);",
      "    float sn = sin(iRot);",
      "    vec2 rc = vec2(c.x * cs - c.y * sn, c.x * sn + c.y * cs);",
      "    vec3 camR = vec3(viewMatrix[0][0], viewMatrix[1][0], viewMatrix[2][0]);",
      "    vec3 camU = vec3(viewMatrix[0][1], viewMatrix[1][1], viewMatrix[2][1]);",
      "    vec3 wp;",
      "    if (_RenderMode < 0.5) {                        // Billboard",
      "        wp = iPos + (camR * rc.x + camU * rc.y) * iSize;",
      "    } else if (_RenderMode < 1.5) {                 // StretchedBillboard (tail trails behind velocity)",
      "        float sp = length(iVel);",
      "        vec3 ax = sp > 1e-4 ? iVel / sp : camU;",
      "        vec3 toCam = normalize(cameraPosition - iPos);",
      "        vec3 side = normalize(cross(ax, toCam) + vec3(1e-5));",
      "        float len = iSize * _LengthScale + sp * _VelocityScale;",
      "        wp = iPos + side * c.x * iSize + ax * (c.y - 0.5) * len;",
      "    } else {                                        // HorizontalBillboard (lies on XZ plane)",
      "        wp = iPos + vec3(rc.x * _Size3D.x, 0.0, -rc.y * _Size3D.z) * iSize;",
      "    }",
      "    vUv = uv;",
      "    vSizeM = _RenderMode > 1.5 ? iSize * _Size3D.xz : vec2(iSize);",
      "    float f = floor(iFrame);",
      "    vBlend = fract(iFrame);",
      "    vUv0 = vfx_frameUV(f, uv);",
      "    vUv1 = vfx_frameUV(f + 1.0, uv);",
      "    vColor = iColor;",
      "    vAge = iAge;",
      "    vSeed = iSeed;",
      "    vWorldPos = wp;",
      "    gl_Position = projectionMatrix * viewMatrix * vec4(wp, 1.0);",
      "}"
    ]
  },
  "tiers": {
    "normal": {
      "label": "普通 normal",
      "note": "大多数技能（左键主攻、常规技能）：克制、小范围，不污染画面",
      "maxImpactRadius": 1.6,
      "maxParticles": 160,
      "maxEmitters": 10,
      "maxLightIntensity": 2.5,
      "maxLightRange": 5,
      "maxBloomCoverage": 0.006,
      "allowGroundLinger": false,
      "allowDecal": true,
      "maxDecalLifetime": 1.5,
      "allowCameraShake": false,
      "maxShakeAmplitude": 0
    },
    "advanced": {
      "label": "进阶 advanced",
      "note": "高阶技能：可以更有规模，仍按技能规则收束",
      "maxImpactRadius": 3,
      "maxParticles": 320,
      "maxEmitters": 14,
      "maxLightIntensity": 5,
      "maxLightRange": 8,
      "maxBloomCoverage": 0.015,
      "allowGroundLinger": false,
      "allowDecal": true,
      "maxDecalLifetime": 2.5,
      "allowCameraShake": true,
      "maxShakeAmplitude": 0.08
    },
    "ultimate": {
      "label": "终极 ultimate",
      "note": "少数大招（提案：焚天火雨、冰冻地平线）：允许华丽、残留与震屏",
      "maxImpactRadius": 8.5,
      "maxParticles": 700,
      "maxEmitters": 20,
      "maxLightIntensity": 14,
      "maxLightRange": 14,
      "maxBloomCoverage": 0.04,
      "allowGroundLinger": true,
      "allowDecal": true,
      "maxDecalLifetime": 4,
      "allowCameraShake": true,
      "maxShakeAmplitude": 0.25
    }
  },
  "textures": {
    "ST_Glow": {
      "generator": "radialGlow",
      "size": 128,
      "falloff": 2.2
    },
    "ST_Spark": {
      "generator": "spark",
      "size": 64,
      "falloff": 1.6
    },
    "ST_Smoke": {
      "generator": "smokeFlipbook",
      "size": 256,
      "tilesX": 4,
      "tilesY": 4,
      "seed": 7,
      "noiseScale": 2.4,
      "erosion": 0.6,
      "unity": "R=self-shadow A=density 4x4"
    }
  },
  "materials": {
    "SM_Glow": {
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
      }
    },
    "SM_Spark": {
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
        "_MainTex": "ST_Spark",
        "_Intensity": 3.5,
        "_HotColor": "#fff4dc",
        "_HotBoost": 2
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
      }
    },
    "SM_GlowOverlay": {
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
        "_Intensity": 1,
        "_HotColor": "#fff4dc",
        "_HotBoost": 0.5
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
      "unity": "ZTest Always：贴在角色身上的柔光（回蓝、增益一闪）不被自身模型挡住。只用于极短、低 α 的反馈。"
    },
    "SM_Smoke": {
      "shader": "VFX/ParticleSmoke",
      "blend": {
        "mode": "AlphaBlended",
        "src": "SrcAlpha",
        "dst": "OneMinusSrcAlpha"
      },
      "zWrite": false,
      "cull": "Off",
      "renderQueue": "Transparent",
      "properties": {
        "_MainTex": "ST_Smoke",
        "_ShadowColor": "#060504",
        "_GlowColor": "#000000",
        "_GlowIntensity": 0,
        "_GlowFalloff": 4,
        "_Opacity": 1
      },
      "glsl": {
        "vertex": [
          "// Shared particle vertex stage (see shaderLibrary.VFXParticleVertex).",
          "#include \"VFXParticleVertex\""
        ],
        "fragment": [
          "// ===== VFX/ParticleSmoke : FRAGMENT  ->  URP particle shader, Blend SrcAlpha OneMinusSrcAlpha, ZWrite Off =====",
          "// _MainTex: R = fake self-shadow lighting, A = density. Bottom-lit by the fire while young (_GlowColor).",
          "uniform sampler2D _MainTex;",
          "uniform vec3  _ShadowColor;",
          "uniform vec3  _GlowColor;             // [HDR]",
          "uniform float _GlowIntensity;",
          "uniform float _GlowFalloff;",
          "uniform float _Opacity;",
          "",
          "varying vec2  vUv0;",
          "varying vec2  vUv1;",
          "varying float vBlend;",
          "varying vec4  vColor;",
          "varying float vAge;",
          "",
          "void main() {",
          "    vec4 t = mix(texture2D(_MainTex, vUv0), texture2D(_MainTex, vUv1), vBlend);",
          "    float a = clamp(t.a * vColor.a * _Opacity, 0.0, 1.0);",
          "    vec3 col = mix(_ShadowColor, vColor.rgb, t.r);",
          "    col += _GlowColor * _GlowIntensity * pow(1.0 - vAge, _GlowFalloff) * (1.0 - t.r * 0.5);",
          "    gl_FragColor = vec4(col, a);      // straight alpha -> Blend SrcAlpha OneMinusSrcAlpha",
          "}"
        ]
      }
    },
    "SM_Trail": {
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
        "_Intensity": 2.5,
        "_Softness": 1.5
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
    },
    "SM_SoulWisp": {
      "shader": "VFX/SoulWisp",
      "blend": {
        "mode": "Additive",
        "src": "One",
        "dst": "One"
      },
      "zWrite": false,
      "cull": "Off",
      "renderQueue": "Transparent",
      "properties": {
        "_MainTex": "ST_Smoke",
        "_Intensity": 0.6,
        "_CoreColor": "#eef6ff",
        "_CoreBoost": 0.25
      },
      "glsl": {
        "vertex": [
          "// Shared particle vertex stage (see shaderLibrary.VFXParticleVertex).",
          "#include \"VFXParticleVertex\""
        ],
        "fragment": [
          "// ===== VFX/SoulWisp : FRAGMENT  ->  URP particle shader, Blend One One, ZWrite Off =====",
          "// 魔灵·灵魂：淡白偏冷的幽魂丝絮。_MainTex = 烟雾 flipbook（A = 密度）做絮状外形，叠一个很淡的柔核。",
          "// 低亮度设计：_Intensity ≈ 0.5–0.8，不触发泛光（MMO 光污染）。StretchedBillboard 时会沿速度拉成一缕。",
          "uniform sampler2D _MainTex;           // TEXTURE2D(_MainTex)",
          "uniform float _Intensity;",
          "uniform vec3  _CoreColor;             // [HDR] 柔核颜色",
          "uniform float _CoreBoost;",
          "varying vec2  vUv;",
          "varying vec2  vUv0;",
          "varying vec2  vUv1;",
          "varying float vBlend;",
          "varying vec4  vColor;",
          "void main() {",
          "    vec4 t = mix(texture2D(_MainTex, vUv0), texture2D(_MainTex, vUv1), vBlend);",
          "    vec2 q = vUv - 0.5;",
          "    float r = length(q * vec2(1.0, 0.8)) * 2.0;          // 0 centre .. 1 edge",
          "    float core = exp(-r * r * 7.0);",
          "    float wisp = t.a * (1.0 - smoothstep(0.3, 1.0, r));",
          "    float m = wisp * 0.8 + core * 0.45;",
          "    float a = clamp(m * vColor.a, 0.0, 1.0);",
          "    vec3 col = vColor.rgb * _Intensity * m + _CoreColor * core * _CoreBoost;",
          "    gl_FragColor = vec4(col * vColor.a, a);               // premultiplied -> Blend One One",
          "}"
        ]
      },
      "unity": "魔灵·灵魂丝絮（220001 灵魂吸收首用；复活、精灵类可复用）。StretchedBillboard + 烟雾 flipbook 帧随机。"
    },
    "SM_CorpseDissolve": {
      "shader": "VFX/CorpseDissolve",
      "blend": {
        "mode": "AlphaBlended",
        "src": "SrcAlpha",
        "dst": "OneMinusSrcAlpha"
      },
      "zWrite": true,
      "cull": "Back",
      "renderQueue": "AlphaTest",
      "properties": {
        "_BaseColor": "#3a3430",
        "_EdgeColor": "#dcecff",
        "_Dissolve": 0,
        "_EdgeWidth": 0.05,
        "_EdgeIntensity": 0.35,
        "_NoiseScale": 3.2,
        "_HeightBias": 0.35,
        "_DrainGlow": 0
      },
      "glsl": {
        "vertex": [
          "// ===== VFX/CorpseDissolve : VERTEX  ->  URP: Varyings vert(Attributes IN) =====",
          "// 用在怪物尸体本身的渲染器上（Unity：SkinnedMeshRenderer 换成此材质或 MaterialPropertyBlock 驱动 _Dissolve）。",
          "// positionWS = TransformObjectToWorld(IN.positionOS); normalWS = TransformObjectToWorldNormal(IN.normalOS)",
          "varying vec3 vWorldPos;",
          "varying vec3 vNormalW;",
          "void main() {",
          "    vec4 wp = modelMatrix * vec4(position, 1.0);",
          "    vWorldPos = wp.xyz;",
          "    vNormalW = normalize(mat3(modelMatrix) * normal);",
          "    gl_Position = projectionMatrix * viewMatrix * wp;",
          "}"
        ],
        "fragment": [
          "// ===== VFX/CorpseDissolve : FRAGMENT  ->  URP Lit 外观 + clip()，ZWrite On，AlphaTest 队列 =====",
          "// _Dissolve 0 = 完整尸体，1 = 完全消失。噪声 + 自下而上的偏置；消散边缘是一圈很淡的灵魂白（不是火焰边）。",
          "// _DrainGlow：被吸取时身体表面极淡的灵魂微光（0–1）。预览里用简单兰伯特代替 URP 光照。",
          "#include \"VFXNoise\"",
          "uniform vec3  _BaseColor;",
          "uniform vec3  _EdgeColor;             // [HDR] 消散边缘（灵魂白）",
          "uniform float _Dissolve;",
          "uniform float _EdgeWidth;",
          "uniform float _EdgeIntensity;",
          "uniform float _NoiseScale;",
          "uniform float _HeightBias;            // >0：越高越先消散（灵魂向上被抽走）",
          "uniform float _DrainGlow;",
          "varying vec3 vWorldPos;",
          "varying vec3 vNormalW;",
          "void main() {",
          "    float n = vfx_fbm(vWorldPos * _NoiseScale);",
          "    n = mix(n, clamp(1.0 - vWorldPos.y / 0.7, 0.0, 1.0), _HeightBias);",
          "    float cut = _Dissolve * (1.0 + _EdgeWidth) - _EdgeWidth * 0.5;",
          "    if (n < cut) discard;                                   // URP: clip(n - cut)",
          "    float edge = (1.0 - smoothstep(0.0, _EdgeWidth, n - cut)) * step(0.001, _Dissolve);",
          "    float lam = 0.3 + 0.7 * max(dot(normalize(vNormalW), normalize(vec3(0.35, 0.85, 0.4))), 0.0);",
          "    vec3 col = _BaseColor * lam + _EdgeColor * (edge * _EdgeIntensity + _DrainGlow * 0.06 * smoothstep(0.45, 0.75, n));",
          "    gl_FragColor = vec4(col, 1.0);",
          "}"
        ]
      },
      "unity": "尸体被消耗：套在怪物尸体自身的 SkinnedMeshRenderer 上（换材质或 MaterialPropertyBlock 动画 _Dissolve / _DrainGlow），不是粒子。"
    },
    "SM_GroundArea": {
      "shader": "VFX/GroundArea",
      "blend": {
        "mode": "Premultiplied",
        "src": "One",
        "dst": "OneMinusSrcAlpha"
      },
      "zWrite": false,
      "cull": "Off",
      "renderQueue": "Transparent-10",
      "properties": {
        "_MainColor": "#8a3414",
        "_EdgeColor": "#ff7a3a",
        "_Shape": 0,
        "_EdgeWidth": 0.22,
        "_EdgeSoftness": 0.45,
        "_FillAlpha": 0.22,
        "_EdgeAlpha": 0.7,
        "_Intensity": 1,
        "_NoiseScale": 1.3,
        "_NoiseAmount": 0.6,
        "_FlowSpeed": 0.25
      },
      "glsl": {
        "vertex": [
          "// Shared particle vertex stage (see shaderLibrary.VFXParticleVertex).",
          "#include \"VFXParticleVertex\""
        ],
        "fragment": [
          "// ===== VFX/GroundArea : FRAGMENT  ->  URP: Decal Projector / ground quad shader, Blend One OneMinusSrcAlpha (premultiplied) =====",
          "// Generic logic-range ground area. Shape and edge are in METRES, so the same material scales with any logic range.",
          "//   _Shape 0 = circle (radius = half the quad), 1 = rect (W x L = startSize3D.x x startSize3D.z), 2 = ring only.",
          "//   Narrow soft edge (_EdgeWidth m) + low fill; noise only breaks up the fill, never the boundary position.",
          "// Unity: vSizeM -> pass quad size via Custom Vertex Stream \"Size3D\" (or material _AreaSize for a decal projector).",
          "#include \"VFXNoise\"",
          "uniform vec3  _MainColor;",
          "uniform vec3  _EdgeColor;",
          "uniform float _Shape;",
          "uniform float _EdgeWidth;       // metres",
          "uniform float _EdgeSoftness;    // 0..1 of _EdgeWidth used as outer feather",
          "uniform float _FillAlpha;",
          "uniform float _EdgeAlpha;",
          "uniform float _Intensity;",
          "uniform float _NoiseScale;      // cycles per metre",
          "uniform float _NoiseAmount;",
          "uniform float _FlowSpeed;",
          "uniform float _TimeY;",
          "",
          "varying vec2  vUv;",
          "varying vec4  vColor;",
          "varying float vSeed;",
          "varying vec3  vWorldPos;",
          "varying vec2  vSizeM;",
          "",
          "void main() {",
          "    vec2 p = (vUv - 0.5) * vSizeM;                 // metres from centre",
          "    float dist;                                    // signed distance to the boundary, metres (<0 inside)",
          "    if (_Shape < 0.5 || _Shape > 1.5) {",
          "        dist = length(p) - 0.5 * min(vSizeM.x, vSizeM.y);",
          "    } else {",
          "        vec2 d = abs(p) - 0.5 * vSizeM;",
          "        dist = length(max(d, 0.0)) + min(max(d.x, d.y), 0.0);",
          "    }",
          "    float feather = max(0.01, _EdgeWidth * _EdgeSoftness);",
          "    float outer = 1.0 - smoothstep(-feather, 0.0, dist);             // soft but narrow outside edge, ends exactly at the logic boundary",
          "    float band = outer * (1.0 - smoothstep(0.0, _EdgeWidth, -dist)); // edge band, fades inward",
          "    float n = vfx_fbm(vec3(vWorldPos.xz * _NoiseScale, _TimeY * _FlowSpeed + vSeed * 7.0));",
          "    float fill = (_Shape > 1.5) ? 0.0 : outer * mix(1.0, 0.4 + 1.2 * n, _NoiseAmount);",
          "    float a = clamp(fill * _FillAlpha + band * _EdgeAlpha, 0.0, 1.0) * vColor.a;",
          "    vec3 col = (_MainColor * fill * _FillAlpha + _EdgeColor * band * _EdgeAlpha) * _Intensity * vColor.rgb * vColor.a;",
          "    gl_FragColor = vec4(col, a);                   // premultiplied -> Blend One OneMinusSrcAlpha",
          "}"
        ]
      }
    }
  },
  "emitterPresets": {
    "Area_Ground": {
      "status": "implemented",
      "note": "通用贴地逻辑范围：圆 / 方 / 只描边。尺寸用 main.startSize3D [宽, 1, 长] 米，严格等于逻辑范围；颜色与形状用 materialOverrides。Unity：URP Decal Projector 或贴地 Quad + 同一 shader。",
      "emitters": [
        {
          "name": "Area",
          "enabled": true,
          "stopOn": {
            "event": "None",
            "behavior": "StopEmitting"
          },
          "main": {
            "duration": 1,
            "looping": false,
            "startDelay": 0,
            "startLifetime": [
              5,
              5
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
              "min": "#ffffff",
              "max": "#ffffff",
              "alpha": 1
            },
            "gravityModifier": 0,
            "simulationSpace": "World",
            "maxParticles": 1,
            "startSize3D": [
              3,
              1,
              3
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
                  "t": 0.06,
                  "alpha": 1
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
            "material": "SM_GroundArea",
            "trailMaterial": "SM_Trail",
            "blendMode": "Premultiplied",
            "sortingOrder": -2,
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
          }
        }
      ]
    },
    "Hit_Common": {
      "status": "implemented",
      "note": "通用受击：一次短闪 + 少量火花，0.15 s 内结束。startColor 按职业着色（override.main.startColor）。多段/每跳用 repeat {count, interval}。挂点：目标 Chest。",
      "emitters": [
        {
          "name": "Flash",
          "enabled": true,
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
              0.9,
              0.9
            ],
            "startRotation": [
              0,
              0
            ],
            "startColor": {
              "min": "#fff2dc",
              "max": "#ffffff",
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
                  "t": 0.3,
                  "v": 1
                },
                {
                  "t": 1,
                  "v": 1.05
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
          }
        },
        {
          "name": "Sparks",
          "enabled": true,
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
              0.3
            ],
            "startSpeed": [
              2,
              4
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
              "min": "#fff2dc",
              "max": "#ffffff",
              "alpha": 1
            },
            "gravityModifier": 0.5,
            "simulationSpace": "World",
            "maxParticles": 40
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
            "radius": 0.15,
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
                  "v": 1
                },
                {
                  "t": 1,
                  "v": 0.4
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
            "sortingOrder": 6,
            "lengthScale": 1,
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
          }
        }
      ]
    },
    "Hit_Crit": {
      "status": "implemented",
      "note": "通用暴击：比 Hit_Common 大一号的白闪 + 4 道短促白色射线。魔法暴击 220012、火之祈祷 220106 复用。",
      "emitters": [
        {
          "name": "Flash",
          "enabled": true,
          "stopOn": {
            "event": "None",
            "behavior": "StopEmitting"
          },
          "main": {
            "duration": 1,
            "looping": false,
            "startDelay": 0,
            "startLifetime": [
              0.16,
              0.16
            ],
            "startSpeed": [
              0,
              0
            ],
            "startSize": [
              1.4,
              1.4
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
                  "v": 0.4
                },
                {
                  "t": 0.25,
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
            "material": "SM_Glow",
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
          }
        },
        {
          "name": "Streaks",
          "enabled": true,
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
              0.14
            ],
            "startSpeed": [
              7,
              9
            ],
            "startSize": [
              0.05,
              0.07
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
            "maxParticles": 16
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
            "radius": 0.05,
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
            "lengthScale": 3,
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
          }
        },
        {
          "name": "Sparks",
          "enabled": true,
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
              0.4
            ],
            "startSpeed": [
              3,
              6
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
              "min": "#ffffff",
              "max": "#ffffff",
              "alpha": 1
            },
            "gravityModifier": 0.6,
            "simulationSpace": "World",
            "maxParticles": 40
          },
          "emission": {
            "enabled": true,
            "rateOverTime": 0,
            "rateOverDistance": 0,
            "bursts": [
              {
                "time": 0,
                "count": [
                  12,
                  14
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
            "radius": 0.15,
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
                  "color": "#ffd8a0"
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
          }
        }
      ]
    },
    "Embers_Low": {
      "status": "implemented",
      "note": "低密度余烬（地面火、灼烧状态）：循环、每秒约 6 颗、低亮。shape.boxSize 跟逻辑范围缩放；stopOn 平滑停止（StopEmitting，已发出的自然消失）。",
      "emitters": [
        {
          "name": "Embers",
          "enabled": true,
          "stopOn": {
            "event": "None",
            "behavior": "StopEmitting"
          },
          "main": {
            "duration": 1,
            "looping": true,
            "startDelay": 0,
            "startLifetime": [
              1,
              1.6
            ],
            "startSpeed": [
              0.1,
              0.3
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
              "min": "#ffb070",
              "max": "#ff6a2a",
              "alpha": 0.8
            },
            "gravityModifier": -0.05,
            "simulationSpace": "World",
            "maxParticles": 20
          },
          "emission": {
            "enabled": true,
            "rateOverTime": 6,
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
              3,
              3,
              0.1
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
                  "color": "#802000"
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
            "strength": 0.3,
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
            "trailMaterial": "SM_Trail",
            "blendMode": "Additive",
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
          }
        }
      ]
    },
    "Dust_Puff": {
      "status": "implemented",
      "note": "贴地尘土一圈（土系、沙之祈祷、落石）：8 团低矮扬尘，向外推开后沉降。shape.radius 跟范围缩放。",
      "emitters": [
        {
          "name": "Dust",
          "enabled": true,
          "stopOn": {
            "event": "None",
            "behavior": "StopEmitting"
          },
          "main": {
            "duration": 1,
            "looping": false,
            "startDelay": 0,
            "startLifetime": [
              0.6,
              1
            ],
            "startSpeed": [
              0.6,
              1.4
            ],
            "startSize": [
              0.5,
              0.9
            ],
            "startRotation": [
              0,
              360
            ],
            "startColor": {
              "min": "#6a5a48",
              "max": "#4a3e32",
              "alpha": 1
            },
            "gravityModifier": 0,
            "simulationSpace": "World",
            "maxParticles": 16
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
            "shapeType": "Circle",
            "radius": 0.6,
            "radiusThickness": 0.3,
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
            "enabled": true,
            "linear": [
              0,
              0.25,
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
            "limit": 0.2,
            "dampen": 0,
            "drag": 2.5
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
                  "v": 0.6
                },
                {
                  "t": 1,
                  "v": 1.5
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
                  "v": 1
                }
              ]
            },
            "startFrame": [
              0,
              3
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
            "sortingOrder": 1,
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
          }
        }
      ]
    },
    "Mana_Restore": {
      "status": "implemented",
      "note": "回蓝反馈（220001 灵魂吸收首用）：胸口一下极淡法力蓝紫柔光 + 14 颗星点从脚边向上收拢，0.6 s 内结束，克制、不发灯光。挂点：施法者 Chest。",
      "emitters": [
        {
          "name": "Glow",
          "enabled": true,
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
              0.95,
              0.95
            ],
            "startRotation": [
              0,
              0
            ],
            "startColor": {
              "min": "#8fa0ff",
              "max": "#b4dcff",
              "alpha": 0.45
            },
            "gravityModifier": 0,
            "simulationSpace": "World",
            "maxParticles": 2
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
                  "t": 0.25,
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
            "renderMode": "Billboard",
            "mesh": "Quad",
            "material": "SM_GlowOverlay",
            "trailMaterial": "SM_Trail",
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
          }
        },
        {
          "name": "Stars",
          "enabled": true,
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
              0.7
            ],
            "startSpeed": [
              0,
              0
            ],
            "startSize": [
              0.06,
              0.08
            ],
            "startRotation": [
              0,
              0
            ],
            "startColor": {
              "min": "#b4dcff",
              "max": "#8c9cff",
              "alpha": 0.95
            },
            "gravityModifier": 0,
            "simulationSpace": "Local",
            "maxParticles": 16
          },
          "emission": {
            "enabled": true,
            "rateOverTime": 0,
            "rateOverDistance": 0,
            "bursts": [
              {
                "time": 0,
                "count": [
                  14,
                  14
                ],
                "cycles": 1,
                "interval": 0.1,
                "probability": 1
              }
            ]
          },
          "shape": {
            "enabled": true,
            "shapeType": "Circle",
            "radius": 0.5,
            "radiusThickness": 0.15,
            "angle": 25,
            "arc": 360,
            "boxSize": [
              1,
              1,
              1
            ],
            "position": [
              0,
              -0.95,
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
            "enabled": true,
            "linear": [
              0,
              2,
              0
            ],
            "orbital": [
              0,
              0,
              0
            ],
            "radial": -0.3,
            "space": "Local"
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
                  "color": "#b8c4ff"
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
                  "v": 1
                },
                {
                  "t": 1,
                  "v": 0.4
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
            "trailMaterial": "SM_Trail",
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
          }
        }
      ]
    },
    "StarDissolve": {
      "status": "implemented",
      "note": "星光消散/聚拢（魔灵通用语言，参考 220004 瞬间移动）：人形范围内的细小星点上浮消散。聚拢版：velocityOverLifetime.radial 取负。",
      "emitters": [
        {
          "name": "Stars",
          "enabled": true,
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
              0.8
            ],
            "startSpeed": [
              0.1,
              0.4
            ],
            "startSize": [
              0.04,
              0.08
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
            "maxParticles": 50
          },
          "emission": {
            "enabled": true,
            "rateOverTime": 0,
            "rateOverDistance": 0,
            "bursts": [
              {
                "time": 0,
                "count": [
                  36,
                  40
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
            "radius": 0.45,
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
              0.9,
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
              0.6,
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
                  "color": "#9fc8ff"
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
            "trailMaterial": "SM_Trail",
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
          }
        }
      ]
    }
  },
  "assetPlan": {
    "Slow_Status": {
      "status": "planned",
      "for": [
        "220104",
        "220207",
        "220402",
        "220403",
        "220408"
      ],
      "note": "通用减速：脚下一圈低亮冷色/灰色拖拽环 + 极少量下沉颗粒，持续期间低亮。"
    },
    "ManaShield_Hit": {
      "status": "planned",
      "for": [
        "220003"
      ],
      "note": "通用法力盾受击：受击方向一片蓝紫星光六角纹一闪即逝；与水之壁障（水膜）、火焰护体（火盾）区分。"
    },
    "FrostMist": {
      "status": "planned",
      "for": [
        "220402",
        "220408"
      ],
      "note": "贴地冷雾：极低、慢流动、硬边薄冰贴花配合。"
    },
    "WaterRipple": {
      "status": "planned",
      "for": [
        "220403",
        "220406"
      ],
      "note": "水波：受击水纹（挂在受术者身上）/ 地面治疗波（柔和扩散环）。"
    },
    "Burn_Status": {
      "status": "planned",
      "for": [
        "220206",
        "220290"
      ],
      "note": "身上灼烧：Chest/四肢挂点的小火舌 + Embers_Low，低亮。"
    },
    "Stealth_Visible": {
      "status": "planned",
      "for": [
        "220303",
        "220306"
      ],
      "note": "被合法看见的隐身角色：共用半透明状态（沿用现有可见性规则，非新设计）。"
    },
    "Shield_Absorb_Break": {
      "status": "planned",
      "for": [
        "220207",
        "220403"
      ],
      "note": "吸收盾：吸收一闪 / 真正破盾碎裂 / 自然到期淡出 三种结束反馈。"
    }
  }
}
);
