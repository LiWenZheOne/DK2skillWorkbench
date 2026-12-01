// ===== VFX/SoulWisp : FRAGMENT  ->  URP particle shader, Blend One One, ZWrite Off =====
// 魔灵·灵魂：淡白偏冷的幽魂丝絮。_MainTex = 烟雾 flipbook（A = 密度）做絮状外形，叠一个很淡的柔核。
// 低亮度设计：_Intensity ≈ 0.5–0.8，不触发泛光（MMO 光污染）。StretchedBillboard 时会沿速度拉成一缕。
uniform sampler2D _MainTex;           // TEXTURE2D(_MainTex)
uniform float _Intensity;
uniform vec3  _CoreColor;             // [HDR] 柔核颜色
uniform float _CoreBoost;
varying vec2  vUv;
varying vec2  vUv0;
varying vec2  vUv1;
varying float vBlend;
varying vec4  vColor;
void main() {
    vec4 t = mix(texture2D(_MainTex, vUv0), texture2D(_MainTex, vUv1), vBlend);
    vec2 q = vUv - 0.5;
    float r = length(q * vec2(1.0, 0.8)) * 2.0;          // 0 centre .. 1 edge
    float core = exp(-r * r * 7.0);
    float wisp = t.a * (1.0 - smoothstep(0.3, 1.0, r));
    float m = wisp * 0.8 + core * 0.45;
    float a = clamp(m * vColor.a, 0.0, 1.0);
    vec3 col = vColor.rgb * _Intensity * m + _CoreColor * core * _CoreBoost;
    gl_FragColor = vec4(col * vColor.a, a);               // premultiplied -> Blend One One
}
