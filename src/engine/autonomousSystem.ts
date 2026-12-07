// Zero-GC Autonomous Companion, Turret Targeting & Telemetry Paint Synergy Module
import type { BeamFxView, TurretSoAView } from '../renderer/rendererTypes';
import { CORE_X, CORE_Y } from '../renderer/rendererTypes';
import type { NodeSlot } from './swarmSimulation';

export const MAX_TURRETS = 24;
export const MAX_BEAMS = 32;
export const PAINT_DURATION_SEC = 2.5;

export interface ActiveBeamSlot {
  active: boolean;
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  width: number;
  age: number;
  duration: number;
  r: number;
  g: number;
  b: number;
}

export function createEmptyBeamSlot(): ActiveBeamSlot {
  return {
    active: false,
    x1: 0,
    y1: 0,
    x2: 0,
    y2: 0,
    width: 3,
    age: 0,
    duration: 0.2,
    r: 1,
    g: 0.5,
    b: 0.2,
  };
}

/** Sweeps cursor Scanner over enemies to apply Telemetry Paint focus locks (supports Recon duration bonus). */
export function applyTelemetryPaintSweep(
  nodes: readonly NodeSlot[],
  cursorX: number,
  cursorY: number,
  scannerRadius: number,
  maxNodes: number,
  paintDurationSec = PAINT_DURATION_SEC
): number {
  let newlyPainted = 0;
  const reach = scannerRadius * 1.15;
  for (let i = 0; i < maxNodes; i++) {
    const n = nodes[i];
    if (!n.active || n.dissolving) continue;
    const dx = n.x - cursorX;
    const dy = n.y - cursorY;
    const r = reach + n.radius;
    if (dx * dx + dy * dy <= r * r) {
      if (n.paintTimer <= 0.1) newlyPainted++;
      n.paintTimer = Math.max(n.paintTimer, paintDurationSec);
    }
  }
  return newlyPainted;
}

/** Finds highest-priority enemy for autonomous turrets/companions (Painted foes prioritized cleanly). */
export function findBestAutonomousTarget(
  nodes: readonly NodeSlot[],
  originX: number,
  originY: number,
  maxRange: number,
  maxNodes: number
): number {
  let bestIdx = -1;
  let bestScore = Infinity;
  const maxRangeSq = maxRange * maxRange;

  for (let i = 0; i < maxNodes; i++) {
    const n = nodes[i];
    if (!n.active || n.dissolving) continue;
    const dx = n.x - originX;
    const dy = n.y - originY;
    const dSq = dx * dx + dy * dy;
    if (dSq > maxRangeSq) continue;

    // Actively painted foes receive strong targeting priority even at longer range
    const effectiveScore = n.paintTimer > 0 ? dSq * 0.28 : dSq;
    if (effectiveScore < bestScore) {
      bestScore = effectiveScore;
      bestIdx = i;
    }
  }
  return bestIdx;
}

/** Writes perimeter station turret mount coordinates, recoil & muzzle flash into SoA buffers. */
export function writeTurretSoAEntry(
  soa: TurretSoAView,
  writeIdx: number,
  x: number,
  y: number,
  angle: number,
  radius: number,
  r: number,
  g: number,
  b: number,
  kind: 0 | 1 | 2 | 3 | 4,
  lockedPaint: boolean,
  recoil = 0,
  muzzleFlash = 0
): number {
  if (writeIdx >= MAX_TURRETS) return writeIdx;
  soa.x[writeIdx] = x;
  soa.y[writeIdx] = y;
  soa.angle[writeIdx] = angle;
  soa.radius[writeIdx] = radius;
  soa.r[writeIdx] = r;
  soa.g[writeIdx] = g;
  soa.b[writeIdx] = b;
  soa.kind[writeIdx] = kind;
  soa.lockedPaint[writeIdx] = lockedPaint ? 1 : 0;
  soa.recoil[writeIdx] = recoil;
  soa.muzzleFlash[writeIdx] = muzzleFlash;
  return writeIdx + 1;
}

/** Advances active thermal/laser beam lifetimes inside simulation step (freezes cleanly when paused). */
export function stepBeams(beams: readonly ActiveBeamSlot[], dt: number): void {
  for (let i = 0; i < beams.length; i++) {
    const slot = beams[i];
    if (!slot.active) continue;
    slot.age += dt;
    if (slot.age >= slot.duration) {
      slot.active = false;
    }
  }
}

/** Fills zero-GC BeamFxView buffer from currently active beam slots without mutating timers. */
export function fillBeamsSoA(beams: readonly ActiveBeamSlot[], soa: BeamFxView): void {
  let count = 0;
  for (let i = 0; i < beams.length; i++) {
    const slot = beams[i];
    if (!slot.active) continue;
    if (count < MAX_BEAMS) {
      soa.x1[count] = slot.x1;
      soa.y1[count] = slot.y1;
      soa.x2[count] = slot.x2;
      soa.y2[count] = slot.y2;
      soa.width[count] = slot.width;
      soa.r[count] = slot.r;
      soa.g[count] = slot.g;
      soa.b[count] = slot.b;
      soa.alpha[count] = Math.max(0, 1 - slot.age / slot.duration);
      count++;
    }
  }
  soa.count = count;
}

/** Steps active thermal/laser beam lifetimes and fills zero-GC BeamFxView buffer. */
export function stepAndFillBeams(
  beams: readonly ActiveBeamSlot[],
  soa: BeamFxView,
  dt: number
): void {
  stepBeams(beams, dt);
  fillBeamsSoA(beams, soa);
}

/** Computes crisp Core orbit turret ring position without allocations. */
export function computeOrbitCoord(
  index: number,
  total: number,
  orbitRadius: number,
  spinAngle: number
): { x: number; y: number } {
  const theta = spinAngle + (index * Math.PI * 2) / Math.max(1, total);
  return {
    x: CORE_X + Math.cos(theta) * orbitRadius,
    y: CORE_Y + Math.sin(theta) * (orbitRadius * 0.78),
  };
}
