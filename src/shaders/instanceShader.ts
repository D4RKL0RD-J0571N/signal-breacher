// Extracted GLSL ES 3.00 Instanced SDF Entity Shaders

export const INSTANCE_VS = `#version 300 es
precision highp float;

layout(location = 0) in vec2 aUnitPos;
layout(location = 1) in vec4 aPosRotScale; // x, y, rot, radius
layout(location = 2) in vec4 aColorKind;   // r, g, b, kind*10 + alpha

uniform vec2 uShakeOffset;
uniform vec2 uArenaSize;
uniform vec3 uCameraView; // camX, camY, zoom

out vec2 vLocalPx;
out float vRadius;
out vec3 vColor;
out float vKind;
out float vAlpha;
out float vZoom;

void main() {
  float radius = aPosRotScale.w;
  float kind = floor((aColorKind.w + 0.1) * 0.1);
  float instAlpha = clamp(aColorKind.w - kind * 10.0, 0.0, 1.0);

  float zoom = max(0.45, uCameraView.z);
  float padMult = (kind > 2.5 && kind < 3.5) ? 1.55 : 1.28;
  float extent = radius * padMult + 3.0 / zoom;
  vec2 worldCenter = aPosRotScale.xy;
  vec2 worldPos = worldCenter + aUnitPos * extent;

  float c = cos(-aPosRotScale.z);
  float s = sin(-aPosRotScale.z);
  vec2 scaledLocal = aUnitPos * extent;
  vLocalPx = vec2(scaledLocal.x * c - scaledLocal.y * s, scaledLocal.x * s + scaledLocal.y * c);

  vRadius = radius;
  vColor = aColorKind.rgb;
  vKind = kind;
  vAlpha = instAlpha;
  vZoom = zoom;

  vec2 screenPos = (worldPos - uCameraView.xy) * zoom + uArenaSize * 0.5 + uShakeOffset;
  vec2 ndc = vec2(
    (screenPos.x / uArenaSize.x) * 2.0 - 1.0,
    1.0 - (screenPos.y / uArenaSize.y) * 2.0
  );
  gl_Position = vec4(ndc, 0.0, 1.0);
}
`;

export const INSTANCE_FS = `#version 300 es
precision highp float;

in vec2 vLocalPx;
in float vRadius;
in vec3 vColor;
in float vKind;
in float vAlpha;
in float vZoom;

uniform float uGlowBoost;

out vec4 fragColor;

float sdBox(vec2 p, vec2 b) {
  vec2 d = abs(p) - b;
  return length(max(d, 0.0)) + min(max(d.x, d.y), 0.0);
}

float sdPolygon(vec2 p, float r, float n) {
  float an = 3.14159265 / n;
  float a = atan(p.y, p.x);
  float sector = mod(a + an, 2.0 * an) - an;
  return cos(sector) * length(p) - r * cos(an);
}

float sdDiamond(vec2 p, float r) {
  vec2 q = abs(p);
  return (q.x + q.y - r) * 0.70710678;
}

void main() {
  float r = max(1.0, vRadius);
  float d = 0.0;
  vec3 fillCol = vColor * 0.34;
  vec3 rimCol = vColor;

  if (vKind < 0.5) {
    // 0: Swarm Raider Square (uses node palette from engine, warm crimson by default)
    d = sdBox(vLocalPx, vec2(r * 0.86));
    fillCol = vColor * 0.38;
    rimCol = mix(vColor, vec3(1.0, 0.86, 0.86), 0.35);
  } else if (vKind < 1.5) {
    // 1: Armored Bastion Hex (heavy rust-orange / crimson plating)
    d = sdPolygon(vLocalPx, r * 0.96, 6.0);
    fillCol = vColor * 0.36;
    rimCol = mix(vColor, vec3(1.0, 0.88, 0.78), 0.32);
  } else if (vKind < 2.5) {
    // 2: Gold Cache Triangle (#F59E0B, #FDE68A rim)
    d = sdPolygon(vLocalPx, r * 1.04, 3.0);
    fillCol = vec3(0.45, 0.25, 0.04);
    rimCol = vec3(0.992, 0.902, 0.541);
  } else if (vKind < 3.5) {
    // 3: Corruptor Diamond (#F43F5E, #FDA4AF rim) + outer warning halo
    d = sdDiamond(vLocalPx, r * 0.96);
    fillCol = vec3(0.44, 0.07, 0.16);
    rimCol = vec3(0.992, 0.643, 0.686);
  } else if (vKind < 4.5) {
    // 4: Data Shard Diamond
    d = sdDiamond(vLocalPx, r * 0.95);
    fillCol = vColor * 0.82;
    rimCol = mix(vColor, vec3(1.0, 0.98, 0.82), 0.55);
  } else if (vKind < 5.5) {
    // 5: Breach Core / Sector Boss Octagon
    d = sdPolygon(vLocalPx, r * 0.98, 8.0);
    fillCol = vColor * 0.34;
    rimCol = mix(vColor, vec3(0.88, 0.97, 1.0), 0.5);
  } else if (vKind < 6.5) {
    // 6: Vector Dart / Armed Mine
    d = sdBox(vLocalPx, vec2(r * 0.95, r * 0.42));
    fillCol = vColor * 0.65;
    rimCol = mix(vColor, vec3(1.0), 0.55);
  } else {
    // 7: Enemy Void Plasma Bolt
    d = sdDiamond(vLocalPx, r * 0.95);
    fillCol = vec3(0.75, 0.14, 0.42);
    rimCol = vec3(1.0, 0.8, 0.95);
  }

  float isFlash = step(2.85, vColor.r + vColor.g + vColor.b);
  fillCol = mix(fillCol, vec3(0.92, 0.97, 1.0), isFlash);
  rimCol = mix(rimCol, vec3(1.0), isFlash);

  float aa = 1.25 / max(0.45, vZoom);
  float bodyAlpha = 1.0 - smoothstep(-aa, aa, d);
  float rimMask = smoothstep(-2.4 / max(0.45, vZoom), -0.6 / max(0.45, vZoom), d) * (1.0 - smoothstep(0.0, aa, d));
  float innerCore = 1.0 - smoothstep(-r * 0.48, -r * 0.15, d);

  vec3 col = mix(fillCol, rimCol * uGlowBoost, rimMask);
  col = mix(col, mix(rimCol, vec3(1.0), 0.45), innerCore * 0.32 * uGlowBoost);

  float alpha = bodyAlpha;

  if (vKind > 2.5 && vKind < 3.5) {
    float haloDist = abs(length(vLocalPx) - r * 1.32) - 1.1;
    float haloAlpha = (1.0 - smoothstep(0.0, 1.4, haloDist)) * 0.72;
    vec3 haloCol = vec3(0.984, 0.443, 0.522);
    col = mix(col, haloCol, haloAlpha * (1.0 - bodyAlpha));
    alpha = max(alpha, haloAlpha);
  }

  float finalAlpha = alpha * vAlpha;
  if (finalAlpha <= 0.002) discard;
  fragColor = vec4(col * finalAlpha, finalAlpha);
}
`;
