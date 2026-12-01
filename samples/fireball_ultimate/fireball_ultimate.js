// effects/fireball_ultimate.js — 火球·终极版（对比）
// 由 VFX 预览器 "Export effect file" 生成/可覆盖。tier = ultimate
VFX.register(
{
  "format": "vfx-def/1.0",
  "id": "fireball_ultimate",
  "name": "Fireball (ultimate)",
  "tier": "ultimate",
  "description": "暗黑写实火球术：施法聚能 → 飞行 → 命中爆炸（火焰、火星、浓烟、冲击波、焦痕）。",
  "unityMapping": {
    "target": "Unity URP (2021.3+/2022.3), Shuriken ParticleSystem, hand-written HLSL .shader",
    "units": "meters, seconds, degrees. Colors are sRGB hex; [HDR] properties are multiplied by _Intensity-style floats.",
    "coordinateSystem": "Y-up, right-handed (three.js). To Unity (left-handed): negate Z of positions/velocities; Euler rotations: negate X and Y angles. Effect is authored along +X with z=0 so this rarely matters. shape.rotation uses Unity order (Z, then X, then Y).",
    "hierarchy": "Each hierarchy node = a GameObject. Each emitter = a child GameObject with a ParticleSystem under its `parent`. Projectile is moved by a script (ET: skill/bullet component) along `motion`.",
    "events": "timeline events (Cast, Launch, Impact) = skill timeline events in ET config. emitter.playOn -> ps.Play() at event time + main.startDelay. emitter.stopOn -> ps.Stop(true, ParticleSystemStopBehavior.<behavior>).",
    "curves": "Curve keys are linear (Unity: AnimationCurve with linear tangents). Gradient keys are Unity GradientColorKey/GradientAlphaKey, blend mode Blend.",
    "textures": "textures.* are generated procedurally in the previewer; use the \"Export textures PNG\" button and import into Unity (sRGB off for R/A data, alpha is transparency, wrap Clamp, mipmaps on).",
    "lights": "lights[] = point Light under the parent node, intensity animated by curve (or ParticleSystem Lights module).",
    "postProcess": "URP Volume: Bloom(threshold, intensity, scatter), Tonemapping ACES, Vignette."
  },
  "seed": 1337,
  "timeline": {
    "castTime": 0.7,
    "travelTime": 0.75,
    "impactLinger": 2.4,
    "loopPause": 0.4,
    "events": [
      "Cast",
      "Launch",
      "Impact"
    ]
  },
  "hierarchy": {
    "Caster": {
      "position": [
        -4.6,
        0,
        0
      ]
    },
    "CastPoint": {
      "parent": "Caster",
      "localPosition": [
        0.85,
        1.4,
        0
      ]
    },
    "ImpactPoint": {
      "position": [
        3.9,
        0.95,
        0
      ]
    },
    "ImpactGround": {
      "position": [
        3.9,
        0.03,
        0
      ]
    },
    "Projectile": {
      "motion": {
        "type": "ArcProjectile",
        "from": "CastPoint",
        "to": "ImpactPoint",
        "arcHeight": 0.6,
        "easePower": 1.25
      }
    }
  },
  "previewOptions": {
    "fireParticleSource": "Flipbook",
    "showCharacters": true,
    "timeScale": 1
  },
  "postProcess": {
    "bloom": {
      "threshold": 0.9,
      "intensity": 0.85,
      "scatter": 0.7
    },
    "exposure": 1,
    "vignette": 0.4
  },
  "cameraShake": {
    "enabled": true,
    "event": "Impact",
    "startDelay": 0,
    "amplitude": 0.18,
    "frequency": 22,
    "duration": 0.45
  },
  "lights": [
    {
      "name": "L_CastGlow",
      "parent": "CastPoint",
      "playOn": "Cast",
      "stopOn": "Launch",
      "duration": 0.7,
      "color": "#ff7a2a",
      "range": 7,
      "intensity": {
        "multiplier": 1,
        "keys": [
          {
            "t": 0,
            "v": 0
          },
          {
            "t": 0.8,
            "v": 3
          },
          {
            "t": 1,
            "v": 3.5
          }
        ]
      },
      "flicker": 0.15
    },
    {
      "name": "L_Fireball",
      "parent": "Projectile",
      "playOn": "Launch",
      "stopOn": "Impact",
      "duration": 1,
      "color": "#ff8030",
      "range": 8,
      "intensity": {
        "multiplier": 1,
        "keys": [
          {
            "t": 0,
            "v": 3.5
          },
          {
            "t": 1,
            "v": 3.5
          }
        ]
      },
      "flicker": 0.2
    },
    {
      "name": "L_ImpactFlash",
      "parent": "ImpactPoint",
      "playOn": "Impact",
      "stopOn": "None",
      "duration": 1.8,
      "color": "#ff8a3a",
      "range": 13,
      "intensity": {
        "multiplier": 1,
        "keys": [
          {
            "t": 0,
            "v": 14
          },
          {
            "t": 0.06,
            "v": 9
          },
          {
            "t": 0.4,
            "v": 3
          },
          {
            "t": 1,
            "v": 0
          }
        ]
      },
      "flicker": 0.12
    }
  ],
  "textures": {
    "T_FireFlipbook": {
      "generator": "fireFlipbook",
      "size": 1024,
      "tilesX": 8,
      "tilesY": 8,
      "seed": 3,
      "noiseScale": 3,
      "erosion": 0.85,
      "unity": "R=intensity A=mask, 8x8 frames, row 0 at top"
    },
    "T_Smoke": {
      "generator": "smokeFlipbook",
      "size": 512,
      "tilesX": 4,
      "tilesY": 4,
      "seed": 7,
      "noiseScale": 2.4,
      "erosion": 0.6,
      "unity": "R=self-shadow lighting A=density, 4x4"
    },
    "T_Glow": {
      "generator": "radialGlow",
      "size": 128,
      "falloff": 2.2
    },
    "T_Spark": {
      "generator": "spark",
      "size": 64,
      "falloff": 1.6
    }
  },
  "materials": {
    "M_FireCore": {
      "shader": "VFX/FireCore",
      "blend": {
        "mode": "Additive",
        "src": "One",
        "dst": "One"
      },
      "zWrite": false,
      "cull": "Back",
      "renderQueue": "Transparent",
      "properties": {
        "_MainColor": "#ff6a1c",
        "_CoreColor": "#ffe3a3",
        "_EdgeColor": "#8a1404",
        "_Intensity": 2.6,
        "_NoiseScale": 2.4,
        "_NoiseSpeed": 1.8,
        "_DisplacementStrength": 0.1,
        "_FresnelPower": 2.2,
        "_FresnelIntensity": 1.2,
        "_DissolveAmount": 0.22,
        "_DissolveEdgeWidth": 0.12
      },
      "glsl": {
        "vertex": [
          "// ===== VFX/FireCore : VERTEX stage  ->  URP: Varyings vert(Attributes IN) =====",
          "// Used with renderer.renderMode = Mesh (Sphere). In Unity, mesh particles arrive in world space:",
          "//   objPos = (IN.positionOS - center) / size   using Custom Vertex Streams \"Center\" (TEXCOORD) + \"Size\".",
          "// Here `position` is already object space (mesh rendered with a modelMatrix).",
          "// uniforms -> Properties{} + CBUFFER_START(UnityPerMaterial) ... CBUFFER_END",
          "#include \"VFXNoise\"",
          "uniform float _TimeY;                 // Unity: _Time.y (built-in, do not declare)",
          "uniform float _NoiseScale;",
          "uniform float _NoiseSpeed;",
          "uniform float _DisplacementStrength;",
          "",
          "varying vec3 vObjPos;",
          "varying vec3 vWorldNormal;",
          "varying vec3 vViewDir;",
          "",
          "void main() {",
          "    // --- vertex displacement along normal (boiling surface) ---",
          "    vec3 p = position;",
          "    float n = vfx_fbm(p * _NoiseScale + vec3(0.0, -_TimeY * _NoiseSpeed, 0.0));",
          "    p += normal * (n - 0.5) * 2.0 * _DisplacementStrength;",
          "",
          "    // URP: float3 wp = TransformObjectToWorld(p); OUT.positionCS = TransformWorldToHClip(wp);",
          "    vec4 wp = modelMatrix * vec4(p, 1.0);",
          "    vObjPos = position;",
          "    vWorldNormal = normalize(mat3(modelMatrix) * normal);      // URP: TransformObjectToWorldNormal",
          "    vViewDir = normalize(cameraPosition - wp.xyz);              // URP: GetWorldSpaceNormalizeViewDir(wp)",
          "    gl_Position = projectionMatrix * viewMatrix * wp;",
          "}"
        ],
        "fragment": [
          "// ===== VFX/FireCore : FRAGMENT stage  ->  URP: half4 frag(Varyings IN) : SV_Target =====",
          "// Blend One One (Additive), ZWrite Off, Cull Back, Queue Transparent. Output is premultiplied by alpha.",
          "#include \"VFXNoise\"",
          "uniform float _TimeY;                 // Unity: _Time.y",
          "uniform vec3  _MainColor;             // [HDR] _MainColor",
          "uniform vec3  _CoreColor;             // [HDR] _CoreColor",
          "uniform vec3  _EdgeColor;             // [HDR] _EdgeColor (dissolve edge / cool flame)",
          "uniform float _Intensity;",
          "uniform float _NoiseScale;",
          "uniform float _NoiseSpeed;",
          "uniform float _FresnelPower;",
          "uniform float _FresnelIntensity;",
          "uniform float _DissolveAmount;        // 0 = solid ball, 1 = fully dissolved",
          "uniform float _DissolveEdgeWidth;",
          "uniform vec4  _ParticleColor;         // Unity: IN.color  (particle Color vertex stream)",
          "",
          "varying vec3 vObjPos;",
          "varying vec3 vWorldNormal;",
          "varying vec3 vViewDir;",
          "",
          "void main() {",
          "    // --- two layers of upward-scrolling noise (flame turbulence) ---",
          "    vec3 q = vObjPos * _NoiseScale * 1.7;",
          "    float n1 = vfx_fbm(q + vec3(0.0, -_TimeY * _NoiseSpeed * 1.3, 0.0));",
          "    float n2 = vfx_fbm(q * 2.1 + vec3(n1 * 1.5, -_TimeY * _NoiseSpeed * 2.0, 0.0));",
          "    float heat = clamp(n1 * 0.55 + n2 * 0.65, 0.0, 1.0);",
          "",
          "    // --- fresnel ---",
          "    float NdotV = clamp(dot(normalize(vWorldNormal), normalize(vViewDir)), 0.0, 1.0);",
          "    float fres = pow(1.0 - NdotV, _FresnelPower);",
          "    float core = NdotV * NdotV;",
          "",
          "    // --- dissolve (eats the rim first -> ragged burning silhouette) ---",
          "    float d = heat - _DissolveAmount - fres * 0.45;",
          "    float alpha = smoothstep(0.0, _DissolveEdgeWidth, d);",
          "    float edge = 1.0 - smoothstep(0.0, _DissolveEdgeWidth * 2.0, d);",
          "",
          "    // --- colour ramp ---",
          "    vec3 col = mix(_EdgeColor, _MainColor, heat);",
          "    col = mix(col, _CoreColor, clamp(core * heat * 1.4, 0.0, 1.0));",
          "    col += _EdgeColor * edge * 1.5;",
          "    col += _MainColor * fres * _FresnelIntensity;",
          "    col *= _Intensity * _ParticleColor.rgb;",
          "",
          "    float a = alpha * _ParticleColor.a;",
          "    gl_FragColor = vec4(col * a, a);     // URP: return half4(col * a, a);   with Blend One One",
          "}"
        ]
      }
    },
    "M_FireFlipbook": {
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
        "_MainTex": "T_FireFlipbook",
        "_Intensity": 1.5,
        "_HotColor": "#ffe0a8",
        "_HotBoost": 1.6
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
    "M_FireNoise": {
      "shader": "VFX/ParticleFireNoise",
      "blend": {
        "mode": "Additive",
        "src": "One",
        "dst": "One"
      },
      "zWrite": false,
      "cull": "Off",
      "renderQueue": "Transparent",
      "properties": {
        "_Intensity": 0.85,
        "_NoiseScale": 2.2,
        "_Erosion": 1.15,
        "_HotColor": "#ffe0a8",
        "_HotBoost": 1.6
      },
      "glsl": {
        "vertex": [
          "// Shared particle vertex stage (see shaderLibrary.VFXParticleVertex).",
          "#include \"VFXParticleVertex\""
        ],
        "fragment": [
          "// ===== VFX/ParticleFireNoise : FRAGMENT  ->  URP particle shader, Blend One One, ZWrite Off =====",
          "// Texture-free alternative to the flipbook: fire puff made from fBm, eroded by particle age.",
          "// Needs Custom Vertex Streams: AgePercent (vAge) and StableRandom.x (vSeed).",
          "#include \"VFXNoise\"",
          "uniform float _Intensity;",
          "uniform float _NoiseScale;",
          "uniform float _Erosion;",
          "uniform vec3  _HotColor;",
          "uniform float _HotBoost;",
          "uniform float _TimeY;",
          "",
          "varying vec2  vUv;",
          "varying vec4  vColor;",
          "varying float vAge;",
          "varying float vSeed;",
          "",
          "void main() {",
          "    vec2 p = vUv * 2.0 - 1.0;",
          "    float r = length(p);",
          "    vec3 nq = vec3(p * _NoiseScale + vec2(vSeed * 17.0, -vAge * 2.2 - _TimeY * 0.3), vSeed * 5.0 + vAge);",
          "    float n = vfx_fbm(nq);",
          "    float n2 = vfx_fbm(nq * 2.3 + 4.1);",
          "    float shape = 1.0 - smoothstep(0.25, 1.0, r + (n - 0.5) * 0.9);",
          "    float d = shape * (0.55 + 0.6 * n2);",
          "    float er = vAge * _Erosion;",
          "    float m = smoothstep(er, er + 0.35, d);",
          "    float a = clamp(m * vColor.a, 0.0, 1.0);",
          "    vec3 col = vColor.rgb * m * _Intensity + _HotColor * pow(m, 4.0) * _HotBoost * vColor.a;",
          "    gl_FragColor = vec4(col * a, a);  // Blend One One",
          "}"
        ]
      }
    },
    "M_Glow": {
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
        "_MainTex": "T_Glow",
        "_Intensity": 1.4,
        "_HotColor": "#fff4dc",
        "_HotBoost": 1.5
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
    "M_Spark": {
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
        "_MainTex": "T_Spark",
        "_Intensity": 6,
        "_HotColor": "#fff4dc",
        "_HotBoost": 4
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
    "M_Trail": {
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
        "_Intensity": 3.5,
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
    "M_Smoke": {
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
        "_MainTex": "T_Smoke",
        "_ShadowColor": "#050403",
        "_GlowColor": "#ff5a14",
        "_GlowIntensity": 0.08,
        "_GlowFalloff": 6,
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
    "M_Shockwave": {
      "shader": "VFX/Shockwave",
      "blend": {
        "mode": "Additive",
        "src": "One",
        "dst": "One"
      },
      "zWrite": false,
      "cull": "Off",
      "renderQueue": "Transparent",
      "properties": {
        "_MainColor": "#ff7a30",
        "_Intensity": 1.6,
        "_RingWidth": 0.16,
        "_NoiseScale": 3,
        "_DistortStrength": 0.12
      },
      "glsl": {
        "vertex": [
          "// Shared particle vertex stage (see shaderLibrary.VFXParticleVertex).",
          "#include \"VFXParticleVertex\""
        ],
        "fragment": [
          "// ===== VFX/Shockwave : FRAGMENT  ->  URP particle shader (HorizontalBillboard), Blend One One =====",
          "// Needs Custom Vertex Stream AgePercent (vAge). Ring radius comes from sizeOverLifetime.",
          "#include \"VFXNoise\"",
          "uniform vec3  _MainColor;             // [HDR]",
          "uniform float _Intensity;",
          "uniform float _RingWidth;",
          "uniform float _NoiseScale;",
          "uniform float _DistortStrength;",
          "uniform float _TimeY;",
          "",
          "varying vec2  vUv;",
          "varying vec4  vColor;",
          "varying float vAge;",
          "",
          "void main() {",
          "    vec2 p = vUv * 2.0 - 1.0;",
          "    float r = length(p);",
          "    float ang = atan(p.y, p.x);       // HLSL: atan2(p.y, p.x)",
          "    float n = vfx_noise3(vec3(cos(ang) * _NoiseScale, sin(ang) * _NoiseScale, _TimeY * 2.0 + vAge * 3.0));",
          "    float rr = r + (n - 0.5) * _DistortStrength;",
          "    float w = _RingWidth * (1.0 - vAge * 0.7);",
          "    float ring = smoothstep(0.92 - w, 0.92, rr) * (1.0 - smoothstep(0.92, 0.985, rr));",
          "    float inner = (1.0 - smoothstep(0.0, 0.92, rr)) * 0.18 * (1.0 - vAge);",
          "    vec3 col = _MainColor * vColor.rgb * _Intensity * (ring * (0.6 + 0.8 * n) + inner);",
          "    float a = vColor.a;",
          "    gl_FragColor = vec4(col * a, a);  // Blend One One",
          "}"
        ]
      }
    },
    "M_Scorch": {
      "shader": "VFX/GroundScorch",
      "blend": {
        "mode": "AlphaBlended",
        "src": "SrcAlpha",
        "dst": "OneMinusSrcAlpha"
      },
      "zWrite": false,
      "cull": "Off",
      "renderQueue": "Transparent-1",
      "properties": {
        "_CharColor": "#060404",
        "_EmberColor": "#ff4a10",
        "_EmberIntensity": 6,
        "_NoiseScale": 3,
        "_CrackSharpness": 8
      },
      "glsl": {
        "vertex": [
          "// Shared particle vertex stage (see shaderLibrary.VFXParticleVertex).",
          "#include \"VFXParticleVertex\""
        ],
        "fragment": [
          "// ===== VFX/GroundScorch : FRAGMENT  ->  URP particle shader (HorizontalBillboard), Blend SrcAlpha OneMinusSrcAlpha =====",
          "// Burnt ground decal with glowing cracks that cool down over particle age. (Could also be a URP Decal Projector.)",
          "#include \"VFXNoise\"",
          "uniform vec3  _CharColor;",
          "uniform vec3  _EmberColor;            // [HDR]",
          "uniform float _EmberIntensity;",
          "uniform float _NoiseScale;",
          "uniform float _CrackSharpness;",
          "",
          "varying vec2  vUv;",
          "varying vec4  vColor;",
          "varying float vAge;",
          "varying float vSeed;",
          "",
          "void main() {",
          "    vec2 p = vUv * 2.0 - 1.0;",
          "    float r = length(p);",
          "    float n = vfx_fbm(vec3(p * _NoiseScale, vSeed * 10.0 + 1.7));",
          "    float mask = 1.0 - smoothstep(0.35, 1.0, r + (n - 0.5) * 0.7);",
          "    float ridge = 1.0 - abs(vfx_fbm(vec3(p * _NoiseScale * 1.8, vSeed * 10.0 + 3.1)) * 2.0 - 1.0);",
          "    float cool = (1.0 - vAge) * (1.0 - vAge);",
          "    float ember = pow(ridge, _CrackSharpness) * mask * cool * (1.0 - r * 0.8);",
          "    vec3 col = _CharColor + _EmberColor * _EmberIntensity * ember;",
          "    float a = clamp(max(mask * 0.92, ember) * vColor.a, 0.0, 1.0);",
          "    gl_FragColor = vec4(col, a);",
          "}"
        ]
      }
    }
  },
  "emitters": [
    {
      "name": "Cast_GatherEmbers",
      "enabled": true,
      "role": "cast",
      "parent": "CastPoint",
      "playOn": "Cast",
      "stopOn": {
        "event": "None",
        "behavior": "StopEmitting"
      },
      "main": {
        "duration": 0.55,
        "looping": false,
        "startDelay": 0,
        "startLifetime": [
          0.35,
          0.55
        ],
        "startSpeed": [
          0,
          0
        ],
        "startSize": [
          0.035,
          0.08
        ],
        "startRotation": [
          0,
          0
        ],
        "startColor": {
          "min": "#ffd29a",
          "max": "#ff6a24",
          "alpha": 1
        },
        "gravityModifier": 0,
        "simulationSpace": "Local",
        "maxParticles": 120
      },
      "emission": {
        "enabled": true,
        "rateOverTime": 150,
        "rateOverDistance": 0,
        "bursts": []
      },
      "shape": {
        "enabled": true,
        "shapeType": "Sphere",
        "radius": 0.95,
        "radiusThickness": 0.35,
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
          0,
          0,
          0
        ],
        "orbital": [
          0,
          4,
          0
        ],
        "radial": -2.3,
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
              "color": "#ffb070"
            }
          ],
          "alphaKeys": [
            {
              "t": 0,
              "alpha": 0
            },
            {
              "t": 0.3,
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
              "t": 0.5,
              "v": 1
            },
            {
              "t": 1,
              "v": 0.2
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
        "material": "M_Spark",
        "trailMaterial": "M_Trail",
        "blendMode": "Additive",
        "sortingOrder": 5,
        "lengthScale": 1,
        "velocityScale": 0.07,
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
      "name": "Cast_HandFlames",
      "enabled": true,
      "role": "cast",
      "parent": "CastPoint",
      "playOn": "Cast",
      "stopOn": {
        "event": "None",
        "behavior": "StopEmitting"
      },
      "main": {
        "duration": 0.6,
        "looping": false,
        "startDelay": 0.12,
        "startLifetime": [
          0.3,
          0.5
        ],
        "startSpeed": [
          0.2,
          0.6
        ],
        "startSize": [
          0.25,
          0.45
        ],
        "startRotation": [
          0,
          360
        ],
        "startColor": {
          "min": "#ffffff",
          "max": "#ffffff",
          "alpha": 1
        },
        "gravityModifier": 0,
        "simulationSpace": "Local",
        "maxParticles": 80
      },
      "emission": {
        "enabled": true,
        "rateOverTime": 55,
        "rateOverDistance": 0,
        "bursts": []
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
        "enabled": true,
        "linear": [
          0,
          0.9,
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
              "v": 0.5
            },
            {
              "t": 0.35,
              "v": 1
            },
            {
              "t": 1,
              "v": 0.5
            }
          ]
        }
      },
      "rotationOverLifetime": {
        "enabled": true,
        "angularVelocity": [
          -120,
          120
        ]
      },
      "noise": {
        "enabled": true,
        "strength": 0.6,
        "frequency": 1.5,
        "scrollSpeed": 0.5,
        "octaves": 2,
        "damping": true
      },
      "textureSheetAnimation": {
        "enabled": true,
        "mode": "Grid",
        "tilesX": 8,
        "tilesY": 8,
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
          6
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
        "material": "M_FireFlipbook",
        "trailMaterial": "M_Trail",
        "blendMode": "Additive",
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
      }
    },
    {
      "name": "Cast_CoreGrow",
      "enabled": true,
      "role": "cast",
      "parent": "CastPoint",
      "playOn": "Cast",
      "stopOn": {
        "event": "Launch",
        "behavior": "StopEmittingAndClear"
      },
      "main": {
        "duration": 1,
        "looping": false,
        "startDelay": 0.08,
        "startLifetime": [
          0.7,
          0.7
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
              "color": "#ffffff"
            }
          ],
          "alphaKeys": [
            {
              "t": 0,
              "alpha": 0.2
            },
            {
              "t": 0.5,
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
              "v": 0.05
            },
            {
              "t": 0.85,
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
        "renderMode": "Mesh",
        "mesh": "Sphere",
        "material": "M_FireCore",
        "trailMaterial": "M_Trail",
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
    },
    {
      "name": "Travel_Core",
      "enabled": true,
      "role": "projectile",
      "parent": "Projectile",
      "playOn": "Launch",
      "stopOn": {
        "event": "Impact",
        "behavior": "StopEmittingAndClear"
      },
      "main": {
        "duration": 1,
        "looping": false,
        "startDelay": 0,
        "startLifetime": [
          10,
          10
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
        "enabled": false,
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
        "renderMode": "Mesh",
        "mesh": "Sphere",
        "material": "M_FireCore",
        "trailMaterial": "M_Trail",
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
    },
    {
      "name": "Travel_Flames",
      "enabled": true,
      "role": "projectile",
      "parent": "Projectile",
      "playOn": "Launch",
      "stopOn": {
        "event": "Impact",
        "behavior": "StopEmitting"
      },
      "main": {
        "duration": 1,
        "looping": true,
        "startDelay": 0,
        "startLifetime": [
          0.35,
          0.6
        ],
        "startSpeed": [
          0.2,
          0.8
        ],
        "startSize": [
          0.45,
          0.8
        ],
        "startRotation": [
          0,
          360
        ],
        "startColor": {
          "min": "#ffffff",
          "max": "#ffffff",
          "alpha": 1
        },
        "gravityModifier": 0,
        "simulationSpace": "World",
        "maxParticles": 250
      },
      "emission": {
        "enabled": true,
        "rateOverTime": 40,
        "rateOverDistance": 20,
        "bursts": []
      },
      "shape": {
        "enabled": true,
        "shapeType": "Sphere",
        "radius": 0.22,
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
        "enabled": true,
        "mode": "Initial",
        "multiplier": 0.1
      },
      "velocityOverLifetime": {
        "enabled": true,
        "linear": [
          0,
          0.9,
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
              "v": 0.6
            },
            {
              "t": 0.3,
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
        "enabled": true,
        "angularVelocity": [
          -90,
          90
        ]
      },
      "noise": {
        "enabled": true,
        "strength": 0.8,
        "frequency": 1.2,
        "scrollSpeed": 0.6,
        "octaves": 2,
        "damping": true
      },
      "textureSheetAnimation": {
        "enabled": true,
        "mode": "Grid",
        "tilesX": 8,
        "tilesY": 8,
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
          6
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
        "material": "M_FireFlipbook",
        "trailMaterial": "M_Trail",
        "blendMode": "Additive",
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
      }
    },
    {
      "name": "Travel_Smoke",
      "enabled": true,
      "role": "projectile",
      "parent": "Projectile",
      "playOn": "Launch",
      "stopOn": {
        "event": "Impact",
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
          0.6,
          1
        ],
        "startRotation": [
          0,
          360
        ],
        "startColor": {
          "min": "#3a2e28",
          "max": "#241c18",
          "alpha": 1
        },
        "gravityModifier": 0,
        "simulationSpace": "World",
        "maxParticles": 80
      },
      "emission": {
        "enabled": true,
        "rateOverTime": 8,
        "rateOverDistance": 6,
        "bursts": []
      },
      "shape": {
        "enabled": true,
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
              "v": 0.6
            },
            {
              "t": 1,
              "v": 2
            }
          ]
        }
      },
      "rotationOverLifetime": {
        "enabled": true,
        "angularVelocity": [
          -30,
          30
        ]
      },
      "noise": {
        "enabled": true,
        "strength": 0.4,
        "frequency": 0.8,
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
        "material": "M_Smoke",
        "trailMaterial": "M_Trail",
        "blendMode": "AlphaBlended",
        "sortingOrder": 0,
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
      "name": "Travel_Embers",
      "enabled": true,
      "role": "projectile",
      "parent": "Projectile",
      "playOn": "Launch",
      "stopOn": {
        "event": "Impact",
        "behavior": "StopEmitting"
      },
      "main": {
        "duration": 1,
        "looping": true,
        "startDelay": 0,
        "startLifetime": [
          0.4,
          0.9
        ],
        "startSpeed": [
          0.5,
          2
        ],
        "startSize": [
          0.03,
          0.06
        ],
        "startRotation": [
          0,
          0
        ],
        "startColor": {
          "min": "#ffe2a8",
          "max": "#ff7a2a",
          "alpha": 1
        },
        "gravityModifier": 0.25,
        "simulationSpace": "World",
        "maxParticles": 150
      },
      "emission": {
        "enabled": true,
        "rateOverTime": 70,
        "rateOverDistance": 0,
        "bursts": []
      },
      "shape": {
        "enabled": true,
        "shapeType": "Sphere",
        "radius": 0.25,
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
              "t": 0.5,
              "color": "#ff9a4a"
            },
            {
              "t": 1,
              "color": "#8a1a04"
            }
          ],
          "alphaKeys": [
            {
              "t": 0,
              "alpha": 1
            },
            {
              "t": 0.7,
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
        "enabled": true,
        "strength": 1.5,
        "frequency": 1.5,
        "scrollSpeed": 1,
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
        "ratio": 0.4,
        "lifetime": 0.35,
        "minVertexDistance": 0.06,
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
        "renderMode": "StretchedBillboard",
        "mesh": "Quad",
        "material": "M_Spark",
        "trailMaterial": "M_Trail",
        "blendMode": "Additive",
        "sortingOrder": 5,
        "lengthScale": 1,
        "velocityScale": 0.08,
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
      "name": "Impact_Flash",
      "enabled": true,
      "role": "impact",
      "parent": "ImpactPoint",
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
          0.22
        ],
        "startSpeed": [
          0,
          0
        ],
        "startSize": [
          4.5,
          4.5
        ],
        "startRotation": [
          0,
          0
        ],
        "startColor": {
          "min": "#ffe2b0",
          "max": "#ffe2b0",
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
              "color": "#ff7a30"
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
        "material": "M_Glow",
        "trailMaterial": "M_Trail",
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
      "name": "Impact_Fireburst",
      "enabled": true,
      "role": "impact",
      "parent": "ImpactPoint",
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
          0.55,
          1
        ],
        "startSpeed": [
          3,
          7
        ],
        "startSize": [
          0.7,
          1.3
        ],
        "startRotation": [
          0,
          360
        ],
        "startColor": {
          "min": "#ffffff",
          "max": "#ffffff",
          "alpha": 1
        },
        "gravityModifier": -0.15,
        "simulationSpace": "World",
        "maxParticles": 80
      },
      "emission": {
        "enabled": true,
        "rateOverTime": 0,
        "rateOverDistance": 0,
        "bursts": [
          {
            "time": 0,
            "count": [
              28,
              34
            ],
            "cycles": 1,
            "interval": 0.1,
            "probability": 1
          },
          {
            "time": 0.06,
            "count": [
              10,
              12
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
        "radius": 0.3,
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
        "limit": 0.4,
        "dampen": 0.12,
        "drag": 0.5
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
              "t": 0.1,
              "color": "#ffd27a"
            },
            {
              "t": 0.35,
              "color": "#ff6a1c"
            },
            {
              "t": 0.7,
              "color": "#8a1d06"
            },
            {
              "t": 1,
              "color": "#1e0602"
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
              "t": 0.55,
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
              "v": 0.5
            },
            {
              "t": 0.3,
              "v": 1.3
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
          -90,
          90
        ]
      },
      "noise": {
        "enabled": true,
        "strength": 1.2,
        "frequency": 1,
        "scrollSpeed": 0.8,
        "octaves": 2,
        "damping": true
      },
      "textureSheetAnimation": {
        "enabled": true,
        "mode": "Grid",
        "tilesX": 8,
        "tilesY": 8,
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
          6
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
        "material": "M_FireFlipbook",
        "trailMaterial": "M_Trail",
        "blendMode": "Additive",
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
      }
    },
    {
      "name": "Impact_Sparks",
      "enabled": true,
      "role": "impact",
      "parent": "ImpactPoint",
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
          0.5,
          1.4
        ],
        "startSpeed": [
          5,
          13
        ],
        "startSize": [
          0.03,
          0.07
        ],
        "startRotation": [
          0,
          0
        ],
        "startColor": {
          "min": "#ffe6b0",
          "max": "#ff8a3a",
          "alpha": 1
        },
        "gravityModifier": 1,
        "simulationSpace": "World",
        "maxParticles": 120
      },
      "emission": {
        "enabled": true,
        "rateOverTime": 0,
        "rateOverDistance": 0,
        "bursts": [
          {
            "time": 0,
            "count": [
              55,
              70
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
        "enabled": true,
        "limit": 2,
        "dampen": 0,
        "drag": 1.2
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
              "color": "#ffa050"
            },
            {
              "t": 1,
              "color": "#7a1500"
            }
          ],
          "alphaKeys": [
            {
              "t": 0,
              "alpha": 1
            },
            {
              "t": 0.75,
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
        "enabled": true,
        "mode": "Particles",
        "ratio": 0.5,
        "lifetime": 0.25,
        "minVertexDistance": 0.08,
        "widthMultiplier": 0.8,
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
        "material": "M_Spark",
        "trailMaterial": "M_Trail",
        "blendMode": "Additive",
        "sortingOrder": 6,
        "lengthScale": 1.2,
        "velocityScale": 0.035,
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
      "name": "Impact_Smoke",
      "enabled": true,
      "role": "impact",
      "parent": "ImpactPoint",
      "playOn": "Impact",
      "stopOn": {
        "event": "None",
        "behavior": "StopEmitting"
      },
      "main": {
        "duration": 1,
        "looping": false,
        "startDelay": 0.08,
        "startLifetime": [
          1.8,
          3
        ],
        "startSpeed": [
          0.8,
          2.2
        ],
        "startSize": [
          1.2,
          2.2
        ],
        "startRotation": [
          0,
          360
        ],
        "startColor": {
          "min": "#3a3430",
          "max": "#221e1c",
          "alpha": 1
        },
        "gravityModifier": 0,
        "simulationSpace": "World",
        "maxParticles": 30
      },
      "emission": {
        "enabled": true,
        "rateOverTime": 0,
        "rateOverDistance": 0,
        "bursts": [
          {
            "time": 0,
            "count": [
              16,
              20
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
        "radius": 0.5,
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
          0,
          0.7,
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
        "limit": 0.3,
        "dampen": 0,
        "drag": 1.5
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
              "color": "#999999"
            }
          ],
          "alphaKeys": [
            {
              "t": 0,
              "alpha": 0
            },
            {
              "t": 0.12,
              "alpha": 0.85
            },
            {
              "t": 0.6,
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
              "v": 1.8
            }
          ]
        }
      },
      "rotationOverLifetime": {
        "enabled": true,
        "angularVelocity": [
          -25,
          25
        ]
      },
      "noise": {
        "enabled": true,
        "strength": 0.4,
        "frequency": 0.6,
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
        "material": "M_Smoke",
        "trailMaterial": "M_Trail",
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
    },
    {
      "name": "Impact_Shockwave",
      "enabled": true,
      "role": "impact",
      "parent": "ImpactGround",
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
          0.55,
          0.55
        ],
        "startSpeed": [
          0,
          0
        ],
        "startSize": [
          6,
          6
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
              "color": "#ff5a20"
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
              "v": 0.1
            },
            {
              "t": 0.25,
              "v": 0.7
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
        "material": "M_Shockwave",
        "trailMaterial": "M_Trail",
        "blendMode": "Additive",
        "sortingOrder": 2,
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
      "name": "Impact_Scorch",
      "enabled": true,
      "role": "decal",
      "parent": "ImpactGround",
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
          2.6,
          2.6
        ],
        "startSpeed": [
          0,
          0
        ],
        "startSize": [
          3.4,
          3.4
        ],
        "startRotation": [
          0,
          360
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
              "t": 0.05,
              "alpha": 1
            },
            {
              "t": 0.75,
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
        "material": "M_Scorch",
        "trailMaterial": "M_Trail",
        "blendMode": "AlphaBlended",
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
      }
    },
    {
      "name": "Impact_GroundFlames",
      "enabled": true,
      "role": "groundLinger",
      "parent": "ImpactGround",
      "playOn": "Impact",
      "stopOn": {
        "event": "None",
        "behavior": "StopEmitting"
      },
      "main": {
        "duration": 1.2,
        "looping": false,
        "startDelay": 0.12,
        "startLifetime": [
          0.4,
          0.8
        ],
        "startSpeed": [
          0.1,
          0.4
        ],
        "startSize": [
          0.3,
          0.6
        ],
        "startRotation": [
          0,
          360
        ],
        "startColor": {
          "min": "#ffffff",
          "max": "#ffffff",
          "alpha": 1
        },
        "gravityModifier": 0,
        "simulationSpace": "World",
        "maxParticles": 80
      },
      "emission": {
        "enabled": true,
        "rateOverTime": 40,
        "rateOverDistance": 0,
        "bursts": []
      },
      "shape": {
        "enabled": true,
        "shapeType": "Circle",
        "radius": 1.3,
        "radiusThickness": 0.8,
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
          1.1,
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
              "alpha": 0.85
            },
            {
              "t": 0.6,
              "alpha": 0.6375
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
              "t": 0.3,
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
        "enabled": true,
        "strength": 0.4,
        "frequency": 1.5,
        "scrollSpeed": 0.5,
        "octaves": 2,
        "damping": true
      },
      "textureSheetAnimation": {
        "enabled": true,
        "mode": "Grid",
        "tilesX": 8,
        "tilesY": 8,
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
          6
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
        "material": "M_FireFlipbook",
        "trailMaterial": "M_Trail",
        "blendMode": "Additive",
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
      }
    }
  ],
  "shaderLibrary": {}
}
);
