// ===== VFX/ParticleFireNoise : FRAGMENT  ->  URP particle shader, Blend One One, ZWrite Off =====
// Texture-free alternative to the flipbook: fire puff made from fBm, eroded by particle age.
// Needs Custom Vertex Streams: AgePercent (vAge) and StableRandom.x (vSeed).
#include "VFXNoise"
uniform float _Intensity;
uniform float _NoiseScale;
uniform float _Erosion;
uniform vec3  _HotColor;
uniform float _HotBoost;
uniform float _TimeY;

varying vec2  vUv;
varying vec4  vColor;
varying float vAge;
varying float vSeed;

void main() {
    vec2 p = vUv * 2.0 - 1.0;
    float r = length(p);
    vec3 nq = vec3(p * _NoiseScale + vec2(vSeed * 17.0, -vAge * 2.2 - _TimeY * 0.3), vSeed * 5.0 + vAge);
    float n = vfx_fbm(nq);
    float n2 = vfx_fbm(nq * 2.3 + 4.1);
    float shape = 1.0 - smoothstep(0.25, 1.0, r + (n - 0.5) * 0.9);
    float d = shape * (0.55 + 0.6 * n2);
    float er = vAge * _Erosion;
    float m = smoothstep(er, er + 0.35, d);
    float a = clamp(m * vColor.a, 0.0, 1.0);
    vec3 col = vColor.rgb * m * _Intensity + _HotColor * pow(m, 4.0) * _HotBoost * vColor.a;
    gl_FragColor = vec4(col * a, a);  // Blend One One
}
