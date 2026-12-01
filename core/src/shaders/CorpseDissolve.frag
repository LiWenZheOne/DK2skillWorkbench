// ===== VFX/CorpseDissolve : FRAGMENT  ->  URP Lit 外观 + clip()，ZWrite On，AlphaTest 队列 =====
// _Dissolve 0 = 完整尸体，1 = 完全消失。噪声 + 自下而上的偏置；消散边缘是一圈很淡的灵魂白（不是火焰边）。
// _DrainGlow：被吸取时身体表面极淡的灵魂微光（0–1）。预览里用简单兰伯特代替 URP 光照。
#include "VFXNoise"
uniform vec3  _BaseColor;
uniform vec3  _EdgeColor;             // [HDR] 消散边缘（灵魂白）
uniform float _Dissolve;
uniform float _EdgeWidth;
uniform float _EdgeIntensity;
uniform float _NoiseScale;
uniform float _HeightBias;            // >0：越高越先消散（灵魂向上被抽走）
uniform float _DrainGlow;
varying vec3 vWorldPos;
varying vec3 vNormalW;
void main() {
    float n = vfx_fbm(vWorldPos * _NoiseScale);
    n = mix(n, clamp(1.0 - vWorldPos.y / 0.7, 0.0, 1.0), _HeightBias);
    float cut = _Dissolve * (1.0 + _EdgeWidth) - _EdgeWidth * 0.5;
    if (n < cut) discard;                                   // URP: clip(n - cut)
    float edge = (1.0 - smoothstep(0.0, _EdgeWidth, n - cut)) * step(0.001, _Dissolve);
    float lam = 0.3 + 0.7 * max(dot(normalize(vNormalW), normalize(vec3(0.35, 0.85, 0.4))), 0.0);
    vec3 col = _BaseColor * lam + _EdgeColor * (edge * _EdgeIntensity + _DrainGlow * 0.06 * smoothstep(0.45, 0.75, n));
    gl_FragColor = vec4(col, 1.0);
}
