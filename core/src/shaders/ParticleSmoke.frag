// ===== VFX/ParticleSmoke : FRAGMENT  ->  URP particle shader, Blend SrcAlpha OneMinusSrcAlpha, ZWrite Off =====
// _MainTex: R = fake self-shadow lighting, A = density. Bottom-lit by the fire while young (_GlowColor).
uniform sampler2D _MainTex;
uniform vec3  _ShadowColor;
uniform vec3  _GlowColor;             // [HDR]
uniform float _GlowIntensity;
uniform float _GlowFalloff;
uniform float _Opacity;

varying vec2  vUv0;
varying vec2  vUv1;
varying float vBlend;
varying vec4  vColor;
varying float vAge;

void main() {
    vec4 t = mix(texture2D(_MainTex, vUv0), texture2D(_MainTex, vUv1), vBlend);
    float a = clamp(t.a * vColor.a * _Opacity, 0.0, 1.0);
    vec3 col = mix(_ShadowColor, vColor.rgb, t.r);
    col += _GlowColor * _GlowIntensity * pow(1.0 - vAge, _GlowFalloff) * (1.0 - t.r * 0.5);
    gl_FragColor = vec4(col, a);      // straight alpha -> Blend SrcAlpha OneMinusSrcAlpha
}
