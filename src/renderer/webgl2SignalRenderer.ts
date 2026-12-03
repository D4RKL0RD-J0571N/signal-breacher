import { kindNumToAssetSlot } from '../assets/assetPackRegistry';
import type { SpriteAtlasLoader } from '../assets/spriteAtlasLoader';
import {
  ARENA_HEIGHT,
  ARENA_WIDTH,
  type EngineRenderFrame,
  type RenderVisualOptions,
} from './rendererTypes';

const MAX_INSTANCES = 240 + 2400;
const INSTANCE_STRIDE_FLOATS = 8;
const MAX_FX = 256;
const FX_STRIDE_FLOATS = 9;

const BACKDROP_VS = `#version 300 es
precision highp float;
out vec2 vArenaPos;
void main() {
  vec2 pos[3] = vec2[3](
    vec2(-1.0, -1.0),
    vec2( 3.0, -1.0),
    vec2(-1.0,  3.0)
  );
  vec2 p = pos[gl_VertexID];
  vec2 uv = p * 0.5 + 0.5;
  vArenaPos = vec2(uv.x * 960.0, (1.0 - uv.y) * 540.0);
  gl_Position = vec4(p, 0.0, 1.0);
}
`;

const BACKDROP_FS = `#version 300 es
precision highp float;
in vec2 vArenaPos;
uniform float uHighContrast;
uniform vec2 uShakeOffset;
out vec4 fragColor;

void main() {
  vec3 bg = mix(vec3(0.0431, 0.0549, 0.0784), vec3(0.0275, 0.0353, 0.0549), uHighContrast);

  vec2 p = vArenaPos - uShakeOffset;
  vec2 centerDelta = (p - vec2(480.0, 270.0)) / vec2(480.0, 270.0);
  float radial = exp(-dot(centerDelta, centerDelta) * 1.45);
  bg += vec3(0.133, 0.827, 0.933) * radial * (0.045 + uHighContrast * 0.02);

  // 40px vector grid lines
  vec2 gridDist = abs(fract(p / 40.0 - 0.5) - 0.5) * 40.0;
  float lineMask = 1.0 - smoothstep(0.0, 1.15, min(gridDist.x, gridDist.y));
  float gridAlpha = mix(0.06, 0.14, uHighContrast);
  vec3 gridCol = vec3(0.580, 0.639, 0.722);
  vec3 outCol = mix(bg, gridCol, lineMask * gridAlpha);

  fragColor = vec4(outCol, 1.0);
}
`;

const INSTANCE_VS = `#version 300 es
precision highp float;

layout(location = 0) in vec2 aUnitPos;
layout(location = 1) in vec4 aPosRotScale; // x, y, rot, radius
layout(location = 2) in vec4 aColorKind;   // r, g, b, kind*10 + alpha

uniform vec2 uShakeOffset;

out vec2 vLocalPx;
out float vRadius;
out vec3 vColor;
out float vKind;
out float vAlpha;

void main() {
  float radius = aPosRotScale.w;
  float kind = floor((aColorKind.w + 0.1) * 0.1);
  float instAlpha = clamp(aColorKind.w - kind * 10.0, 0.0, 1.0);

  float padMult = (kind > 2.5 && kind < 3.5) ? 1.55 : 1.28;
  float extent = radius * padMult + 3.0;
  vec2 worldCenter = aPosRotScale.xy + uShakeOffset;
  vec2 worldPos = worldCenter + aUnitPos * extent;

  float c = cos(-aPosRotScale.z);
  float s = sin(-aPosRotScale.z);
  vec2 scaledLocal = aUnitPos * extent;
  vLocalPx = vec2(scaledLocal.x * c - scaledLocal.y * s, scaledLocal.x * s + scaledLocal.y * c);

  vRadius = radius;
  vColor = aColorKind.rgb;
  vKind = kind;
  vAlpha = instAlpha;

  vec2 ndc = vec2(
    (worldPos.x / 960.0) * 2.0 - 1.0,
    1.0 - (worldPos.y / 540.0) * 2.0
  );
  gl_Position = vec4(ndc, 0.0, 1.0);
}
`;

const INSTANCE_FS = `#version 300 es
precision highp float;

in vec2 vLocalPx;
in float vRadius;
in vec3 vColor;
in float vKind;
in float vAlpha;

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
    // 0: Data Square (#22D3EE fill, #67E8F9 rim)
    d = sdBox(vLocalPx, vec2(r * 0.86));
    fillCol = vec3(0.08, 0.32, 0.42);
    rimCol = vec3(0.404, 0.910, 0.976);
  } else if (vKind < 1.5) {
    // 1: Firewall Hex (#312E81 / #0EA5E9, #818CF8 rim)
    d = sdPolygon(vLocalPx, r * 0.96, 6.0);
    fillCol = mix(vec3(0.192, 0.180, 0.506), vec3(0.055, 0.647, 0.914), 0.38);
    rimCol = vec3(0.506, 0.549, 0.973);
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
  } else {
    // 6: Vector Dart / Armed Mine
    d = sdBox(vLocalPx, vec2(r * 0.95, r * 0.42));
    fillCol = vColor * 0.65;
    rimCol = mix(vColor, vec3(1.0), 0.55);
  }

  float isFlash = step(2.85, vColor.r + vColor.g + vColor.b);
  fillCol = mix(fillCol, vec3(0.92, 0.97, 1.0), isFlash);
  rimCol = mix(rimCol, vec3(1.0), isFlash);

  float aa = 1.25;
  float bodyAlpha = 1.0 - smoothstep(-aa, aa, d);
  float rimMask = smoothstep(-2.4, -0.6, d) * (1.0 - smoothstep(0.0, aa, d));
  float innerCore = 1.0 - smoothstep(-r * 0.48, -r * 0.15, d);

  vec3 col = mix(fillCol, rimCol, rimMask);
  col = mix(col, mix(rimCol, vec3(1.0), 0.45), innerCore * 0.32);

  float alpha = bodyAlpha;

  if (vKind > 2.5 && vKind < 3.5) {
    // Outer pulsing warning halo for Corruptor
    float haloDist = abs(length(vLocalPx) - r * 1.32) - 1.1;
    float haloAlpha = (1.0 - smoothstep(0.0, 1.4, haloDist)) * 0.72;
    vec3 haloCol = vec3(0.984, 0.443, 0.522); // #FB7185
    col = mix(col, haloCol, haloAlpha * (1.0 - bodyAlpha));
    alpha = max(alpha, haloAlpha);
  }

  float finalAlpha = alpha * vAlpha;
  if (finalAlpha <= 0.002) discard;
  fragColor = vec4(col * finalAlpha, finalAlpha);
}
`;

const FX_VS = `#version 300 es
precision highp float;

layout(location = 0) in vec2 aUnitPos;
layout(location = 1) in vec4 aGeom;
layout(location = 2) in vec4 aColorAlpha;
layout(location = 3) in float aFxKind;

uniform vec2 uShakeOffset;

out vec2 vLocalPx;
out vec4 vGeom;
out vec4 vColorAlpha;
out float vFxKind;

void main() {
  vGeom = aGeom;
  vColorAlpha = aColorAlpha;
  vFxKind = aFxKind;

  vec2 worldCenter = aGeom.xy + uShakeOffset;
  vec2 worldOffset = vec2(0.0);

  if (aFxKind < 0.5) {
    // 0: Shockwave Ring (x, y, radius, thickness)
    float ext = aGeom.z + aGeom.w * 2.0 + 10.0;
    worldOffset = aUnitPos * ext;
    vLocalPx = worldOffset;
  } else if (aFxKind < 1.5) {
    // 1: Lightning Capsule Segment (midX, midY, angle, halfLen)
    float halfLen = aGeom.w;
    float halfThick = 10.0;
    vec2 local = vec2(aUnitPos.x * (halfLen + halfThick), aUnitPos.y * halfThick);
    float c = cos(aGeom.z);
    float s = sin(aGeom.z);
    worldOffset = vec2(local.x * c - local.y * s, local.x * s + local.y * c);
    vLocalPx = local;
  } else {
    // 2: Dual Cursor Reticle (cursorX, cursorY, vacuumRadius, scannerRadius)
    float ext = max(aGeom.z, aGeom.w) + 10.0;
    worldOffset = aUnitPos * ext;
    vLocalPx = worldOffset;
  }

  vec2 worldPos = worldCenter + worldOffset;
  vec2 ndc = vec2(
    (worldPos.x / 960.0) * 2.0 - 1.0,
    1.0 - (worldPos.y / 540.0) * 2.0
  );
  gl_Position = vec4(ndc, 0.0, 1.0);
}
`;

const FX_FS = `#version 300 es
precision highp float;

in vec2 vLocalPx;
in vec4 vGeom;
in vec4 vColorAlpha;
in float vFxKind;

uniform float uTimeSec;

out vec4 fragColor;

void main() {
  if (vFxKind < 0.5) {
    // Shockwave ring
    float dist = abs(length(vLocalPx) - vGeom.z);
    float halfW = max(1.0, vGeom.w * 0.5);
    float core = 1.0 - smoothstep(0.0, halfW + 1.2, dist);
    float glow = exp(-dist / (halfW * 2.4 + 2.0)) * 0.55;
    float a = clamp(core + glow, 0.0, 1.0) * vColorAlpha.a;
    vec3 col = mix(vColorAlpha.rgb, vec3(0.878, 0.949, 0.996), core * 0.6);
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
    vec3 col = mix(vColorAlpha.rgb, vec3(1.0), core * 0.78);
    if (a <= 0.002) discard;
    fragColor = vec4(col * a, a);
    return;
  }

  // Dual Cursor Reticle
  float rVac = vGeom.z;
  float rScan = vGeom.w;
  float dist = length(vLocalPx);
  float angle = atan(vLocalPx.y, vLocalPx.x);

  // Dashed rotating amber vacuum ring
  float dash = step(0.0, sin(angle * 22.0 + uTimeSec * 1.6));
  float vacRing = (1.0 - smoothstep(0.4, 1.7, abs(dist - rVac))) * dash * 0.46;

  // Cyan scanner area fill + crisp rim
  float scanFill = (1.0 - smoothstep(rScan - 1.5, rScan, dist)) * 0.065;
  float scanRim = (1.0 - smoothstep(0.5, 1.8, abs(dist - rScan))) * 0.88;

  // Center core dot
  float centerDot = (1.0 - smoothstep(2.2, 3.6, dist)) * 0.95;

  vec3 amber = vec3(0.961, 0.620, 0.043);
  vec3 cyan = vec3(0.133, 0.827, 0.933);
  vec3 coreCol = vec3(0.878, 0.949, 0.996);

  vec3 accumRgb =
    amber * vacRing +
    cyan * (scanFill + scanRim) +
    coreCol * centerDot;
  float totalA = clamp(vacRing + scanFill + scanRim + centerDot, 0.0, 1.0) * vColorAlpha.a;
  if (totalA <= 0.002) discard;
  fragColor = vec4(accumRgb * vColorAlpha.a, totalA);
}
`;

function compileShader(gl: WebGL2RenderingContext, type: number, source: string): WebGLShader {
  const shader = gl.createShader(type);
  if (!shader) throw new Error('Failed to create WebGL2 shader');
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
    const log = gl.getShaderInfoLog(shader) ?? 'Unknown shader compile error';
    gl.deleteShader(shader);
    throw new Error(`WebGL2 shader compile error: ${log}`);
  }
  return shader;
}

function createProgram(
  gl: WebGL2RenderingContext,
  vsSource: string,
  fsSource: string
): WebGLProgram {
  const vs = compileShader(gl, gl.VERTEX_SHADER, vsSource);
  const fs = compileShader(gl, gl.FRAGMENT_SHADER, fsSource);
  const prog = gl.createProgram();
  if (!prog) {
    gl.deleteShader(vs);
    gl.deleteShader(fs);
    throw new Error('Failed to link WebGL2 program');
  }
  gl.attachShader(prog, vs);
  gl.attachShader(prog, fs);
  gl.linkProgram(prog);
  gl.deleteShader(vs);
  gl.deleteShader(fs);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
    const log = gl.getProgramInfoLog(prog) ?? 'Unknown link error';
    gl.deleteProgram(prog);
    throw new Error(`WebGL2 link error: ${log}`);
  }
  return prog;
}

export class WebGL2InstancedSignalRenderer {
  readonly gl: WebGL2RenderingContext;
  readonly isSoftwareRenderer: boolean;
  readonly effectiveDpr: number;

  private readonly backdropProgram: WebGLProgram;
  private readonly backdropVao: WebGLVertexArrayObject;
  private readonly uBackdropHighContrast: WebGLUniformLocation | null;
  private readonly uBackdropShake: WebGLUniformLocation | null;

  private readonly instanceProgram: WebGLProgram;
  private readonly instanceVao: WebGLVertexArrayObject;
  private readonly instanceQuadVbo: WebGLBuffer;
  private readonly instanceDynamicVbo: WebGLBuffer;
  private readonly uInstanceShake: WebGLUniformLocation | null;

  private readonly fxProgram: WebGLProgram;
  private readonly fxVao: WebGLVertexArrayObject;
  private readonly fxDynamicVbo: WebGLBuffer;
  private readonly uFxShake: WebGLUniformLocation | null;
  private readonly uFxTimeSec: WebGLUniformLocation | null;

  private readonly instanceData = new Float32Array(MAX_INSTANCES * INSTANCE_STRIDE_FLOATS);
  private readonly fxData = new Float32Array(MAX_FX * FX_STRIDE_FLOATS);
  private timeSec = 0;
  private destroyed = false;

  private constructor(
    gl: WebGL2RenderingContext,
    isSoftwareRenderer: boolean,
    effectiveDpr: number
  ) {
    this.gl = gl;
    this.isSoftwareRenderer = isSoftwareRenderer;
    this.effectiveDpr = effectiveDpr;

    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);

    // Pass 1: Backdrop
    this.backdropProgram = createProgram(gl, BACKDROP_VS, BACKDROP_FS);
    const bVao = gl.createVertexArray();
    if (!bVao) throw new Error('Failed to create backdrop VAO');
    this.backdropVao = bVao;
    this.uBackdropHighContrast = gl.getUniformLocation(this.backdropProgram, 'uHighContrast');
    this.uBackdropShake = gl.getUniformLocation(this.backdropProgram, 'uShakeOffset');

    // Shared static unit quad (-1..1)
    const quadVerts = new Float32Array([
      -1, -1,
       1, -1,
       1,  1,
      -1, -1,
       1,  1,
      -1,  1,
    ]);
    const quadVbo = gl.createBuffer();
    if (!quadVbo) throw new Error('Failed to create unit quad VBO');
    this.instanceQuadVbo = quadVbo;
    gl.bindBuffer(gl.ARRAY_BUFFER, quadVbo);
    gl.bufferData(gl.ARRAY_BUFFER, quadVerts, gl.STATIC_DRAW);

    // Pass 2: Nodes + Shards Instanced
    this.instanceProgram = createProgram(gl, INSTANCE_VS, INSTANCE_FS);
    const iVao = gl.createVertexArray();
    const iDyn = gl.createBuffer();
    if (!iVao || !iDyn) throw new Error('Failed to create instance buffers');
    this.instanceVao = iVao;
    this.instanceDynamicVbo = iDyn;
    this.uInstanceShake = gl.getUniformLocation(this.instanceProgram, 'uShakeOffset');

    gl.bindVertexArray(iVao);
    gl.bindBuffer(gl.ARRAY_BUFFER, quadVbo);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 8, 0);

    gl.bindBuffer(gl.ARRAY_BUFFER, iDyn);
    gl.bufferData(gl.ARRAY_BUFFER, this.instanceData.byteLength, gl.DYNAMIC_DRAW);
    gl.enableVertexAttribArray(1);
    gl.vertexAttribPointer(1, 4, gl.FLOAT, false, INSTANCE_STRIDE_FLOATS * 4, 0);
    gl.vertexAttribDivisor(1, 1);
    gl.enableVertexAttribArray(2);
    gl.vertexAttribPointer(2, 4, gl.FLOAT, false, INSTANCE_STRIDE_FLOATS * 4, 16);
    gl.vertexAttribDivisor(2, 1);

    // Pass 3: Foreground FX Instanced
    this.fxProgram = createProgram(gl, FX_VS, FX_FS);
    const fVao = gl.createVertexArray();
    const fDyn = gl.createBuffer();
    if (!fVao || !fDyn) throw new Error('Failed to create FX buffers');
    this.fxVao = fVao;
    this.fxDynamicVbo = fDyn;
    this.uFxShake = gl.getUniformLocation(this.fxProgram, 'uShakeOffset');
    this.uFxTimeSec = gl.getUniformLocation(this.fxProgram, 'uTimeSec');

    gl.bindVertexArray(fVao);
    gl.bindBuffer(gl.ARRAY_BUFFER, quadVbo);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 8, 0);

    gl.bindBuffer(gl.ARRAY_BUFFER, fDyn);
    gl.bufferData(gl.ARRAY_BUFFER, this.fxData.byteLength, gl.DYNAMIC_DRAW);
    gl.enableVertexAttribArray(1);
    gl.vertexAttribPointer(1, 4, gl.FLOAT, false, FX_STRIDE_FLOATS * 4, 0);
    gl.vertexAttribDivisor(1, 1);
    gl.enableVertexAttribArray(2);
    gl.vertexAttribPointer(2, 4, gl.FLOAT, false, FX_STRIDE_FLOATS * 4, 16);
    gl.vertexAttribDivisor(2, 1);
    gl.enableVertexAttribArray(3);
    gl.vertexAttribPointer(3, 1, gl.FLOAT, false, FX_STRIDE_FLOATS * 4, 32);
    gl.vertexAttribDivisor(3, 1);

    gl.bindVertexArray(null);
  }

  static tryCreate(canvas: HTMLCanvasElement): WebGL2InstancedSignalRenderer | null {
    const gl = canvas.getContext('webgl2', {
      alpha: true,
      antialias: false,
      depth: false,
      stencil: false,
      powerPreference: 'high-performance',
      premultipliedAlpha: true,
      preserveDrawingBuffer: true,
    });
    if (!gl) return null;

    let isSoftware = false;
    const dbg = gl.getExtension('WEBGL_debug_renderer_info');
    if (dbg) {
      const rendererStr = String(gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL) ?? '');
      if (/SwiftShader|llvmpipe|Software/i.test(rendererStr)) {
        isSoftware = true;
      }
    }

    const dpr = isSoftware ? 1 : Math.min(2, window.devicePixelRatio || 1);
    try {
      const instance = new WebGL2InstancedSignalRenderer(gl, isSoftware, dpr);
      instance.syncCanvasBackingSize(canvas);
      return instance;
    } catch {
      return null;
    }
  }

  syncCanvasBackingSize(canvas: HTMLCanvasElement): void {
    const targetW = Math.round(ARENA_WIDTH * this.effectiveDpr);
    const targetH = Math.round(ARENA_HEIGHT * this.effectiveDpr);
    if (canvas.width !== targetW || canvas.height !== targetH) {
      canvas.width = targetW;
      canvas.height = targetH;
    }
    this.gl.viewport(0, 0, targetW, targetH);
  }

  render(
    frame: EngineRenderFrame,
    options: RenderVisualOptions,
    dt: number,
    spriteAtlas?: SpriteAtlasLoader
  ): void {
    if (this.destroyed) return;
    this.timeSec += dt;
    const gl = this.gl;

    // Pass 1: Obsidian Grid Backdrop (1 draw call)
    gl.useProgram(this.backdropProgram);
    gl.bindVertexArray(this.backdropVao);
    gl.uniform1f(this.uBackdropHighContrast, options.highContrastGrid ? 1 : 0);
    gl.uniform2f(this.uBackdropShake, frame.shakeX, frame.shakeY);
    gl.drawArrays(gl.TRIANGLES, 0, 3);

    const useSprites = options.artMode === 'nanobanana_sprites' && Boolean(spriteAtlas);

    // Pack Nodes + Shards + Projectiles (skip any entity whose sprite is active & loaded)
    let instanceCount = 0;
    const nodes = frame.nodes;
    for (let i = 0; i < nodes.count && instanceCount < MAX_INSTANCES; i++) {
      if (useSprites && spriteAtlas) {
        const slotId = kindNumToAssetSlot(
          nodes.kind[i],
          Boolean(nodes.isBoss[i]),
          Boolean(nodes.isElite[i])
        );
        if (spriteAtlas.getDrawable(slotId) !== null) continue;
      }
      const o = instanceCount * INSTANCE_STRIDE_FLOATS;
      this.instanceData[o + 0] = nodes.x[i];
      this.instanceData[o + 1] = nodes.y[i];
      this.instanceData[o + 2] = nodes.rotation[i];
      this.instanceData[o + 3] = nodes.radius[i];
      this.instanceData[o + 4] = nodes.r[i];
      this.instanceData[o + 5] = nodes.g[i];
      this.instanceData[o + 6] = nodes.b[i];
      this.instanceData[o + 7] = nodes.kind[i] * 10 + nodes.alpha[i];
      instanceCount++;
    }

    const shards = frame.shards;
    const hasShardSprite = useSprites && spriteAtlas?.getDrawable('data_shard') !== null;
    if (!hasShardSprite) {
      for (let i = 0; i < shards.count && instanceCount < MAX_INSTANCES; i++) {
        const o = instanceCount * INSTANCE_STRIDE_FLOATS;
        this.instanceData[o + 0] = shards.x[i];
        this.instanceData[o + 1] = shards.y[i];
        this.instanceData[o + 2] = shards.rotation[i];
        this.instanceData[o + 3] = shards.radius[i];
        this.instanceData[o + 4] = shards.r[i];
        this.instanceData[o + 5] = shards.g[i];
        this.instanceData[o + 6] = shards.b[i];
        this.instanceData[o + 7] = 4 * 10 + 1;
        instanceCount++;
      }
    }

    const projs = frame.projectiles;
    for (let i = 0; i < projs.count && instanceCount < MAX_INSTANCES; i++) {
      if (useSprites && spriteAtlas) {
        const pSlot = projs.ptype[i] === 1 ? 'null_mine' : 'rail_dart';
        if (spriteAtlas.getDrawable(pSlot) !== null) continue;
      }
      const o = instanceCount * INSTANCE_STRIDE_FLOATS;
      this.instanceData[o + 0] = projs.x[i];
      this.instanceData[o + 1] = projs.y[i];
      this.instanceData[o + 2] = projs.rotation[i];
      this.instanceData[o + 3] = projs.ptype[i] === 1 ? 8 : projs.radius[i];
      this.instanceData[o + 4] = projs.r[i];
      this.instanceData[o + 5] = projs.g[i];
      this.instanceData[o + 6] = projs.b[i];
      this.instanceData[o + 7] = (projs.ptype[i] === 1 ? 4 : 6) * 10 + 1;
      instanceCount++;
    }

    // Pass 2: Instanced Nodes + Shards (1 draw call)
    if (instanceCount > 0) {
      gl.useProgram(this.instanceProgram);
      gl.bindVertexArray(this.instanceVao);
      gl.uniform2f(this.uInstanceShake, frame.shakeX, frame.shakeY);
      gl.bindBuffer(gl.ARRAY_BUFFER, this.instanceDynamicVbo);
      gl.bufferSubData(
        gl.ARRAY_BUFFER,
        0,
        this.instanceData.subarray(0, instanceCount * INSTANCE_STRIDE_FLOATS)
      );
      gl.drawArraysInstanced(gl.TRIANGLES, 0, 6, instanceCount);
    }

    // Pack Shockwaves + Lightning Arcs (2 segments per arc) + Dual Cursor Reticle
    let fxCount = 0;
    const sw = frame.shockwaves;
    for (let i = 0; i < sw.count && fxCount < MAX_FX; i++) {
      const o = fxCount * FX_STRIDE_FLOATS;
      this.fxData[o + 0] = sw.x[i];
      this.fxData[o + 1] = sw.y[i];
      this.fxData[o + 2] = sw.radius[i];
      this.fxData[o + 3] = sw.thickness[i];
      this.fxData[o + 4] = sw.r[i];
      this.fxData[o + 5] = sw.g[i];
      this.fxData[o + 6] = sw.b[i];
      this.fxData[o + 7] = sw.alpha[i];
      this.fxData[o + 8] = 0;
      fxCount++;
    }

    const arcs = frame.arcs;
    for (let i = 0; i < arcs.count && fxCount + 1 < MAX_FX; i++) {
      const segs: [number, number, number, number][] = [
        [arcs.x1[i], arcs.y1[i], arcs.jitterX[i], arcs.jitterY[i]],
        [arcs.jitterX[i], arcs.jitterY[i], arcs.x2[i], arcs.y2[i]],
      ];
      for (let s = 0; s < 2; s++) {
        const [sx, sy, ex, ey] = segs[s];
        const dx = ex - sx;
        const dy = ey - sy;
        const halfLen = Math.hypot(dx, dy) * 0.5;
        const angle = Math.atan2(dy, dx);
        const o = fxCount * FX_STRIDE_FLOATS;
        this.fxData[o + 0] = (sx + ex) * 0.5;
        this.fxData[o + 1] = (sy + ey) * 0.5;
        this.fxData[o + 2] = angle;
        this.fxData[o + 3] = halfLen;
        this.fxData[o + 4] = arcs.r[i];
        this.fxData[o + 5] = arcs.g[i];
        this.fxData[o + 6] = arcs.b[i];
        this.fxData[o + 7] = arcs.alpha[i];
        this.fxData[o + 8] = 1;
        fxCount++;
      }
    }

    // Dual Cursor Reticle during ActiveRun
    if (frame.phase === 'ActiveRun' && fxCount < MAX_FX) {
      const o = fxCount * FX_STRIDE_FLOATS;
      this.fxData[o + 0] = frame.cursorX;
      this.fxData[o + 1] = frame.cursorY;
      this.fxData[o + 2] = frame.vacuumRadius;
      this.fxData[o + 3] = frame.scannerRadius;
      this.fxData[o + 4] = 1;
      this.fxData[o + 5] = 1;
      this.fxData[o + 6] = 1;
      this.fxData[o + 7] = 1;
      this.fxData[o + 8] = 2;
      fxCount++;
    }

    // Pass 3: Instanced Foreground FX (1 draw call)
    if (fxCount > 0) {
      gl.useProgram(this.fxProgram);
      gl.bindVertexArray(this.fxVao);
      gl.uniform2f(this.uFxShake, frame.shakeX, frame.shakeY);
      gl.uniform1f(this.uFxTimeSec, this.timeSec);
      gl.bindBuffer(gl.ARRAY_BUFFER, this.fxDynamicVbo);
      gl.bufferSubData(
        gl.ARRAY_BUFFER,
        0,
        this.fxData.subarray(0, fxCount * FX_STRIDE_FLOATS)
      );
      gl.drawArraysInstanced(gl.TRIANGLES, 0, 6, fxCount);
    }

    gl.bindVertexArray(null);
  }

  destroy(): void {
    if (this.destroyed) return;
    this.destroyed = true;
    const gl = this.gl;
    gl.deleteBuffer(this.instanceQuadVbo);
    gl.deleteBuffer(this.instanceDynamicVbo);
    gl.deleteBuffer(this.fxDynamicVbo);
    gl.deleteVertexArray(this.backdropVao);
    gl.deleteVertexArray(this.instanceVao);
    gl.deleteVertexArray(this.fxVao);
    gl.deleteProgram(this.backdropProgram);
    gl.deleteProgram(this.instanceProgram);
    gl.deleteProgram(this.fxProgram);
  }
}
