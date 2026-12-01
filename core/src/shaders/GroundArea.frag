// ===== VFX/GroundArea : FRAGMENT  ->  URP: Decal Projector / ground quad shader, Blend One OneMinusSrcAlpha (premultiplied) =====
// Generic logic-range ground area. Shape and edge are in METRES, so the same material scales with any logic range.
//   _Shape 0 = circle (radius = half the quad), 1 = rect (W x L = startSize3D.x x startSize3D.z), 2 = ring only.
//   Narrow soft edge (_EdgeWidth m) + low fill; noise only breaks up the fill, never the boundary position.
// Unity: vSizeM -> pass quad size via Custom Vertex Stream "Size3D" (or material _AreaSize for a decal projector).
#include "VFXNoise"
uniform vec3  _MainColor;
uniform vec3  _EdgeColor;
uniform float _Shape;
uniform float _EdgeWidth;       // metres
uniform float _EdgeSoftness;    // 0..1 of _EdgeWidth used as outer feather
uniform float _FillAlpha;
uniform float _EdgeAlpha;
uniform float _Intensity;
uniform float _NoiseScale;      // cycles per metre
uniform float _NoiseAmount;
uniform float _FlowSpeed;
uniform float _TimeY;

varying vec2  vUv;
varying vec4  vColor;
varying float vSeed;
varying vec3  vWorldPos;
varying vec2  vSizeM;

void main() {
    vec2 p = (vUv - 0.5) * vSizeM;                 // metres from centre
    float dist;                                    // signed distance to the boundary, metres (<0 inside)
    if (_Shape < 0.5 || _Shape > 1.5) {
        dist = length(p) - 0.5 * min(vSizeM.x, vSizeM.y);
    } else {
        vec2 d = abs(p) - 0.5 * vSizeM;
        dist = length(max(d, 0.0)) + min(max(d.x, d.y), 0.0);
    }
    float feather = max(0.01, _EdgeWidth * _EdgeSoftness);
    float outer = 1.0 - smoothstep(-feather, 0.0, dist);             // soft but narrow outside edge, ends exactly at the logic boundary
    float band = outer * (1.0 - smoothstep(0.0, _EdgeWidth, -dist)); // edge band, fades inward
    float n = vfx_fbm(vec3(vWorldPos.xz * _NoiseScale, _TimeY * _FlowSpeed + vSeed * 7.0));
    float fill = (_Shape > 1.5) ? 0.0 : outer * mix(1.0, 0.4 + 1.2 * n, _NoiseAmount);
    float a = clamp(fill * _FillAlpha + band * _EdgeAlpha, 0.0, 1.0) * vColor.a;
    vec3 col = (_MainColor * fill * _FillAlpha + _EdgeColor * band * _EdgeAlpha) * _Intensity * vColor.rgb * vColor.a;
    gl_FragColor = vec4(col, a);                   // premultiplied -> Blend One OneMinusSrcAlpha
}
