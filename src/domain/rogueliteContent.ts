// Pure TypeScript Roguelite Content & Fusion Rules (0 DOM / 0 Canvas / 0 React imports)

import type {
  ProceduralDeliveryId,
  ProceduralModifierId,
  ProceduralPayloadId,
  WeaponVisualRecipe,
} from './proceduralWeapons';

export const DEFAULT_MAX_ACTIVE_SLOTS = 4;
export const DEFAULT_MAX_PASSIVE_SLOTS = 2;

export function xpForLevel(level: number): number {
  return Math.round(28 * Math.pow(1.32, Math.max(0, level - 1)));
}

export type DeliveryType = ProceduralDeliveryId;
export type PayloadType = ProceduralPayloadId;
export type StatusPayloadType = Exclude<PayloadType, 'kinetic'>;
export type ModifierId = ProceduralModifierId;
export type OperatorCompanionId =
  | 'turret_bastion'
  | 'pylon_vex'
  | 'harvester_kara'
  | 'sentry_zero';

export interface OperatorCompanionDef {
  id: OperatorCompanionId;
  name: string;
  description: string;
  kindNum: 0 | 1 | 2 | 3; // 0 turret, 1 pylon, 2 harvester, 3 thermal sentry
  delivery: DeliveryType;
  basePayload: PayloadType;
  baseCount: number;
  maxCount: number;
  baseDamage: number;
  cooldownSec: number;
  radius: number;
  colorHex: string;
}

export interface CompanionInstance {
  id: OperatorCompanionId;
  name: string;
  description: string;
  kindNum: 0 | 1 | 2 | 3;
  delivery: DeliveryType;
  payloads: StatusPayloadType[];
  level: number;
  count: number;
  damage: number;
  cooldownSec: number;
  radius: number;
  colorHex: string;
}

export type AttackTag =
  | 'cursor'
  | 'core'
  | 'aoe'
  | 'single'
  | 'status'
  | 'electric'
  | 'cryo'
  | 'pyro'
  | 'viral';

export interface AttackDefinition {
  id: string;
  name: string;
  description: string;
  strength: string;
  weakness: string;
  delivery: DeliveryType;
  payload: PayloadType;
  baseModifiers: ModifierId[];
  baseDamage: number;
  cooldownSec: number;
  radius: number;
  chainJumps: number;
  projectileCount: number;
  projectileSpeed: number;
  droneCount: number;
  turretCount?: number;
  unlockedByDefault: boolean;
  researchNodeId?: string;
  tags: AttackTag[];
  colorHex: string;
}

export interface AttackInstance {
  instanceId: string;
  definitionId: string;
  name: string;
  description: string;
  delivery: DeliveryType;
  payload: PayloadType;
  payloads: StatusPayloadType[];
  modifiers: ModifierId[];
  level: number;
  fusionTier: number;
  damage: number;
  cooldownSec: number;
  cooldownTimer: number;
  radius: number;
  chainJumps: number;
  projectileCount: number;
  projectileSpeed: number;
  droneCount: number;
  turretCount: number;
  isFused: boolean;
  fusedFromIds?: [string, string];
  fusionRecipeId?: string;
  tradeOffNote?: string;
  colorHex: string;
  visualRecipe?: WeaponVisualRecipe;
  totalDamageDealt: number;
}

export interface ModifierDefinition {
  id: ModifierId;
  name: string;
  description: string;
  tradeOff: string;
  compatibleDeliveries: DeliveryType[];
  unlockedByDefault: boolean;
  researchNodeId?: string;
}

export interface PassiveDefinition {
  id: string;
  name: string;
  description: string;
  tradeOff: string;
  maxLevel: number;
  unlockedByDefault: boolean;
}

export interface PassiveInstance {
  id: string;
  name: string;
  level: number;
  maxLevel: number;
  description: string;
  tradeOff: string;
}

export interface FusionRecipeDef {
  id: string;
  name: string;
  description: string;
  tradeOff: string;
  inputIds: [string, string];
  researchNodeId?: string;
  delivery: DeliveryType;
  payload: PayloadType;
  modifiers: ModifierId[];
  damageMult: number;
  cooldownSec: number;
  radius: number;
  chainJumps: number;
  projectileCount: number;
  projectileSpeed: number;
  droneCount: number;
  colorHex: string;
}

export interface OperatorDefinition {
  id: string;
  name: string;
  title: string;
  advantage: string;
  disadvantage: string;
  identity: string;
  maxCoreIntegrity: number;
  maxActiveSlots: number;
  maxPassiveSlots: number;
  startingAttackIds: string[];
  startingPassiveIds: string[];
  startingRerolls: number;
  minFusionLevel: number;
  scannerRadiusMult: number;
  scannerDamageMult: number;
  isolatedDamageMult: number;
  chainJumpsBonus: number;
  chainRangeMult: number;
  overclockCdMult: number;
  overclockDamageMult: number;
  overclockCoreCost: number;
  corruptorChargeMult: number;
  droneAndMineRadiusMult: number;
  shardHealChance: number;
  shockRefundSec: number;
  bonusEffectStackCapacity: number;
  fusedDamageMult: number;
  companionId: OperatorCompanionId;
  unlockedByDefault: boolean;
  researchNodeId?: string;
  accentHex: string;
}

export interface EncounterStageDef {
  stage: 1 | 2 | 3 | 4 | 5 | 6;
  title: string;
  subtitle: string;
  durationSec: number;
  spawnIntervalSec: number;
  maxConcurrent: number;
  weights: Partial<Record<'square' | 'hex' | 'gold' | 'corruptor', number>>;
  eliteArchetype?: 'elite_aegis' | 'elite_vortex';
  isBossStage?: boolean;
  bankingCheckpoint: boolean;
}

export const PAYLOAD_RULES: Record<
  StatusPayloadType,
  {
    name: string;
    durationSec: number;
    maxStacks: number;
    summary: string;
    colorHex: string;
  }
> = {
  shock: {
    name: 'Shock',
    durationSec: 2.5,
    maxStacks: 1,
    summary: 'Interrupts Corruptor/Boss channels (-0.35s) and increases pulse/chain damage taken by +15%.',
    colorHex: '#67E8F9',
  },
  freeze: {
    name: 'Freeze',
    durationSec: 2.0,
    maxStacks: 1,
    summary: 'Slows movement by 55% (28% Elite/Boss) and increases Nova/Overclock shatter damage by +25%.',
    colorHex: '#93C5FD',
  },
  fire: {
    name: 'Burn',
    durationSec: 3.0,
    maxStacks: 3,
    summary: 'Deals 5 armor-ignoring DPS per stack (stacks up to 3x, refreshes duration).',
    colorHex: '#FB923C',
  },
  corruption: {
    name: 'Corruption',
    durationSec: 4.0,
    maxStacks: 5,
    summary: 'Shreds 1 flat Armor per stack + 3 DPS/stack; spreads half stacks within 85px on death.',
    colorHex: '#C084FC',
  },
  void_leech: {
    name: 'Void Leech',
    durationSec: 3.0,
    maxStacks: 3,
    summary: 'Siphons enemy vitality; every 4 Leeched kills restores +1 Core Integrity & +0.6s Core shield.',
    colorHex: '#F472B6',
  },
};

export const STATUS_PAYLOAD_TYPES: readonly StatusPayloadType[] = [
  'shock',
  'freeze',
  'fire',
  'corruption',
  'void_leech',
];

export const OPERATOR_COMPANIONS: Record<OperatorCompanionId, OperatorCompanionDef> = {
  turret_bastion: {
    id: 'turret_bastion',
    name: 'Citadel Sentry Turret',
    description: 'Rotary defense turrets anchoring AEGIS-9 perimeter; prioritize Painted targets.',
    kindNum: 0,
    delivery: 'turret_volley',
    basePayload: 'kinetic',
    baseCount: 2,
    maxCount: 6,
    baseDamage: 11,
    cooldownSec: 0.56,
    radius: 16,
    colorHex: '#10B981',
  },
  pylon_vex: {
    id: 'pylon_vex',
    name: 'Arc Coil Pylon',
    description: 'High-voltage perimeter pylons discharging Shock chains and shaving Overclock CD.',
    kindNum: 1,
    delivery: 'chain',
    basePayload: 'shock',
    baseCount: 1,
    maxCount: 4,
    baseDamage: 10,
    cooldownSec: 0.68,
    radius: 170,
    colorHex: '#22D3EE',
  },
  harvester_kara: {
    id: 'harvester_kara',
    name: 'Salvage Harvester Seeker',
    description: 'Autonomous seekers blasting nearby threats while vacuuming outer Shards when idle.',
    kindNum: 2,
    delivery: 'drone',
    basePayload: 'void_leech',
    baseCount: 2,
    maxCount: 5,
    baseDamage: 9,
    cooldownSec: 0.54,
    radius: 44,
    colorHex: '#F59E0B',
  },
  sentry_zero: {
    id: 'sentry_zero',
    name: 'Thermal Beam Sentry',
    description: 'Twin high-heat emitters slicing lanes toward approaching hordes and Painted elites.',
    kindNum: 3,
    delivery: 'beam_sweep',
    basePayload: 'fire',
    baseCount: 1,
    maxCount: 4,
    baseDamage: 16,
    cooldownSec: 0.78,
    radius: 245,
    colorHex: '#F43F5E',
  },
};

export const ATTACK_DEFINITIONS: readonly AttackDefinition[] = [
  {
    id: 'pulse_scanner',
    name: 'Pulse Scanner',
    description: 'Consistent cursor-centered harmonic pulse hitting all threats inside the scanner ring.',
    strength: 'Zero travel time, reliable coverage, scales with cursor precision.',
    weakness: 'Requires active cursor positioning; struggles to stop simultaneous flankers.',
    delivery: 'pulse',
    payload: 'kinetic',
    baseModifiers: [],
    baseDamage: 10,
    cooldownSec: 0.24,
    radius: 60,
    chainJumps: 0,
    projectileCount: 0,
    projectileSpeed: 0,
    droneCount: 0,
    unlockedByDefault: true,
    tags: ['cursor', 'aoe'],
    colorHex: '#22D3EE',
  },
  {
    id: 'arc_relay',
    name: 'Arc Relay',
    description: 'Fires high-voltage Shock arcs from cursor hits across clustered nodes.',
    strength: 'Excels against swarms and interrupts Corruptor/Boss channels with Shock.',
    weakness: 'Weak single-target output when enemies approach isolated.',
    delivery: 'chain',
    payload: 'shock',
    baseModifiers: ['mod_chain'],
    baseDamage: 9,
    cooldownSec: 0.58,
    radius: 170,
    chainJumps: 3,
    projectileCount: 0,
    projectileSpeed: 0,
    droneCount: 0,
    unlockedByDefault: true,
    tags: ['cursor', 'electric', 'status'],
    colorHex: '#A78BFA',
  },
  {
    id: 'nova_detonator',
    name: 'Nova Detonator',
    description: 'Periodically unleashes a concussive radial blast around the cursor that knocks threats back.',
    strength: 'High burst + knockback clears dangerous clusters near the Core.',
    weakness: 'Slow cooldown leaves gaps between detonations.',
    delivery: 'nova',
    payload: 'kinetic',
    baseModifiers: [],
    baseDamage: 24,
    cooldownSec: 2.35,
    radius: 118,
    chainJumps: 0,
    projectileCount: 0,
    projectileSpeed: 0,
    droneCount: 0,
    unlockedByDefault: true,
    tags: ['cursor', 'aoe'],
    colorHex: '#F59E0B',
  },
  {
    id: 'drone_swarm',
    name: 'Drone Swarm',
    description: 'Deploys autonomous escort drones orbiting the Breach Core and pulsing nearby intruders.',
    strength: 'Provides persistent Core defense while cursor hunts Gold Caches or Bosses.',
    weakness: 'Fixed elliptical orbit cannot chase threats outside perimeter.',
    delivery: 'drone',
    payload: 'kinetic',
    baseModifiers: [],
    baseDamage: 8,
    cooldownSec: 0.42,
    radius: 44,
    chainJumps: 0,
    projectileCount: 0,
    projectileSpeed: 0,
    droneCount: 2,
    unlockedByDefault: true,
    tags: ['core', 'aoe'],
    colorHex: '#10B981',
  },
  {
    id: 'rail_dart',
    name: 'Rail Dart',
    description: 'Launches high-velocity armor-piercing vector darts from the Core toward the cursor vector.',
    strength: 'Long-range single-target burst that punches through Hex armor.',
    weakness: 'Narrow line trajectory misses wide swarm waves without Split/Pierce.',
    delivery: 'projectile',
    payload: 'kinetic',
    baseModifiers: ['mod_pierce'],
    baseDamage: 22,
    cooldownSec: 0.72,
    radius: 12,
    chainJumps: 0,
    projectileCount: 1,
    projectileSpeed: 460,
    droneCount: 0,
    unlockedByDefault: true,
    tags: ['core', 'single'],
    colorHex: '#38BDF8',
  },
  {
    id: 'null_mines',
    name: 'Null Mines',
    description: 'Drops armed proximity mines at the cursor that detonate violently when enemies cross them.',
    strength: 'High-damage area denial along predictable Hex and Swarm lanes.',
    weakness: 'Requires pre-placement; useless until enemies walk into trigger radius.',
    delivery: 'mine',
    payload: 'fire',
    baseModifiers: ['mod_detonate'],
    baseDamage: 26,
    cooldownSec: 1.55,
    radius: 64,
    chainJumps: 0,
    projectileCount: 1,
    projectileSpeed: 0,
    droneCount: 0,
    unlockedByDefault: true,
    tags: ['cursor', 'aoe', 'pyro', 'status'],
    colorHex: '#FB923C',
  },
  {
    id: 'blight_weaver',
    name: 'Blight Weaver',
    description: 'Emits a lingering viral corruption field around the cursor that shreds Armor and spreads on death.',
    strength: 'Melts armored elites and cascades through dense packs.',
    weakness: 'Delayed damage ramp; poor burst against fast Gold Caches.',
    delivery: 'aura',
    payload: 'corruption',
    baseModifiers: [],
    baseDamage: 6,
    cooldownSec: 0.38,
    radius: 78,
    chainJumps: 0,
    projectileCount: 0,
    projectileSpeed: 0,
    droneCount: 0,
    unlockedByDefault: false,
    researchNodeId: 'res_arsenal_blight',
    tags: ['cursor', 'aoe', 'viral', 'status'],
    colorHex: '#C084FC',
  },
  {
    id: 'cryo_lance',
    name: 'Cryo Lance',
    description: 'Fires freezing vector lances from the Core that heavily slow targets and prime Shatter hits.',
    strength: 'Buys crucial reaction time against fast swarms and Bosses.',
    weakness: 'Low raw impact damage without Nova/Overclock shatter combos.',
    delivery: 'projectile',
    payload: 'freeze',
    baseModifiers: [],
    baseDamage: 14,
    cooldownSec: 0.68,
    radius: 16,
    chainJumps: 0,
    projectileCount: 2,
    projectileSpeed: 400,
    droneCount: 0,
    unlockedByDefault: false,
    researchNodeId: 'res_arsenal_cryo',
    tags: ['core', 'cryo', 'status'],
    colorHex: '#93C5FD',
  },
];

export const ATTACK_DEFINITION_MAP: ReadonlyMap<string, AttackDefinition> = new Map(
  ATTACK_DEFINITIONS.map((a) => [a.id, a])
);

export const MODIFIER_DEFINITIONS: readonly ModifierDefinition[] = [
  {
    id: 'mod_chain',
    name: 'Arc Coupler',
    description: 'Adds +1 secondary lightning jump (120px, 45% dmg) on hit.',
    tradeOff: '+12% attack cooldown.',
    compatibleDeliveries: [
      'pulse',
      'chain',
      'projectile',
      'drone',
      'turret_volley',
      'beam_sweep',
    ],
    unlockedByDefault: true,
  },
  {
    id: 'mod_pierce',
    name: 'Armor Bore',
    description: 'Ignores 100% flat Armor and adds +2 projectile pierce.',
    tradeOff: '-10% splash/trigger radius.',
    compatibleDeliveries: ['projectile', 'pulse', 'nova', 'turret_volley', 'beam_sweep'],
    unlockedByDefault: true,
  },
  {
    id: 'mod_split',
    name: 'Prism Splitter',
    description: 'Splits projectiles into extra bolts or adds +1 drone/mine/turret.',
    tradeOff: '-20% damage per hit.',
    compatibleDeliveries: ['projectile', 'mine', 'drone', 'turret_volley', 'mortar_strike', 'orbital_saw'],
    unlockedByDefault: true,
  },
  {
    id: 'mod_orbit',
    name: 'Core Anchor',
    description: 'Projects a secondary defensive trigger ring around the Breach Core.',
    tradeOff: 'Cannot exceed 90% base damage on secondary ring.',
    compatibleDeliveries: ['pulse', 'nova', 'aura', 'projectile', 'orbital_saw'],
    unlockedByDefault: false,
    researchNodeId: 'res_arsenal_orbit',
  },
  {
    id: 'mod_ricochet',
    name: 'Vector Ricochet',
    description: 'Projectiles rebound twice off arena walls; chains bounce back on isolated targets.',
    tradeOff: '+10% cooldown.',
    compatibleDeliveries: ['projectile', 'chain', 'turret_volley'],
    unlockedByDefault: false,
    researchNodeId: 'res_arsenal_ricochet',
  },
  {
    id: 'mod_detonate',
    name: 'Volatile Shrapnel',
    description: 'Kills triggered by this attack detonate in a 65px blast for 40% damage.',
    tradeOff: 'No effect on non-lethal hits.',
    compatibleDeliveries: [
      'pulse',
      'nova',
      'projectile',
      'mine',
      'chain',
      'aura',
      'turret_volley',
      'mortar_strike',
      'beam_sweep',
      'orbital_saw',
    ],
    unlockedByDefault: true,
  },
  {
    id: 'mod_homing',
    name: 'Vector Guidance',
    description: 'Projectiles curve aggressively toward Painted targets and nearby threats.',
    tradeOff: '+8% cooldown.',
    compatibleDeliveries: ['projectile', 'turret_volley', 'mortar_strike'],
    unlockedByDefault: true,
  },
  {
    id: 'mod_overcharge',
    name: 'Capacitor Spike',
    description: '+25% direct impact damage and +15% extra damage against Painted threats.',
    tradeOff: '+14% cooldown.',
    compatibleDeliveries: [
      'pulse',
      'chain',
      'nova',
      'drone',
      'projectile',
      'mine',
      'aura',
      'turret_volley',
      'beam_sweep',
      'orbital_saw',
      'mortar_strike',
    ],
    unlockedByDefault: true,
  },
  {
    id: 'mod_vacuum',
    name: 'Siphon Coil',
    description: 'Hits pulse shards inward toward the Core and Scanner uplink.',
    tradeOff: '-10% splash radius.',
    compatibleDeliveries: ['pulse', 'nova', 'aura', 'orbital_saw', 'beam_sweep'],
    unlockedByDefault: true,
  },
  {
    id: 'mod_rapid',
    name: 'Overdrive Cycling',
    description: '-16% weapon cooldown for bullet-hell fire rates.',
    tradeOff: '-14% single-hit damage.',
    compatibleDeliveries: [
      'pulse',
      'chain',
      'nova',
      'drone',
      'projectile',
      'mine',
      'aura',
      'turret_volley',
      'beam_sweep',
      'orbital_saw',
      'mortar_strike',
    ],
    unlockedByDefault: true,
  },
];

export const MODIFIER_DEFINITION_MAP: ReadonlyMap<ModifierId, ModifierDefinition> = new Map(
  MODIFIER_DEFINITIONS.map((m) => [m.id, m])
);

export const PASSIVE_DEFINITIONS: readonly PassiveDefinition[] = [
  {
    id: 'pas_aegis_capacitor',
    name: 'Aegis Capacitor',
    description: 'Regenerates +0.6 Core Integrity/sec and reduces swarm impact damage by 25%.',
    tradeOff: 'Occupies 1 Passive slot; offers zero direct offense.',
    maxLevel: 3,
    unlockedByDefault: true,
  },
  {
    id: 'pas_salvage_magnet',
    name: 'Salvage Siphon',
    description: '+45% Shard vacuum radius and +25% XP gained per level.',
    tradeOff: '-8% direct attack damage per level.',
    maxLevel: 3,
    unlockedByDefault: true,
  },
  {
    id: 'pas_overclock_reactor',
    name: 'Overclock Reactor',
    description: '-22% Overclock cooldown per level and Overclock applies Shock.',
    tradeOff: 'Occupies 1 Passive slot.',
    maxLevel: 3,
    unlockedByDefault: true,
  },
  {
    id: 'pas_cryo_coolant',
    name: 'Catalytic Coolant',
    description: '+30% status duration and +18% damage against status-afflicted enemies.',
    tradeOff: 'Zero bonus against immune or clean targets.',
    maxLevel: 3,
    unlockedByDefault: true,
  },
  {
    id: 'pas_reactive_plating',
    name: 'Reactive Plating',
    description: 'Taking Core damage unleashes a 220px defensive EMP knockback and 1.0s Core shield.',
    tradeOff: 'Triggers only after Core takes a hit (10s internal cooldown).',
    maxLevel: 2,
    unlockedByDefault: true,
  },
  {
    id: 'pas_tactical_rig',
    name: 'Tactical Slot Rig',
    description: '+1 Max Active Weapon Slot and +1 Max Turret/Companion Slot per level.',
    tradeOff: '-5% per-hit base damage from wider power split.',
    maxLevel: 3,
    unlockedByDefault: true,
  },
  {
    id: 'pas_effect_matrix',
    name: 'Synthesis Matrix',
    description: '+2 Weapon Effect Stack Cap and +15% status duration per level.',
    tradeOff: 'Requires drafted Infusions or Lv2+ Fusions to fill added effect capacity.',
    maxLevel: 2,
    unlockedByDefault: true,
  },
  {
    id: 'pas_turret_array',
    name: 'Autonomous Overclock',
    description: '+2 Max Companions/Turrets and +18% autonomous fire rate per level.',
    tradeOff: '-10% manual scanner click burst bonus.',
    maxLevel: 3,
    unlockedByDefault: true,
  },
];

export const PASSIVE_DEFINITION_MAP: ReadonlyMap<string, PassiveDefinition> = new Map(
  PASSIVE_DEFINITIONS.map((p) => [p.id, p])
);

export const FUSION_RECIPES: readonly FusionRecipeDef[] = [
  {
    id: 'evo_glacial_storm',
    name: 'Glacial Storm',
    description: '5-jump electric storm that freezes every struck target; frozen foes amplify shatter damage.',
    tradeOff: 'Slower cadence (0.95s) than base Arc Relay.',
    inputIds: ['arc_relay', 'cryo_lance'],
    delivery: 'chain',
    payload: 'freeze',
    modifiers: ['mod_chain', 'mod_ricochet'],
    damageMult: 1.55,
    cooldownSec: 0.95,
    radius: 215,
    chainJumps: 5,
    projectileCount: 0,
    projectileSpeed: 0,
    droneCount: 0,
    colorHex: '#67E8F9',
  },
  {
    id: 'evo_singularity_virus',
    name: 'Singularity Virus',
    description: 'Massive viral nova that pulls targets inward, stacks Corruption, and triggers death bursts.',
    tradeOff: 'Long 2.8s cooldown and weaker against lone isolated bosses.',
    inputIds: ['nova_detonator', 'blight_weaver'],
    delivery: 'nova',
    payload: 'corruption',
    modifiers: ['mod_detonate'],
    damageMult: 1.65,
    cooldownSec: 2.8,
    radius: 162,
    chainJumps: 0,
    projectileCount: 0,
    projectileSpeed: 0,
    droneCount: 0,
    colorHex: '#C084FC',
  },
  {
    id: 'evo_tesla_escorts',
    name: 'Tesla Escorts',
    description: '4 high-speed Core escort drones firing chained Shock arcs across perimeter threats.',
    tradeOff: 'Tighter 145px Core orbit; lower direct pulse damage per drone.',
    inputIds: ['drone_swarm', 'arc_relay'],
    delivery: 'drone',
    payload: 'shock',
    modifiers: ['mod_chain'],
    damageMult: 1.35,
    cooldownSec: 0.45,
    radius: 58,
    chainJumps: 2,
    projectileCount: 0,
    projectileSpeed: 0,
    droneCount: 4,
    colorHex: '#34D399',
  },
  {
    id: 'evo_cinder_barrage',
    name: 'Cinder Barrage',
    description: '3-way piercing Fire darts that detonate on kills and ignite armored targets.',
    tradeOff: 'Lower single-dart damage compared to pure Rail Dart.',
    inputIds: ['rail_dart', 'null_mines'],
    researchNodeId: 'res_fusion_cinder',
    delivery: 'projectile',
    payload: 'fire',
    modifiers: ['mod_pierce', 'mod_split', 'mod_detonate'],
    damageMult: 1.35,
    cooldownSec: 0.78,
    radius: 18,
    chainJumps: 0,
    projectileCount: 3,
    projectileSpeed: 430,
    droneCount: 0,
    colorHex: '#FB923C',
  },
  {
    id: 'evo_prism_annihilator',
    name: 'Prism Annihilator',
    description: 'Fuses Pulse Scanner and Nova Detonator into dual Cursor + Core harmonic shockwaves.',
    tradeOff: '-15% base scanner ring radius.',
    inputIds: ['pulse_scanner', 'nova_detonator'],
    researchNodeId: 'res_fusion_prism',
    delivery: 'pulse',
    payload: 'shock',
    modifiers: ['mod_orbit', 'mod_detonate'],
    damageMult: 1.6,
    cooldownSec: 0.34,
    radius: 68,
    chainJumps: 0,
    projectileCount: 0,
    projectileSpeed: 0,
    droneCount: 0,
    colorHex: '#38BDF8',
  },
];

export const FUSION_RECIPE_MAP: ReadonlyMap<string, FusionRecipeDef> = new Map(
  FUSION_RECIPES.map((r) => [r.id, r])
);

export const OPERATOR_DEFINITIONS: readonly OperatorDefinition[] = [
  {
    id: 'op_conductor',
    name: 'VEX // Conductor',
    title: 'Grid Arc Tactician',
    advantage: '+1 Chain jump, +25% chain reach, and Shock hits shave 0.15s off Overclock CD.',
    disadvantage: '-22% direct hit damage vs isolated foes and 85 Max Core Integrity.',
    identity: 'Thrives on dense packs, Shock interrupts, and chained Overclock cycles.',
    maxCoreIntegrity: 85,
    maxActiveSlots: DEFAULT_MAX_ACTIVE_SLOTS,
    maxPassiveSlots: DEFAULT_MAX_PASSIVE_SLOTS,
    startingAttackIds: ['arc_relay'],
    startingPassiveIds: [],
    startingRerolls: 1,
    minFusionLevel: 1,
    scannerRadiusMult: 1.0,
    scannerDamageMult: 1.0,
    isolatedDamageMult: 0.78,
    chainJumpsBonus: 1,
    chainRangeMult: 1.25,
    overclockCdMult: 1.0,
    overclockDamageMult: 1.0,
    overclockCoreCost: 0,
    corruptorChargeMult: 1.0,
    droneAndMineRadiusMult: 1.0,
    shardHealChance: 0,
    shockRefundSec: 0.15,
    bonusEffectStackCapacity: 0,
    fusedDamageMult: 1.0,
    companionId: 'pylon_vex',
    unlockedByDefault: true,
    accentHex: '#22D3EE',
  },
  {
    id: 'op_salvager',
    name: 'KARA // Salvager',
    title: 'Modular Synthesis Specialist',
    advantage: '+1 Weapon Effect Stack Cap, +15% Fused potency, 3 Passive slots, +2 Rerolls, Harvester Seeker & 15% Shard heal.',
    disadvantage: 'Capped at 3 Base Active Attack slots and -15% Scanner Radius.',
    identity: 'Trades raw slot breadth for deep multi-effect Fusions and resilient Core sustain.',
    maxCoreIntegrity: 100,
    maxActiveSlots: 3,
    maxPassiveSlots: 3,
    startingAttackIds: ['pulse_scanner'],
    startingPassiveIds: [],
    startingRerolls: 3,
    minFusionLevel: 1,
    scannerRadiusMult: 0.85,
    scannerDamageMult: 1.0,
    isolatedDamageMult: 1.0,
    chainJumpsBonus: 0,
    chainRangeMult: 1.0,
    overclockCdMult: 1.0,
    overclockDamageMult: 1.0,
    overclockCoreCost: 0,
    corruptorChargeMult: 1.0,
    droneAndMineRadiusMult: 1.0,
    shardHealChance: 0.15,
    shockRefundSec: 0,
    bonusEffectStackCapacity: 1,
    fusedDamageMult: 1.15,
    companionId: 'harvester_kara',
    unlockedByDefault: true,
    accentHex: '#F59E0B',
  },
  {
    id: 'op_overclocker',
    name: 'ZERO // Overclocker',
    title: 'Thermal Breach Vanguard',
    advantage: '-40% Overclock cooldown, +45% Overclock burst damage, and Thermal Beam Sentry.',
    disadvantage: 'Overclock vents 3 Core Integrity (when >20) and Corruptor tethers charge 25% faster.',
    identity: 'High-risk, high-tempo execution built around aggressive Overclock bursts.',
    maxCoreIntegrity: 95,
    maxActiveSlots: DEFAULT_MAX_ACTIVE_SLOTS,
    maxPassiveSlots: DEFAULT_MAX_PASSIVE_SLOTS,
    startingAttackIds: ['nova_detonator'],
    startingPassiveIds: [],
    startingRerolls: 1,
    minFusionLevel: 1,
    scannerRadiusMult: 1.05,
    scannerDamageMult: 1.0,
    isolatedDamageMult: 1.0,
    chainJumpsBonus: 0,
    chainRangeMult: 1.0,
    overclockCdMult: 0.6,
    overclockDamageMult: 1.45,
    overclockCoreCost: 3,
    corruptorChargeMult: 1.25,
    droneAndMineRadiusMult: 1.0,
    shardHealChance: 0,
    shockRefundSec: 0,
    bonusEffectStackCapacity: 0,
    fusedDamageMult: 1.0,
    companionId: 'sentry_zero',
    unlockedByDefault: true,
    accentHex: '#F43F5E',
  },
  {
    id: 'op_architect',
    name: 'BASTION // Architect',
    title: 'Autonomous Citadel Engineer',
    advantage: '130 Max Core Integrity, Citadel Sentry Turrets, Drone Swarm + Null Mines, and +35% Drone/Mine AoE.',
    disadvantage: '-35% direct cursor scanner pulse damage.',
    identity: 'Fortress defense specialist anchoring turrets, traps, and drones around the Core.',
    maxCoreIntegrity: 130,
    maxActiveSlots: DEFAULT_MAX_ACTIVE_SLOTS,
    maxPassiveSlots: DEFAULT_MAX_PASSIVE_SLOTS,
    startingAttackIds: ['drone_swarm', 'null_mines'],
    startingPassiveIds: [],
    startingRerolls: 1,
    minFusionLevel: 1,
    scannerRadiusMult: 0.95,
    scannerDamageMult: 0.65,
    isolatedDamageMult: 1.0,
    chainJumpsBonus: 0,
    chainRangeMult: 1.0,
    overclockCdMult: 1.0,
    overclockDamageMult: 1.0,
    overclockCoreCost: 0,
    corruptorChargeMult: 1.0,
    droneAndMineRadiusMult: 1.35,
    shardHealChance: 0,
    shockRefundSec: 0,
    bonusEffectStackCapacity: 0,
    fusedDamageMult: 1.0,
    companionId: 'turret_bastion',
    unlockedByDefault: false,
    researchNodeId: 'res_op_architect',
    accentHex: '#10B981',
  },
];

export const OPERATOR_DEFINITION_MAP: ReadonlyMap<string, OperatorDefinition> = new Map(
  OPERATOR_DEFINITIONS.map((o) => [o.id, o])
);

export const ENCOUNTER_STAGES: readonly EncounterStageDef[] = [
  {
    stage: 1,
    title: 'Sector 01 · Outer Void Breach',
    subtitle: 'Swarm raiders sweep from deep orbit. Collect dropped shards to level up.',
    durationSec: 90,
    spawnIntervalSec: 3.9,
    maxConcurrent: 20,
    weights: { square: 0.7, gold: 0.18, hex: 0.12 },
    bankingCheckpoint: false,
  },
  {
    stage: 2,
    title: 'Sector 02 · Crossfire Escalation',
    subtitle: 'Raiders, Armored Bastions & outer-ring Void Snipers open fire on AEGIS-9.',
    durationSec: 100,
    spawnIntervalSec: 3.6,
    maxConcurrent: 24,
    weights: { square: 0.44, hex: 0.28, corruptor: 0.14, gold: 0.14 },
    bankingCheckpoint: true,
  },
  {
    stage: 3,
    title: 'Sector 03 · Aegis Warden',
    subtitle: 'Aegis Warden patrols with escort wings and snipers. Defeat it to open Extraction.',
    durationSec: 110,
    spawnIntervalSec: 3.4,
    maxConcurrent: 26,
    weights: { square: 0.38, hex: 0.28, corruptor: 0.22, gold: 0.12 },
    eliteArchetype: 'elite_aegis',
    bankingCheckpoint: true,
  },
  {
    stage: 4,
    title: 'Sector 04 · Void Plasma Surge',
    subtitle: 'Heavy sniper rings and Corruptor squadrons coordinate aimed plasma volleys.',
    durationSec: 115,
    spawnIntervalSec: 3.2,
    maxConcurrent: 28,
    weights: { square: 0.34, hex: 0.28, corruptor: 0.26, gold: 0.12 },
    bankingCheckpoint: true,
  },
  {
    stage: 5,
    title: 'Sector 05 · Vortex Incursion',
    subtitle: 'Vortex Warden sweeps figure-8 lanes backed by long-range snipers and bastions.',
    durationSec: 120,
    spawnIntervalSec: 3.0,
    maxConcurrent: 30,
    weights: { square: 0.32, hex: 0.3, corruptor: 0.26, gold: 0.12 },
    eliteArchetype: 'elite_vortex',
    bankingCheckpoint: true,
  },
  {
    stage: 6,
    title: 'Sector 06 · Nullifier Sovereign',
    subtitle: 'Shatter the Sovereign flagship and intercept its Void Bolt & Sniper salvos.',
    durationSec: 120,
    spawnIntervalSec: 4.5,
    maxConcurrent: 24,
    weights: { square: 0.45, corruptor: 0.3, hex: 0.25 },
    isBossStage: true,
    bankingCheckpoint: true,
  },
];

export function createAttackInstance(defId: string, instanceId: string): AttackInstance {
  const def = ATTACK_DEFINITION_MAP.get(defId) ?? ATTACK_DEFINITIONS[0];
  return {
    instanceId,
    definitionId: def.id,
    name: def.name,
    description: def.description,
    delivery: def.delivery,
    payload: def.payload,
    payloads: def.payload === 'kinetic' ? [] : [def.payload],
    modifiers: [...def.baseModifiers],
    level: 1,
    fusionTier: 0,
    damage: def.baseDamage,
    cooldownSec: def.cooldownSec,
    cooldownTimer: 0,
    radius: def.radius,
    chainJumps: def.chainJumps,
    projectileCount: def.projectileCount,
    projectileSpeed: def.projectileSpeed,
    droneCount: def.droneCount,
    turretCount: def.turretCount ?? (def.delivery === 'turret_volley' ? 2 : 0),
    isFused: false,
    colorHex: def.colorHex,
    totalDamageDealt: 0,
  };
}

/** Instantiates a live weapon slot directly from a procedural blueprint roll. */
export function createProceduralAttackInstance(
  roll: import('./proceduralWeapons').ProceduralWeaponRoll,
  instanceId: string
): AttackInstance {
  return {
    instanceId,
    definitionId: roll.definitionId,
    name: roll.name,
    description: roll.description,
    delivery: roll.delivery,
    payload: roll.primaryPayload,
    payloads: [...roll.payloads],
    modifiers: [...roll.modifiers],
    level: 1,
    fusionTier: 0,
    damage: roll.baseDamage,
    cooldownSec: roll.cooldownSec,
    cooldownTimer: 0,
    radius: roll.radius,
    chainJumps: roll.chainJumps,
    projectileCount: roll.projectileCount,
    projectileSpeed: roll.projectileSpeed,
    droneCount: roll.droneCount,
    turretCount: roll.turretCount,
    isFused: false,
    colorHex: roll.colorHex,
    visualRecipe: roll.visualRecipe,
    totalDamageDealt: 0,
  };
}

/** Instantiates an Operator's signature autonomous defense companion. */
export function createCompanionInstance(companionId: OperatorCompanionId): CompanionInstance {
  const def = OPERATOR_COMPANIONS[companionId];
  return {
    id: def.id,
    name: def.name,
    description: def.description,
    kindNum: def.kindNum,
    delivery: def.delivery,
    payloads: def.basePayload === 'kinetic' ? [] : [def.basePayload],
    level: 1,
    count: def.baseCount,
    damage: def.baseDamage,
    cooldownSec: def.cooldownSec,
    radius: def.radius,
    colorHex: def.colorHex,
  };
}

/** Upgrades an Operator Companion's rank, count, damage, and cooldown. */
export function upgradeCompanionInstance(comp: CompanionInstance, maxCap: number): void {
  const def = OPERATOR_COMPANIONS[comp.id];
  comp.level += 1;
  comp.damage = Math.round(comp.damage * 1.24 + 2);
  comp.cooldownSec = Math.max(0.18, Number((comp.cooldownSec * 0.92).toFixed(3)));
  comp.radius = Math.round(comp.radius * 1.06);
  if (comp.level % 2 === 0) {
    comp.count = Math.min(Math.max(maxCap, def.maxCount), comp.count + 1);
  }
}

export function upgradeAttackInstance(inst: AttackInstance): void {
  inst.level += 1;
  inst.damage = Math.round(inst.damage * 1.24 + 2);
  inst.cooldownSec = Math.max(0.14, Number((inst.cooldownSec * 0.93).toFixed(3)));
  inst.radius = Math.round(inst.radius * 1.07);
  if (inst.delivery === 'chain' && inst.level % 2 === 0) {
    inst.chainJumps += 1;
  }
  if (inst.delivery === 'drone' && inst.level % 2 === 1) {
    inst.droneCount = Math.min(8, inst.droneCount + 1);
  }
  if (
    (inst.delivery === 'turret_volley' ||
      inst.delivery === 'orbital_saw' ||
      inst.delivery === 'beam_sweep') &&
    inst.level % 2 === 0
  ) {
    inst.turretCount = Math.min(8, inst.turretCount + 1);
  }
}

export function applyPayloadToAttack(
  inst: AttackInstance,
  payload: StatusPayloadType,
  maxEffectsPerWeapon = 99
): boolean {
  if (!inst.payloads.includes(payload)) {
    if (inst.payloads.length + inst.modifiers.length >= maxEffectsPerWeapon) return false;
    inst.payloads.push(payload);
  }
  inst.payload = inst.payloads[0] ?? payload;
  inst.colorHex = PAYLOAD_RULES[inst.payload].colorHex;
  if (inst.visualRecipe) {
    inst.visualRecipe = { ...inst.visualRecipe, primaryColorHex: inst.colorHex };
  }
  return true;
}

export function applyModifierToAttack(
  inst: AttackInstance,
  modId: ModifierId,
  maxEffectsPerWeapon = 4
): boolean {
  if (
    inst.modifiers.includes(modId) ||
    inst.payloads.length + inst.modifiers.length >= maxEffectsPerWeapon
  ) {
    return false;
  }
  const mod = MODIFIER_DEFINITION_MAP.get(modId);
  if (!mod || !mod.compatibleDeliveries.includes(inst.delivery)) return false;

  inst.modifiers.push(modId);
  if (modId === 'mod_chain') {
    inst.cooldownSec = Number((inst.cooldownSec * 1.12).toFixed(3));
    if (inst.chainJumps === 0) inst.chainJumps = 1;
    else inst.chainJumps += 1;
  } else if (modId === 'mod_pierce') {
    inst.radius = Math.max(10, Math.round(inst.radius * 0.9));
  } else if (modId === 'mod_split') {
    inst.damage = Math.max(4, Math.round(inst.damage * 0.8));
    if (inst.delivery === 'projectile' || inst.delivery === 'turret_volley') {
      inst.projectileCount = Math.max(3, inst.projectileCount + 2);
    }
    if (inst.delivery === 'drone') inst.droneCount = Math.min(8, inst.droneCount + 1);
    if (inst.delivery === 'turret_volley' || inst.delivery === 'orbital_saw') {
      inst.turretCount = Math.min(8, inst.turretCount + 1);
    }
  } else if (modId === 'mod_ricochet' || modId === 'mod_homing') {
    inst.cooldownSec = Number((inst.cooldownSec * 1.09).toFixed(3));
  } else if (modId === 'mod_overcharge') {
    inst.damage = Math.round(inst.damage * 1.25);
    inst.cooldownSec = Number((inst.cooldownSec * 1.14).toFixed(3));
  } else if (modId === 'mod_rapid') {
    inst.damage = Math.max(3, Math.round(inst.damage * 0.86));
    inst.cooldownSec = Math.max(0.12, Number((inst.cooldownSec * 0.84).toFixed(3)));
  } else if (modId === 'mod_vacuum') {
    inst.radius = Math.max(18, Math.round(inst.radius * 0.9));
  }
  if (inst.visualRecipe) {
    inst.visualRecipe = {
      ...inst.visualRecipe,
      mutationIds: [...inst.modifiers],
      tier: Math.max(inst.visualRecipe.tier, inst.fusionTier + 1),
    };
  }
  return true;
}

export function findCuratedRecipeForPair(
  defIdA: string,
  defIdB: string,
  unlockedRecipes: ReadonlySet<string>
): FusionRecipeDef | undefined {
  for (const recipe of FUSION_RECIPES) {
    if (recipe.researchNodeId && !unlockedRecipes.has(recipe.id)) continue;
    const [rA, rB] = recipe.inputIds;
    if ((rA === defIdA && rB === defIdB) || (rA === defIdB && rB === defIdA)) {
      return recipe;
    }
  }
  return undefined;
}

export function canFusePair(
  a: AttackInstance | undefined,
  b: AttackInstance | undefined,
  minLevel: number,
  unlockedRecipes: ReadonlySet<string>,
  allowFusedReFusion = false
): { ok: boolean; reason?: string; curatedRecipe?: FusionRecipeDef } {
  if (!a || !b) {
    return { ok: false, reason: 'Select two valid attack slots.' };
  }
  if (a.instanceId === b.instanceId) {
    return { ok: false, reason: 'Cannot fuse an attack with itself.' };
  }
  if (!allowFusedReFusion && (a.isFused || b.isFused)) {
    return { ok: false, reason: 'Fused hybrids cannot be re-fused.' };
  }
  if (a.level < minLevel || b.level < minLevel) {
    return { ok: false, reason: `Both attacks must reach Level ${minLevel}+ to fuse.` };
  }
  const curatedRecipe = findCuratedRecipeForPair(a.definitionId, b.definitionId, unlockedRecipes);
  return { ok: true, curatedRecipe };
}

function mergePayloadLists(
  first: readonly StatusPayloadType[],
  second: readonly StatusPayloadType[],
  priority: StatusPayloadType | null,
  cap: number
): StatusPayloadType[] {
  const ordered: StatusPayloadType[] = [];
  const pushUnique = (p: StatusPayloadType) => {
    if (!ordered.includes(p) && ordered.length < cap) ordered.push(p);
  };
  if (priority) pushUnique(priority);
  for (const p of first) pushUnique(p);
  for (const p of second) pushUnique(p);
  return ordered;
}

export function fuseAttackInstances(
  a: AttackInstance,
  b: AttackInstance,
  newInstanceId: string,
  minLevel: number,
  unlockedRecipes: ReadonlySet<string>,
  maxEffectsPerWeapon = 6,
  fusedDamageMult = 1.0,
  allowFusedReFusion = false
):
  | { ok: true; result: AttackInstance; recipeUsed: FusionRecipeDef | null }
  | { ok: false; reason: string } {
  const check = canFusePair(a, b, minLevel, unlockedRecipes, allowFusedReFusion);
  if (!check.ok) {
    return { ok: false, reason: check.reason ?? 'Invalid fusion pair.' };
  }

  const extraLevels = Math.max(0, a.level - 1) + Math.max(0, b.level - 1);
  const levelPotencyMult = 1 + extraLevels * 0.16;
  const radiusScale = 1 + Math.min(0.45, extraLevels * 0.05);
  const nextTier = Math.max(a.fusionTier, b.fusionTier) + 1;

  if (check.curatedRecipe) {
    const r = check.curatedRecipe;
    const avgDmg = (a.damage + b.damage) * 0.5;
    const mergedPayloads = mergePayloadLists(
      a.payloads,
      b.payloads,
      r.payload === 'kinetic' ? null : r.payload,
      maxEffectsPerWeapon
    );
    const modRoom = Math.max(1, maxEffectsPerWeapon - mergedPayloads.length);
    const combinedMods = Array.from(new Set([...r.modifiers, ...a.modifiers, ...b.modifiers])).slice(
      0,
      modRoom
    );
    const primaryPayload: PayloadType = mergedPayloads[0] ?? r.payload;
    const result: AttackInstance = {
      instanceId: newInstanceId,
      definitionId: r.id,
      name: r.name,
      description: r.description,
      delivery: r.delivery,
      payload: primaryPayload,
      payloads: mergedPayloads,
      modifiers: combinedMods,
      level: Math.max(a.level, b.level),
      fusionTier: nextTier,
      damage: Math.round(avgDmg * r.damageMult * levelPotencyMult * fusedDamageMult),
      cooldownSec: r.cooldownSec,
      cooldownTimer: 0,
      radius: Math.round(r.radius * radiusScale),
      chainJumps: r.chainJumps + (extraLevels >= 2 ? 1 : 0),
      projectileCount: Math.max(r.projectileCount, a.projectileCount, b.projectileCount),
      projectileSpeed: Math.max(r.projectileSpeed, a.projectileSpeed, b.projectileSpeed),
      droneCount: Math.max(r.droneCount, a.droneCount, b.droneCount),
      turretCount: Math.max(a.turretCount, b.turretCount),
      isFused: true,
      fusedFromIds: [a.definitionId, b.definitionId],
      fusionRecipeId: r.id,
      tradeOffNote: r.tradeOff,
      colorHex: r.colorHex,
      visualRecipe: a.visualRecipe
        ? {
            ...a.visualRecipe,
            primaryColorHex: r.colorHex,
            secondaryColorHex: '#F59E0B',
            mutationIds: combinedMods,
            tier: nextTier + 1,
          }
        : undefined,
      totalDamageDealt: a.totalDamageDealt + b.totalDamageDealt,
    };
    return { ok: true, result, recipeUsed: r };
  }

  // Deterministic multi-effect composition: inherits & merges ALL payloads + mutations cleanly
  const mergedPayloads = mergePayloadLists(b.payloads, a.payloads, null, maxEffectsPerWeapon);
  const modRoom = Math.max(1, maxEffectsPerWeapon - mergedPayloads.length);
  const mergedMods = Array.from(new Set([...a.modifiers, ...b.modifiers])).slice(0, modRoom);
  const primaryStatus: StatusPayloadType | undefined =
    mergedPayloads.length > 0 ? mergedPayloads[0] : undefined;
  const inheritedPayload: PayloadType = primaryStatus ?? 'kinetic';
  const payloadPrefix =
    mergedPayloads.length > 1
      ? `${PAYLOAD_RULES[mergedPayloads[0]].name}-${PAYLOAD_RULES[mergedPayloads[1]].name}`
      : primaryStatus
        ? PAYLOAD_RULES[primaryStatus].name
        : 'Overcharged';
  const resultColor = primaryStatus ? PAYLOAD_RULES[primaryStatus].colorHex : a.colorHex;
  const result: AttackInstance = {
    instanceId: newInstanceId,
    definitionId: `hybrid_${a.definitionId}_${b.definitionId}_t${nextTier}`,
    name: `${payloadPrefix} ${a.name.split(' ')[0]} Hybrid`,
    description: `Tier-${nextTier} hybrid ${a.delivery} merging ${a.name} + ${b.name}${
      mergedPayloads.length ? ` (${mergedPayloads.map((p) => PAYLOAD_RULES[p].name).join(' + ')})` : ''
    }.`,
    delivery: a.delivery,
    payload: inheritedPayload,
    payloads: mergedPayloads,
    modifiers: mergedMods,
    level: Math.max(a.level, b.level),
    fusionTier: nextTier,
    damage: Math.round((a.damage + b.damage * 0.58) * 1.15 * levelPotencyMult * fusedDamageMult),
    cooldownSec: Number((a.cooldownSec * (extraLevels >= 2 ? 1.1 : 1.18)).toFixed(3)),
    cooldownTimer: 0,
    radius: Math.round(a.radius * 1.2 * radiusScale),
    chainJumps: Math.max(a.chainJumps, b.chainJumps > 0 ? Math.max(1, b.chainJumps - 1) : 0),
    projectileCount: Math.max(a.projectileCount, b.projectileCount > 1 ? b.projectileCount : 0),
    projectileSpeed: Math.max(a.projectileSpeed, b.projectileSpeed),
    droneCount: Math.max(a.droneCount, b.droneCount > 0 ? 2 : 0),
    turretCount: Math.max(a.turretCount, b.turretCount),
    isFused: true,
    fusedFromIds: [a.definitionId, b.definitionId],
    tradeOffNote:
      extraLevels > 0
        ? `Lv+${extraLevels} merged bonus (+${extraLevels * 16}% potency) across ${mergedPayloads.length} payloads & ${mergedMods.length} mods.`
        : '+18% cooldown compared to primary attack; both source slots consumed.',
    colorHex: resultColor,
    visualRecipe: a.visualRecipe
      ? {
          ...a.visualRecipe,
          primaryColorHex: resultColor,
          secondaryColorHex: b.colorHex,
          mutationIds: mergedMods,
          tier: nextTier + 1,
        }
      : undefined,
    totalDamageDealt: a.totalDamageDealt + b.totalDamageDealt,
  };
  return { ok: true, result, recipeUsed: null };
}
