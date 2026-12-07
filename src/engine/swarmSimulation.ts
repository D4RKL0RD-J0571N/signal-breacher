// Deterministic 0-GC Galaga/Spacewar Squadron Choreography & Trail Simulation
import type { NodeArchetype } from '../domain/breachDomain';
import {
  computeDiveSpiralVelocity,
  computeEntryBezierPoints,
  evalCubicBezierScalar,
  type SquadFlightPhase,
  type SquadTemplate,
  type SwarmPatternId,
} from '../domain/swarmPatterns';
import {
  CORE_RADIUS,
  CORE_X,
  CORE_Y,
  WORLD_HEIGHT,
  WORLD_WIDTH,
  type DiveTelegraphView,
  type FlightTrailView,
} from '../renderer/rendererTypes';
import { lerpAngle } from '../utils/math';

export const MAX_NODES = 128;
export const MAX_PENDING_SPAWNS = 24;
export const MAX_FLIGHT_TRAILS = MAX_NODES * 3;
export const DIVE_TELEGRAPH_DUR = 0.75;
export const SNIPER_CHARGE_DUR_SEC = 1.4;

export interface NodeSlot {
  active: boolean;
  dissolving: boolean;
  dissolveAge: number;
  archetype: NodeArchetype;
  kindNum: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  rotation: number;
  rotSpeed: number;
  phase: number;
  hp: number;
  maxHp: number;
  armor: number;
  baseShards: number;
  xpYield: number;
  coreDamage: number;
  hitStopSec: number;
  flashTimer: number;
  scalePunch: number;
  corruptorContactSec: number;
  tetherChargeSec: number;
  ageSec: number;
  isElite: boolean;
  isBoss: boolean;
  shockTimer: number;
  freezeTimer: number;
  fireTimer: number;
  fireStacks: number;
  fireTickAccum: number;
  corruptionTimer: number;
  corruptionStacks: number;
  corruptionTickAccum: number;
  leechTimer: number;
  leechStacks: number;
  paintTimer: number;
  bossPhase: 1 | 2 | 3;
  bossShieldTimer: number;
  bossExposedTimer: number;
  bossChannelTimer: number;
  bossShockIcd: number;
  bossSpawnTimer: number;
  bossEnraged: boolean;
  // Squadron flight choreography & 4-point trail ring
  flightPhase: SquadFlightPhase;
  patternId: SwarmPatternId;
  curveT: number;
  curveDur: number;
  p0x: number;
  p0y: number;
  p1x: number;
  p1y: number;
  p2x: number;
  p2y: number;
  p3x: number;
  p3y: number;
  formAngle: number;
  formRadius: number;
  holdTimer: number;
  telegraphTimer: number;
  boltCooldown: number;
  canShoot: boolean;
  isSniper: boolean;
  aimChargeSec: number;
  trailX0: number;
  trailY0: number;
  trailX1: number;
  trailY1: number;
  trailX2: number;
  trailY2: number;
  trailX3: number;
  trailY3: number;
  trailCount: number;
  trailSampleAccum: number;
}

export interface PendingSquadSpawnSlot {
  active: boolean;
  delaySec: number;
  archetype: NodeArchetype;
  patternId: SwarmPatternId;
  edge: number;
  targetAngle: number;
  formRadius: number;
  sweepSide: number;
  entryDurSec: number;
  holdDurSec: number;
}

export interface PatternStepOutcome {
  hitCore: boolean;
  fireBoltCount: number;
  fireSpread: number;
  fireSniperLance: boolean;
}

/** Allocates a blank pre-sized NodeSlot with zero runtime heap churn. */
export function createEmptyNodeSlot(): NodeSlot {
  return {
    active: false,
    dissolving: false,
    dissolveAge: 0,
    archetype: 'square',
    kindNum: 0,
    x: 0,
    y: 0,
    vx: 0,
    vy: 0,
    radius: 14,
    rotation: 0,
    rotSpeed: 0,
    phase: 0,
    hp: 18,
    maxHp: 18,
    armor: 0,
    baseShards: 2,
    xpYield: 5,
    coreDamage: 8,
    hitStopSec: 0,
    flashTimer: 0,
    scalePunch: 1,
    corruptorContactSec: 0,
    tetherChargeSec: 0,
    ageSec: 0,
    isElite: false,
    isBoss: false,
    shockTimer: 0,
    freezeTimer: 0,
    fireTimer: 0,
    fireStacks: 0,
    fireTickAccum: 0,
    corruptionTimer: 0,
    corruptionStacks: 0,
    corruptionTickAccum: 0,
    leechTimer: 0,
    leechStacks: 0,
    paintTimer: 0,
    bossPhase: 1,
    bossShieldTimer: 0,
    bossExposedTimer: 0,
    bossChannelTimer: 0,
    bossShockIcd: 0,
    bossSpawnTimer: 0,
    bossEnraged: false,
    flightPhase: 'direct',
    patternId: 'galaga_arc_dive',
    curveT: 0,
    curveDur: 2,
    p0x: 0,
    p0y: 0,
    p1x: 0,
    p1y: 0,
    p2x: 0,
    p2y: 0,
    p3x: 0,
    p3y: 0,
    formAngle: 0,
    formRadius: 260,
    holdTimer: 2,
    telegraphTimer: 0,
    boltCooldown: 4.5,
    canShoot: false,
    isSniper: false,
    aimChargeSec: 0,
    trailX0: 0,
    trailY0: 0,
    trailX1: 0,
    trailY1: 0,
    trailX2: 0,
    trailY2: 0,
    trailX3: 0,
    trailY3: 0,
    trailCount: 0,
    trailSampleAccum: 0,
  };
}

/** Allocates a pre-sized pending squadron spawn queue slot. */
export function createEmptyPendingSpawnSlot(): PendingSquadSpawnSlot {
  return {
    active: false,
    delaySec: 0,
    archetype: 'square',
    patternId: 'galaga_arc_dive',
    edge: 0,
    targetAngle: 0,
    formRadius: 270,
    sweepSide: 1,
    entryDurSec: 2,
    holdDurSec: 2,
  };
}

/** Resets flight and trail state to direct movement (default for manual/test spawns). */
export function resetNodeFlightState(slot: NodeSlot): void {
  slot.flightPhase = 'direct';
  slot.patternId = 'galaga_arc_dive';
  slot.curveT = 0;
  slot.curveDur = 2;
  slot.formAngle = Math.atan2(slot.y - CORE_Y, slot.x - CORE_X);
  slot.formRadius = 380;
  slot.holdTimer = 0;
  slot.telegraphTimer = 0;
  slot.boltCooldown = 4.2;
  slot.canShoot = false;
  slot.isSniper = false;
  slot.aimChargeSec = 0;
  slot.trailCount = 0;
  slot.trailSampleAccum = 0;
  slot.paintTimer = 0;
  slot.leechTimer = 0;
  slot.leechStacks = 0;
}

/** Configures a newly spawned node with a cubic Bezier Galaga entry curve. */
export function configurePatternNode(
  slot: NodeSlot,
  patternId: SwarmPatternId,
  edge: number,
  targetAngle: number,
  formRadius: number,
  sweepSide: number,
  entryDurSec: number,
  holdDurSec: number
): void {
  const pts = computeEntryBezierPoints(
    edge,
    targetAngle,
    formRadius,
    sweepSide,
    WORLD_WIDTH,
    WORLD_HEIGHT,
    CORE_X,
    CORE_Y
  );
  slot.flightPhase = 'entry_curve';
  slot.patternId = patternId;
  slot.curveT = 0;
  slot.curveDur = Math.max(0.5, entryDurSec);
  slot.p0x = pts.p0x;
  slot.p0y = pts.p0y;
  slot.p1x = pts.p1x;
  slot.p1y = pts.p1y;
  slot.p2x = pts.p2x;
  slot.p2y = pts.p2y;
  slot.p3x = pts.p3x;
  slot.p3y = pts.p3y;
  slot.x = pts.p0x;
  slot.y = pts.p0y;
  slot.formAngle = targetAngle;
  slot.formRadius = formRadius;
  slot.holdTimer = holdDurSec;
  slot.telegraphTimer = 0;
  slot.boltCooldown = slot.isElite ? 4.4 : 4.2;
  slot.trailCount = 1;
  slot.trailX0 = pts.p0x;
  slot.trailY0 = pts.p0y;
}

/** Queues all members of a squadron template for staggered Bezier entry. */
export function queueSquadronSpawns(
  queue: PendingSquadSpawnSlot[],
  template: SquadTemplate,
  edge: number,
  baseAngle: number,
  sweepSide: number,
  spawnMember: (slot: PendingSquadSpawnSlot) => void
): void {
  const count = template.members.length;
  for (let m = 0; m < count; m++) {
    const spread = (m - (count - 1) * 0.5) * 0.24;
    const item: PendingSquadSpawnSlot = {
      active: true,
      delaySec: m * template.staggerSec,
      archetype: template.members[m],
      patternId: template.patternId,
      edge,
      targetAngle: baseAngle + spread,
      formRadius: template.formRadius + (m % 2) * 24,
      sweepSide,
      entryDurSec: template.entryDurSec,
      holdDurSec: template.holdDurSec + m * 0.35,
    };

    if (item.delaySec <= 0.001) {
      spawnMember(item);
    } else {
      pushPendingSpawn(queue, item);
    }
  }
}

function pushPendingSpawn(queue: PendingSquadSpawnSlot[], next: PendingSquadSpawnSlot): void {
  for (let i = 0; i < queue.length; i++) {
    if (!queue[i].active) {
      Object.assign(queue[i], next);
      return;
    }
  }
}

/** Advances queued squadron arrivals and spawns members whose delay expires. */
export function stepPendingSquadSpawns(
  queue: PendingSquadSpawnSlot[],
  simDt: number,
  canSpawn: () => boolean,
  spawnMember: (slot: PendingSquadSpawnSlot) => void
): void {
  for (let i = 0; i < queue.length; i++) {
    const item = queue[i];
    if (!item.active) continue;
    item.delaySec -= simDt;
    if (item.delaySec <= 0) {
      if (canSpawn()) spawnMember(item);
      item.active = false;
    }
  }
}

function sampleNodeTrail(node: NodeSlot, simDt: number): void {
  node.trailSampleAccum += simDt;
  if (node.trailSampleAccum < 0.055) return;
  node.trailSampleAccum = 0;
  node.trailX3 = node.trailX2;
  node.trailY3 = node.trailY2;
  node.trailX2 = node.trailX1;
  node.trailY2 = node.trailY1;
  node.trailX1 = node.trailX0;
  node.trailY1 = node.trailY0;
  node.trailX0 = node.x;
  node.trailY0 = node.y;
  if (node.trailCount < 4) node.trailCount++;
}

function orientNodeToward(
  node: NodeSlot,
  targetAngle: number,
  turnRate: number,
  simDt: number
): void {
  const spriteOffset = node.archetype === 'gold' ? Math.PI * 0.5 : 0;
  node.rotation = lerpAngle(
    node.rotation,
    targetAngle + spriteOffset,
    Math.min(1, simDt * turnRate)
  );
}

function stepEntryCurve(node: NodeSlot, simDt: number, slowMult: number): void {
  node.curveT = Math.min(1, node.curveT + (simDt * slowMult) / node.curveDur);
  const nx = evalCubicBezierScalar(node.p0x, node.p1x, node.p2x, node.p3x, node.curveT);
  const ny = evalCubicBezierScalar(node.p0y, node.p1y, node.p2y, node.p3y, node.curveT);
  const invDt = 1 / Math.max(0.001, simDt);
  node.vx = (nx - node.x) * invDt;
  node.vy = (ny - node.y) * invDt;
  node.x = nx;
  node.y = ny;
  if (Math.hypot(node.vx, node.vy) > 1) {
    orientNodeToward(node, Math.atan2(node.vy, node.vx), 10, simDt);
  }
  sampleNodeTrail(node, simDt);

  if (node.curveT < 1) return;
  if (node.archetype === 'gold') {
    node.flightPhase = 'slingshot';
  } else if (node.archetype === 'corruptor' || node.isElite) {
    node.flightPhase = 'orbit_patrol';
  } else {
    node.flightPhase = 'formation_hold';
  }
}

function stepFormationHold(node: NodeSlot, simDt: number, slowMult: number): void {
  const dir = node.phase > Math.PI ? -1 : 1;
  node.formAngle += 0.34 * dir * simDt * slowMult;
  const rBreath = node.formRadius + Math.sin(node.ageSec * 2.4 + node.phase) * 9;
  const tx = CORE_X + Math.cos(node.formAngle) * rBreath;
  const ty = CORE_Y + Math.sin(node.formAngle) * (rBreath * 0.78);
  const blend = Math.min(1, simDt * 5.5);
  node.x += (tx - node.x) * blend;
  node.y += (ty - node.y) * blend;
  orientNodeToward(node, Math.atan2(CORE_Y - node.y, CORE_X - node.x), 8, simDt);
  node.holdTimer -= simDt * slowMult;

  if (node.holdTimer <= 0) {
    if (node.archetype === 'hex') {
      node.flightPhase = 'direct';
    } else {
      node.flightPhase = 'dive_telegraph';
      node.telegraphTimer = DIVE_TELEGRAPH_DUR;
    }
  }
}

function stepSlingshot(
  node: NodeSlot,
  simDt: number,
  slowMult: number,
  cursorX: number,
  cursorY: number
): void {
  const tAng = node.formAngle + node.ageSec * 0.9;
  const tx = CORE_X + Math.cos(tAng) * 440;
  const ty = CORE_Y + Math.sin(tAng * 2) * 280;
  let vx = (tx - node.x) * 1.4;
  let vy = (ty - node.y) * 1.4;

  const dxC = node.x - cursorX;
  const dyC = node.y - cursorY;
  const distCursor = Math.hypot(dxC, dyC);
  if (distCursor < 175 && distCursor > 1e-4) {
    vx += (dxC / distCursor) * 165;
    vy += (dyC / distCursor) * 165;
  }

  const spd = Math.hypot(vx, vy) || 1;
  const cap = 128 * slowMult;
  if (spd > cap) {
    vx = (vx / spd) * cap;
    vy = (vy / spd) * cap;
  }
  node.vx = vx;
  node.vy = vy;
  node.x = Math.max(40, Math.min(WORLD_WIDTH - 40, node.x + vx * simDt));
  node.y = Math.max(40, Math.min(WORLD_HEIGHT - 40, node.y + vy * simDt));
  if (Math.hypot(vx, vy) > 1) {
    orientNodeToward(node, Math.atan2(vy, vx), 9, simDt);
  }
  sampleNodeTrail(node, simDt);
}

function stepOrbitPatrol(
  node: NodeSlot,
  simDt: number,
  baseSpd: number,
  slowMult: number,
  out: PatternStepOutcome
): void {
  const dir = node.phase > Math.PI ? -1 : 1;
  if (node.archetype === 'elite_vortex') {
    const t = node.ageSec * 0.72 + node.phase;
    const tx = CORE_X + Math.cos(t) * 420;
    const ty = CORE_Y + Math.sin(t * 2) * 260;
    node.vx = (tx - node.x) * 2.2 * slowMult;
    node.vy = (ty - node.y) * 2.2 * slowMult;
  } else {
    const targetR = node.isSniper
      ? 760 + (node.phase / (Math.PI * 2)) * 280
      : node.isElite
        ? 330
        : 360;
    const dx = CORE_X - node.x;
    const dy = CORE_Y - node.y;
    const dist = Math.hypot(dx, dy) || 1;
    const nx = dx / dist;
    const ny = dy / dist;
    const radialErr = dist - targetR;
    const orbitMult = node.isSniper && node.aimChargeSec > 0 ? 0.35 : 0.92;
    node.vx = -ny * dir * baseSpd * orbitMult + nx * radialErr * 0.75;
    node.vy = nx * dir * baseSpd * orbitMult + ny * radialErr * 0.75;
  }

  node.x = Math.max(48, Math.min(WORLD_WIDTH - 48, node.x + node.vx * simDt));
  node.y = Math.max(48, Math.min(WORLD_HEIGHT - 48, node.y + node.vy * simDt));
  orientNodeToward(node, Math.atan2(CORE_Y - node.y, CORE_X - node.x), 7, simDt);

  // Outer-perimeter Void Sniper: 1.4s crimson laser telegraph followed by high-velocity Void Lance
  if (node.isSniper) {
    if (node.aimChargeSec > 0) {
      node.aimChargeSec += simDt * slowMult;
      if (node.aimChargeSec >= SNIPER_CHARGE_DUR_SEC) {
        node.aimChargeSec = 0;
        node.boltCooldown = 4.2;
        out.fireSniperLance = true;
      }
      return;
    }
    node.boltCooldown -= simDt * slowMult;
    if (node.boltCooldown <= 0) {
      node.aimChargeSec = 0.02;
    }
    return;
  }

  node.boltCooldown -= simDt * slowMult;
  if (node.boltCooldown > 0) return;

  if (node.archetype === 'elite_vortex') {
    node.boltCooldown = 4.2;
    out.fireBoltCount = 3;
    out.fireSpread = 0.24;
    return;
  }
  if (node.archetype === 'elite_aegis') {
    node.boltCooldown = 4.3;
    out.fireBoltCount = 2;
    out.fireSpread = 0.22;
    return;
  }
  node.boltCooldown = 4.0;
  out.fireBoltCount = 1;
  out.fireSpread = 0;
}

/**
 * Steps one active non-boss enemy along its squadron flight phase (zero-GC out-param).
 */
export function stepPatternNodeMovement(
  node: NodeSlot,
  simDt: number,
  baseSpd: number,
  slowMult: number,
  vortexActive: boolean,
  cursorX: number,
  cursorY: number,
  out: PatternStepOutcome
): PatternStepOutcome {
  out.hitCore = false;
  out.fireBoltCount = 0;
  out.fireSpread = 0;
  out.fireSniperLance = false;

  if (node.flightPhase === 'entry_curve') {
    stepEntryCurve(node, simDt, slowMult);
    return out;
  }
  if (node.flightPhase === 'formation_hold') {
    stepFormationHold(node, simDt, slowMult);
    stepRangedFormationFire(node, simDt, slowMult, out);
    return out;
  }
  if (node.flightPhase === 'dive_telegraph') {
    orientNodeToward(node, Math.atan2(CORE_Y - node.y, CORE_X - node.x), 12, simDt);
    node.telegraphTimer -= simDt * slowMult;
    if (node.telegraphTimer <= 0) node.flightPhase = 'dive_attack';
    return out;
  }
  if (node.flightPhase === 'slingshot') {
    stepSlingshot(node, simDt, slowMult, cursorX, cursorY);
    return out;
  }
  if (node.flightPhase === 'orbit_patrol') {
    stepOrbitPatrol(node, simDt, baseSpd, slowMult, out);
    return out;
  }

  const dx = CORE_X - node.x;
  const dy = CORE_Y - node.y;
  const dist = Math.hypot(dx, dy) || 1;
  if (node.flightPhase === 'dive_attack') {
    const vel = computeDiveSpiralVelocity(dx, dy, dist, baseSpd, node.ageSec, node.phase);
    node.vx = vel.vx + (vortexActive ? (dx / dist) * 14 : 0);
    node.vy = vel.vy + (vortexActive ? (dy / dist) * 14 : 0);
    orientNodeToward(node, Math.atan2(node.vy, node.vx), 10, simDt);
    sampleNodeTrail(node, simDt);
  } else {
    const nx = dx / dist;
    const ny = dy / dist;
    const weave = node.archetype === 'square' ? Math.sin(node.phase * 2.2) * 16 : 0;
    node.vx = nx * baseSpd - ny * weave + (vortexActive && !node.isElite ? nx * 12 : 0);
    node.vy = ny * baseSpd + nx * weave + (vortexActive && !node.isElite ? ny * 12 : 0);
    orientNodeToward(node, Math.atan2(dy, dx), 7, simDt);
  }
  node.x += node.vx * simDt;
  node.y += node.vy * simDt;

  // Aggressive Raider & Armored Bastion ranged fire during approach/direct movement
  if (node.canShoot && dist <= (node.archetype === 'hex' ? 780 : 720) && dist > CORE_RADIUS + 85) {
    stepRangedFormationFire(node, simDt, slowMult, out);
  }

  out.hitCore = dist <= CORE_RADIUS + node.radius * 0.72;
  return out;
}

function stepRangedFormationFire(
  node: NodeSlot,
  simDt: number,
  slowMult: number,
  out: PatternStepOutcome
): void {
  if (!node.canShoot) return;
  node.boltCooldown -= simDt * slowMult;
  if (node.boltCooldown > 0) return;

  if (node.archetype === 'hex') {
    node.boltCooldown = 4.2;
    out.fireBoltCount = 2;
    out.fireSpread = 0.24;
  } else if (node.archetype === 'square') {
    node.boltCooldown = 3.8 + (node.phase % 1.0);
    out.fireBoltCount = 1;
    out.fireSpread = 0;
  }
}

/**
 * Fills zero-GC Dive Telegraph and Flight Trail SoA buffers for rendering.
 */
export function fillTelegraphAndTrailSoA(
  nodes: readonly NodeSlot[],
  telegraphs: DiveTelegraphView,
  trails: FlightTrailView,
  rgbLookup: (archetype: NodeArchetype) => [number, number, number]
): void {
  let telCount = 0;
  let trCount = 0;

  for (let i = 0; i < nodes.length; i++) {
    const n = nodes[i];
    if (!n.active || n.dissolving) continue;

    if (n.flightPhase === 'dive_telegraph' && telCount < telegraphs.x1.length) {
      telegraphs.x1[telCount] = n.x;
      telegraphs.y1[telCount] = n.y;
      telegraphs.x2[telCount] = CORE_X;
      telegraphs.y2[telCount] = CORE_Y;
      telegraphs.ratio[telCount] = 1 - Math.max(0, n.telegraphTimer / DIVE_TELEGRAPH_DUR);
      telCount++;
    }

    if (n.trailCount >= 2) {
      const [r, g, b] = rgbLookup(n.archetype);
      const segs = Math.min(3, n.trailCount);
      for (let s = 0; s < segs && trCount < trails.x1.length; s++) {
        const ax = s === 0 ? n.x : s === 1 ? n.trailX0 : s === 2 ? n.trailX1 : n.trailX2;
        const ay = s === 0 ? n.y : s === 1 ? n.trailY0 : s === 2 ? n.trailY1 : n.trailY2;
        const bx = s === 0 ? n.trailX0 : s === 1 ? n.trailX1 : s === 2 ? n.trailX2 : n.trailX3;
        const by = s === 0 ? n.trailY0 : s === 1 ? n.trailY1 : s === 2 ? n.trailY2 : n.trailY3;
        trails.x1[trCount] = ax;
        trails.y1[trCount] = ay;
        trails.x2[trCount] = bx;
        trails.y2[trCount] = by;
        trails.r[trCount] = r;
        trails.g[trCount] = g;
        trails.b[trCount] = b;
        trails.alpha[trCount] = (1 - s / 3) * 0.42;
        trCount++;
      }
    }
  }

  telegraphs.count = telCount;
  trails.count = trCount;
}
