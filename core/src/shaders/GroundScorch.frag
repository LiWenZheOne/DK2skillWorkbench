// ===== VFX/GroundScorch : FRAGMENT  ->  URP particle shader (HorizontalBillboard), Blend SrcAlpha OneMinusSrcAlpha =====
// Burnt ground decal with glowing cracks that cool down over particle age. (Could also be a URP Decal Projector.)
#include "VFXNoise"
uniform vec3  _CharColor;
uniform vec3  _EmberColor;            // [HDR]
uniform float _EmberIntensity;
uniform float _NoiseScale;
uniform float _CrackSharpness;

varying vec2  vUv;
varying vec4  vColor;
varying float vAge;
varying float vSeed;

void main() {
    vec2 p = vUv * 2.0 - 1.0;
    float r = length(p);
    float n = vfx_fbm(vec3(p * _NoiseScale, vSeed * 10.0 + 1.7));
    float mask = 1.0 - smoothstep(0.35, 1.0, r + (n - 0.5) * 0.7);
    float ridge = 1.0 - abs(vfx_fbm(vec3(p * _NoiseScale * 1.8, vSeed * 10.0 + 3.1)) * 2.0 - 1.0);
    float cool = (1.0 - vAge) * (1.0 - vAge);
    float ember = pow(ridge, _CrackSharpness) * mask * cool * (1.0 - r * 0.8);
    vec3 col = _CharColor + _EmberColor * _EmberIntensity * ember;
    float a = clamp(max(mask * 0.92, ember) * vColor.a, 0.0, 1.0);
    gl_FragColor = vec4(col, a);
}
