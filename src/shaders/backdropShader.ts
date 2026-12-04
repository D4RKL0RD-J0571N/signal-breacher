// Extracted GLSL ES 3.00 Backdrop Shaders (Obsidian Grid, Starfield, Core Glow, Vignette & Scanlines)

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

float starLayer(vec2 coord, float cellPx, float thresh, float phaseOffset) {
  vec2 gv = fract(coord / cellPx) - 0.5;
  vec2 id = floor(coord / cellPx);
  float rnd = hash21(id);
  if (rnd < thresh) return 0.0;
  vec2 offset = vec2(fract(rnd * 17.3) - 0.5, fract(rnd * 31.7) - 0.5) * 0.68;
  float d = length(gv - offset);
  float twinkle = 0.65 + 0.35 * sin(uTimeSec * (1.8 + fract(rnd * 9.1) * 2.4) + rnd * 6.283 + phaseOffset);
  return smoothstep(0.14, 0.01, d) * twinkle;
}

void main() {
  vec3 bg = mix(uBgBase, uBgContrast, uHighContrast);

  vec2 p = vArenaPos - uShakeOffset;
  vec2 halfArena = uArenaSize * 0.5;
  vec2 centerDelta = (p - halfArena) / halfArena;

  // Procedural deep-space starfield tinted from active ThemeDefinition
  if (uStarfieldDensity > 0.01) {
    float s1 = starLayer(p + vec2(uTimeSec * 4.0, 0.0), 64.0, 0.91, 0.0);
    float s2 = starLayer(p + vec2(0.0, uTimeSec * 2.5), 110.0, 0.87, 2.1);
    vec3 starCol = uStarColor * (s1 * 0.30 + s2 * 0.22);
    bg += starCol * uStarfieldDensity;
  }

  // Radial AEGIS-9 Core reactor glow
  float radial = exp(-dot(centerDelta, centerDelta) * 1.45);
  bg += uCoreGlowColor * radial * (0.045 + uHighContrast * 0.02) * uCoreGlow;

  // 40px vector grid lines
  vec2 gridDist = abs(fract(p / 40.0 - 0.5) - 0.5) * 40.0;
  float lineMask = 1.0 - smoothstep(0.0, 1.15, min(gridDist.x, gridDist.y));
  float gridAlpha = mix(0.06, 0.14, uHighContrast) * uGridOpacity;
  vec3 outCol = mix(bg, uGridColor, clamp(lineMask * gridAlpha, 0.0, 0.65));

  // Optional edge vignette & subtle CRT scanlines
  float vigDist = length(centerDelta);
  float vig = 1.0 - smoothstep(0.62, 1.45, vigDist) * uVignette;
  outCol *= vig;

  if (uScanlines > 0.01) {
    float scan = 1.0 - uScanlines * 0.18 * (0.5 + 0.5 * sin(vArenaPos.y * 3.14159));
    outCol *= scan;
  }

  fragColor = vec4(outCol, 1.0);
}
`;
