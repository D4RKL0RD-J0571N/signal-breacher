// Data-Driven 28-Node Mid-Run Tactical Skill Tree (4 Branches x 7 Nodes across Tiers 1-4)
// Lives alongside the 20-node Permanent Research Lattice (UPGRADE_NODES) to preserve Cloud Save v2 parity.

export type TacticalSkillBranch = 'citadel' | 'arsenal' | 'reactor' | 'recon';

export type TacticalSkillTier = 1 | 2 | 3 | 4;

export interface TacticalSkillNodeDef {
  readonly id: string;
  readonly branch: TacticalSkillBranch;
  readonly tier: TacticalSkillTier;
  readonly col: 0 | 1 | 2;
  readonly maxRank: number;
  /** Empty for Tier 1 roots; unlocked once ANY listed parent reaches rank >= 1. */
  readonly parentIds: readonly string[];
  /** Optional minimum total SP spent in this branch (used by Tier 4 capstones). */
  readonly minBranchPoints?: number;
  readonly icon: string;
  readonly statBadge: string;
  readonly titleFallback: string;
  readonly descFallback: string;
}

export interface TacticalSkillBranchMeta {
  readonly id: TacticalSkillBranch;
  readonly accentHex: string;
  readonly glowHex: string;
  readonly titleFallback: string;
  readonly subtitleFallback: string;
}

export const TACTICAL_SKILL_BRANCHES: readonly TacticalSkillBranchMeta[] = [
  {
    id: 'citadel',
    accentHex: '#38BDF8',
    glowHex: 'rgba(56, 189, 248, 0.22)',
    titleFallback: 'Citadel',
    subtitleFallback: 'Core armor, repair & escorts',
  },
  {
    id: 'arsenal',
    accentHex: '#F59E0B',
    glowHex: 'rgba(245, 158, 11, 0.22)',
    titleFallback: 'Arsenal',
    subtitleFallback: 'Damage, range, pierce & blasts',
  },
  {
    id: 'reactor',
    accentHex: '#F43F5E',
    glowHex: 'rgba(244, 63, 94, 0.22)',
    titleFallback: 'Reactor',
    subtitleFallback: 'Overclock bursts & shields',
  },
  {
    id: 'recon',
    accentHex: '#10B981',
    glowHex: 'rgba(16, 185, 129, 0.22)',
    titleFallback: 'Recon',
    subtitleFallback: 'Vacuum, XP, crits & targeting',
  },
];

export const TACTICAL_SKILL_NODES: readonly TacticalSkillNodeDef[] = [
  // ── CITADEL (7 Nodes) ──
  {
    id: 'cit_hull_plating',
    branch: 'citadel',
    tier: 1,
    col: 1,
    maxRank: 3,
    parentIds: [],
    icon: 'SHIELD',
    statBadge: '+12 Core HP',
    titleFallback: 'Reinforced Hull',
    descFallback: '+12 max Core health per rank and restores 12 HP now.',
  },
  {
    id: 'cit_turret_cadence',
    branch: 'citadel',
    tier: 2,
    col: 0,
    maxRank: 3,
    parentIds: ['cit_hull_plating'],
    icon: 'TURRET',
    statBadge: '+10% Turret Rate',
    titleFallback: 'Auto-Loader',
    descFallback: 'Station turrets and drones fire 10% faster per rank.',
  },
  {
    id: 'cit_paint_focus',
    branch: 'citadel',
    tier: 2,
    col: 2,
    maxRank: 3,
    parentIds: ['cit_hull_plating'],
    icon: 'LOCK',
    statBadge: '+10% Lock Dmg',
    titleFallback: 'Focus Fire',
    descFallback: 'Enemies tagged by your cursor take +10% extra damage per rank.',
  },
  {
    id: 'cit_shield_capacitor',
    branch: 'citadel',
    tier: 3,
    col: 0,
    maxRank: 2,
    parentIds: ['cit_turret_cadence'],
    icon: 'BARRIER',
    statBadge: 'Auto Shield',
    titleFallback: 'Pulse Barrier',
    descFallback: 'Refreshes a 2.2s Core shield every 24s (20s at rank 2).',
  },
  {
    id: 'cit_extra_wingman',
    branch: 'citadel',
    tier: 3,
    col: 1,
    maxRank: 2,
    parentIds: ['cit_turret_cadence', 'cit_paint_focus'],
    icon: 'DRONE',
    statBadge: '+1 Escort',
    titleFallback: 'Escort Wing',
    descFallback: 'Deploys +1 extra orbital escort drone around the Core per rank.',
  },
  {
    id: 'cit_nanite_repair',
    branch: 'citadel',
    tier: 3,
    col: 2,
    maxRank: 2,
    parentIds: ['cit_paint_focus'],
    icon: 'REPAIR',
    statBadge: 'Kill Repair',
    titleFallback: 'Repair Nanites',
    descFallback: 'Restores +1 Core HP every 28 kills (22 kills at rank 2).',
  },
  {
    id: 'cit_bastion_capstone',
    branch: 'citadel',
    tier: 4,
    col: 1,
    maxRank: 1,
    parentIds: ['cit_shield_capacitor', 'cit_extra_wingman', 'cit_nanite_repair'],
    minBranchPoints: 4,
    icon: 'CROWN',
    statBadge: '+25% Turret / +20 HP',
    titleFallback: 'Aegis Bastion',
    descFallback: '+25% turret & drone damage and +20 max Core health.',
  },

  // ── ARSENAL (7 Nodes) ──
  {
    id: 'ars_weapon_power',
    branch: 'arsenal',
    tier: 1,
    col: 1,
    maxRank: 3,
    parentIds: [],
    icon: 'POWER',
    statBadge: '+9% Damage',
    titleFallback: 'Heavy Ordnance',
    descFallback: 'All weapons deal +9% more damage per rank.',
  },
  {
    id: 'ars_rapid_cycle',
    branch: 'arsenal',
    tier: 2,
    col: 0,
    maxRank: 3,
    parentIds: ['ars_weapon_power'],
    icon: 'HASTE',
    statBadge: '+7% Fire Rate',
    titleFallback: 'Rapid Cycling',
    descFallback: 'All weapons recharge 7% faster per rank.',
  },
  {
    id: 'ars_high_velocity',
    branch: 'arsenal',
    tier: 2,
    col: 2,
    maxRank: 3,
    parentIds: ['ars_weapon_power'],
    icon: 'SPEED',
    statBadge: '+14% Reach',
    titleFallback: 'Rail Velocity',
    descFallback: 'Projectiles fly 14% faster and reach farther per rank.',
  },
  {
    id: 'ars_blast_payload',
    branch: 'arsenal',
    tier: 3,
    col: 0,
    maxRank: 2,
    parentIds: ['ars_rapid_cycle'],
    icon: 'BLAST',
    statBadge: '+12% Area',
    titleFallback: 'Wide Warheads',
    descFallback: 'Explosions, novas, and mine blasts grow 12% wider per rank.',
  },
  {
    id: 'ars_arc_conduit',
    branch: 'arsenal',
    tier: 3,
    col: 1,
    maxRank: 2,
    parentIds: ['ars_rapid_cycle', 'ars_high_velocity'],
    icon: 'ARC',
    statBadge: '+18% Chain',
    titleFallback: 'Arc Conduit',
    descFallback: 'Chain lightning and beam jumps reach 18% farther per rank.',
  },
  {
    id: 'ars_status_amplifier',
    branch: 'arsenal',
    tier: 3,
    col: 2,
    maxRank: 2,
    parentIds: ['ars_high_velocity'],
    icon: 'STACK',
    statBadge: '+1 Effect Cap',
    titleFallback: 'Status Overdrive',
    descFallback: 'Raises max Burn, Shock, and Corrupt stacks on enemies by +1 per rank.',
  },
  {
    id: 'ars_hypervelocity_capstone',
    branch: 'arsenal',
    tier: 4,
    col: 1,
    maxRank: 1,
    parentIds: ['ars_blast_payload', 'ars_arc_conduit', 'ars_status_amplifier'],
    minBranchPoints: 4,
    icon: 'SPLIT',
    statBadge: '+1 Pierce & Split',
    titleFallback: 'Hyper-Velocity',
    descFallback: 'Shots pierce +1 extra target and fire +1 bonus projectile.',
  },

  // ── REACTOR (7 Nodes) ──
  {
    id: 'rea_coolant_loop',
    branch: 'reactor',
    tier: 1,
    col: 1,
    maxRank: 3,
    parentIds: [],
    icon: 'COOLANT',
    statBadge: '+10% OC Speed',
    titleFallback: 'Coolant Loop',
    descFallback: 'Overclock recharges 10% faster per rank.',
  },
  {
    id: 'rea_shockwave_span',
    branch: 'reactor',
    tier: 2,
    col: 0,
    maxRank: 3,
    parentIds: ['rea_coolant_loop'],
    icon: 'WAVE',
    statBadge: '+14% OC Radius',
    titleFallback: 'Wide Pulse',
    descFallback: 'Overclock blast radius grows +14% per rank.',
  },
  {
    id: 'rea_emp_output',
    branch: 'reactor',
    tier: 2,
    col: 2,
    maxRank: 3,
    parentIds: ['rea_coolant_loop'],
    icon: 'EMP',
    statBadge: '+18% OC Dmg',
    titleFallback: 'Surge Output',
    descFallback: 'Overclock deals +18% more blast damage per rank.',
  },
  {
    id: 'rea_quick_charge',
    branch: 'reactor',
    tier: 3,
    col: 0,
    maxRank: 2,
    parentIds: ['rea_shockwave_span'],
    icon: 'CHARGE',
    statBadge: '+15% Hold Rate',
    titleFallback: 'Fast Capacitor',
    descFallback: 'Hold-to-Overclock charges 15% faster per rank.',
  },
  {
    id: 'rea_aegis_deflector',
    branch: 'reactor',
    tier: 3,
    col: 1,
    maxRank: 2,
    parentIds: ['rea_shockwave_span', 'rea_emp_output'],
    icon: 'REFLECT',
    statBadge: '+0.8s Shield',
    titleFallback: 'Bolt Deflector',
    descFallback: 'Intercepting enemy shots grants +0.8s longer Core shield per rank.',
  },
  {
    id: 'rea_void_siphon',
    branch: 'reactor',
    tier: 3,
    col: 2,
    maxRank: 2,
    parentIds: ['rea_emp_output'],
    icon: 'LEECH',
    statBadge: 'Faster Leech',
    titleFallback: 'Void Siphon',
    descFallback: 'Reduces Leech kills needed to heal the Core by 1 per rank.',
  },
  {
    id: 'rea_singularity_capstone',
    branch: 'reactor',
    tier: 4,
    col: 1,
    maxRank: 1,
    parentIds: ['rea_quick_charge', 'rea_aegis_deflector', 'rea_void_siphon'],
    minBranchPoints: 4,
    icon: 'NOVA',
    statBadge: 'Pull + Twin Blast',
    titleFallback: 'Singularity Surge',
    descFallback: 'Overclock pulls nearby enemies inward and triggers a double shockwave.',
  },

  // ── RECON (7 Nodes) ──
  {
    id: 'rec_tractor_field',
    branch: 'recon',
    tier: 1,
    col: 1,
    maxRank: 3,
    parentIds: [],
    icon: 'MAGNET',
    statBadge: '+28px Vacuum',
    titleFallback: 'Tractor Field',
    descFallback: 'Pulls XP shards from +28px farther away per rank.',
  },
  {
    id: 'rec_xp_telemetry',
    branch: 'recon',
    tier: 2,
    col: 0,
    maxRank: 3,
    parentIds: ['rec_tractor_field'],
    icon: 'XP',
    statBadge: '+12% Shard XP',
    titleFallback: 'XP Uplift',
    descFallback: 'Absorbed shards grant +12% more experience per rank.',
  },
  {
    id: 'rec_wide_scanner',
    branch: 'recon',
    tier: 2,
    col: 2,
    maxRank: 3,
    parentIds: ['rec_tractor_field'],
    icon: 'SCAN',
    statBadge: '+14% Paint Area',
    titleFallback: 'Wide Scanner',
    descFallback: 'Cursor target-painting ring grows +14% wider per rank.',
  },
  {
    id: 'rec_lock_persistence',
    branch: 'recon',
    tier: 3,
    col: 0,
    maxRank: 2,
    parentIds: ['rec_xp_telemetry'],
    icon: 'TIMER',
    statBadge: '+0.8s Lock',
    titleFallback: 'Sticky Telemetry',
    descFallback: 'Target paint locks stay active +0.8s longer per rank.',
  },
  {
    id: 'rec_precision_crits',
    branch: 'recon',
    tier: 3,
    col: 1,
    maxRank: 2,
    parentIds: ['rec_xp_telemetry', 'rec_wide_scanner'],
    icon: 'CRIT',
    statBadge: '+10% Lock Crit',
    titleFallback: 'Weakpoint Lock',
    descFallback: '+10% critical hit chance against painted targets per rank.',
  },
  {
    id: 'rec_reroll_cache',
    branch: 'recon',
    tier: 3,
    col: 2,
    maxRank: 2,
    parentIds: ['rec_wide_scanner'],
    icon: 'REROLL',
    statBadge: '+Reroll Supply',
    titleFallback: 'Tactical Cache',
    descFallback: 'Grants +1 draft reroll now, plus bonus rerolls on future level-ups.',
  },
  {
    id: 'rec_void_mastery_capstone',
    branch: 'recon',
    tier: 4,
    col: 1,
    maxRank: 1,
    parentIds: ['rec_lock_persistence', 'rec_precision_crits', 'rec_reroll_cache'],
    minBranchPoints: 4,
    icon: 'SLOT',
    statBadge: '+25% Yield / +1 Slot',
    titleFallback: 'Void Mastery',
    descFallback: '+25% shard & XP gain and unlocks +1 active weapon slot.',
  },
];

export const TACTICAL_SKILL_MAP = new Map<string, TacticalSkillNodeDef>(
  TACTICAL_SKILL_NODES.map((node) => [node.id, node])
);

export interface TacticalSkillBonuses {
  coreMaxIntegrityFlat: number;
  turretFireRateMult: number;
  turretDamageMult: number;
  paintedDamageBonus: number;
  autoShieldIntervalSec: number;
  extraEscortDrones: number;
  naniteKillThreshold: number;

  weaponDamageMult: number;
  weaponCooldownRateMult: number;
  projectileSpeedMult: number;
  areaRadiusMult: number;
  chainRangeMult: number;
  extraStatusStackCap: number;
  bonusPierce: number;
  bonusSplitProjectiles: number;

  overclockCooldownRateMult: number;
  overclockRadiusMult: number;
  overclockDamageMult: number;
  overclockHoldSpeedMult: number;
  interceptShieldBonusSec: number;
  leechThresholdReduction: number;
  singularityOverclock: boolean;

  vacuumRadiusFlat: number;
  xpGainMult: number;
  shardYieldMult: number;
  scannerRadiusMult: number;
  paintDurationBonusSec: number;
  paintedCritChance: number;
  rerollCacheRank: number;
  extraWeaponSlots: number;
}

/** Counts total SP invested in a given branch. */
export function countBranchSkillPoints(
  branch: TacticalSkillBranch,
  ranks: Record<string, number>
): number {
  let total = 0;
  for (let i = 0; i < TACTICAL_SKILL_NODES.length; i++) {
    const node = TACTICAL_SKILL_NODES[i];
    if (node.branch === branch) {
      total += Math.max(0, Math.min(node.maxRank, Math.floor(ranks[node.id] ?? 0)));
    }
  }
  return total;
}

/** Returns whether a tactical skill node is structurally unlocked by parents and branch depth. */
export function isTacticalSkillUnlocked(
  skillId: string,
  ranks: Record<string, number>
): boolean {
  const def = TACTICAL_SKILL_MAP.get(skillId);
  if (!def) return false;
  if (def.minBranchPoints && countBranchSkillPoints(def.branch, ranks) < def.minBranchPoints) {
    return false;
  }
  if (def.parentIds.length === 0) return true;
  for (let i = 0; i < def.parentIds.length; i++) {
    if ((ranks[def.parentIds[i]] ?? 0) >= 1) return true;
  }
  return false;
}

/** Validates whether the player can spend 1 SP on `skillId` right now. */
export function canUpgradeTacticalSkill(
  skillId: string,
  ranks: Record<string, number>,
  unspentSp: number
): boolean {
  if (unspentSp <= 0) return false;
  const def = TACTICAL_SKILL_MAP.get(skillId);
  if (!def) return false;
  const currentRank = Math.max(0, Math.floor(ranks[skillId] ?? 0));
  if (currentRank >= def.maxRank) return false;
  return isTacticalSkillUnlocked(skillId, ranks);
}

/** Aggregates all 28 Tactical Skill ranks into deterministic runtime modifiers. */
export function computeTacticalSkillBonuses(ranks: Record<string, number>): TacticalSkillBonuses {
  const r = (id: string): number => {
    const def = TACTICAL_SKILL_MAP.get(id);
    if (!def) return 0;
    return Math.max(0, Math.min(def.maxRank, Math.floor(ranks[id] ?? 0)));
  };

  const citHull = r('cit_hull_plating');
  const citRate = r('cit_turret_cadence');
  const citPaint = r('cit_paint_focus');
  const citShield = r('cit_shield_capacitor');
  const citWing = r('cit_extra_wingman');
  const citNanite = r('cit_nanite_repair');
  const citCap = r('cit_bastion_capstone');

  const arsPower = r('ars_weapon_power');
  const arsCycle = r('ars_rapid_cycle');
  const arsVel = r('ars_high_velocity');
  const arsBlast = r('ars_blast_payload');
  const arsArc = r('ars_arc_conduit');
  const arsStack = r('ars_status_amplifier');
  const arsCap = r('ars_hypervelocity_capstone');

  const reaCool = r('rea_coolant_loop');
  const reaSpan = r('rea_shockwave_span');
  const reaEmp = r('rea_emp_output');
  const reaCharge = r('rea_quick_charge');
  const reaDeflect = r('rea_aegis_deflector');
  const reaLeech = r('rea_void_siphon');
  const reaCap = r('rea_singularity_capstone');

  const recVac = r('rec_tractor_field');
  const recXp = r('rec_xp_telemetry');
  const recScan = r('rec_wide_scanner');
  const recLock = r('rec_lock_persistence');
  const recCrit = r('rec_precision_crits');
  const recReroll = r('rec_reroll_cache');
  const recCap = r('rec_void_mastery_capstone');

  return {
    coreMaxIntegrityFlat: citHull * 12 + citCap * 20,
    turretFireRateMult: 1 + citRate * 0.1,
    turretDamageMult: 1 + citCap * 0.25,
    paintedDamageBonus: citPaint * 0.1,
    autoShieldIntervalSec: citShield === 0 ? 0 : citShield === 1 ? 24 : 20,
    extraEscortDrones: citWing,
    naniteKillThreshold: citNanite === 0 ? 0 : citNanite === 1 ? 28 : 22,

    weaponDamageMult: 1 + arsPower * 0.09,
    weaponCooldownRateMult: 1 + arsCycle * 0.07,
    projectileSpeedMult: 1 + arsVel * 0.14,
    areaRadiusMult: 1 + arsBlast * 0.12,
    chainRangeMult: 1 + arsArc * 0.18,
    extraStatusStackCap: arsStack,
    bonusPierce: arsCap,
    bonusSplitProjectiles: arsCap,

    overclockCooldownRateMult: 1 + reaCool * 0.1,
    overclockRadiusMult: 1 + reaSpan * 0.14,
    overclockDamageMult: 1 + reaEmp * 0.18,
    overclockHoldSpeedMult: 1 + reaCharge * 0.15,
    interceptShieldBonusSec: reaDeflect * 0.8,
    leechThresholdReduction: reaLeech,
    singularityOverclock: reaCap > 0,

    vacuumRadiusFlat: recVac * 28,
    xpGainMult: (1 + recXp * 0.12) * (1 + recCap * 0.25),
    shardYieldMult: 1 + recCap * 0.25,
    scannerRadiusMult: 1 + recScan * 0.14,
    paintDurationBonusSec: recLock * 0.8,
    paintedCritChance: recCrit * 0.1,
    rerollCacheRank: recReroll,
    extraWeaponSlots: recCap,
  };
}
