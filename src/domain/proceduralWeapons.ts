// Pure Data-Driven Procedural Weapon Generator & Layered Visual Blueprint (0 DOM / 0 React)

import type { AttackTag } from './rogueliteContent';

export type WeaponChassisId =
  | 'pulse_projector'
  | 'turret_rotary'
  | 'coil_pylon'
  | 'beam_emitter'
  | 'missile_rack'
  | 'saw_satellite'
  | 'siege_mortar'
  | 'harvester_bay';

export type ProceduralDeliveryId =
  | 'pulse'
  | 'chain'
  | 'nova'
  | 'drone'
  | 'projectile'
  | 'mine'
  | 'aura'
  | 'turret_volley'
  | 'beam_sweep'
  | 'orbital_saw'
  | 'mortar_strike';

export type ProceduralPayloadId =
  | 'kinetic'
  | 'shock'
  | 'freeze'
  | 'fire'
  | 'corruption'
  | 'void_leech';

export type ProceduralModifierId =
  | 'mod_chain'
  | 'mod_pierce'
  | 'mod_split'
  | 'mod_orbit'
  | 'mod_ricochet'
  | 'mod_detonate'
  | 'mod_homing'
  | 'mod_overcharge'
  | 'mod_vacuum'
  | 'mod_rapid';

/**
 * Layer blueprint used by LayeredWeaponComposer and Google Flow modular PNG slots
 * so procedural weapons render crisply via stacked chassis + payload core + mutation trim.
 */
export interface WeaponVisualRecipe {
  chassisId: WeaponChassisId;
  primaryColorHex: string;
  secondaryColorHex: string;
  mutationIds: ProceduralModifierId[];
  tier: number;
}

export interface WeaponChassisDef {
  id: WeaponChassisId;
  titleStem: string;
  mountStyle: 'cursor' | 'core_orbit' | 'perimeter_turret' | 'mobile_bay';
  allowedDeliveries: readonly ProceduralDeliveryId[];
  baseDamageMult: number;
  baseCooldownMult: number;
  baseRadius: number;
  turretBaseCount: number;
  tags: readonly AttackTag[];
}

export interface DeliveryPatternStats {
  delivery: ProceduralDeliveryId;
  noun: string;
  baseDamage: number;
  cooldownSec: number;
  radius: number;
  projectileCount: number;
  projectileSpeed: number;
  chainJumps: number;
  droneCount: number;
  turretCount: number;
  weaknessNote: string;
}

export interface ProceduralWeaponRoll {
  definitionId: string;
  name: string;
  description: string;
  strength: string;
  weakness: string;
  delivery: ProceduralDeliveryId;
  payloads: Exclude<ProceduralPayloadId, 'kinetic'>[];
  primaryPayload: ProceduralPayloadId;
  modifiers: ProceduralModifierId[];
  baseDamage: number;
  cooldownSec: number;
  radius: number;
  chainJumps: number;
  projectileCount: number;
  projectileSpeed: number;
  droneCount: number;
  turretCount: number;
  colorHex: string;
  tags: AttackTag[];
  visualRecipe: WeaponVisualRecipe;
}

export const WEAPON_CHASSIS_DEFS: readonly WeaponChassisDef[] = [
  {
    id: 'turret_rotary',
    titleStem: 'Sentry Turret',
    mountStyle: 'perimeter_turret',
    allowedDeliveries: ['turret_volley', 'projectile'],
    baseDamageMult: 1.0,
    baseCooldownMult: 0.92,
    baseRadius: 34,
    turretBaseCount: 2,
    tags: ['core', 'single'],
  },
  {
    id: 'coil_pylon',
    titleStem: 'Coil Pylon',
    mountStyle: 'perimeter_turret',
    allowedDeliveries: ['chain', 'turret_volley'],
    baseDamageMult: 0.96,
    baseCooldownMult: 1.0,
    baseRadius: 175,
    turretBaseCount: 2,
    tags: ['core', 'electric', 'aoe'],
  },
  {
    id: 'beam_emitter',
    titleStem: 'Prism Beam',
    mountStyle: 'perimeter_turret',
    allowedDeliveries: ['beam_sweep', 'pulse'],
    baseDamageMult: 1.08,
    baseCooldownMult: 1.05,
    baseRadius: 210,
    turretBaseCount: 1,
    tags: ['core', 'single'],
  },
  {
    id: 'missile_rack',
    titleStem: 'Swarm Rack',
    mountStyle: 'perimeter_turret',
    allowedDeliveries: ['turret_volley', 'projectile'],
    baseDamageMult: 1.05,
    baseCooldownMult: 1.08,
    baseRadius: 22,
    turretBaseCount: 1,
    tags: ['core', 'aoe'],
  },
  {
    id: 'saw_satellite',
    titleStem: 'Saw Ring',
    mountStyle: 'core_orbit',
    allowedDeliveries: ['orbital_saw', 'drone'],
    baseDamageMult: 0.92,
    baseCooldownMult: 0.85,
    baseRadius: 38,
    turretBaseCount: 2,
    tags: ['core', 'aoe'],
  },
  {
    id: 'siege_mortar',
    titleStem: 'Siege Mortar',
    mountStyle: 'cursor',
    allowedDeliveries: ['mortar_strike', 'nova', 'mine'],
    baseDamageMult: 1.24,
    baseCooldownMult: 1.15,
    baseRadius: 108,
    turretBaseCount: 1,
    tags: ['cursor', 'aoe'],
  },
  {
    id: 'harvester_bay',
    titleStem: 'Seeker Bay',
    mountStyle: 'mobile_bay',
    allowedDeliveries: ['drone', 'aura'],
    baseDamageMult: 0.94,
    baseCooldownMult: 0.94,
    baseRadius: 56,
    turretBaseCount: 2,
    tags: ['core', 'aoe'],
  },
  {
    id: 'pulse_projector',
    titleStem: 'Resonator',
    mountStyle: 'cursor',
    allowedDeliveries: ['pulse', 'aura', 'nova'],
    baseDamageMult: 1.02,
    baseCooldownMult: 0.9,
    baseRadius: 72,
    turretBaseCount: 0,
    tags: ['cursor', 'aoe'],
  },
];

const DELIVERY_PATTERN_STATS: Record<ProceduralDeliveryId, DeliveryPatternStats> = {
  pulse: {
    delivery: 'pulse',
    noun: 'Harmonic Pulse',
    baseDamage: 11,
    cooldownSec: 0.28,
    radius: 64,
    projectileCount: 0,
    projectileSpeed: 0,
    chainJumps: 0,
    droneCount: 0,
    turretCount: 0,
    weaknessNote: 'Centered around active scanner reticle.',
  },
  chain: {
    delivery: 'chain',
    noun: 'Arc Conduit',
    baseDamage: 10,
    cooldownSec: 0.6,
    radius: 175,
    projectileCount: 0,
    projectileSpeed: 0,
    chainJumps: 3,
    droneCount: 0,
    turretCount: 1,
    weaknessNote: 'Lighter damage against solitary targets.',
  },
  nova: {
    delivery: 'nova',
    noun: 'Shockwave Burst',
    baseDamage: 24,
    cooldownSec: 2.15,
    radius: 118,
    projectileCount: 0,
    projectileSpeed: 0,
    chainJumps: 0,
    droneCount: 0,
    turretCount: 0,
    weaknessNote: 'Longer recharge window between detonations.',
  },
  drone: {
    delivery: 'drone',
    noun: 'Escort Flight',
    baseDamage: 9,
    cooldownSec: 0.44,
    radius: 48,
    projectileCount: 0,
    projectileSpeed: 0,
    chainJumps: 0,
    droneCount: 2,
    turretCount: 0,
    weaknessNote: 'Close-to-mid orbit coverage around Core.',
  },
  projectile: {
    delivery: 'projectile',
    noun: 'Vector Lance',
    baseDamage: 18,
    cooldownSec: 0.66,
    radius: 14,
    projectileCount: 2,
    projectileSpeed: 430,
    chainJumps: 0,
    droneCount: 0,
    turretCount: 0,
    weaknessNote: 'Linear bolts miss scattered edges without Split.',
  },
  mine: {
    delivery: 'mine',
    noun: 'Proximity Field',
    baseDamage: 26,
    cooldownSec: 1.5,
    radius: 66,
    projectileCount: 1,
    projectileSpeed: 0,
    chainJumps: 0,
    droneCount: 0,
    turretCount: 0,
    weaknessNote: 'Requires enemy traversal across mined lanes.',
  },
  aura: {
    delivery: 'aura',
    noun: 'Field Emitter',
    baseDamage: 7,
    cooldownSec: 0.38,
    radius: 80,
    projectileCount: 0,
    projectileSpeed: 0,
    chainJumps: 0,
    droneCount: 0,
    turretCount: 0,
    weaknessNote: 'Gradual DoT ramp instead of instant burst.',
  },
  turret_volley: {
    delivery: 'turret_volley',
    noun: 'Auto-Turret',
    baseDamage: 12,
    cooldownSec: 0.56,
    radius: 16,
    projectileCount: 2,
    projectileSpeed: 450,
    chainJumps: 0,
    droneCount: 0,
    turretCount: 2,
    weaknessNote: 'Prioritizes painted foes; modest single-bolt blast.',
  },
  beam_sweep: {
    delivery: 'beam_sweep',
    noun: 'Slicing Beam',
    baseDamage: 19,
    cooldownSec: 0.72,
    radius: 260,
    projectileCount: 0,
    projectileSpeed: 0,
    chainJumps: 0,
    droneCount: 0,
    turretCount: 1,
    weaknessNote: 'Locks onto one primary lane per emitter.',
  },
  orbital_saw: {
    delivery: 'orbital_saw',
    noun: 'Razor Disks',
    baseDamage: 13,
    cooldownSec: 0.34,
    radius: 36,
    projectileCount: 0,
    projectileSpeed: 0,
    chainJumps: 0,
    droneCount: 0,
    turretCount: 2,
    weaknessNote: 'Contact cutters favor mid-orbit interception.',
  },
  mortar_strike: {
    delivery: 'mortar_strike',
    noun: 'Cluster Mortar',
    baseDamage: 25,
    cooldownSec: 1.38,
    radius: 96,
    projectileCount: 1,
    projectileSpeed: 310,
    chainJumps: 0,
    droneCount: 0,
    turretCount: 1,
    weaknessNote: 'Delayed shell impact rewards Painted crowd clusters.',
  },
};

const PAYLOAD_META: Record<
  ProceduralPayloadId,
  { prefix: string; colorHex: string; dmgMult: number }
> = {
  kinetic: { prefix: 'Tungsten', colorHex: '#F59E0B', dmgMult: 1.15 },
  shock: { prefix: 'Voltaic', colorHex: '#67E8F9', dmgMult: 0.96 },
  freeze: { prefix: 'Glacial', colorHex: '#93C5FD', dmgMult: 0.95 },
  fire: { prefix: 'Thermite', colorHex: '#FB923C', dmgMult: 1.0 },
  corruption: { prefix: 'Blight', colorHex: '#C084FC', dmgMult: 0.95 },
  void_leech: { prefix: 'Siphon', colorHex: '#F472B6', dmgMult: 0.92 },
};

const MUTATION_TITLE_TAG: Record<ProceduralModifierId, string> = {
  mod_chain: 'Arc-Linked',
  mod_pierce: 'Armor-Bore',
  mod_split: 'Multishot',
  mod_orbit: 'Core-Anchor',
  mod_ricochet: 'Ricochet',
  mod_detonate: 'Shrapnel',
  mod_homing: 'Seeker',
  mod_overcharge: 'Overcharged',
  mod_vacuum: 'Magnetized',
  mod_rapid: 'Rapid-Cycle',
};

/** Generates a deterministic data-driven modular weapon from `[Chassis x Delivery x Payload x Mutation]`. */
export function generateProceduralWeaponRoll(
  nextRandom: () => number,
  rollIdNum: number,
  allowedPayloads: readonly Exclude<ProceduralPayloadId, 'kinetic'>[],
  allowedModifiers: readonly ProceduralModifierId[]
): ProceduralWeaponRoll {
  const chassis = WEAPON_CHASSIS_DEFS[Math.floor(nextRandom() * WEAPON_CHASSIS_DEFS.length)];
  const delivery =
    chassis.allowedDeliveries[Math.floor(nextRandom() * chassis.allowedDeliveries.length)];
  const pattern = DELIVERY_PATTERN_STATS[delivery];

  const payloadPool: ProceduralPayloadId[] = ['kinetic', ...allowedPayloads];
  const chosenPayload = payloadPool[Math.floor(nextRandom() * payloadPool.length)];
  const payloads: Exclude<ProceduralPayloadId, 'kinetic'>[] =
    chosenPayload === 'kinetic' ? [] : [chosenPayload];

  const chosenMods: ProceduralModifierId[] = [];
  if (allowedModifiers.length > 0) {
    const modA = allowedModifiers[Math.floor(nextRandom() * allowedModifiers.length)];
    chosenMods.push(modA);
    if (allowedModifiers.length > 1 && nextRandom() < 0.36) {
      const modB = allowedModifiers[Math.floor(nextRandom() * allowedModifiers.length)];
      if (modB !== modA) chosenMods.push(modB);
    }
  }

  const pMeta = PAYLOAD_META[chosenPayload];
  const variance = 0.92 + nextRandom() * 0.22;
  const baseDamage = Math.max(
    4,
    Math.round(pattern.baseDamage * chassis.baseDamageMult * pMeta.dmgMult * variance)
  );
  const cooldownSec = Math.max(
    0.16,
    Number((pattern.cooldownSec * chassis.baseCooldownMult * (0.9 + nextRandom() * 0.18)).toFixed(2))
  );
  const modLabel = chosenMods.length > 0 ? `${MUTATION_TITLE_TAG[chosenMods[0]]} ` : '';
  const name = `${pMeta.prefix} ${modLabel}${chassis.titleStem}`;
  const definitionId = `proc_${chassis.id}_${delivery}_${chosenPayload}_${rollIdNum}`;

  return {
    definitionId,
    name,
    description: `${pattern.noun} (${chosenPayload}) mounted on ${chassis.titleStem}${
      chosenMods.length ? ` with ${chosenMods.map((m) => MUTATION_TITLE_TAG[m]).join(' + ')}` : ''
    }.`,
    strength: `${chassis.mountStyle.replace('_', ' ')} auto-engagement & procedural ${chosenPayload} synergy.`,
    weakness: pattern.weaknessNote,
    delivery,
    payloads,
    primaryPayload: chosenPayload,
    modifiers: chosenMods,
    baseDamage,
    cooldownSec,
    radius: Math.round((pattern.radius + chassis.baseRadius) * 0.52),
    chainJumps: pattern.chainJumps + (chosenMods.includes('mod_chain') ? 1 : 0),
    projectileCount: pattern.projectileCount + (chosenMods.includes('mod_split') ? 1 : 0),
    projectileSpeed: pattern.projectileSpeed,
    droneCount: pattern.droneCount,
    turretCount: Math.max(pattern.turretCount, chassis.turretBaseCount),
    colorHex: pMeta.colorHex,
    tags: [...chassis.tags],
    visualRecipe: {
      chassisId: chassis.id,
      primaryColorHex: pMeta.colorHex,
      secondaryColorHex: chosenMods.length > 0 ? '#F59E0B' : pMeta.colorHex,
      mutationIds: chosenMods,
      tier: chosenMods.length > 1 ? 2 : 1,
    },
  };
}
