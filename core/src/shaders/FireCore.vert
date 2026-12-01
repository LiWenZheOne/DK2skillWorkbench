// ===== VFX/FireCore : VERTEX stage  ->  URP: Varyings vert(Attributes IN) =====
// Used with renderer.renderMode = Mesh (Sphere). In Unity, mesh particles arrive in world space:
//   objPos = (IN.positionOS - center) / size   using Custom Vertex Streams "Center" (TEXCOORD) + "Size".
// Here `position` is already object space (mesh rendered with a modelMatrix).
// uniforms -> Properties{} + CBUFFER_START(UnityPerMaterial) ... CBUFFER_END
#include "VFXNoise"
uniform float _TimeY;                 // Unity: _Time.y (built-in, do not declare)
uniform float _NoiseScale;
uniform float _NoiseSpeed;
uniform float _DisplacementStrength;

varying vec3 vObjPos;
varying vec3 vWorldNormal;
varying vec3 vViewDir;

void main() {
    // --- vertex displacement along normal (boiling surface) ---
    vec3 p = position;
    float n = vfx_fbm(p * _NoiseScale + vec3(0.0, -_TimeY * _NoiseSpeed, 0.0));
    p += normal * (n - 0.5) * 2.0 * _DisplacementStrength;

    // URP: float3 wp = TransformObjectToWorld(p); OUT.positionCS = TransformWorldToHClip(wp);
    vec4 wp = modelMatrix * vec4(p, 1.0);
    vObjPos = position;
    vWorldNormal = normalize(mat3(modelMatrix) * normal);      // URP: TransformObjectToWorldNormal
    vViewDir = normalize(cameraPosition - wp.xyz);              // URP: GetWorldSpaceNormalizeViewDir(wp)
    gl_Position = projectionMatrix * viewMatrix * wp;
}
