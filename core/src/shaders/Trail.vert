// ===== VFX/TrailAdditive : VERTEX  ->  URP: Unity's trail module builds the ribbon on the CPU =====
// Port as: OUT.positionCS = TransformWorldToHClip(IN.positionOS.xyz); OUT.color = IN.color; OUT.uv = IN.uv;
attribute vec4 tColor;
varying vec4 vColor;
varying vec2 vUv;
void main() {
    vColor = tColor;
    vUv = uv;                          // x: along trail (0 head .. 1 tail), y: across
    gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.0);
}
