// Pure TypeScript Roguelite Content & Fusion Rules (0 DOM / 0 Canvas / 0 React imports)

export const DEFAULT_MAX_ACTIVE_SLOTS = 4;
export const DEFAULT_MAX_PASSIVE_SLOTS = 2;

export function xpForLevel(level: number): number {
  return Math.round(28 * Math.pow(1.32, Math.max(0, level - 1)));
}

export type DeliveryType =
  | 'pulse'
  | 'chain'
  | 'nova'
  | 'drone'
  | 'projectile'
  | 'mine'
  | 'aura';

export type PayloadType = 'kinetic' | 'shock' | 'freeze' | 'fire' | 'corruption';

export type StatusPayloadType = Exclude<PayloadType, 'kinetic'>;

export type ModifierId =
  | 'mod_chain'
  | 'mod_pierce'
  | 'mod_split'
  | 'mod_orbit'
  | 'mod_ricochet'
  | 'mod_detonate';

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
  modifiers: ModifierId[];
  level: number;
  damage: number;
  cooldownSec: number;
  cooldownTimer: number;
  radius: number;
  chainJumps: number;
  projectileCount: number;
  projectileSpeed: number;
  droneCount: number;
  isFused: boolean;
  fusedFromIds?: [string, string];
  fusionRecipeId?: string;
  tradeOffNote?: string;
  colorHex: string;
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
    compatibleDeliveries: ['pulse', 'chain', 'projectile', 'drone'],
    unlockedByDefault: true,
  },
  {
    id: 'mod_pierce',
    name: 'Armor Bore',
    description: 'Ignores 100% flat Armor and adds +2 projectile pierce.',
    tradeOff: '-10% splash/trigger radius.',
    compatibleDeliveries: ['projectile', 'pulse', 'nova'],
    unlockedByDefault: true,
  },
  {
    id: 'mod_split',
    name: 'Prism Splitter',
    description: 'Splits projectiles into a 3-way fan or adds +1 drone/mine deployment.',
    tradeOff: '-20% damage per hit.',
    compatibleDeliveries: ['projectile', 'mine', 'drone'],
    unlockedByDefault: true,
  },
  {
    id: 'mod_orbit',
    name: 'Core Anchor',
    description: 'Projects a secondary defensive trigger ring around the Breach Core.',
    tradeOff: 'Cannot exceed 90% base damage on secondary ring.',
    compatibleDeliveries: ['pulse', 'nova', 'aura', 'projectile'],
    unlockedByDefault: false,
    researchNodeId: 'res_arsenal_orbit',
  },
  {
    id: 'mod_ricochet',
    name: 'Vector Ricochet',
    description: 'Projectiles rebound twice off arena walls; chains bounce back on isolated targets.',
    tradeOff: '+10% cooldown.',
    compatibleDeliveries: ['projectile', 'chain'],
    unlockedByDefault: false,
    researchNodeId: 'res_arsenal_ricochet',
  },
  {
    id: 'mod_detonate',
    name: 'Volatile Shrapnel',
    description: 'Kills triggered by this attack detonate in a 65px blast for 40% damage.',
    tradeOff: 'No effect on non-lethal hits.',
    compatibleDeliveries: ['pulse', 'nova', 'projectile', 'mine', 'chain', 'aura'],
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
    minFusionLevel: 2,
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
    unlockedByDefault: true,
    accentHex: '#22D3EE',
  },
  {
    id: 'op_salvager',
    name: 'KARA // Salvager',
    title: 'Modular Synthesis Specialist',
    advantage: 'Can fuse Lv 1+ attacks, holds 3 Passive slots, +2 Rerolls, and shard pickups have 15% chance to heal +1 Core Integrity.',
    disadvantage: 'Capped at 3 Active Attack slots and -15% Scanner Radius.',
    identity: 'Trades raw slot breadth for early Fusions and resilient Core sustain.',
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
    unlockedByDefault: true,
    accentHex: '#F59E0B',
  },
  {
    id: 'op_overclocker',
    name: 'ZERO // Overclocker',
    title: 'Thermal Breach Vanguard',
    advantage: '-40% Overclock cooldown and +45% Overclock burst damage.',
    disadvantage: 'Overclock vents 3 Core Integrity (when >20) and Corruptor tethers charge 25% faster.',
    identity: 'High-risk, high-tempo execution built around aggressive Overclock bursts.',
    maxCoreIntegrity: 95,
    maxActiveSlots: DEFAULT_MAX_ACTIVE_SLOTS,
    maxPassiveSlots: DEFAULT_MAX_PASSIVE_SLOTS,
    startingAttackIds: ['nova_detonator'],
    startingPassiveIds: [],
    startingRerolls: 1,
    minFusionLevel: 2,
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
    unlockedByDefault: true,
    accentHex: '#F43F5E',
  },
  {
    id: 'op_architect',
    name: 'BASTION // Architect',
    title: 'Autonomous Citadel Engineer',
    advantage: '130 Max Core Integrity, starts with Drone Swarm + Null Mines, and +35% Drone/Mine AoE.',
    disadvantage: '-35% direct cursor scanner pulse damage.',
    identity: 'Fortress defense specialist anchoring traps and drones around the Core.',
    maxCoreIntegrity: 130,
    maxActiveSlots: DEFAULT_MAX_ACTIVE_SLOTS,
    maxPassiveSlots: DEFAULT_MAX_PASSIVE_SLOTS,
    startingAttackIds: ['drone_swarm', 'null_mines'],
    startingPassiveIds: [],
    startingRerolls: 1,
    minFusionLevel: 2,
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
    title: 'Sector 01 · Perimeter Breach',
    subtitle: 'Swarm wings sweep into AEGIS-9 outer orbit. Intercept dive formations.',
    durationSec: 60,
    spawnIntervalSec: 4.2,
    maxConcurrent: 16,
    weights: { square: 0.72, gold: 0.2, hex: 0.08 },
    bankingCheckpoint: false,
  },
  {
    stage: 2,
    title: 'Sector 02 · Armored Escalation',
    subtitle: 'Armored Bastion phalanxes advance behind flanking squadrons.',
    durationSec: 65,
    spawnIntervalSec: 4.0,
    maxConcurrent: 18,
    weights: { square: 0.5, hex: 0.34, gold: 0.16 },
    bankingCheckpoint: true,
  },
  {
    stage: 3,
    title: 'Sector 03 · Aegis Warden',
    subtitle: 'Aegis Warden patrols with escort wings. Defeat it to open Extraction.',
    durationSec: 70,
    spawnIntervalSec: 3.9,
    maxConcurrent: 20,
    weights: { square: 0.42, hex: 0.28, corruptor: 0.18, gold: 0.12 },
    eliteArchetype: 'elite_aegis',
    bankingCheckpoint: true,
  },
  {
    stage: 4,
    title: 'Sector 04 · Void Plasma Surge',
    subtitle: 'Corruptors fire interceptable Void Bolts alongside Core drain tethers.',
    durationSec: 70,
    spawnIntervalSec: 3.7,
    maxConcurrent: 22,
    weights: { square: 0.36, hex: 0.28, corruptor: 0.24, gold: 0.12 },
    bankingCheckpoint: true,
  },
  {
    stage: 5,
    title: 'Sector 05 · Vortex Incursion',
    subtitle: 'Vortex Warden sweeps figure-8 lanes while firing plasma volleys.',
    durationSec: 75,
    spawnIntervalSec: 3.5,
    maxConcurrent: 24,
    weights: { square: 0.34, hex: 0.3, corruptor: 0.24, gold: 0.12 },
    eliteArchetype: 'elite_vortex',
    bankingCheckpoint: true,
  },
  {
    stage: 6,
    title: 'Sector 06 · Nullifier Sovereign',
    subtitle: 'Shatter the Sovereign flagship and intercept its Void Bolt salvos.',
    durationSec: 105,
    spawnIntervalSec: 5.2,
    maxConcurrent: 18,
    weights: { square: 0.55, corruptor: 0.25, hex: 0.2 },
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
    modifiers: [...def.baseModifiers],
    level: 1,
    damage: def.baseDamage,
    cooldownSec: def.cooldownSec,
    cooldownTimer: 0,
    radius: def.radius,
    chainJumps: def.chainJumps,
    projectileCount: def.projectileCount,
    projectileSpeed: def.projectileSpeed,
    droneCount: def.droneCount,
    isFused: false,
    colorHex: def.colorHex,
    totalDamageDealt: 0,
  };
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
    inst.droneCount = Math.min(6, inst.droneCount + 1);
  }
}

export function applyPayloadToAttack(inst: AttackInstance, payload: StatusPayloadType): void {
  inst.payload = payload;
  inst.colorHex = PAYLOAD_RULES[payload].colorHex;
}

export function applyModifierToAttack(inst: AttackInstance, modId: ModifierId): boolean {
  if (inst.modifiers.includes(modId) || inst.modifiers.length >= 3) return false;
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
    if (inst.delivery === 'projectile') inst.projectileCount = Math.max(3, inst.projectileCount + 2);
    if (inst.delivery === 'drone') inst.droneCount = Math.min(6, inst.droneCount + 1);
  } else if (modId === 'mod_ricochet') {
    inst.cooldownSec = Number((inst.cooldownSec * 1.1).toFixed(3));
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
  unlockedRecipes: ReadonlySet<string>
): { ok: boolean; reason?: string; curatedRecipe?: FusionRecipeDef } {
  if (!a || !b) {
    return { ok: false, reason: 'Select two valid attack slots.' };
  }
  if (a.instanceId === b.instanceId) {
    return { ok: false, reason: 'Cannot fuse an attack with itself.' };
  }
  if (a.isFused || b.isFused) {
    return { ok: false, reason: 'Fused hybrids cannot be re-fused.' };
  }
  if (a.level < minLevel || b.level < minLevel) {
    return { ok: false, reason: `Both attacks must reach Level ${minLevel}+ to fuse.` };
  }
  const curatedRecipe = findCuratedRecipeForPair(a.definitionId, b.definitionId, unlockedRecipes);
  return { ok: true, curatedRecipe };
}

export function fuseAttackInstances(
  a: AttackInstance,
  b: AttackInstance,
  newInstanceId: string,
  minLevel: number,
  unlockedRecipes: ReadonlySet<string>
):
  | { ok: true; result: AttackInstance; recipeUsed: FusionRecipeDef | null }
  | { ok: false; reason: string } {
  const check = canFusePair(a, b, minLevel, unlockedRecipes);
  if (!check.ok) {
    return { ok: false, reason: check.reason ?? 'Invalid fusion pair.' };
  }

  if (check.curatedRecipe) {
    const r = check.curatedRecipe;
    const avgDmg = (a.damage + b.damage) * 0.5;
    const combinedMods = Array.from(new Set([...r.modifiers, ...a.modifiers, ...b.modifiers])).slice(
      0,
      3
    );
    const result: AttackInstance = {
      instanceId: newInstanceId,
      definitionId: r.id,
      name: r.name,
      description: r.description,
      delivery: r.delivery,
      payload: r.payload,
      modifiers: combinedMods,
      level: Math.max(a.level, b.level),
      damage: Math.round(avgDmg * r.damageMult),
      cooldownSec: r.cooldownSec,
      cooldownTimer: 0,
      radius: r.radius,
      chainJumps: r.chainJumps,
      projectileCount: r.projectileCount,
      projectileSpeed: r.projectileSpeed,
      droneCount: r.droneCount,
      isFused: true,
      fusedFromIds: [a.definitionId, b.definitionId],
      fusionRecipeId: r.id,
      tradeOffNote: r.tradeOff,
      colorHex: r.colorHex,
      totalDamageDealt: a.totalDamageDealt + b.totalDamageDealt,
    };
    return { ok: true, result, recipeUsed: r };
  }

  // Deterministic generic hybrid composition:
  // Primary delivery from `a`, inherited payload from `b` (if non-kinetic) else `a`,
  // merged modifiers (max 3), +45% dmg, +20% radius, trade-off +18% cooldown.
  const inheritedPayload: PayloadType = b.payload !== 'kinetic' ? b.payload : a.payload;
  const mergedMods = Array.from(new Set([...a.modifiers, ...b.modifiers])).slice(0, 3);
  const payloadPrefix =
    inheritedPayload === 'kinetic'
      ? 'Overcharged'
      : PAYLOAD_RULES[inheritedPayload].name;
  const result: AttackInstance = {
    instanceId: newInstanceId,
    definitionId: `hybrid_${a.definitionId}_${b.definitionId}`,
    name: `${payloadPrefix} ${a.name.split(' ')[0]} Hybrid`,
    description: `Hybrid ${a.delivery} system infused with ${b.name} (${inheritedPayload} payload).`,
    delivery: a.delivery,
    payload: inheritedPayload,
    modifiers: mergedMods,
    level: Math.max(a.level, b.level),
    damage: Math.round((a.damage + b.damage * 0.55) * 1.15),
    cooldownSec: Number((a.cooldownSec * 1.18).toFixed(3)),
    cooldownTimer: 0,
    radius: Math.round(a.radius * 1.2),
    chainJumps: Math.max(a.chainJumps, b.chainJumps > 0 ? 1 : 0),
    projectileCount: Math.max(a.projectileCount, b.projectileCount > 1 ? 2 : a.projectileCount),
    projectileSpeed: a.projectileSpeed,
    droneCount: Math.max(a.droneCount, b.droneCount > 0 ? 2 : 0),
    isFused: true,
    fusedFromIds: [a.definitionId, b.definitionId],
    tradeOffNote: '+18% cooldown compared to primary attack; both source slots consumed.',
    colorHex:
      inheritedPayload !== 'kinetic' ? PAYLOAD_RULES[inheritedPayload].colorHex : a.colorHex,
    totalDamageDealt: a.totalDamageDealt + b.totalDamageDealt,
  };
  return { ok: true, result, recipeUsed: null };
}
