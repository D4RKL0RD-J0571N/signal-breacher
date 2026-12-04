// Pure TypeScript Galaga/Spacewar Swarm Pattern Definitions & Parametric Curves
import type { NodeArchetype } from './breachDomain';

export type SwarmPatternId =
  | 'galaga_arc_dive'
  | 'phalanx_wedge'
  | 'slingshot_raid'
  | 'orbital_pylon'
  | 'warden_escort';

export type SquadFlightPhase =
  | 'direct'
  | 'entry_curve'
  | 'formation_hold'
  | 'dive_telegraph'
  | 'dive_attack'
  | 'orbit_patrol'
  | 'slingshot';

export interface SquadTemplate {
  patternId: SwarmPatternId;
  members: readonly NodeArchetype[];
  staggerSec: number;
  entryDurSec: number;
  holdDurSec: number;
  formRadius: number;
}

export interface EntryBezierPoints {
  p0x: number;
  p0y: number;
  p1x: number;
  p1y: number;
  p2x: number;
  p2y: number;
  p3x: number;
  p3y: number;
}

/**
 * Evaluates a 1D cubic Bezier coordinate for normalized t in [0, 1].
 */
export function evalCubicBezierScalar(
  p0: number,
  p1: number,
  p2: number,
  p3: number,
  t: number
): number {
  const u = 1 - t;
  const uu = u * u;
  const tt = t * t;
  return uu * u * p0 + 3 * uu * t * p1 + 3 * u * tt * p2 + tt * t * p3;
}

/**
 * Computes a smooth Galaga-style swoop Bezier from an arena edge/corner into an outer orbital slot.
 */
export function computeEntryBezierPoints(
  edge: number,
  targetAngle: number,
  formRadius: number,
  sweepSide: number,
  arenaW: number,
  arenaH: number,
  coreX: number,
  coreY: number
): EntryBezierPoints {
  const margin = 28;
  let p0x = margin;
  let p0y = margin;
  if (edge === 0) {
    p0x = arenaW * (sweepSide > 0 ? 0.22 : 0.78);
    p0y = margin;
  } else if (edge === 1) {
    p0x = arenaW - margin;
    p0y = arenaH * (sweepSide > 0 ? 0.24 : 0.76);
  } else if (edge === 2) {
    p0x = arenaW * (sweepSide > 0 ? 0.78 : 0.22);
    p0y = arenaH - margin;
  } else {
    p0x = margin;
    p0y = arenaH * (sweepSide > 0 ? 0.76 : 0.24);
  }

  const p3x = coreX + Math.cos(targetAngle) * formRadius;
  const p3y = coreY + Math.sin(targetAngle) * (formRadius * 0.78);
  const tangX = -Math.sin(targetAngle) * sweepSide;
  const tangY = Math.cos(targetAngle) * sweepSide;

  const p1x = p0x * 0.45 + coreX * 0.55 + tangX * 195;
  const p1y = p0y * 0.45 + coreY * 0.55 + tangY * 145;
  const p2x = p3x + tangX * 130;
  const p2y = p3y + tangY * 95;

  return { p0x, p0y, p1x, p1y, p2x, p2y, p3x, p3y };
}

/**
 * Computes velocity for a Galaga sinusoidal dive toward the Core.
 */
export function computeDiveSpiralVelocity(
  dxToCore: number,
  dyToCore: number,
  distToCore: number,
  baseSpeed: number,
  ageSec: number,
  phase: number
): { vx: number; vy: number } {
  const inv = 1 / Math.max(1, distToCore);
  const nx = dxToCore * inv;
  const ny = dyToCore * inv;
  const curl = Math.sin(ageSec * 5.2 + phase) * 44;
  const diveSpd = baseSpeed * 1.45;
  return {
    vx: nx * diveSpd - ny * curl,
    vy: ny * diveSpd + nx * curl,
  };
}

/**
 * Selects a coordinated squadron template for the given stage and deterministic roll in [0, 1).
 */
export function pickSquadTemplateForStage(stage: number, roll: number): SquadTemplate {
  if (stage <= 1) {
    if (roll < 0.65) {
      return {
        patternId: 'galaga_arc_dive',
        members: ['square', 'square', 'square', 'square'],
        staggerSec: 0.22,
        entryDurSec: 2.3,
        holdDurSec: 2.6,
        formRadius: 295,
      };
    }
    return {
      patternId: 'slingshot_raid',
      members: ['gold'],
      staggerSec: 0.25,
      entryDurSec: 1.5,
      holdDurSec: 0,
      formRadius: 255,
    };
  }

  if (stage === 2) {
    if (roll < 0.45) {
      return {
        patternId: 'galaga_arc_dive',
        members: ['square', 'square', 'square', 'square', 'square'],
        staggerSec: 0.2,
        entryDurSec: 2.2,
        holdDurSec: 2.4,
        formRadius: 285,
      };
    }
    if (roll < 0.84) {
      return {
        patternId: 'phalanx_wedge',
        members: ['hex', 'square', 'square'],
        staggerSec: 0.26,
        entryDurSec: 2.0,
        holdDurSec: 1.8,
        formRadius: 270,
      };
    }
    return {
      patternId: 'slingshot_raid',
      members: ['gold', 'gold'],
      staggerSec: 0.3,
      entryDurSec: 1.4,
      holdDurSec: 0,
      formRadius: 250,
    };
  }

  if (roll < 0.38) {
    return {
      patternId: 'galaga_arc_dive',
      members: ['square', 'square', 'square', 'square', 'square', 'square'],
      staggerSec: 0.19,
      entryDurSec: 2.1,
      holdDurSec: 2.2,
      formRadius: 280,
    };
  }
  if (roll < 0.64) {
    return {
      patternId: 'phalanx_wedge',
      members: ['hex', 'hex', 'square', 'square'],
      staggerSec: 0.24,
      entryDurSec: 2.0,
      holdDurSec: 1.6,
      formRadius: 265,
    };
  }
  if (roll < 0.88) {
    return {
      patternId: 'orbital_pylon',
      members: stage >= 4 ? ['corruptor', 'corruptor'] : ['corruptor'],
      staggerSec: 0.28,
      entryDurSec: 2.0,
      holdDurSec: 0,
      formRadius: 255,
    };
  }
  return {
    patternId: 'slingshot_raid',
    members: ['gold'],
    staggerSec: 0.25,
    entryDurSec: 1.4,
    holdDurSec: 0,
    formRadius: 255,
  };
}
