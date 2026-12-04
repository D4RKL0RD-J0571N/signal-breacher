// Pre-Run Mode & Free Roam Sandbox Customization Persistence (Zero DOM/React coupling)
import { resolveBrowserStorage, type MinimalStorage } from '../utils/storage';

export type GameModeId = 'standard' | 'free_roam';

export interface RunCustomizationConfig {
  mode: GameModeId;
  maxActiveSlots: number; // 2..16 (99 = unlimited)
  maxPassiveSlots: number; // 2..12
  maxTurrets: number; // 1..16
  maxEffectsPerWeapon: number; // 3..16 (99 = unlimited)
  allowFusedReFusion: boolean;
  enemySpawnMult: number; // 0.5..3.0
  xpGainMult: number; // 0.5..4.0
  minFusionLevel: 1 | 2;
  seedOverride: string;
}

export const RUN_CONFIG_STORAGE_KEY = 'signal_breacher_run_config_v1';

export function createDefaultRunConfig(mode: GameModeId = 'standard'): RunCustomizationConfig {
  if (mode === 'free_roam') {
    return {
      mode: 'free_roam',
      maxActiveSlots: 8,
      maxPassiveSlots: 6,
      maxTurrets: 8,
      maxEffectsPerWeapon: 99,
      allowFusedReFusion: true,
      enemySpawnMult: 1.35,
      xpGainMult: 1.5,
      minFusionLevel: 1,
      seedOverride: '',
    };
  }
  return {
    mode: 'standard',
    maxActiveSlots: 4,
    maxPassiveSlots: 2,
    maxTurrets: 6,
    maxEffectsPerWeapon: 4,
    allowFusedReFusion: false,
    enemySpawnMult: 1.0,
    xpGainMult: 1.0,
    minFusionLevel: 1,
    seedOverride: '',
  };
}

function clampNum(v: unknown, min: number, max: number, fallback: number): number {
  if (typeof v !== 'number' || !Number.isFinite(v)) return fallback;
  return Math.max(min, Math.min(max, v));
}

export function sanitizeRunConfig(raw: Partial<RunCustomizationConfig> | undefined): RunCustomizationConfig {
  const mode: GameModeId = raw?.mode === 'free_roam' ? 'free_roam' : 'standard';
  const def = createDefaultRunConfig(mode);
  if (!raw || typeof raw !== 'object') return def;

  const rawActive = clampNum(raw.maxActiveSlots, 2, 99, def.maxActiveSlots);
  const rawEffects = clampNum(raw.maxEffectsPerWeapon, 3, 99, def.maxEffectsPerWeapon);

  return {
    mode,
    maxActiveSlots: rawActive > 16 ? 99 : Math.round(rawActive),
    maxPassiveSlots: Math.round(clampNum(raw.maxPassiveSlots, 2, 12, def.maxPassiveSlots)),
    maxTurrets: Math.round(clampNum(raw.maxTurrets, 1, 24, def.maxTurrets)),
    maxEffectsPerWeapon: rawEffects > 16 ? 99 : Math.round(rawEffects),
    allowFusedReFusion:
      typeof raw.allowFusedReFusion === 'boolean'
        ? raw.allowFusedReFusion
        : def.allowFusedReFusion,
    enemySpawnMult: Number(clampNum(raw.enemySpawnMult, 0.5, 3.0, def.enemySpawnMult).toFixed(2)),
    xpGainMult: Number(clampNum(raw.xpGainMult, 0.5, 4.0, def.xpGainMult).toFixed(2)),
    minFusionLevel: raw.minFusionLevel === 2 ? 2 : 1,
    seedOverride:
      typeof raw.seedOverride === 'string' ? raw.seedOverride.trim().slice(0, 32) : '',
  };
}

export function loadRunCustomizationConfig(storage?: MinimalStorage): RunCustomizationConfig {
  const target = resolveBrowserStorage(storage);
  if (!target) return createDefaultRunConfig('standard');
  try {
    const raw = target.getItem(RUN_CONFIG_STORAGE_KEY);
    if (!raw) return createDefaultRunConfig('standard');
    return sanitizeRunConfig(JSON.parse(raw) as Partial<RunCustomizationConfig>);
  } catch {
    return createDefaultRunConfig('standard');
  }
}

export function persistRunCustomizationConfig(
  cfg: RunCustomizationConfig,
  storage?: MinimalStorage
): void {
  const target = resolveBrowserStorage(storage);
  if (!target) return;
  try {
    target.setItem(RUN_CONFIG_STORAGE_KEY, JSON.stringify(sanitizeRunConfig(cfg)));
  } catch {
    // Ignore storage quota exceptions safely
  }
}

/** Parses optional user seed text deterministically into an unsigned 32-bit seed. */
export function resolveCustomSeedNumber(seedOverride: string): number | undefined {
  if (!seedOverride || seedOverride.trim().length === 0) return undefined;
  let hash = 2166136261 >>> 0;
  for (let i = 0; i < seedOverride.length; i++) {
    hash ^= seedOverride.charCodeAt(i);
    hash = Math.imul(hash, 16777619) >>> 0;
  }
  return (hash >>> 0) || 1337;
}
