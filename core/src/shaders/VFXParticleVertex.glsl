// ===== shaderLibrary "VFXParticleVertex"  ->  Unity URP: shared vert() of all particle shaders =====
// IMPORTANT FOR PORTING: Unity's ParticleSystemRenderer expands billboards / stretched billboards /
// horizontal billboards on the CPU (renderer.renderMode). In HLSL the vertex stage is just:
//     OUT.positionCS = TransformWorldToHClip(IN.positionOS.xyz);   // particle verts are already world-space
// The corner-expansion math below only exists because the previewer draws instanced quads. Do NOT port it.
//
// Per-particle attributes  ->  Unity "Custom Vertex Streams" (ParticleSystemRenderer.SetActiveVertexStreams):
//   iColor  -> Color            (COLOR)
//   uv      -> UV               (TEXCOORD0.xy)
//   iFrame  -> UV2 + AnimBlend  (TEXCOORD0.zw + TEXCOORD1.x)   only when textureSheetAnimation.flipbookBlending
//   iAge    -> AgePercent       (TEXCOORD1.y)
//   iSeed   -> StableRandom.x   (TEXCOORD1.z)
attribute vec3 iPos;
attribute vec3 iVel;
attribute vec4 iColor;
attribute float iSize;
attribute float iRot;
attribute float iFrame;
attribute float iAge;
attribute float iSeed;

uniform float _RenderMode;     // 0 Billboard, 1 StretchedBillboard, 2 HorizontalBillboard  (renderer.renderMode)
uniform float _LengthScale;    // renderer.lengthScale
uniform float _VelocityScale;  // renderer.velocityScale
uniform vec2  _Tiles;          // textureSheetAnimation.tilesX / tilesY
uniform vec3  _Size3D;         // main.startSize3D multiplier (x = width, z = length on the ground). Unity: startSize3D

varying vec2  vUv;     // raw quad uv 0..1
varying vec2  vUv0;    // flipbook frame N
varying vec2  vUv1;    // flipbook frame N+1
varying float vBlend;  // AnimBlend
varying vec4  vColor;
varying float vAge;
varying float vSeed;
varying vec3  vWorldPos;
varying vec2  vSizeM;  // quad size in metres (ground areas use it for metre-accurate soft edges)

vec2 vfx_frameUV(float f, vec2 uv) {
    float n = _Tiles.x * _Tiles.y;
    f = min(f, n - 1.0);
    float col = mod(f, _Tiles.x);
    float row = floor(f / _Tiles.x);              // row 0 = top of the atlas (same as Unity)
    return (uv + vec2(col, _Tiles.y - 1.0 - row)) / _Tiles;
}

void main() {
    vec2 c = position.xy;                          // quad corner, -0.5..0.5
    float cs = cos(iRot);
    float sn = sin(iRot);
    vec2 rc = vec2(c.x * cs - c.y * sn, c.x * sn + c.y * cs);
    vec3 camR = vec3(viewMatrix[0][0], viewMatrix[1][0], viewMatrix[2][0]);
    vec3 camU = vec3(viewMatrix[0][1], viewMatrix[1][1], viewMatrix[2][1]);
    vec3 wp;
    if (_RenderMode < 0.5) {                        // Billboard
        wp = iPos + (camR * rc.x + camU * rc.y) * iSize;
    } else if (_RenderMode < 1.5) {                 // StretchedBillboard (tail trails behind velocity)
        float sp = length(iVel);
        vec3 ax = sp > 1e-4 ? iVel / sp : camU;
        vec3 toCam = normalize(cameraPosition - iPos);
        vec3 side = normalize(cross(ax, toCam) + vec3(1e-5));
        float len = iSize * _LengthScale + sp * _VelocityScale;
        wp = iPos + side * c.x * iSize + ax * (c.y - 0.5) * len;
    } else {                                        // HorizontalBillboard (lies on XZ plane)
        wp = iPos + vec3(rc.x * _Size3D.x, 0.0, -rc.y * _Size3D.z) * iSize;
    }
    vUv = uv;
    vSizeM = _RenderMode > 1.5 ? iSize * _Size3D.xz : vec2(iSize);
    float f = floor(iFrame);
    vBlend = fract(iFrame);
    vUv0 = vfx_frameUV(f, uv);
    vUv1 = vfx_frameUV(f + 1.0, uv);
    vColor = iColor;
    vAge = iAge;
    vSeed = iSeed;
    vWorldPos = wp;
    gl_Position = projectionMatrix * viewMatrix * vec4(wp, 1.0);
}
