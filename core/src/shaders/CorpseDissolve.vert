// ===== VFX/CorpseDissolve : VERTEX  ->  URP: Varyings vert(Attributes IN) =====
// 用在怪物尸体本身的渲染器上（Unity：SkinnedMeshRenderer 换成此材质或 MaterialPropertyBlock 驱动 _Dissolve）。
// positionWS = TransformObjectToWorld(IN.positionOS); normalWS = TransformObjectToWorldNormal(IN.normalOS)
varying vec3 vWorldPos;
varying vec3 vNormalW;
void main() {
    vec4 wp = modelMatrix * vec4(position, 1.0);
    vWorldPos = wp.xyz;
    vNormalW = normalize(mat3(modelMatrix) * normal);
    gl_Position = projectionMatrix * viewMatrix * wp;
}
