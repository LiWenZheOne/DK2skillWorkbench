// ===== VFX/TrailAdditive : FRAGMENT  ->  Blend One One, ZWrite Off (assign as renderer.trailMaterial) =====
uniform float _Intensity;
uniform float _Softness;
varying vec4 vColor;
varying vec2 vUv;
void main() {
    float across = 1.0 - abs(vUv.y * 2.0 - 1.0);
    float a = pow(across, _Softness) * vColor.a;
    gl_FragColor = vec4(vColor.rgb * _Intensity * a, a);
}
