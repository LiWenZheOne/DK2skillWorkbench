// ===== shaderLibrary "VFXNoise"  ->  Unity: VFXNoise.hlsl  (#include "VFXNoise.hlsl") =====
// GLSL -> HLSL: vec2/3/4 -> float2/3/4, fract -> frac, mix -> lerp, mod -> fmod (only used on positive values here).
// Value noise + fBm. Cheap enough for mobile-ish budgets; swap for a noise texture lookup if needed.
float vfx_hash31(vec3 p) {
    p = fract(p * 0.3183099 + vec3(0.11, 0.17, 0.13));
    p *= 17.0;
    return fract(p.x * p.y * p.z * (p.x + p.y + p.z));
}
float vfx_noise3(vec3 x) {
    vec3 i = floor(x);
    vec3 f = fract(x);
    f = f * f * (3.0 - 2.0 * f);
    float a = vfx_hash31(i + vec3(0.0, 0.0, 0.0));
    float b = vfx_hash31(i + vec3(1.0, 0.0, 0.0));
    float c = vfx_hash31(i + vec3(0.0, 1.0, 0.0));
    float d = vfx_hash31(i + vec3(1.0, 1.0, 0.0));
    float e = vfx_hash31(i + vec3(0.0, 0.0, 1.0));
    float g = vfx_hash31(i + vec3(1.0, 0.0, 1.0));
    float h = vfx_hash31(i + vec3(0.0, 1.0, 1.0));
    float k = vfx_hash31(i + vec3(1.0, 1.0, 1.0));
    return mix(mix(mix(a, b, f.x), mix(c, d, f.x), f.y),
               mix(mix(e, g, f.x), mix(h, k, f.x), f.y), f.z);
}
// 4-octave fBm, returns ~0..1
float vfx_fbm(vec3 p) {
    float v = 0.0;
    float amp = 0.5;
    for (int i = 0; i < 4; i++) {          // HLSL: [unroll] for (int i = 0; i < 4; i++)
        v += amp * vfx_noise3(p);
        p = p * 2.03 + vec3(1.7, 9.2, 3.1);
        amp *= 0.5;
    }
    return v / 0.9375;
}
