import type { ArtRenderMode } from '../assets/assetPackRegistry';
import type { DecorationProp } from '../decorations/decorationRegistry';
import type { RunPhase } from '../domain/breachDomain';
import type {
  FloatingTextView,
  LightningArcFxView,
  ParticleFxView,
  ShockwaveFxView,
} from '../effects/effectsTypes';
import type { ShaderConfig } from '../shaders/shaderConfig';
import type { ThemeId } from '../themes/themeRegistry';

export type {
  FloatingTextView,
  LightningArcFxView,
  ParticleFxView,
  ShockwaveFxView,
};

export const ARENA_WIDTH = 1280;
export const ARENA_HEIGHT = 720;
export const WORLD_WIDTH = 3200;
export const WORLD_HEIGHT = 1800;
export const CORE_X = WORLD_WIDTH * 0.5;
export const CORE_Y = WORLD_HEIGHT * 0.5;
export const CORE_RADIUS = 40;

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
  leeched: Uint8Array;
  painted: Uint8Array;
  isElite: Uint8Array;
  isBoss: Uint8Array;
  isSniper: Uint8Array;
  speed: Float32Array;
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
  ptype: Uint8Array; // 0 = dart, 1 = mine, 2 = fire zone, 3 = enemy void bolt
}

export interface DiveTelegraphView {
  count: number;
  x1: Float32Array;
  y1: Float32Array;
  x2: Float32Array;
  y2: Float32Array;
  ratio: Float32Array;
}

export interface FlightTrailView {
  count: number;
  x1: Float32Array;
  y1: Float32Array;
  x2: Float32Array;
  y2: Float32Array;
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

/** Pre-allocated SoA view for autonomous operator companions, turrets, coil pylons, and orbital saws. */
export interface TurretSoAView {
  count: number;
  x: Float32Array;
  y: Float32Array;
  angle: Float32Array;
  radius: Float32Array;
  r: Float32Array;
  g: Float32Array;
  b: Float32Array;
  kind: Uint8Array; // 0 = rotary turret, 1 = coil pylon, 2 = harvester seeker, 3 = thermal sentry, 4 = orbital saw
  lockedPaint: Uint8Array;
  recoil: Float32Array;
  muzzleFlash: Float32Array;
}

/** Pre-allocated SoA view for Void Sniper laser sightlines tightening before discharge. */
export interface SniperBeamView {
  count: number;
  x1: Float32Array;
  y1: Float32Array;
  x2: Float32Array;
  y2: Float32Array;
  chargeRatio: Float32Array;
}

/** Pre-allocated SoA view for continuous thermal beams and mortar telegraphs. */
export interface BeamFxView {
  count: number;
  x1: Float32Array;
  y1: Float32Array;
  x2: Float32Array;
  y2: Float32Array;
  width: Float32Array;
  r: Float32Array;
  g: Float32Array;
  b: Float32Array;
  alpha: Float32Array;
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
  shaderConfig?: ShaderConfig;
  decorations?: readonly DecorationProp[];
  showDecorations?: boolean;
  themeId?: ThemeId;
}

export interface EngineRenderFrame {
  phase: RunPhase;
  cameraX: number;
  cameraY: number;
  cameraZoom: number;
  shakeX: number;
  shakeY: number;
  cursorX: number;
  cursorY: number;
  scannerRadius: number;
  vacuumRadius: number;
  overclockReadyRatio: number;
  overclockHoldChargeRatio: number;
  overclockHoldActive: boolean;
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
  particles: ParticleFxView;
  drones: DroneFxView;
  turrets: TurretSoAView;
  beams: BeamFxView;
  sniperBeams: SniperBeamView;
  floatingTexts: FloatingTextView;
  corruptorTethers: CorruptorTetherView;
  diveTelegraphs: DiveTelegraphView;
  flightTrails: FlightTrailView;
}
