import { UPGRADE_NODES } from '../domain/breachDomain';
import type { CodexDiscoveryState } from '../engine/signalBreacherEngine';
import {
  migrateLegacyV1Profile,
  sanitizeCodex,
  sanitizeKeyBindings,
  sanitizeResearchLevels,
  sanitizeSettings,
  type GameSettings,
  type KeyBindings,
  type LegacyV1SaveProfile,
  type SaveProfile,
} from './settingsStore';

export type AchievementTier = 'Bronze' | 'Silver' | 'Gold' | 'Platinum';

export interface AchievementDef {
  id: string;
  title: string;
  description: string;
  tier: AchievementTier;
}

export const ACHIEVEMENTS: readonly AchievementDef[] = [
  {
    id: 'sb_first_breach',
    title: 'First Intrusion',
    description: 'Complete 1 breach run with at least 1 node cleared.',
    tier: 'Bronze',
  },
  {
    id: 'sb_first_fusion',
    title: 'Modular Synthesis',
    description: 'Discover and forge at least 1 Fused or Evolved attack.',
    tier: 'Bronze',
  },
  {
    id: 'sb_first_victory',
    title: 'Nullifier Broken',
    description: 'Defeat the Sector 06 Boss to win a breach run.',
    tier: 'Silver',
  },
  {
    id: 'sb_shards_120',
    title: 'Amber Harvest',
    description: 'Bank 120+ Data Shards in a single breach run.',
    tier: 'Silver',
  },
  {
    id: 'sb_nodes_250',
    title: 'Packet Shredder',
    description: 'Clear 250 lifetime firewall nodes.',
    tier: 'Silver',
  },
  {
    id: 'sb_research_8',
    title: 'Systems Architect',
    description: 'Unlock 8 / 20 Research Lattice nodes.',
    tier: 'Gold',
  },
  {
    id: 'sb_overdrive_victory',
    title: 'Overdrive Sovereign',
    description: 'Defeat the Sector Boss with Overdrive Threat enabled.',
    tier: 'Gold',
  },
  {
    id: 'sb_research_master_20',
    title: 'Obsidian Protocol Master',
    description: 'Unlock all 20 / 20 Research Lattice nodes.',
    tier: 'Platinum',
  },
];

export interface AchievementEvalInput {
  runNumber: number;
  nodesClearedThisRun: number;
  shardsEarnedThisRun: number;
  lifetimeNodesCleared: number;
  victories: number;
  overdriveVictory: boolean;
  discoveredFusionsCount: number;
  researchLevels: Readonly<Record<string, number>>;
  previouslyUnlocked: readonly string[];
}

export interface AchievementEvalResult {
  unlocked: string[];
  newlyUnlocked: AchievementDef[];
}

export function evaluateAchievements(input: AchievementEvalInput): AchievementEvalResult {
  const currentSet = new Set<string>(input.previouslyUnlocked);

  let unlockedResearchCount = 0;
  for (const node of UPGRADE_NODES) {
    if ((input.researchLevels[node.upgradeId] ?? 0) > 0) {
      unlockedResearchCount++;
    }
  }

  const checks: Array<[string, boolean]> = [
    ['sb_first_breach', input.runNumber >= 1 && input.nodesClearedThisRun >= 1],
    ['sb_first_fusion', input.discoveredFusionsCount >= 1],
    ['sb_first_victory', input.victories >= 1],
    ['sb_shards_120', input.shardsEarnedThisRun >= 120],
    ['sb_nodes_250', input.lifetimeNodesCleared >= 250],
    ['sb_research_8', unlockedResearchCount >= 8],
    ['sb_overdrive_victory', input.overdriveVictory],
    ['sb_research_master_20', unlockedResearchCount >= UPGRADE_NODES.length],
  ];

  const newlyUnlocked: AchievementDef[] = [];
  for (const [id, met] of checks) {
    if (met && !currentSet.has(id)) {
      currentSet.add(id);
      const def = ACHIEVEMENTS.find((a) => a.id === id);
      if (def) newlyUnlocked.push(def);
    }
  }

  return {
    unlocked: Array.from(currentSet).sort(),
    newlyUnlocked,
  };
}

export interface CloudSavePayloadV2 {
  walletShards: number;
  runNumber: number;
  bestNodesCleared: number;
  bestShardsInRun: number;
  lifetimeNodesCleared: number;
  victories: number;
  selectedOperatorId: string;
  researchLevels: Record<string, number>;
  codex: CodexDiscoveryState;
  unlockedAchievements: string[];
  settings: GameSettings;
  keyBindings: KeyBindings;
}

export interface SteamCloudSaveEnvelope {
  schemaVersion: 2;
  appId: 2910410;
  gameId: 'signal_breacher';
  exportedAtIso: string;
  checksum: string;
  payload: CloudSavePayloadV2;
}

function canonicalStringify(value: unknown): string {
  if (value === null || typeof value !== 'object') {
    return JSON.stringify(value);
  }
  if (Array.isArray(value)) {
    return '[' + value.map((item) => canonicalStringify(item)).join(',') + ']';
  }
  const keys = Object.keys(value as Record<string, unknown>).sort();
  const parts: string[] = [];
  for (const k of keys) {
    const v = (value as Record<string, unknown>)[k];
    if (v !== undefined) {
      parts.push(JSON.stringify(k) + ':' + canonicalStringify(v));
    }
  }
  return '{' + parts.join(',') + '}';
}

export function fnv1a32Hex(input: string): string {
  let hash = 0x811c9dc5;
  for (let i = 0; i < input.length; i++) {
    hash ^= input.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193) >>> 0;
  }
  return hash.toString(16).padStart(8, '0');
}

export function exportCloudSaveEnvelope(
  profile: SaveProfile,
  exportedAtIso = new Date().toISOString()
): SteamCloudSaveEnvelope {
  const payload: CloudSavePayloadV2 = {
    walletShards: profile.walletShards,
    runNumber: profile.runNumber,
    bestNodesCleared: profile.bestNodesCleared,
    bestShardsInRun: profile.bestShardsInRun,
    lifetimeNodesCleared: profile.lifetimeNodesCleared,
    victories: profile.victories,
    selectedOperatorId: profile.selectedOperatorId,
    researchLevels: sanitizeResearchLevels(profile.researchLevels),
    codex: sanitizeCodex(profile.codex),
    unlockedAchievements: Array.from(new Set(profile.unlockedAchievements)).sort(),
    settings: sanitizeSettings(profile.settings),
    keyBindings: sanitizeKeyBindings(profile.keyBindings),
  };

  const checksum = fnv1a32Hex(canonicalStringify(payload));
  return {
    schemaVersion: 2,
    appId: 2910410,
    gameId: 'signal_breacher',
    exportedAtIso,
    checksum,
    payload,
  };
}

export type CloudImportResult =
  | { ok: true; profile: SaveProfile; migratedFromV1: boolean }
  | { ok: false; error: string };

export function importCloudSaveEnvelope(rawJson: string): CloudImportResult {
  let parsed: unknown;
  try {
    parsed = JSON.parse(rawJson);
  } catch {
    return { ok: false, error: 'Invalid JSON syntax in cloud save payload.' };
  }

  if (!parsed || typeof parsed !== 'object') {
    return { ok: false, error: 'Cloud save envelope must be a JSON object.' };
  }

  const env = parsed as Record<string, unknown>;
  if (env.schemaVersion !== 1 && env.schemaVersion !== 2) {
    return { ok: false, error: `Unsupported schemaVersion: ${String(env.schemaVersion)}` };
  }
  if (env.appId !== 2910410 || env.gameId !== 'signal_breacher') {
    return { ok: false, error: 'Save envelope belongs to a different appId or gameId.' };
  }
  if (typeof env.checksum !== 'string' || !env.payload || typeof env.payload !== 'object') {
    return { ok: false, error: 'Missing checksum or payload in cloud save envelope.' };
  }

  const expectedChecksum = fnv1a32Hex(canonicalStringify(env.payload));
  if (env.checksum !== expectedChecksum) {
    return { ok: false, error: 'FNV-1a checksum mismatch: save payload was tampered or corrupted.' };
  }

  if (env.schemaVersion === 1) {
    const v1Payload = env.payload as Partial<LegacyV1SaveProfile>;
    return {
      ok: true,
      profile: migrateLegacyV1Profile(v1Payload),
      migratedFromV1: true,
    };
  }

  const p = env.payload as Partial<CloudSavePayloadV2>;
  const profile: SaveProfile = {
    version: 2,
    walletShards: Math.max(0, Math.floor(Number(p.walletShards) || 0)),
    runNumber: Math.max(0, Math.floor(Number(p.runNumber) || 0)),
    bestNodesCleared: Math.max(0, Math.floor(Number(p.bestNodesCleared) || 0)),
    bestShardsInRun: Math.max(0, Math.floor(Number(p.bestShardsInRun) || 0)),
    lifetimeNodesCleared: Math.max(0, Math.floor(Number(p.lifetimeNodesCleared) || 0)),
    victories: Math.max(0, Math.floor(Number(p.victories) || 0)),
    selectedOperatorId:
      typeof p.selectedOperatorId === 'string' ? p.selectedOperatorId : 'op_conductor',
    researchLevels: sanitizeResearchLevels(p.researchLevels),
    codex: sanitizeCodex(p.codex),
    unlockedAchievements: Array.isArray(p.unlockedAchievements)
      ? Array.from(
          new Set(p.unlockedAchievements.filter((a): a is string => typeof a === 'string'))
        ).sort()
      : [],
    settings: sanitizeSettings(p.settings),
    keyBindings: sanitizeKeyBindings(p.keyBindings),
  };

  return { ok: true, profile, migratedFromV1: false };
}
