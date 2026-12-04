// Pure TypeScript Domain Layer for Signal Breacher (0 DOM / 0 Canvas / 0 React imports)

export const RunPhase = {
  Title: 'Title',
  ActiveRun: 'ActiveRun',
  RunSummary: 'RunSummary',
  UpgradeTree: 'UpgradeTree',
} as const;

export type RunPhase = (typeof RunPhase)[keyof typeof RunPhase];

export type NodeArchetype =
  | 'square'
  | 'hex'
  | 'gold'
  | 'corruptor'
  | 'elite_aegis'
  | 'elite_vortex'
  | 'boss_nullifier';

export type UpgradeBranch =
  | 'Arsenal'
  | 'Fusion'
  | 'Operators'
  | 'Firewall Research';

export type UpgradeRing = 1 | 2 | 3;

export type ResearchEffectKey =
  | 'unlock_attack'
  | 'unlock_modifier'
  | 'unlock_fusion'
  | 'unlock_operator'
  | 'unlock_overdrive'
  | 'unlock_extraction_bonus'
  | 'core_integrity_flat'
  | 'scanner_radius_pct'
  | 'vacuum_radius_pct'
  | 'overclock_cd_pct'
  | 'starting_rerolls'
  | 'fusion_heal';

export interface NodeDestroyedSignal {
  x: number;
  y: number;
  archetype: NodeArchetype;
  shardYield: number;
  xpYield: number;
}

export interface NodeBlueprint {
  archetype: NodeArchetype;
  label: string;
  maxHp: number;
  armor: number;
  baseShards: number;
  xpYield: number;
  coreDamage: number;
  radius: number;
  moveSpeed: number;
  hitStopSec: number;
  isElite: boolean;
  isBoss: boolean;
}

export interface UpgradeNodeSO {
  upgradeId: string;
  displayName: string;
  branch: UpgradeBranch;
  ring: UpgradeRing;
  parentId: string | null;
  angleDeg: number;
  isPrestigeCapstone: boolean;
  baseCost: number;
  growthFactor: 1.45;
  maxLevel: number;
  effectSummary: string;
  effectKey: ResearchEffectKey;
  effectValue: number;
  unlockTargetId?: string;
}

export interface EffectiveResearchProfile {
  scannerRadiusMult: number;
  vacuumRadius: number;
  coreIntegrityBonus: number;
  overclockCooldownMult: number;
  bonusRerolls: number;
  fusionHealAmount: number;
  effectStackCapBonus: number;
  overdriveUnlocked: boolean;
  extractionBonusUnlocked: boolean;
  unlockedAttackIds: ReadonlySet<string>;
  unlockedModifierIds: ReadonlySet<string>;
  unlockedRecipeIds: ReadonlySet<string>;
  unlockedOperatorIds: ReadonlySet<string>;
}

interface RawResearchDef {
  upgradeId: string;
  displayName: string;
  branch: UpgradeBranch;
  ring: UpgradeRing;
  parentId: string | null;
  baseCost: number;
  maxLevel: number;
  effectSummary: string;
  effectKey: ResearchEffectKey;
  effectValue: number;
  unlockTargetId?: string;
}

const BRANCH_ANGLE_RANGES: Record<UpgradeBranch, [number, number]> = {
  Arsenal: [188, 262],
  Fusion: [278, 352],
  Operators: [8, 82],
  'Firewall Research': [98, 172],
};

// 20-Node Radial Research Lattice (4 branches x 5 nodes across Rings 1-3)
const RAW_RESEARCH_NODES: readonly RawResearchDef[] = [
  // Arsenal (188..262) - 5 nodes
  {
    upgradeId: 'res_arsenal_calibration',
    displayName: 'Aperture Calibration',
    branch: 'Arsenal',
    ring: 1,
    parentId: null,
    baseCost: 24,
    maxLevel: 2,
    effectSummary: '+8% baseline Scanner Radius per level (max +16%).',
    effectKey: 'scanner_radius_pct',
    effectValue: 0.08,
  },
  {
    upgradeId: 'res_arsenal_cryo',
    displayName: 'Cryo Lance Blueprint',
    branch: 'Arsenal',
    ring: 2,
    parentId: 'res_arsenal_calibration',
    baseCost: 55,
    maxLevel: 1,
    effectSummary: 'Unlocks Cryo Lance attack in run level-up offers (Freeze payload).',
    effectKey: 'unlock_attack',
    effectValue: 1,
    unlockTargetId: 'cryo_lance',
  },
  {
    upgradeId: 'res_arsenal_orbit',
    displayName: 'Core Anchor Mod',
    branch: 'Arsenal',
    ring: 2,
    parentId: 'res_arsenal_calibration',
    baseCost: 50,
    maxLevel: 1,
    effectSummary: 'Unlocks Core Anchor behavior modifier (adds defensive Core ring).',
    effectKey: 'unlock_modifier',
    effectValue: 1,
    unlockTargetId: 'mod_orbit',
  },
  {
    upgradeId: 'res_arsenal_blight',
    displayName: 'Blight Weaver Blueprint',
    branch: 'Arsenal',
    ring: 3,
    parentId: 'res_arsenal_cryo',
    baseCost: 110,
    maxLevel: 1,
    effectSummary: 'Unlocks Blight Weaver aura attack (Corruption armor-shredding payload).',
    effectKey: 'unlock_attack',
    effectValue: 1,
    unlockTargetId: 'blight_weaver',
  },
  {
    upgradeId: 'res_arsenal_ricochet',
    displayName: 'Vector Ricochet Mod',
    branch: 'Arsenal',
    ring: 3,
    parentId: 'res_arsenal_orbit',
    baseCost: 95,
    maxLevel: 1,
    effectSummary: 'Unlocks Vector Ricochet behavior modifier (wall/chain rebounds).',
    effectKey: 'unlock_modifier',
    effectValue: 1,
    unlockTargetId: 'mod_ricochet',
  },

  // Fusion (278..352) - 5 nodes
  {
    upgradeId: 'res_fusion_salvage',
    displayName: 'Magnetic Siphon',
    branch: 'Fusion',
    ring: 1,
    parentId: null,
    baseCost: 22,
    maxLevel: 2,
    effectSummary: '+15% Shard Vacuum Radius per level (max +30%).',
    effectKey: 'vacuum_radius_pct',
    effectValue: 0.15,
  },
  {
    upgradeId: 'res_fusion_cinder',
    displayName: 'Cinder Barrage Recipe',
    branch: 'Fusion',
    ring: 2,
    parentId: 'res_fusion_salvage',
    baseCost: 70,
    maxLevel: 1,
    effectSummary: 'Unlocks Cinder Barrage curated fusion (Rail Dart + Null Mines).',
    effectKey: 'unlock_fusion',
    effectValue: 1,
    unlockTargetId: 'evo_cinder_barrage',
  },
  {
    upgradeId: 'res_fusion_repair',
    displayName: 'Synthesis Restoration',
    branch: 'Fusion',
    ring: 2,
    parentId: 'res_fusion_salvage',
    baseCost: 65,
    maxLevel: 1,
    effectSummary: 'Performing any Fusion restores +15 Breach Core Integrity.',
    effectKey: 'fusion_heal',
    effectValue: 15,
  },
  {
    upgradeId: 'res_fusion_prism',
    displayName: 'Prism Annihilator Recipe',
    branch: 'Fusion',
    ring: 3,
    parentId: 'res_fusion_cinder',
    baseCost: 130,
    maxLevel: 1,
    effectSummary: 'Unlocks Prism Annihilator curated fusion (Pulse Scanner + Nova Detonator).',
    effectKey: 'unlock_fusion',
    effectValue: 1,
    unlockTargetId: 'evo_prism_annihilator',
  },
  {
    upgradeId: 'res_fusion_reroll',
    displayName: 'Protocol Reroll',
    branch: 'Fusion',
    ring: 3,
    parentId: 'res_fusion_repair',
    baseCost: 90,
    maxLevel: 1,
    effectSummary: '+1 extra Reroll charge per run and +1 Weapon Effect Stack Cap.',
    effectKey: 'starting_rerolls',
    effectValue: 1,
  },

  // Operators (8..82) - 5 nodes
  {
    upgradeId: 'res_op_overclock_vent',
    displayName: 'Thermal Venting',
    branch: 'Operators',
    ring: 1,
    parentId: null,
    baseCost: 26,
    maxLevel: 2,
    effectSummary: '-8% Overclock Pulse cooldown per level (max -16%).',
    effectKey: 'overclock_cd_pct',
    effectValue: 0.08,
  },
  {
    upgradeId: 'res_op_architect',
    displayName: 'Operator: BASTION',
    branch: 'Operators',
    ring: 2,
    parentId: 'res_op_overclock_vent',
    baseCost: 85,
    maxLevel: 1,
    effectSummary: 'Unlocks BASTION // Architect operator (130 Core HP, Drone+Mine specialist).',
    effectKey: 'unlock_operator',
    effectValue: 1,
    unlockTargetId: 'op_architect',
  },
  {
    upgradeId: 'res_op_tactical_reroll',
    displayName: 'Tactical Contingency',
    branch: 'Operators',
    ring: 2,
    parentId: 'res_op_overclock_vent',
    baseCost: 60,
    maxLevel: 1,
    effectSummary: '+1 extra Reroll charge for level-up selections.',
    effectKey: 'starting_rerolls',
    effectValue: 1,
  },
  {
    upgradeId: 'res_op_core_hull',
    displayName: 'Reinforced Core Matrix',
    branch: 'Operators',
    ring: 3,
    parentId: 'res_op_architect',
    baseCost: 95,
    maxLevel: 2,
    effectSummary: '+10 Max Core Integrity per level (max +20).',
    effectKey: 'core_integrity_flat',
    effectValue: 10,
  },
  {
    upgradeId: 'res_op_surge_tuning',
    displayName: 'Capacitor Discipline',
    branch: 'Operators',
    ring: 3,
    parentId: 'res_op_tactical_reroll',
    baseCost: 115,
    maxLevel: 1,
    effectSummary: 'Fusion restores an additional +10 Core Integrity.',
    effectKey: 'fusion_heal',
    effectValue: 10,
  },

  // Firewall Research (98..172) - 5 nodes
  {
    upgradeId: 'res_fw_bulkhead',
    displayName: 'Core Bulkhead',
    branch: 'Firewall Research',
    ring: 1,
    parentId: null,
    baseCost: 24,
    maxLevel: 1,
    effectSummary: '+10 Max Core Integrity at breach start.',
    effectKey: 'core_integrity_flat',
    effectValue: 10,
  },
  {
    upgradeId: 'res_fw_extraction',
    displayName: 'Emergency Extraction Beacon',
    branch: 'Firewall Research',
    ring: 2,
    parentId: 'res_fw_bulkhead',
    baseCost: 65,
    maxLevel: 1,
    effectSummary: 'Extracting after an Elite encounter grants +25% bonus Data Shards.',
    effectKey: 'unlock_extraction_bonus',
    effectValue: 1,
  },
  {
    upgradeId: 'res_fw_sector_survey',
    displayName: 'Threat Telemetry',
    branch: 'Firewall Research',
    ring: 2,
    parentId: 'res_fw_bulkhead',
    baseCost: 58,
    maxLevel: 1,
    effectSummary: '+10% Shard Vacuum Radius for faster resource recovery.',
    effectKey: 'vacuum_radius_pct',
    effectValue: 0.1,
  },
  {
    upgradeId: 'res_fw_overdrive',
    displayName: 'Threat Overdrive Protocol',
    branch: 'Firewall Research',
    ring: 3,
    parentId: 'res_fw_extraction',
    baseCost: 140,
    maxLevel: 1,
    effectSummary: 'Unlocks optional Overdrive Threat modifier (+30% enemy HP/speed, +50% Boss Bounty).',
    effectKey: 'unlock_overdrive',
    effectValue: 1,
  },
  {
    upgradeId: 'res_fw_aegis_seed',
    displayName: 'Emergency Capacitor',
    branch: 'Firewall Research',
    ring: 3,
    parentId: 'res_fw_sector_survey',
    baseCost: 105,
    maxLevel: 1,
    effectSummary: '+8% Scanner Radius for cleaner threat interception.',
    effectKey: 'scanner_radius_pct',
    effectValue: 0.08,
  },
];

function buildResearchCatalog(): readonly UpgradeNodeSO[] {
  const groups = new Map<string, RawResearchDef[]>();
  for (const raw of RAW_RESEARCH_NODES) {
    const key = `${raw.branch}:${raw.ring}`;
    const bucket = groups.get(key);
    if (bucket) bucket.push(raw);
    else groups.set(key, [raw]);
  }

  return RAW_RESEARCH_NODES.map((raw) => {
    const bucket = groups.get(`${raw.branch}:${raw.ring}`)!;
    const idx = bucket.indexOf(raw);
    const count = bucket.length;
    const [minDeg, maxDeg] = BRANCH_ANGLE_RANGES[raw.branch];
    const angleDeg =
      count === 1
        ? (minDeg + maxDeg) * 0.5
        : Number((minDeg + ((maxDeg - minDeg) * idx) / (count - 1)).toFixed(2));

    return {
      upgradeId: raw.upgradeId,
      displayName: raw.displayName,
      branch: raw.branch,
      ring: raw.ring,
      parentId: raw.parentId,
      angleDeg,
      isPrestigeCapstone: raw.ring === 3,
      baseCost: raw.baseCost,
      growthFactor: 1.45,
      maxLevel: raw.maxLevel,
      effectSummary: raw.effectSummary,
      effectKey: raw.effectKey,
      effectValue: raw.effectValue,
      unlockTargetId: raw.unlockTargetId,
    };
  });
}

export const UPGRADE_NODES: readonly UpgradeNodeSO[] = buildResearchCatalog();

export const UPGRADE_NODE_MAP: ReadonlyMap<string, UpgradeNodeSO> = new Map(
  UPGRADE_NODES.map((node) => [node.upgradeId, node])
);

export function computeUpgradeCost(baseCost: number, currentLevel: number): number {
  return Math.round(baseCost * Math.pow(1.45, currentLevel));
}

// Legacy v1 64-node base costs for accurate 100% shard refund on v1 -> v2 save migration
export const LEGACY_V1_BASE_COSTS: Readonly<Record<string, number>> = {
  sb_radius: 12,
  sb_damage: 14,
  sb_tick: 18,
  sb_cp_wide_pulse: 48,
  sb_cp_focus_beam: 54,
  sb_cp_surge_amp: 62,
  sb_cp_overclock_cd: 58,
  sb_cp_resonance: 135,
  sb_cp_burst_radius: 145,
  sb_cp_pierce_core: 160,
  sb_cp_harmonic_edge: 170,
  sb_cp_hyper_clock: 180,
  sb_cp_singularity_ring: 420,
  sb_cp_omega_pulse: 460,
  sb_cp_prism_breaker: 480,
  sb_cp_zero_latency: 520,
  sb_spawn: 15,
  sb_shard: 20,
  sb_magnet: 16,
  sb_timer: 24,
  sb_ec_cluster_surge: 52,
  sb_ec_gold_vein: 60,
  sb_ec_gravity_well: 50,
  sb_ec_chronos_cell: 68,
  sb_ec_overflow_grid: 148,
  sb_ec_crystal_refine: 165,
  sb_ec_omni_siphon: 140,
  sb_ec_breach_extend: 175,
  sb_ec_hyper_density: 430,
  sb_ec_midas_protocol: 490,
  sb_ec_event_horizon: 410,
  sb_ec_temporal_vault: 470,
  sb_chain: 30,
  sb_nova: 42,
  sb_cv_arc_range: 26,
  sb_cv_fork_arc: 75,
  sb_cv_nova_blast: 80,
  sb_cv_static_field: 70,
  sb_cv_corrupt_shield: 64,
  sb_cv_tesla_coil: 185,
  sb_cv_chain_amp: 195,
  sb_cv_supernova: 205,
  sb_cv_emp_shatter: 190,
  sb_cv_antivirus_wall: 165,
  sb_cv_storm_grid: 510,
  sb_cv_infinite_arc: 530,
  sb_cv_cataclysm_core: 540,
  sb_cv_firewall_purge: 470,
  sb_drone: 35,
  sb_au_drone_cadence: 28,
  sb_au_drone_range: 26,
  sb_au_twin_chassis: 88,
  sb_au_servo_accel: 72,
  sb_au_wide_optic: 68,
  sb_au_auto_vacuum: 65,
  sb_au_swarm_hanger: 210,
  sb_au_laser_payload: 185,
  sb_au_sync_overclock: 190,
  sb_au_sentinel_ring: 175,
  sb_au_orbital_magnet: 170,
  sb_au_hive_command: 560,
  sb_au_apex_beam: 520,
  sb_au_perpetual_loop: 500,
  sb_au_aegis_constellation: 490,
};

export function computeLegacyV1RefundShards(
  legacyLevels: Readonly<Record<string, number>> | undefined
): number {
  if (!legacyLevels) return 0;
  let total = 0;
  for (const [id, rawLvl] of Object.entries(legacyLevels)) {
    const baseCost = LEGACY_V1_BASE_COSTS[id];
    if (!baseCost || typeof rawLvl !== 'number' || !Number.isFinite(rawLvl)) continue;
    const lvl = Math.max(0, Math.min(20, Math.floor(rawLvl)));
    for (let i = 0; i < lvl; i++) {
      total += computeUpgradeCost(baseCost, i);
    }
  }
  return total;
}

export interface UpgradePurchaseResult {
  ok: boolean;
  cost: number;
  remainingWallet: number;
  newLevel: number;
}

export class UpgradeGraphRuntime {
  private readonly levels = new Map<string, number>();

  constructor(initialLevels?: Readonly<Record<string, number>>) {
    this.hydrate(initialLevels);
  }

  hydrate(initialLevels?: Readonly<Record<string, number>>): void {
    this.levels.clear();
    for (const node of UPGRADE_NODES) {
      const raw = initialLevels?.[node.upgradeId];
      const clamped =
        typeof raw === 'number' && Number.isFinite(raw)
          ? Math.max(0, Math.min(node.maxLevel, Math.floor(raw)))
          : 0;
      this.levels.set(node.upgradeId, clamped);
    }
  }

  reset(): void {
    for (const node of UPGRADE_NODES) {
      this.levels.set(node.upgradeId, 0);
    }
  }

  getLevel(upgradeId: string): number {
    return this.levels.get(upgradeId) ?? 0;
  }

  isUnlocked(upgradeId: string): boolean {
    const node = UPGRADE_NODE_MAP.get(upgradeId);
    if (!node) return false;
    if (node.parentId === null) return true;
    return this.getLevel(node.parentId) >= 1;
  }

  isMaxed(upgradeId: string): boolean {
    const node = UPGRADE_NODE_MAP.get(upgradeId);
    if (!node) return true;
    return this.getLevel(upgradeId) >= node.maxLevel;
  }

  getCost(upgradeId: string): number {
    const node = UPGRADE_NODE_MAP.get(upgradeId);
    if (!node) return Infinity;
    const lvl = this.getLevel(upgradeId);
    if (lvl >= node.maxLevel) return Infinity;
    return computeUpgradeCost(node.baseCost, lvl);
  }

  canPurchase(upgradeId: string, walletShards: number): boolean {
    const node = UPGRADE_NODE_MAP.get(upgradeId);
    if (!node) return false;
    if (!this.isUnlocked(upgradeId) || this.isMaxed(upgradeId)) return false;
    return walletShards >= this.getCost(upgradeId);
  }

  purchase(upgradeId: string, walletShards: number): UpgradePurchaseResult {
    const lvl = this.getLevel(upgradeId);
    if (!this.canPurchase(upgradeId, walletShards)) {
      return {
        ok: false,
        cost: 0,
        remainingWallet: walletShards,
        newLevel: lvl,
      };
    }
    const cost = this.getCost(upgradeId);
    const newLevel = lvl + 1;
    this.levels.set(upgradeId, newLevel);
    return {
      ok: true,
      cost,
      remainingWallet: walletShards - cost,
      newLevel,
    };
  }

  getUnlockedNodeCount(): number {
    let count = 0;
    for (const node of UPGRADE_NODES) {
      if ((this.levels.get(node.upgradeId) ?? 0) > 0) count++;
    }
    return count;
  }

  getUnlockedCapstoneCount(): number {
    let count = 0;
    for (const node of UPGRADE_NODES) {
      if (node.isPrestigeCapstone && (this.levels.get(node.upgradeId) ?? 0) > 0) {
        count++;
      }
    }
    return count;
  }

  toRecord(): Record<string, number> {
    const out: Record<string, number> = {};
    for (const node of UPGRADE_NODES) {
      const lvl = this.levels.get(node.upgradeId) ?? 0;
      if (lvl > 0) out[node.upgradeId] = lvl;
    }
    return out;
  }

  getLevelsMap(): ReadonlyMap<string, number> {
    return this.levels;
  }
}

const NODE_BLUEPRINTS: Record<NodeArchetype, NodeBlueprint> = {
  square: {
    archetype: 'square',
    label: 'Swarm Packet',
    maxHp: 18,
    armor: 0,
    baseShards: 2,
    xpYield: 5,
    coreDamage: 8,
    radius: 14,
    moveSpeed: 34,
    hitStopSec: 0,
    isElite: false,
    isBoss: false,
  },
  hex: {
    archetype: 'hex',
    label: 'Armored Bastion',
    maxHp: 46,
    armor: 4,
    baseShards: 4,
    xpYield: 10,
    coreDamage: 18,
    radius: 20,
    moveSpeed: 21,
    hitStopSec: 0.02,
    isElite: false,
    isBoss: false,
  },
  gold: {
    archetype: 'gold',
    label: 'Shard Harvester',
    maxHp: 26,
    armor: 0,
    baseShards: 7,
    xpYield: 11,
    coreDamage: 0,
    radius: 15,
    moveSpeed: 68,
    hitStopSec: 0.02,
    isElite: false,
    isBoss: false,
  },
  corruptor: {
    archetype: 'corruptor',
    label: 'Corruptor Spire',
    maxHp: 32,
    armor: 1,
    baseShards: 5,
    xpYield: 12,
    coreDamage: 6,
    radius: 17,
    moveSpeed: 32,
    hitStopSec: 0.018,
    isElite: false,
    isBoss: false,
  },
  elite_aegis: {
    archetype: 'elite_aegis',
    label: 'Aegis Warden (Elite)',
    maxHp: 260,
    armor: 5,
    baseShards: 22,
    xpYield: 42,
    coreDamage: 24,
    radius: 27,
    moveSpeed: 22,
    hitStopSec: 0.026,
    isElite: true,
    isBoss: false,
  },
  elite_vortex: {
    archetype: 'elite_vortex',
    label: 'Vortex Warden (Elite)',
    maxHp: 310,
    armor: 3,
    baseShards: 26,
    xpYield: 48,
    coreDamage: 26,
    radius: 28,
    moveSpeed: 26,
    hitStopSec: 0.026,
    isElite: true,
    isBoss: false,
  },
  boss_nullifier: {
    archetype: 'boss_nullifier',
    label: 'Nullifier Sovereign (Boss)',
    maxHp: 1150,
    armor: 5,
    baseShards: 60,
    xpYield: 100,
    coreDamage: 14,
    radius: 36,
    moveSpeed: 36,
    hitStopSec: 0.03,
    isElite: false,
    isBoss: true,
  },
};

export const BreachStatDomain = {
  getNodeBlueprint(archetype: NodeArchetype): NodeBlueprint {
    return NODE_BLUEPRINTS[archetype];
  },

  computeEffectiveResearch(
    levels: ReadonlyMap<string, number> | Readonly<Record<string, number>>
  ): EffectiveResearchProfile {
    let scannerRadiusBonus = 0;
    let vacuumRadiusBonus = 0;
    let coreIntegrityBonus = 0;
    let overclockCdReduction = 0;
    let bonusRerolls = 0;
    let fusionHealAmount = 0;
    let overdriveUnlocked = false;
    let extractionBonusUnlocked = false;

    const unlockedAttackIds = new Set<string>([
      'pulse_scanner',
      'arc_relay',
      'nova_detonator',
      'drone_swarm',
      'rail_dart',
      'null_mines',
    ]);
    const unlockedModifierIds = new Set<string>([
      'mod_chain',
      'mod_pierce',
      'mod_split',
      'mod_detonate',
    ]);
    const unlockedRecipeIds = new Set<string>([
      'evo_glacial_storm',
      'evo_singularity_virus',
      'evo_tesla_escorts',
    ]);
    const unlockedOperatorIds = new Set<string>([
      'op_conductor',
      'op_salvager',
      'op_overclocker',
    ]);

    const getLvl = (id: string): number =>
      levels instanceof Map
        ? levels.get(id) ?? 0
        : (levels as Readonly<Record<string, number>>)[id] ?? 0;

    for (const node of UPGRADE_NODES) {
      const lvl = getLvl(node.upgradeId);
      if (lvl <= 0) continue;
      switch (node.effectKey) {
        case 'scanner_radius_pct':
          scannerRadiusBonus += node.effectValue * lvl;
          break;
        case 'vacuum_radius_pct':
          vacuumRadiusBonus += node.effectValue * lvl;
          break;
        case 'core_integrity_flat':
          coreIntegrityBonus += node.effectValue * lvl;
          break;
        case 'overclock_cd_pct':
          overclockCdReduction += node.effectValue * lvl;
          break;
        case 'starting_rerolls':
          bonusRerolls += node.effectValue * lvl;
          break;
        case 'fusion_heal':
          fusionHealAmount += node.effectValue * lvl;
          break;
        case 'unlock_overdrive':
          overdriveUnlocked = true;
          break;
        case 'unlock_extraction_bonus':
          extractionBonusUnlocked = true;
          break;
        case 'unlock_attack':
          if (node.unlockTargetId) unlockedAttackIds.add(node.unlockTargetId);
          break;
        case 'unlock_modifier':
          if (node.unlockTargetId) unlockedModifierIds.add(node.unlockTargetId);
          break;
        case 'unlock_fusion':
          if (node.unlockTargetId) unlockedRecipeIds.add(node.unlockTargetId);
          break;
        case 'unlock_operator':
          if (node.unlockTargetId) unlockedOperatorIds.add(node.unlockTargetId);
          break;
      }
    }

    return {
      scannerRadiusMult: Math.min(1.24, 1 + scannerRadiusBonus),
      vacuumRadius: Math.round(124 * Math.min(1.4, 1 + vacuumRadiusBonus)),
      coreIntegrityBonus: Math.min(30, coreIntegrityBonus),
      overclockCooldownMult: Math.max(0.84, 1 - overclockCdReduction),
      bonusRerolls: Math.min(3, bonusRerolls),
      fusionHealAmount: Math.min(30, fusionHealAmount),
      effectStackCapBonus: getLvl('res_fusion_reroll') > 0 ? 1 : 0,
      overdriveUnlocked,
      extractionBonusUnlocked,
      unlockedAttackIds,
      unlockedModifierIds,
      unlockedRecipeIds,
      unlockedOperatorIds,
    };
  },
} as const;
