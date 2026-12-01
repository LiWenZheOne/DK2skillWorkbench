// ===== VFX/ParticleAdditive : FRAGMENT  ->  URP particle shader, Blend One One, ZWrite Off =====
// _MainTex: R = intensity, A = mask (procedural flipbook atlas). Flipbook blending = lerp of 2 frames.
uniform sampler2D _MainTex;           // TEXTURE2D(_MainTex); SAMPLER(sampler_MainTex);
uniform float _Intensity;
uniform vec3  _HotColor;              // [HDR] colour of the hottest texels
uniform float _HotBoost;

varying vec2  vUv0;
varying vec2  vUv1;
varying float vBlend;
varying vec4  vColor;

void main() {
    // URP: half4 t = lerp(SAMPLE_TEXTURE2D(_MainTex, sampler_MainTex, uv0), SAMPLE_TEXTURE2D(..., uv1), animBlend);
    vec4 t = mix(texture2D(_MainTex, vUv0), texture2D(_MainTex, vUv1), vBlend);
    float m = t.r;
    float a = clamp(t.a * vColor.a, 0.0, 1.0);
    vec3 col = vColor.rgb * m * _Intensity + _HotColor * pow(m, 4.0) * _HotBoost * vColor.a;
    gl_FragColor = vec4(col * a, a);  // premultiplied -> Blend One One
}
