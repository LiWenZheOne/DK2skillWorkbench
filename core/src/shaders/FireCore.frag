// ===== VFX/FireCore : FRAGMENT stage  ->  URP: half4 frag(Varyings IN) : SV_Target =====
// Blend One One (Additive), ZWrite Off, Cull Back, Queue Transparent. Output is premultiplied by alpha.
#include "VFXNoise"
uniform float _TimeY;                 // Unity: _Time.y
uniform vec3  _MainColor;             // [HDR] _MainColor
uniform vec3  _CoreColor;             // [HDR] _CoreColor
uniform vec3  _EdgeColor;             // [HDR] _EdgeColor (dissolve edge / cool flame)
uniform float _Intensity;
uniform float _NoiseScale;
uniform float _NoiseSpeed;
uniform float _FresnelPower;
uniform float _FresnelIntensity;
uniform float _DissolveAmount;        // 0 = solid ball, 1 = fully dissolved
uniform float _DissolveEdgeWidth;
uniform vec4  _ParticleColor;         // Unity: IN.color  (particle Color vertex stream)

varying vec3 vObjPos;
varying vec3 vWorldNormal;
varying vec3 vViewDir;

void main() {
    // --- two layers of upward-scrolling noise (flame turbulence) ---
    vec3 q = vObjPos * _NoiseScale * 1.7;
    float n1 = vfx_fbm(q + vec3(0.0, -_TimeY * _NoiseSpeed * 1.3, 0.0));
    float n2 = vfx_fbm(q * 2.1 + vec3(n1 * 1.5, -_TimeY * _NoiseSpeed * 2.0, 0.0));
    float heat = clamp(n1 * 0.55 + n2 * 0.65, 0.0, 1.0);

    // --- fresnel ---
    float NdotV = clamp(dot(normalize(vWorldNormal), normalize(vViewDir)), 0.0, 1.0);
    float fres = pow(1.0 - NdotV, _FresnelPower);
    float core = NdotV * NdotV;

    // --- dissolve (eats the rim first -> ragged burning silhouette) ---
    float d = heat - _DissolveAmount - fres * 0.45;
    float alpha = smoothstep(0.0, _DissolveEdgeWidth, d);
    float edge = 1.0 - smoothstep(0.0, _DissolveEdgeWidth * 2.0, d);

    // --- colour ramp ---
    vec3 col = mix(_EdgeColor, _MainColor, heat);
    col = mix(col, _CoreColor, clamp(core * heat * 1.4, 0.0, 1.0));
    col += _EdgeColor * edge * 1.5;
    col += _MainColor * fres * _FresnelIntensity;
    col *= _Intensity * _ParticleColor.rgb;

    float a = alpha * _ParticleColor.a;
    gl_FragColor = vec4(col * a, a);     // URP: return half4(col * a, a);   with Blend One One
}
