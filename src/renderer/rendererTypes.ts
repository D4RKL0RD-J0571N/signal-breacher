import type { ArtRenderMode } from '../assets/assetPackRegistry';
import type { RunPhase } from '../domain/breachDomain';

export const ARENA_WIDTH = 960;
export const ARENA_HEIGHT = 540;
export const CORE_X = ARENA_WIDTH * 0.5;
export const CORE_Y = ARENA_HEIGHT * 0.5;
export const CORE_RADIUS = 28;

export interface SignalNodeSoAView {
  count: number;
  x: Float32Array;
  y: Float32Array;
  rotation: Float32Array;
  radius: Float32Array;
  r: Float32Array;
  g: Float32Array;
  b: Float32Array;
  kind: Float32Array;
  alpha: Float32Array;
  hpRatio: Float32Array;
  corruptorCharge: Float32Array;
  dissolving: Uint8Array;
  shocked: Uint8Array;
  frozen: Uint8Array;
  burning: Uint8Array;
  corrupted: Uint8Array;
  isElite: Uint8Array;
  isBoss: Uint8Array;
}

export interface SignalShardSoAView {
  count: number;
  x: Float32Array;
  y: Float32Array;
  rotation: Float32Array;
  radius: Float32Array;
  r: Float32Array;
  g: Float32Array;
  b: Float32Array;
}

export interface ProjectileSoAView {
  count: number;
  x: Float32Array;
  y: Float32Array;
  rotation: Float32Array;
  radius: Float32Array;
  r: Float32Array;
  g: Float32Array;
  b: Float32Array;
  ptype: Uint8Array; // 0 = dart, 1 = mine, 2 = fire zone
}

export interface ShockwaveFxView {
  count: number;
  x: Float32Array;
  y: Float32Array;
  radius: Float32Array;
  thickness: Float32Array;
  r: Float32Array;
  g: Float32Array;
  b: Float32Array;
  alpha: Float32Array;
}

export interface LightningArcFxView {
  count: number;
  x1: Float32Array;
  y1: Float32Array;
  x2: Float32Array;
  y2: Float32Array;
  jitterX: Float32Array;
  jitterY: Float32Array;
  r: Float32Array;
  g: Float32Array;
  b: Float32Array;
  alpha: Float32Array;
}

export interface DroneFxView {
  count: number;
  x: Float32Array;
  y: Float32Array;
  radius: Float32Array;
  angle: Float32Array;
}

export interface FloatingTextView {
  count: number;
  x: Float32Array;
  y: Float32Array;
  alpha: Float32Array;
  text: string[];
  color: string[];
}

export interface CorruptorTetherView {
  count: number;
  x: Float32Array;
  y: Float32Array;
  chargeRatio: Float32Array;
}

export interface RenderVisualOptions {
  highContrastGrid: boolean;
  screenShakePct: number;
  reducedMotion: boolean;
  showFloatingTexts: boolean;
  showShortsSafeGuide: boolean;
  artMode: ArtRenderMode;
}

export interface EngineRenderFrame {
  phase: RunPhase;
  shakeX: number;
  shakeY: number;
  cursorX: number;
  cursorY: number;
  scannerRadius: number;
  vacuumRadius: number;
  overclockReadyRatio: number;
  coreX: number;
  coreY: number;
  coreRadius: number;
  coreIntegrity: number;
  maxCoreIntegrity: number;
  coreFlashTimer: number;
  coreShieldTimer: number;
  bossActive: boolean;
  bossX: number;
  bossY: number;
  bossHpRatio: number;
  bossPhase: number;
  bossShielded: boolean;
  bossExposed: boolean;
  bossChannelRatio: number;
  nodes: SignalNodeSoAView;
  shards: SignalShardSoAView;
  projectiles: ProjectileSoAView;
  shockwaves: ShockwaveFxView;
  arcs: LightningArcFxView;
  drones: DroneFxView;
  floatingTexts: FloatingTextView;
  corruptorTethers: CorruptorTetherView;
}
