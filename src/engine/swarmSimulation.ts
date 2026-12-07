// Deterministic 0-GC Galaga / Astro-Avenger Armada Choreography & Trail Simulation
import type { NodeArchetype } from '../domain/breachDomain';
import {
  computeDiveSpiralVelocity,
  computeEntryBezierPoints,
  computeFormationSlotOffset,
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
export const MAX_PENDING_SPAWNS = 32;
export const MAX_ARMADA_GROUPS = 12;
export const MAX_FLIGHT_TRAILS = MAX_NODES * 3;
export const DIVE_TELEGRAPH_DUR = 0.85;
export const SNIPER_CHARGE_DUR_SEC = 1.4;

export interface ArmadaGroupSlot {
  active: boolean;
  baseAngle: number;
  angularDir: number;
  angularSpeed: number;
  baseRadius: number;
  minRadius: number;
  ageSec: number;
  breathPhase: number;
  holdRemainingSec: number;
  attackDirectorCd: number;
  memberCount: number;
}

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
  // Armada formation choreography & 4-point trail ring
  armadaGroupId: number;
  slotAngleOffset: number;
  slotRadialOffset: number;
  swoopPassCount: number;
  diveFiredOnce: boolean;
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
  armadaGroupId: number;
  slotAngleOffset: number;
  slotRadialOffset: number;
  memberIndex: number;
}

export interface PatternStepOutcome {
  hitCore: boolean;
  fireBoltCount: number;
  fireSpread: number;
  fireSniperLance: boolean;
}

/** Allocates a blank pre-sized ArmadaGroupSlot with zero runtime heap churn. */
export function createEmptyArmadaGroupSlot(): ArmadaGroupSlot {
  return {
    active: false,
    baseAngle: 0,
    angularDir: 1,
    angularSpeed: 0.24,
    baseRadius: 490,
    minRadius: 360,
    ageSec: 0,
    breathPhase: 0,
    holdRemainingSec: 16,
    attackDirectorCd: 3.0,
    memberCount: 0,
  };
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
    armadaGroupId: -1,
    slotAngleOffset: 0,
    slotRadialOffset: 0,
    swoopPassCount: 0,
    diveFiredOnce: false,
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
    formRadius: 480,
    holdTimer: 14,
    telegraphTimer: 0,
    boltCooldown: 3.0,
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
    formRadius: 480,
    sweepSide: 1,
    entryDurSec: 2.3,
    holdDurSec: 16,
    armadaGroupId: -1,
    slotAngleOffset: 0,
    slotRadialOffset: 0,
    memberIndex: 0,
  };
}

/** Allocates a synchronized ArmadaGroup slot for a newly spawned wave. */
export function allocateArmadaGroup(
  groups: ArmadaGroupSlot[],
  baseAngle: number,
  baseRadius: number,
  sweepSide: number,
  holdDurSec: number,
  breathPhase: number
): number {
  let slotIdx = -1;
  for (let i = 0; i < groups.length; i++) {
    if (!groups[i].active) {
      slotIdx = i;
      break;
    }
  }
  if (slotIdx < 0) return -1;

  const g = groups[slotIdx];
  g.active = true;
  g.baseAngle = baseAngle;
  g.angularDir = sweepSide >= 0 ? 1 : -1;
  g.angularSpeed = 0.22;
  g.baseRadius = baseRadius;
  g.minRadius = Math.max(330, baseRadius - 125);
  g.ageSec = 0;
  g.breathPhase = breathPhase;
  g.holdRemainingSec = Math.max(8, holdDurSec);
  g.attackDirectorCd = 3.2;
  g.memberCount = 0;
  return slotIdx;
}

/** Resets flight and trail state to direct movement (default for manual/test spawns). */
export function resetNodeFlightState(slot: NodeSlot): void {
  slot.armadaGroupId = -1;
  slot.slotAngleOffset = 0;
  slot.slotRadialOffset = 0;
  slot.swoopPassCount = 0;
  slot.diveFiredOnce = false;
  slot.flightPhase = 'direct';
  slot.patternId = 'galaga_arc_dive';
  slot.curveT = 0;
  slot.curveDur = 2;
  slot.formAngle = Math.atan2(slot.y - CORE_Y, slot.x - CORE_X);
  slot.formRadius = 460;
  slot.holdTimer = 0;
  slot.telegraphTimer = 0;
  slot.boltCooldown = 2.6;
  slot.canShoot = false;
  slot.isSniper = false;
  slot.aimChargeSec = 0;
  slot.trailCount = 0;
  slot.trailSampleAccum = 0;
  slot.paintTimer = 0;
  slot.leechTimer = 0;
  slot.leechStacks = 0;
}

/** Configures a newly spawned node with a cubic Bezier Galaga entry curve & armada slot. */
export function configurePatternNode(
  slot: NodeSlot,
  patternId: SwarmPatternId,
  edge: number,
  targetAngle: number,
  formRadius: number,
  sweepSide: number,
  entryDurSec: number,
  holdDurSec: number,
  armadaGroupId = -1,
  slotAngleOffset = 0,
  slotRadialOffset = 0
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
  slot.armadaGroupId = armadaGroupId;
  slot.slotAngleOffset = slotAngleOffset;
  slot.slotRadialOffset = slotRadialOffset;
  slot.swoopPassCount = 0;
  slot.diveFiredOnce = false;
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
  slot.boltCooldown = slot.isElite ? 2.8 : 2.6;
  slot.trailCount = 1;
  slot.trailX0 = pts.p0x;
  slot.trailY0 = pts.p0y;
}

/** Queues all members of a coordinated Armada template for staggered Bezier entry. */
export function queueSquadronSpawns(
  queue: PendingSquadSpawnSlot[],
  template: SquadTemplate,
  edge: number,
  baseAngle: number,
  sweepSide: number,
  spawnMember: (slot: PendingSquadSpawnSlot) => void,
  armadaGroupId = -1
): void {
  const count = template.members.length;
  for (let m = 0; m < count; m++) {
    const slotOff = computeFormationSlotOffset(template.formationShape, m, count);
    const targetRadius = Math.max(330, template.formRadius + slotOff.radialOffset);
    const item: PendingSquadSpawnSlot = {
      active: true,
      delaySec: m * template.staggerSec,
      archetype: template.members[m],
      patternId: template.patternId,
      edge,
      targetAngle: baseAngle + slotOff.angleOffset,
      formRadius: targetRadius,
      sweepSide,
      entryDurSec: template.entryDurSec,
      holdDurSec: template.holdDurSec,
      armadaGroupId,
      slotAngleOffset: slotOff.angleOffset,
      slotRadialOffset: slotOff.radialOffset,
      memberIndex: m,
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

/**
 * Advances all synchronized Armada formations and runs the Galaga / Astro-Avenger
 * Fleet Attack Director (peeling off 1-2 raiders at a time instead of mass kamikaze).
 */
export function stepArmadaGroups(
  groups: ArmadaGroupSlot[],
  nodes: readonly NodeSlot[],
  pendingSpawns: readonly PendingSquadSpawnSlot[],
  simDt: number,
  stageNum: number
): void {
  // Count active members per group & total active divers across the arena
  for (let g = 0; g < groups.length; g++) {
    groups[g].memberCount = 0;
  }
  let activeDivers = 0;
  for (let i = 0; i < nodes.length; i++) {
    const n = nodes[i];
    if (!n.active || n.dissolving) continue;
    if (n.armadaGroupId >= 0 && n.armadaGroupId < groups.length) {
      groups[n.armadaGroupId].memberCount++;
    }
    if (
      n.flightPhase === 'dive_telegraph' ||
      n.flightPhase === 'dive_attack' ||
      n.flightPhase === 'return_to_formation'
    ) {
      activeDivers++;
    }
  }
  // Keep groups alive while members are still arriving in pending queue
  for (let p = 0; p < pendingSpawns.length; p++) {
    const q = pendingSpawns[p];
    if (q.active && q.armadaGroupId >= 0 && q.armadaGroupId < groups.length) {
      groups[q.armadaGroupId].memberCount++;
    }
  }

  const maxSimultaneousDivers = stageNum <= 1 ? 2 : stageNum === 2 ? 3 : 4;

  for (let gIdx = 0; gIdx < groups.length; gIdx++) {
    const group = groups[gIdx];
    if (!group.active) continue;
    if (group.memberCount <= 0) {
      group.active = false;
      continue;
    }

    group.ageSec += simDt;
    group.baseAngle += group.angularDir * group.angularSpeed * simDt;
    // Gradual menacing armada advance if left unchecked (holds battle line far from Core)
    if (group.baseRadius > group.minRadius) {
      group.baseRadius = Math.max(group.minRadius, group.baseRadius - 5.5 * simDt);
    }
    group.holdRemainingSec = Math.max(0, group.holdRemainingSec - simDt);
    group.attackDirectorCd -= simDt;

    // Peel off 1 coordinated striker at a time on a Galaga swoop-and-strafe pass
    if (group.attackDirectorCd <= 0 && activeDivers < maxSimultaneousDivers) {
      let candidate: NodeSlot | null = null;
      let bestScore = -Infinity;
      for (let i = 0; i < nodes.length; i++) {
        const n = nodes[i];
        if (!n.active || n.dissolving) continue;
        if (n.armadaGroupId !== gIdx || n.flightPhase !== 'formation_hold') continue;
        if (n.archetype !== 'square' && n.archetype !== 'hex') continue;
        // Prefer Raiders (front strikers) first, Bastions only once hold timer expires
        if (n.archetype === 'hex' && group.holdRemainingSec > 2.5) continue;
        const score = (n.archetype === 'square' ? 10 : 0) - n.swoopPassCount * 4 + n.ageSec * 0.25;
        if (score > bestScore) {
          bestScore = score;
          candidate = n;
        }
      }

      if (candidate) {
        if (candidate.archetype === 'hex') {
          candidate.flightPhase = 'direct';
        } else {
          candidate.flightPhase = 'dive_telegraph';
          candidate.telegraphTimer = DIVE_TELEGRAPH_DUR;
          candidate.diveFiredOnce = false;
        }
        activeDivers++;
        group.attackDirectorCd = Math.max(2.0, 4.4 - stageNum * 0.4);
      } else {
        group.attackDirectorCd = 1.4;
      }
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

function computeGroupSlotPosition(
  node: NodeSlot,
  groups: readonly ArmadaGroupSlot[]
): { tx: number; ty: number } {
  const group =
    node.armadaGroupId >= 0 && node.armadaGroupId < groups.length
      ? groups[node.armadaGroupId]
      : null;

  if (group && group.active) {
    const sway = Math.sin(group.ageSec * 1.15) * 0.085;
    const breath = Math.sin(group.ageSec * 1.85 + group.breathPhase) * 16;
    const ang = group.baseAngle + node.slotAngleOffset + sway;
    const rad = Math.max(300, group.baseRadius + node.slotRadialOffset + breath);
    node.formAngle = ang;
    node.formRadius = rad;
    return {
      tx: Math.max(130, Math.min(WORLD_WIDTH - 130, CORE_X + Math.cos(ang) * rad)),
      ty: Math.max(120, Math.min(WORLD_HEIGHT - 120, CORE_Y + Math.sin(ang) * (rad * 0.76))),
    };
  }

  const rBreath = node.formRadius + Math.sin(node.ageSec * 2.1 + node.phase) * 12;
  return {
    tx: Math.max(130, Math.min(WORLD_WIDTH - 130, CORE_X + Math.cos(node.formAngle) * rBreath)),
    ty: Math.max(
      120,
      Math.min(WORLD_HEIGHT - 120, CORE_Y + Math.sin(node.formAngle) * (rBreath * 0.76))
    ),
  };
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

function stepFormationHold(
  node: NodeSlot,
  groups: readonly ArmadaGroupSlot[],
  simDt: number,
  slowMult: number
): void {
  const hasGroup =
    node.armadaGroupId >= 0 &&
    node.armadaGroupId < groups.length &&
    groups[node.armadaGroupId].active;

  if (!hasGroup) {
    const dir = node.phase > Math.PI ? -1 : 1;
    node.formAngle += 0.28 * dir * simDt * slowMult;
  }

  const { tx, ty } = computeGroupSlotPosition(node, groups);
  const blend = Math.min(1, simDt * 4.8 * slowMult);
  const prevX = node.x;
  const prevY = node.y;
  node.x += (tx - node.x) * blend;
  node.y += (ty - node.y) * blend;
  const invDt = 1 / Math.max(0.001, simDt);
  node.vx = (node.x - prevX) * invDt;
  node.vy = (node.y - prevY) * invDt;
  orientNodeToward(node, Math.atan2(CORE_Y - node.y, CORE_X - node.x), 8, simDt);

  // Fallback lone-ship commitment only after full armada hold expires
  node.holdTimer -= simDt * slowMult;
  if (!hasGroup && node.holdTimer <= 0) {
    if (node.archetype === 'hex') {
      node.flightPhase = 'direct';
    } else {
      node.flightPhase = 'dive_telegraph';
      node.telegraphTimer = DIVE_TELEGRAPH_DUR;
    }
  }
}

function stepReturnToFormation(
  node: NodeSlot,
  groups: readonly ArmadaGroupSlot[],
  simDt: number,
  baseSpd: number,
  slowMult: number
): void {
  const { tx, ty } = computeGroupSlotPosition(node, groups);
  const dx = tx - node.x;
  const dy = ty - node.y;
  const dist = Math.hypot(dx, dy);
  if (dist <= 28) {
    node.flightPhase = 'formation_hold';
    return;
  }
  const returnSpd = Math.max(150, baseSpd * 1.42) * slowMult;
  const nx = dx / Math.max(1, dist);
  const ny = dy / Math.max(1, dist);
  // Wide curving climb back into formation rank
  const curve = Math.min(1, dist / 240) * 58 * (node.phase > Math.PI ? 1 : -1);
  node.vx = nx * returnSpd - ny * curve;
  node.vy = ny * returnSpd + nx * curve;
  node.x = Math.max(56, Math.min(WORLD_WIDTH - 56, node.x + node.vx * simDt));
  node.y = Math.max(56, Math.min(WORLD_HEIGHT - 56, node.y + node.vy * simDt));
  orientNodeToward(node, Math.atan2(node.vy, node.vx), 9, simDt);
  sampleNodeTrail(node, simDt);
}

function stepSlingshot(
  node: NodeSlot,
  simDt: number,
  slowMult: number,
  cursorX: number,
  cursorY: number
): void {
  const tAng = node.formAngle + node.ageSec * 0.85;
  const tx = CORE_X + Math.cos(tAng) * 445;
  const ty = CORE_Y + Math.sin(tAng * 2) * 290;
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
  const cap = 130 * slowMult;
  if (spd > cap) {
    vx = (vx / spd) * cap;
    vy = (vy / spd) * cap;
  }
  node.vx = vx;
  node.vy = vy;
  node.x = Math.max(48, Math.min(WORLD_WIDTH - 48, node.x + vx * simDt));
  node.y = Math.max(48, Math.min(WORLD_HEIGHT - 48, node.y + vy * simDt));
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
    // Fair engageable orbital sniper ring (560-710px bounded sinusoidally — never drifts off-map!)
    const targetR = node.isSniper
      ? 560 + (0.5 + 0.5 * Math.sin(node.phase * 0.45)) * 150
      : node.isElite
        ? 340
        : 365;
    const dx = CORE_X - node.x;
    const dy = CORE_Y - node.y;
    const dist = Math.hypot(dx, dy) || 1;
    const nx = dx / dist;
    const ny = dy / dist;
    const radialErr = dist - targetR;
    const orbitMult = node.isSniper && node.aimChargeSec > 0 ? 0.32 : 0.92;
    node.vx = -ny * dir * baseSpd * orbitMult + nx * radialErr * 0.85;
    node.vy = nx * dir * baseSpd * orbitMult + ny * radialErr * 0.85;
  }

  // Clamp Void Snipers comfortably inside visible/pannable corridor margins
  const marginX = node.isSniper ? 220 : 56;
  const marginY = node.isSniper ? 180 : 56;
  node.x = Math.max(marginX, Math.min(WORLD_WIDTH - marginX, node.x + node.vx * simDt));
  node.y = Math.max(marginY, Math.min(WORLD_HEIGHT - marginY, node.y + node.vy * simDt));
  orientNodeToward(node, Math.atan2(CORE_Y - node.y, CORE_X - node.x), 7, simDt);

  // Outer-perimeter Void Sniper: 1.4s crimson laser telegraph followed by high-velocity Void Lance
  if (node.isSniper) {
    if (node.aimChargeSec > 0) {
      node.aimChargeSec += simDt * slowMult;
      if (node.aimChargeSec >= SNIPER_CHARGE_DUR_SEC) {
        node.aimChargeSec = 0;
        node.boltCooldown = 4.0;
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
    node.boltCooldown = 3.5;
    out.fireBoltCount = 3;
    out.fireSpread = 0.24;
    return;
  }
  if (node.archetype === 'elite_aegis') {
    node.boltCooldown = 3.6;
    out.fireBoltCount = 2;
    out.fireSpread = 0.22;
    return;
  }
  node.boltCooldown = 3.4;
  out.fireBoltCount = 1;
  out.fireSpread = 0;
}

/**
 * Steps one active non-boss enemy along its synchronized Armada / swoop flight phase.
 */
export function stepPatternNodeMovement(
  node: NodeSlot,
  groups: readonly ArmadaGroupSlot[],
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
    stepFormationHold(node, groups, simDt, slowMult);
    stepRangedFormationFire(node, simDt, slowMult, out);
    return out;
  }
  if (node.flightPhase === 'return_to_formation') {
    stepReturnToFormation(node, groups, simDt, baseSpd, slowMult);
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
    const isStrafePass = node.swoopPassCount === 0 && node.armadaGroupId >= 0;
    const bankDir = node.phase > Math.PI ? 1 : -1;
    const vel = computeDiveSpiralVelocity(
      dx,
      dy,
      dist,
      baseSpd,
      node.ageSec,
      node.phase,
      isStrafePass ? bankDir : 0
    );
    node.vx = vel.vx + (vortexActive ? (dx / dist) * 14 : 0);
    node.vy = vel.vy + (vortexActive ? (dy / dist) * 14 : 0);
    orientNodeToward(node, Math.atan2(node.vy, node.vx), 10, simDt);
    sampleNodeTrail(node, simDt);

    // Fire a mid-swoop plasma burst like classic Galaga / Astro-Avenger dive bombers
    if (!node.diveFiredOnce && dist < 340 && dist > 150) {
      node.diveFiredOnce = true;
      out.fireBoltCount = 1;
      out.fireSpread = 0;
    }

    // First swoop pass grazes AEGIS-9 perimeter (~165px) and loops back to Armada formation!
    if (isStrafePass && dist <= 168) {
      node.swoopPassCount += 1;
      node.flightPhase = 'return_to_formation';
      return out;
    }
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

  // Active Raider & Armored Bastion ranged fire during approach/direct movement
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
    node.boltCooldown = 3.2 + (node.phase % 0.7);
    out.fireBoltCount = 2;
    out.fireSpread = 0.22;
  } else if (node.archetype === 'square') {
    node.boltCooldown = 2.8 + (node.phase % 1.1);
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
