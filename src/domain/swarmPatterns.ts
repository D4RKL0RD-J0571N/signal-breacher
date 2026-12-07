// Pure TypeScript Galaga / Astro-Avenger Armada Pattern Definitions & Parametric Curves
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
  | 'return_to_formation'
  | 'orbit_patrol'
  | 'slingshot';

export type ArmadaFormationShape =
  | 'crescent'
  | 'v_wedge'
  | 'broadside'
  | 'sniper_screen'
  | 'escort_arc';

export interface SquadTemplate {
  patternId: SwarmPatternId;
  formationShape: ArmadaFormationShape;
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

export interface FormationSlotOffset {
  angleOffset: number;
  radialOffset: number;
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
 * Computes deterministic angular & radial slot offsets so each ship docks cleanly
 * into a multi-rank Galaga / Astro-Avenger armada formation.
 */
export function computeFormationSlotOffset(
  shape: ArmadaFormationShape,
  memberIndex: number,
  memberCount: number
): FormationSlotOffset {
  const mid = (memberCount - 1) * 0.5;
  const centered = memberIndex - mid;

  switch (shape) {
    case 'v_wedge': {
      // Point flagship in front (-46px), wings sweep back symmetrically like Astro Avenger V-wings
      const rank = Math.ceil(memberIndex / 2);
      const side = memberIndex === 0 ? 0 : memberIndex % 2 === 1 ? -1 : 1;
      return {
        angleOffset: side * rank * 0.16,
        radialOffset: -46 + rank * 38,
      };
    }
    case 'broadside': {
      // Disciplined 2-rank wall: heavy Bastions in front row, gunship Raiders behind
      const frontCount = Math.min(2, Math.max(1, Math.floor(memberCount / 2)));
      if (memberIndex < frontCount) {
        const fMid = (frontCount - 1) * 0.5;
        return {
          angleOffset: (memberIndex - fMid) * 0.22,
          radialOffset: -36,
        };
      }
      const backIdx = memberIndex - frontCount;
      const backCount = Math.max(1, memberCount - frontCount);
      const bMid = (backCount - 1) * 0.5;
      return {
        angleOffset: (backIdx - bMid) * 0.19,
        radialOffset: 34,
      };
    }
    case 'sniper_screen': {
      // Snipers anchor rear overwatch (+30px); escort Raiders form protective front arc (-54px)
      if (memberIndex === 0) {
        return { angleOffset: 0, radialOffset: 24 };
      }
      const escSide = memberIndex % 2 === 1 ? -1 : 1;
      const escTier = Math.ceil(memberIndex / 2);
      return {
        angleOffset: escSide * (0.14 + (escTier - 1) * 0.12),
        radialOffset: -58 + (escTier - 1) * 20,
      };
    }
    case 'escort_arc': {
      return {
        angleOffset: centered * 0.2,
        radialOffset: Math.abs(centered) * 18 - 18,
      };
    }
    case 'crescent':
    default: {
      // Classic 2-row Galaga battle crescent (alternating front/rear ranks curving toward AEGIS-9)
      const isBackRow = memberIndex % 2 === 1;
      const rowIndex = Math.floor(memberIndex / 2);
      const rowCount = Math.ceil(memberCount / 2);
      const rMid = (rowCount - 1) * 0.5;
      const col = rowIndex - rMid + (isBackRow ? 0.35 : -0.15);
      return {
        angleOffset: col * 0.19,
        radialOffset: (isBackRow ? 34 : -26) + Math.abs(col) * 14,
      };
    }
  }
}

/**
 * Computes a smooth Galaga-style swoop Bezier from an arena edge/corner into an outer armada slot.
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
  const margin = 42;
  let p0x = margin;
  let p0y = margin;
  if (edge === 0) {
    p0x = arenaW * (sweepSide > 0 ? 0.24 : 0.76);
    p0y = margin;
  } else if (edge === 1) {
    p0x = arenaW - margin;
    p0y = arenaH * (sweepSide > 0 ? 0.24 : 0.76);
  } else if (edge === 2) {
    p0x = arenaW * (sweepSide > 0 ? 0.76 : 0.24);
    p0y = arenaH - margin;
  } else {
    p0x = margin;
    p0y = arenaH * (sweepSide > 0 ? 0.76 : 0.24);
  }

  const p3x = Math.max(120, Math.min(arenaW - 120, coreX + Math.cos(targetAngle) * formRadius));
  const p3y = Math.max(
    110,
    Math.min(arenaH - 110, coreY + Math.sin(targetAngle) * (formRadius * 0.76))
  );
  const tangX = -Math.sin(targetAngle) * sweepSide;
  const tangY = Math.cos(targetAngle) * sweepSide;

  const tangentScale = Math.max(1, arenaW / 1280) * 0.56;
  const p1x = p0x * 0.45 + coreX * 0.55 + tangX * 210 * tangentScale;
  const p1y = p0y * 0.45 + coreY * 0.55 + tangY * 155 * tangentScale;
  const p2x = p3x + tangX * 145 * tangentScale;
  const p2y = p3y + tangY * 110 * tangentScale;

  return { p0x, p0y, p1x, p1y, p2x, p2y, p3x, p3y };
}

/**
 * Computes velocity for a Galaga / Astro-Avenger curving dive-strafe pass toward AEGIS-9.
 */
export function computeDiveSpiralVelocity(
  dxToCore: number,
  dyToCore: number,
  distToCore: number,
  baseSpeed: number,
  ageSec: number,
  phase: number,
  strafeBank = 0
): { vx: number; vy: number } {
  const inv = 1 / Math.max(1, distToCore);
  const nx = dxToCore * inv;
  const ny = dyToCore * inv;
  const curl = Math.sin(ageSec * 4.8 + phase) * 52 + strafeBank * 58;
  const diveSpd = baseSpeed * 1.48;
  return {
    vx: nx * diveSpd - ny * curl,
    vy: ny * diveSpd + nx * curl,
  };
}

/**
 * Selects a coordinated Galaga / Astro-Avenger armada template for the given stage.
 */
export function pickSquadTemplateForStage(stage: number, roll: number): SquadTemplate {
  if (stage <= 1) {
    if (roll < 0.54) {
      return {
        patternId: 'galaga_arc_dive',
        formationShape: 'crescent',
        members: ['square', 'square', 'square', 'square', 'square', 'square'],
        staggerSec: 0.18,
        entryDurSec: 2.35,
        holdDurSec: 16.5,
        formRadius: 480,
      };
    }
    if (roll < 0.84) {
      return {
        patternId: 'phalanx_wedge',
        formationShape: 'v_wedge',
        members: ['hex', 'square', 'square', 'square', 'square'],
        staggerSec: 0.2,
        entryDurSec: 2.3,
        holdDurSec: 18.0,
        formRadius: 515,
      };
    }
    return {
      patternId: 'slingshot_raid',
      formationShape: 'escort_arc',
      members: ['gold', 'square', 'square'],
      staggerSec: 0.22,
      entryDurSec: 2.1,
      holdDurSec: 12.0,
      formRadius: 455,
    };
  }

  if (stage === 2) {
    if (roll < 0.34) {
      return {
        patternId: 'galaga_arc_dive',
        formationShape: 'crescent',
        members: ['square', 'square', 'square', 'square', 'square', 'square'],
        staggerSec: 0.17,
        entryDurSec: 2.3,
        holdDurSec: 15.5,
        formRadius: 475,
      };
    }
    if (roll < 0.64) {
      return {
        patternId: 'phalanx_wedge',
        formationShape: 'broadside',
        members: ['hex', 'hex', 'square', 'square', 'square'],
        staggerSec: 0.2,
        entryDurSec: 2.25,
        holdDurSec: 17.5,
        formRadius: 495,
      };
    }
    if (roll < 0.88) {
      return {
        patternId: 'orbital_pylon',
        formationShape: 'sniper_screen',
        members: ['corruptor', 'square', 'square'],
        staggerSec: 0.22,
        entryDurSec: 2.3,
        holdDurSec: 16.0,
        formRadius: 610,
      };
    }
    return {
      patternId: 'slingshot_raid',
      formationShape: 'escort_arc',
      members: ['gold', 'gold', 'square'],
      staggerSec: 0.24,
      entryDurSec: 2.0,
      holdDurSec: 11.0,
      formRadius: 440,
    };
  }

  if (roll < 0.32) {
    return {
      patternId: 'galaga_arc_dive',
      formationShape: 'crescent',
      members: ['square', 'square', 'square', 'square', 'square', 'square', 'square'],
      staggerSec: 0.16,
      entryDurSec: 2.2,
      holdDurSec: 14.5,
      formRadius: 470,
    };
  }
  if (roll < 0.62) {
    return {
      patternId: 'phalanx_wedge',
      formationShape: 'v_wedge',
      members: ['hex', 'hex', 'square', 'square', 'square', 'square'],
      staggerSec: 0.19,
      entryDurSec: 2.2,
      holdDurSec: 16.5,
      formRadius: 485,
    };
  }
  if (roll < 0.88) {
    return {
      patternId: 'orbital_pylon',
      formationShape: 'sniper_screen',
      members:
        stage >= 4
          ? ['corruptor', 'corruptor', 'square', 'square']
          : ['corruptor', 'square', 'square'],
      staggerSec: 0.22,
      entryDurSec: 2.25,
      holdDurSec: 16.0,
      formRadius: 620,
    };
  }
  return {
    patternId: 'slingshot_raid',
    formationShape: 'escort_arc',
    members: ['gold', 'square', 'square'],
    staggerSec: 0.22,
    entryDurSec: 2.0,
    holdDurSec: 11.0,
    formRadius: 445,
  };
}
