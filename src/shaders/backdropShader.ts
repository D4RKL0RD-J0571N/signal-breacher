// Extracted GLSL ES 3.00 Deep Void Space Backdrop Shaders (3-Layer Parallax Starfield, Orbital Range Rings & Core Bloom)

export const BACKDROP_VS = `#version 300 es
precision highp float;
uniform vec2 uArenaSize;
out vec2 vArenaPos;
void main() {
  vec2 pos[3] = vec2[3](
    vec2(-1.0, -1.0),
    vec2( 3.0, -1.0),
    vec2(-1.0,  3.0)
  );
  vec2 p = pos[gl_VertexID];
  vec2 uv = p * 0.5 + 0.5;
  vArenaPos = vec2(uv.x * uArenaSize.x, (1.0 - uv.y) * uArenaSize.y);
  gl_Position = vec4(p, 0.0, 1.0);
}
`;

export const BACKDROP_FS = `#version 300 es
precision highp float;
in vec2 vArenaPos;
uniform float uHighContrast;
uniform vec2 uShakeOffset;
uniform vec2 uArenaSize;
uniform vec3 uCameraView; // camX, camY, zoom
uniform vec2 uCorePos;    // CORE_X, CORE_Y in world space
uniform float uTimeSec;
uniform float uGridOpacity;
uniform float uCoreGlow;
uniform float uStarfieldDensity;
uniform float uVignette;
uniform float uScanlines;
uniform vec3 uBgBase;
uniform vec3 uBgContrast;
uniform vec3 uGridColor;
uniform vec3 uCoreGlowColor;
uniform vec3 uStarColor;
out vec4 fragColor;

float hash21(vec2 p) {
  p = fract(p * vec2(123.34, 456.21));
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}

float starLayer(vec2 coord, float cellPx, float thresh, float phaseOffset, float starRadiusPx, float zoom) {
  vec2 gv = fract(coord / cellPx) - 0.5;
  vec2 id = floor(coord / cellPx);
  float rnd = hash21(id);
  if (rnd < thresh) return 0.0;
  vec2 offset = vec2(fract(rnd * 17.3) - 0.5, fract(rnd * 31.7) - 0.5) * 0.72;
  float dPx = length(gv - offset) * cellPx * zoom;
  float twinkle = 0.65 + 0.35 * sin(uTimeSec * (1.4 + fract(rnd * 9.1) * 2.6) + rnd * 6.283 + phaseOffset);
  float core = smoothstep(starRadiusPx, 0.15, dPx);
  float halo = smoothstep(starRadiusPx * 2.8, 0.2, dPx) * 0.24;
  return (core + halo) * twinkle;
}

float orbitalRingMask(float dist, float radius, float thickness) {
  return 1.0 - smoothstep(0.0, thickness, abs(dist - radius));
}

void main() {
  float zoom = max(0.45, uCameraView.z);
  vec2 screenUnshaken = vArenaPos - uShakeOffset;
  vec2 worldPos = (screenUnshaken - uArenaSize * 0.5) / zoom + uCameraView.xy;

  vec3 bg = mix(uBgBase, uBgContrast, uHighContrast);

  // Subtle deep void nebula cosmic tint gradient (pure space atmosphere, zero floor plate)
  vec2 voidDelta = (worldPos - uCorePos) / vec2(1600.0, 900.0);
  float deepNeb = exp(-dot(voidDelta - vec2(-0.35, -0.25), voidDelta - vec2(-0.35, -0.25)) * 2.4)
                + exp(-dot(voidDelta - vec2(0.42, 0.30), voidDelta - vec2(0.42, 0.30)) * 2.6);
  bg += mix(uGridColor, uStarColor, 0.45) * deepNeb * 0.045;

  // 3-Layer crisp pinpoint parallax starfield across Deep Void Space
  if (uStarfieldDensity > 0.01) {
    vec2 farCoord = (worldPos - uCorePos) * 0.28 + uCorePos + vec2(uTimeSec * 1.4, 0.0);
    vec2 midCoord = (worldPos - uCorePos) * 0.58 + uCorePos + vec2(0.0, uTimeSec * 2.1);
    vec2 nearCoord = worldPos + vec2(uTimeSec * 3.2, -uTimeSec * 1.0);
    float sFar = starLayer(farCoord, 52.0, 0.84, 0.5, 1.05, zoom);
    float sMid = starLayer(midCoord, 88.0, 0.86, 2.1, 1.55, zoom);
    float sNear = starLayer(nearCoord, 148.0, 0.90, 4.3, 2.15, zoom);
    vec3 starCol = uStarColor * (sFar * 0.36 + sMid * 0.52 + sNear * 0.75);
    bg += starCol * max(0.65, uStarfieldDensity);
  }

  // AEGIS-9 Deep Void Core Reactor Bloom
  float distCore = length(worldPos - uCorePos);
  float coreRadial = exp(-(distCore * distCore) / (340.0 * 340.0));
  bg += uCoreGlowColor * coreRadial * (0.095 + uHighContrast * 0.03) * uCoreGlow;

  // Concentric tactical orbital range rings around AEGIS-9 (320 / 680 / 1120 / 1500 world px)
  float pxW = 1.45 / zoom;
  float rings =
    orbitalRingMask(distCore, 320.0, pxW) * 0.55 +
    orbitalRingMask(distCore, 680.0, pxW) * 0.45 +
    orbitalRingMask(distCore, 1120.0, pxW) * 0.40 +
    orbitalRingMask(distCore, 1500.0, pxW * 1.4) * 0.65;

  // Optional subtle tactical coordinate grid (faint unless High Contrast Grid is enabled)
  vec2 gridDist = abs(fract(worldPos / 160.0 - 0.5) - 0.5) * 160.0;
  float gridLine = 1.0 - smoothstep(0.0, 1.2 / zoom, min(gridDist.x, gridDist.y));
  float gridStrength = mix(0.028, 0.11, uHighContrast) * uGridOpacity;
  float ringStrength = mix(0.11, 0.24, uHighContrast) * max(0.45, uGridOpacity);

  vec3 outCol = mix(bg, uGridColor, clamp(gridLine * gridStrength + rings * ringStrength, 0.0, 0.6));

  // Soft viewport edge vignette & optional scanlines
  vec2 viewCenterDelta = (screenUnshaken - uArenaSize * 0.5) / (uArenaSize * 0.5);
  float vig = 1.0 - smoothstep(0.68, 1.48, length(viewCenterDelta)) * uVignette;
  outCol *= vig;

  if (uScanlines > 0.01) {
    float scan = 1.0 - uScanlines * 0.14 * (0.5 + 0.5 * sin(vArenaPos.y * 3.14159));
    outCol *= scan;
  }

  fragColor = vec4(outCol, 1.0);
}
`;
