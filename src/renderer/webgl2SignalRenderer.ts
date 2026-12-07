// 3-Pass WebGL2 Instanced SDF Renderer powered by modular src/shaders/
import { kindNumToAssetSlot } from '../assets/assetPackRegistry';
import type { SpriteAtlasLoader } from '../assets/spriteAtlasLoader';
import { BACKDROP_FS, BACKDROP_VS } from '../shaders/backdropShader';
import { FX_FS, FX_VS } from '../shaders/fxShader';
import { INSTANCE_FS, INSTANCE_VS } from '../shaders/instanceShader';
import { createDefaultShaderConfig } from '../shaders/shaderConfig';
import { createProgram } from '../shaders/shaderUtils';
import { getThemeDefinition } from '../themes/themeRegistry';
import { hexToRgbTuple } from '../utils/color';
import {
  ARENA_HEIGHT,
  ARENA_WIDTH,
  type EngineRenderFrame,
  type RenderVisualOptions,
} from './rendererTypes';

const MAX_INSTANCES = 4096;
const INSTANCE_STRIDE_FLOATS = 8;
const MAX_FX = 1024;
const FX_STRIDE_FLOATS = 9;

export class WebGL2InstancedSignalRenderer {
  readonly gl: WebGL2RenderingContext;
  readonly isSoftwareRenderer: boolean;
  effectiveDpr: number;

  private readonly backdropProgram: WebGLProgram;
  private readonly backdropVao: WebGLVertexArrayObject;
  private readonly uBackdropHighContrast: WebGLUniformLocation | null;
  private readonly uBackdropShake: WebGLUniformLocation | null;
  private readonly uBackdropArenaSize: WebGLUniformLocation | null;
  private readonly uBackdropCameraView: WebGLUniformLocation | null;
  private readonly uBackdropCorePos: WebGLUniformLocation | null;
  private readonly uBackdropTimeSec: WebGLUniformLocation | null;
  private readonly uBackdropGridOpacity: WebGLUniformLocation | null;
  private readonly uBackdropCoreGlow: WebGLUniformLocation | null;
  private readonly uBackdropStarfield: WebGLUniformLocation | null;
  private readonly uBackdropVignette: WebGLUniformLocation | null;
  private readonly uBackdropScanlines: WebGLUniformLocation | null;
  private readonly uBackdropBgBase: WebGLUniformLocation | null;
  private readonly uBackdropBgContrast: WebGLUniformLocation | null;
  private readonly uBackdropGridColor: WebGLUniformLocation | null;
  private readonly uBackdropCoreGlowColor: WebGLUniformLocation | null;
  private readonly uBackdropStarColor: WebGLUniformLocation | null;

  private readonly instanceProgram: WebGLProgram;
  private readonly instanceVao: WebGLVertexArrayObject;
  private readonly instanceQuadVbo: WebGLBuffer;
  private readonly instanceDynamicVbo: WebGLBuffer;
  private readonly uInstanceShake: WebGLUniformLocation | null;
  private readonly uInstanceArenaSize: WebGLUniformLocation | null;
  private readonly uInstanceCameraView: WebGLUniformLocation | null;
  private readonly uInstanceGlowBoost: WebGLUniformLocation | null;

  private readonly fxProgram: WebGLProgram;
  private readonly fxVao: WebGLVertexArrayObject;
  private readonly fxDynamicVbo: WebGLBuffer;
  private readonly uFxShake: WebGLUniformLocation | null;
  private readonly uFxTimeSec: WebGLUniformLocation | null;
  private readonly uFxArenaSize: WebGLUniformLocation | null;
  private readonly uFxCameraView: WebGLUniformLocation | null;
  private readonly uFxGlowBoost: WebGLUniformLocation | null;
  private readonly uFxReticlePrimary: WebGLUniformLocation | null;
  private readonly uFxReticleSecondary: WebGLUniformLocation | null;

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

    this.backdropProgram = createProgram(gl, BACKDROP_VS, BACKDROP_FS);
    const bVao = gl.createVertexArray();
    if (!bVao) throw new Error('Failed to create backdrop VAO');
    this.backdropVao = bVao;
    this.uBackdropHighContrast = gl.getUniformLocation(this.backdropProgram, 'uHighContrast');
    this.uBackdropShake = gl.getUniformLocation(this.backdropProgram, 'uShakeOffset');
    this.uBackdropArenaSize = gl.getUniformLocation(this.backdropProgram, 'uArenaSize');
    this.uBackdropCameraView = gl.getUniformLocation(this.backdropProgram, 'uCameraView');
    this.uBackdropCorePos = gl.getUniformLocation(this.backdropProgram, 'uCorePos');
    this.uBackdropTimeSec = gl.getUniformLocation(this.backdropProgram, 'uTimeSec');
    this.uBackdropGridOpacity = gl.getUniformLocation(this.backdropProgram, 'uGridOpacity');
    this.uBackdropCoreGlow = gl.getUniformLocation(this.backdropProgram, 'uCoreGlow');
    this.uBackdropStarfield = gl.getUniformLocation(this.backdropProgram, 'uStarfieldDensity');
    this.uBackdropVignette = gl.getUniformLocation(this.backdropProgram, 'uVignette');
    this.uBackdropScanlines = gl.getUniformLocation(this.backdropProgram, 'uScanlines');
    this.uBackdropBgBase = gl.getUniformLocation(this.backdropProgram, 'uBgBase');
    this.uBackdropBgContrast = gl.getUniformLocation(this.backdropProgram, 'uBgContrast');
    this.uBackdropGridColor = gl.getUniformLocation(this.backdropProgram, 'uGridColor');
    this.uBackdropCoreGlowColor = gl.getUniformLocation(this.backdropProgram, 'uCoreGlowColor');
    this.uBackdropStarColor = gl.getUniformLocation(this.backdropProgram, 'uStarColor');

    const quadVerts = new Float32Array([-1, -1, 1, -1, 1, 1, -1, -1, 1, 1, -1, 1]);
    const quadVbo = gl.createBuffer();
    if (!quadVbo) throw new Error('Failed to create unit quad VBO');
    this.instanceQuadVbo = quadVbo;
    gl.bindBuffer(gl.ARRAY_BUFFER, quadVbo);
    gl.bufferData(gl.ARRAY_BUFFER, quadVerts, gl.STATIC_DRAW);

    this.instanceProgram = createProgram(gl, INSTANCE_VS, INSTANCE_FS);
    const iVao = gl.createVertexArray();
    const iDyn = gl.createBuffer();
    if (!iVao || !iDyn) throw new Error('Failed to create instance buffers');
    this.instanceVao = iVao;
    this.instanceDynamicVbo = iDyn;
    this.uInstanceShake = gl.getUniformLocation(this.instanceProgram, 'uShakeOffset');
    this.uInstanceArenaSize = gl.getUniformLocation(this.instanceProgram, 'uArenaSize');
    this.uInstanceCameraView = gl.getUniformLocation(this.instanceProgram, 'uCameraView');
    this.uInstanceGlowBoost = gl.getUniformLocation(this.instanceProgram, 'uGlowBoost');
    this.bindInstanceAttributes(gl, iVao, quadVbo, iDyn);

    this.fxProgram = createProgram(gl, FX_VS, FX_FS);
    const fVao = gl.createVertexArray();
    const fDyn = gl.createBuffer();
    if (!fVao || !fDyn) throw new Error('Failed to create FX buffers');
    this.fxVao = fVao;
    this.fxDynamicVbo = fDyn;
    this.uFxShake = gl.getUniformLocation(this.fxProgram, 'uShakeOffset');
    this.uFxTimeSec = gl.getUniformLocation(this.fxProgram, 'uTimeSec');
    this.uFxArenaSize = gl.getUniformLocation(this.fxProgram, 'uArenaSize');
    this.uFxCameraView = gl.getUniformLocation(this.fxProgram, 'uCameraView');
    this.uFxGlowBoost = gl.getUniformLocation(this.fxProgram, 'uGlowBoost');
    this.uFxReticlePrimary = gl.getUniformLocation(this.fxProgram, 'uReticlePrimary');
    this.uFxReticleSecondary = gl.getUniformLocation(this.fxProgram, 'uReticleSecondary');
    this.bindFxAttributes(gl, fVao, quadVbo, fDyn);

    gl.bindVertexArray(null);
  }

  private bindInstanceAttributes(
    gl: WebGL2RenderingContext,
    vao: WebGLVertexArrayObject,
    quadVbo: WebGLBuffer,
    dynVbo: WebGLBuffer
  ): void {
    gl.bindVertexArray(vao);
    gl.bindBuffer(gl.ARRAY_BUFFER, quadVbo);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 8, 0);

    gl.bindBuffer(gl.ARRAY_BUFFER, dynVbo);
    gl.bufferData(gl.ARRAY_BUFFER, this.instanceData.byteLength, gl.DYNAMIC_DRAW);
    gl.enableVertexAttribArray(1);
    gl.vertexAttribPointer(1, 4, gl.FLOAT, false, INSTANCE_STRIDE_FLOATS * 4, 0);
    gl.vertexAttribDivisor(1, 1);
    gl.enableVertexAttribArray(2);
    gl.vertexAttribPointer(2, 4, gl.FLOAT, false, INSTANCE_STRIDE_FLOATS * 4, 16);
    gl.vertexAttribDivisor(2, 1);
  }

  private bindFxAttributes(
    gl: WebGL2RenderingContext,
    vao: WebGLVertexArrayObject,
    quadVbo: WebGLBuffer,
    dynVbo: WebGLBuffer
  ): void {
    gl.bindVertexArray(vao);
    gl.bindBuffer(gl.ARRAY_BUFFER, quadVbo);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 8, 0);

    gl.bindBuffer(gl.ARRAY_BUFFER, dynVbo);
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
  }

  static tryCreate(canvas: HTMLCanvasElement): WebGL2InstancedSignalRenderer | null {
    const gl = canvas.getContext('webgl2', {
      alpha: true,
      antialias: true,
      depth: false,
      stencil: false,
      powerPreference: 'high-performance',
      premultipliedAlpha: true,
      preserveDrawingBuffer: false,
    });
    if (!gl) return null;

    let isSoftware = false;
    const dbg = gl.getExtension('WEBGL_debug_renderer_info');
    if (dbg) {
      const rendererStr = String(gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL) ?? '');
      if (/SwiftShader|llvmpipe|Software/i.test(rendererStr)) isSoftware = true;
    }

    const dpr = isSoftware ? 1 : Math.min(2.5, Math.max(1.5, window.devicePixelRatio || 1));
    try {
      const instance = new WebGL2InstancedSignalRenderer(gl, isSoftware, dpr);
      instance.syncCanvasBackingSize(canvas);
      return instance;
    } catch {
      return null;
    }
  }

  setDpr(nextDpr: number): void {
    if (this.isSoftwareRenderer) return;
    this.effectiveDpr = Math.max(0.75, Math.min(2.5, nextDpr));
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
    const cfg = options.shaderConfig ?? createDefaultShaderConfig();
    const theme = getThemeDefinition(options.themeId);

    // Pass 1: Pure Deep Void Space Parallax Starfield, Orbital Rings & Core Bloom
    gl.useProgram(this.backdropProgram);
    gl.bindVertexArray(this.backdropVao);
    gl.uniform1f(this.uBackdropHighContrast, options.highContrastGrid ? 1 : 0);
    gl.uniform2f(this.uBackdropShake, frame.shakeX, frame.shakeY);
    gl.uniform2f(this.uBackdropArenaSize, ARENA_WIDTH, ARENA_HEIGHT);
    gl.uniform3f(this.uBackdropCameraView, frame.cameraX, frame.cameraY, frame.cameraZoom);
    gl.uniform2f(this.uBackdropCorePos, frame.coreX, frame.coreY);
    gl.uniform1f(this.uBackdropTimeSec, this.timeSec);
    gl.uniform1f(this.uBackdropGridOpacity, cfg.gridOpacity);
    gl.uniform1f(this.uBackdropCoreGlow, cfg.coreGlowIntensity);
    gl.uniform1f(this.uBackdropStarfield, cfg.starfieldDensity);
    gl.uniform1f(this.uBackdropVignette, cfg.vignetteStrength);
    gl.uniform1f(this.uBackdropScanlines, cfg.scanlineIntensity);
    gl.uniform3f(this.uBackdropBgBase, ...theme.shader.bgBaseRgb);
    gl.uniform3f(this.uBackdropBgContrast, ...theme.shader.bgContrastRgb);
    gl.uniform3f(this.uBackdropGridColor, ...theme.shader.gridRgb);
    gl.uniform3f(this.uBackdropCoreGlowColor, ...theme.shader.coreGlowRgb);
    gl.uniform3f(this.uBackdropStarColor, ...theme.shader.starRgb);
    gl.drawArrays(gl.TRIANGLES, 0, 3);

    const instanceCount = this.packInstances(frame, options, spriteAtlas);
    if (instanceCount > 0) {
      gl.useProgram(this.instanceProgram);
      gl.bindVertexArray(this.instanceVao);
      gl.uniform2f(this.uInstanceShake, frame.shakeX, frame.shakeY);
      gl.uniform2f(this.uInstanceArenaSize, ARENA_WIDTH, ARENA_HEIGHT);
      gl.uniform3f(this.uInstanceCameraView, frame.cameraX, frame.cameraY, frame.cameraZoom);
      gl.uniform1f(this.uInstanceGlowBoost, cfg.glowBoost);
      gl.bindBuffer(gl.ARRAY_BUFFER, this.instanceDynamicVbo);
      gl.bufferSubData(
        gl.ARRAY_BUFFER,
        0,
        this.instanceData.subarray(0, instanceCount * INSTANCE_STRIDE_FLOATS)
      );
      gl.drawArraysInstanced(gl.TRIANGLES, 0, 6, instanceCount);
    }

    const fxCount = this.packFx(frame);
    if (fxCount > 0) {
      const retP = hexToRgbTuple(theme.arena.reticlePrimary);
      const retS = hexToRgbTuple(theme.arena.reticleSecondary);
      gl.useProgram(this.fxProgram);
      gl.bindVertexArray(this.fxVao);
      gl.uniform2f(this.uFxShake, frame.shakeX, frame.shakeY);
      gl.uniform1f(this.uFxTimeSec, this.timeSec);
      gl.uniform2f(this.uFxArenaSize, ARENA_WIDTH, ARENA_HEIGHT);
      gl.uniform3f(this.uFxCameraView, frame.cameraX, frame.cameraY, frame.cameraZoom);
      gl.uniform1f(this.uFxGlowBoost, cfg.glowBoost);
      gl.uniform3f(this.uFxReticlePrimary, retP[0], retP[1], retP[2]);
      gl.uniform3f(this.uFxReticleSecondary, retS[0], retS[1], retS[2]);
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

  private packInstances(
    frame: EngineRenderFrame,
    options: RenderVisualOptions,
    spriteAtlas?: SpriteAtlasLoader
  ): number {
    const useSprites = options.artMode === 'nanobanana_sprites' && Boolean(spriteAtlas);
    let count = 0;

    const nodes = frame.nodes;
    for (let i = 0; i < nodes.count && count < MAX_INSTANCES; i++) {
      if (useSprites && spriteAtlas) {
        const slotId = kindNumToAssetSlot(nodes.kind[i], Boolean(nodes.isBoss[i]), Boolean(nodes.isElite[i]));
        if (spriteAtlas.getDrawable(slotId) !== null) continue;
      }
      const o = count * INSTANCE_STRIDE_FLOATS;
      this.instanceData[o + 0] = nodes.x[i];
      this.instanceData[o + 1] = nodes.y[i];
      this.instanceData[o + 2] = nodes.rotation[i];
      this.instanceData[o + 3] = nodes.radius[i];
      this.instanceData[o + 4] = nodes.r[i];
      this.instanceData[o + 5] = nodes.g[i];
      this.instanceData[o + 6] = nodes.b[i];
      this.instanceData[o + 7] = nodes.kind[i] * 10 + nodes.alpha[i];
      count++;
    }

    const shards = frame.shards;
    if (!(useSprites && spriteAtlas?.getDrawable('data_shard') !== null)) {
      for (let i = 0; i < shards.count && count < MAX_INSTANCES; i++) {
        const o = count * INSTANCE_STRIDE_FLOATS;
        this.instanceData[o + 0] = shards.x[i];
        this.instanceData[o + 1] = shards.y[i];
        this.instanceData[o + 2] = shards.rotation[i];
        this.instanceData[o + 3] = shards.radius[i];
        this.instanceData[o + 4] = shards.r[i];
        this.instanceData[o + 5] = shards.g[i];
        this.instanceData[o + 6] = shards.b[i];
        this.instanceData[o + 7] = 4 * 10 + 1;
        count++;
      }
    }

    const projs = frame.projectiles;
    for (let i = 0; i < projs.count && count < MAX_INSTANCES; i++) {
      if (useSprites && spriteAtlas) {
        const pSlot = projs.ptype[i] === 1 ? 'null_mine' : projs.ptype[i] === 3 ? 'void_bolt' : 'rail_dart';
        if (spriteAtlas.getDrawable(pSlot) !== null) continue;
      }
      const o = count * INSTANCE_STRIDE_FLOATS;
      this.instanceData[o + 0] = projs.x[i];
      this.instanceData[o + 1] = projs.y[i];
      this.instanceData[o + 2] = projs.rotation[i];
      this.instanceData[o + 3] = projs.ptype[i] === 1 ? 8 : projs.radius[i];
      this.instanceData[o + 4] = projs.r[i];
      this.instanceData[o + 5] = projs.g[i];
      this.instanceData[o + 6] = projs.b[i];
      const pKind = projs.ptype[i] === 1 ? 4 : projs.ptype[i] === 3 ? 7 : 6;
      this.instanceData[o + 7] = pKind * 10 + 1;
      count++;
    }
    return count;
  }

  private packFx(frame: EngineRenderFrame): number {
    let fxCount = 0;

    // Pack Dual Cursor Reticle first so it is never dropped during particle bursts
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
      const x1 = arcs.x1[i];
      const y1 = arcs.y1[i];
      const jx = arcs.jitterX[i];
      const jy = arcs.jitterY[i];
      const x2 = arcs.x2[i];
      const y2 = arcs.y2[i];
      const ar = arcs.r[i];
      const ag = arcs.g[i];
      const ab = arcs.b[i];
      const aa = arcs.alpha[i];

      let dx = jx - x1;
      let dy = jy - y1;
      let o = fxCount * FX_STRIDE_FLOATS;
      this.fxData[o + 0] = (x1 + jx) * 0.5;
      this.fxData[o + 1] = (y1 + jy) * 0.5;
      this.fxData[o + 2] = Math.atan2(dy, dx);
      this.fxData[o + 3] = Math.hypot(dx, dy) * 0.5;
      this.fxData[o + 4] = ar;
      this.fxData[o + 5] = ag;
      this.fxData[o + 6] = ab;
      this.fxData[o + 7] = aa;
      this.fxData[o + 8] = 1;
      fxCount++;

      dx = x2 - jx;
      dy = y2 - jy;
      o = fxCount * FX_STRIDE_FLOATS;
      this.fxData[o + 0] = (jx + x2) * 0.5;
      this.fxData[o + 1] = (jy + y2) * 0.5;
      this.fxData[o + 2] = Math.atan2(dy, dx);
      this.fxData[o + 3] = Math.hypot(dx, dy) * 0.5;
      this.fxData[o + 4] = ar;
      this.fxData[o + 5] = ag;
      this.fxData[o + 6] = ab;
      this.fxData[o + 7] = aa;
      this.fxData[o + 8] = 1;
      fxCount++;
    }

    const pts = frame.particles;
    for (let i = 0; i < pts.count && fxCount < MAX_FX; i++) {
      const o = fxCount * FX_STRIDE_FLOATS;
      this.fxData[o + 0] = pts.x[i];
      this.fxData[o + 1] = pts.y[i];
      this.fxData[o + 2] = pts.radius[i];
      this.fxData[o + 3] = 0;
      this.fxData[o + 4] = pts.r[i];
      this.fxData[o + 5] = pts.g[i];
      this.fxData[o + 6] = pts.b[i];
      this.fxData[o + 7] = pts.alpha[i];
      this.fxData[o + 8] = 3;
      fxCount++;
    }

    return fxCount;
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
