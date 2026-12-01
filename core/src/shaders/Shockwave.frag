// ===== VFX/Shockwave : FRAGMENT  ->  URP particle shader (HorizontalBillboard), Blend One One =====
// Needs Custom Vertex Stream AgePercent (vAge). Ring radius comes from sizeOverLifetime.
#include "VFXNoise"
uniform vec3  _MainColor;             // [HDR]
uniform float _Intensity;
uniform float _RingWidth;
uniform float _NoiseScale;
uniform float _DistortStrength;
uniform float _TimeY;

varying vec2  vUv;
varying vec4  vColor;
varying float vAge;

void main() {
    vec2 p = vUv * 2.0 - 1.0;
    float r = length(p);
    float ang = atan(p.y, p.x);       // HLSL: atan2(p.y, p.x)
    float n = vfx_noise3(vec3(cos(ang) * _NoiseScale, sin(ang) * _NoiseScale, _TimeY * 2.0 + vAge * 3.0));
    float rr = r + (n - 0.5) * _DistortStrength;
    float w = _RingWidth * (1.0 - vAge * 0.7);
    float ring = smoothstep(0.92 - w, 0.92, rr) * (1.0 - smoothstep(0.92, 0.985, rr));
    float inner = (1.0 - smoothstep(0.0, 0.92, rr)) * 0.18 * (1.0 - vAge);
    vec3 col = _MainColor * vColor.rgb * _Intensity * (ring * (0.6 + 0.8 * n) + inner);
    float a = vColor.a;
    gl_FragColor = vec4(col * a, a);  // Blend One One
}
