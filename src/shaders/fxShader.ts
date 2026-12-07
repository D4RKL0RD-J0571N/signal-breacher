// Extracted GLSL ES 3.00 Foreground FX Shaders (Shockwaves, Lightning Arcs, Reticle & GPU Particles)

export const FX_VS = `#version 300 es
precision highp float;

layout(location = 0) in vec2 aUnitPos;
layout(location = 1) in vec4 aGeom;
layout(location = 2) in vec4 aColorAlpha;
layout(location = 3) in float aFxKind;

uniform vec2 uShakeOffset;
uniform vec2 uArenaSize;
uniform vec3 uCameraView; // camX, camY, zoom

out vec2 vLocalPx;
out vec4 vGeom;
out vec4 vColorAlpha;
out float vFxKind;
out float vZoom;

void main() {
  vGeom = aGeom;
  vColorAlpha = aColorAlpha;
  vFxKind = aFxKind;
  float zoom = max(0.45, uCameraView.z);
  vZoom = zoom;

  vec2 worldCenter = aGeom.xy;
  vec2 worldOffset = vec2(0.0);

  if (aFxKind < 0.5) {
    // 0: Shockwave Ring (x, y, radius, thickness)
    float ext = aGeom.z + aGeom.w * 2.0 + 10.0 / zoom;
    worldOffset = aUnitPos * ext;
    vLocalPx = worldOffset;
  } else if (aFxKind < 1.5) {
    // 1: Lightning Capsule Segment (midX, midY, angle, halfLen)
    float halfLen = aGeom.w;
    float halfThick = 10.0 / zoom;
    vec2 local = vec2(aUnitPos.x * (halfLen + halfThick), aUnitPos.y * halfThick);
    float c = cos(aGeom.z);
    float s = sin(aGeom.z);
    worldOffset = vec2(local.x * c - local.y * s, local.x * s + local.y * c);
    vLocalPx = local;
  } else if (aFxKind < 2.5) {
    // 2: Dual Cursor Reticle (cursorX, cursorY, vacuumRadius, scannerRadius)
    float ext = max(aGeom.z, aGeom.w) + 10.0 / zoom;
    worldOffset = aUnitPos * ext;
    vLocalPx = worldOffset;
  } else {
    // 3: Instanced Glowing Spark Particle (x, y, radius, unused)
    float ext = aGeom.z * 2.4 + 2.0 / zoom;
    worldOffset = aUnitPos * ext;
    vLocalPx = worldOffset;
  }

  vec2 worldPos = worldCenter + worldOffset;
  vec2 screenPos = (worldPos - uCameraView.xy) * zoom + uArenaSize * 0.5 + uShakeOffset;
  vec2 ndc = vec2(
    (screenPos.x / uArenaSize.x) * 2.0 - 1.0,
    1.0 - (screenPos.y / uArenaSize.y) * 2.0
  );
  gl_Position = vec4(ndc, 0.0, 1.0);
}
`;

export const FX_FS = `#version 300 es
precision highp float;

in vec2 vLocalPx;
in vec4 vGeom;
in vec4 vColorAlpha;
in float vFxKind;
in float vZoom;

uniform float uTimeSec;
uniform float uGlowBoost;
uniform vec3 uReticlePrimary;
uniform vec3 uReticleSecondary;

out vec4 fragColor;

void main() {
  if (vFxKind < 0.5) {
    // Shockwave ring
    float dist = abs(length(vLocalPx) - vGeom.z);
    float halfW = max(1.0, vGeom.w * 0.5);
    float core = 1.0 - smoothstep(0.0, halfW + 1.2, dist);
    float glow = exp(-dist / (halfW * 2.4 + 2.0)) * 0.55;
    float a = clamp(core + glow, 0.0, 1.0) * vColorAlpha.a;
    vec3 col = mix(vColorAlpha.rgb, vec3(0.878, 0.949, 0.996), core * 0.6) * uGlowBoost;
    if (a <= 0.002) discard;
    fragColor = vec4(col * a, a);
    return;
  }

  if (vFxKind < 1.5) {
    // Lightning capsule segment
    float halfLen = vGeom.w;
    vec2 q = vLocalPx;
    q.x -= clamp(q.x, -halfLen, halfLen);
    float d = length(q);
    float core = 1.0 - smoothstep(0.6, 2.0, d);
    float glow = exp(-d * 0.42) * 0.65;
    float a = clamp(core + glow, 0.0, 1.0) * vColorAlpha.a;
    vec3 col = mix(vColorAlpha.rgb, vec3(1.0), core * 0.78) * uGlowBoost;
    if (a <= 0.002) discard;
    fragColor = vec4(col * a, a);
    return;
  }

  if (vFxKind > 2.5) {
    // Glowing GPU spark particle
    float r = max(0.8, vGeom.z);
    float d = length(vLocalPx);
    float core = 1.0 - smoothstep(0.0, r, d);
    float halo = exp(-d / (r * 0.85)) * 0.55;
    float a = clamp(core + halo, 0.0, 1.0) * vColorAlpha.a;
    vec3 col = mix(vColorAlpha.rgb, vec3(1.0), core * 0.55) * uGlowBoost;
    if (a <= 0.002) discard;
    fragColor = vec4(col * a, a);
    return;
  }

  // Dual Cursor Reticle (zoom-invariant screen crispness)
  float invZ = 1.0 / max(0.45, vZoom);
  float rVac = vGeom.z;
  float rScan = vGeom.w;
  float dist = length(vLocalPx);
  float angle = atan(vLocalPx.y, vLocalPx.x);

  float dash = step(0.0, sin(angle * 22.0 + uTimeSec * 1.6));
  float vacRing = (1.0 - smoothstep(0.4 * invZ, 1.7 * invZ, abs(dist - rVac))) * dash * 0.48;

  float scanFill = (1.0 - smoothstep(rScan - 1.5 * invZ, rScan, dist)) * 0.065;
  float scanRim = (1.0 - smoothstep(0.5 * invZ, 1.8 * invZ, abs(dist - rScan))) * 0.90;

  float centerDot = (1.0 - smoothstep(2.4 * invZ, 3.8 * invZ, dist)) * 0.95;

  vec3 vacRingCol = uReticleSecondary;
  vec3 scanCol = uReticlePrimary;
  vec3 coreCol = mix(uReticleSecondary, vec3(1.0), 0.45);

  vec3 accumRgb =
    vacRingCol * vacRing * 0.75 +
    scanCol * (scanFill + scanRim) +
    coreCol * centerDot;
  float totalA = clamp(vacRing + scanFill + scanRim + centerDot, 0.0, 1.0) * vColorAlpha.a;
  if (totalA <= 0.002) discard;
  fragColor = vec4(accumRgb * vColorAlpha.a, totalA);
}
`;
