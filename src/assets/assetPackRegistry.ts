import type { NodeArchetype } from '../domain/breachDomain';
import type { MinimalStorage } from '../persistence/settingsStore';

export type ArtRenderMode = 'nanobanana_sprites' | 'procedural_sdf';

export type AssetCategory =
  | 'Core & Arena'
  | 'Threats & Boss'
  | 'Operators'
  | 'Arsenal & Evolutions'
  | 'Decorations';

export type AssetSlotId =
  | 'title_emblem'
  | 'arena_backdrop'
  | 'breach_core'
  | 'data_shard'
  | 'escort_drone'
  | 'rail_dart'
  | 'null_mine'
  | 'enemy_square'
  | 'enemy_hex'
  | 'enemy_gold'
  | 'enemy_corruptor'
  | 'elite_aegis'
  | 'elite_vortex'
  | 'boss_nullifier'
  | 'void_bolt'
  | 'op_conductor'
  | 'op_salvager'
  | 'op_overclocker'
  | 'op_architect'
  | 'relay_ai_portrait'
  | 'atk_pulse_scanner'
  | 'atk_arc_relay'
  | 'atk_nova_detonator'
  | 'atk_drone_swarm'
  | 'atk_rail_dart'
  | 'atk_null_mines'
  | 'atk_blight_weaver'
  | 'atk_cryo_lance'
  | 'evo_glacial_storm'
  | 'evo_singularity_virus'
  | 'evo_tesla_escorts'
  | 'evo_cinder_barrage'
  | 'evo_prism_annihilator'
  | 'decor_relay_pylon'
  | 'decor_nav_beacon'
  | 'decor_orbital_debris'
  | 'decor_nebula_cloud';

export interface AssetSlotDef {
  id: AssetSlotId;
  label: string;
  category: AssetCategory;
  defaultUrl: string;
  chromaKeyBlack: boolean;
}

export const ASSET_OVERRIDE_STORAGE_KEY = 'signal_breacher_asset_overrides_v1';

export const ASSET_SLOT_DEFINITIONS: readonly AssetSlotDef[] = [
  // Core & Arena (7)
  { id: 'title_emblem', label: 'Title Crest Emblem', category: 'Core & Arena', defaultUrl: './assets/nanobanana/title_emblem.png', chromaKeyBlack: true },
  { id: 'arena_backdrop', label: 'Arena Circuit Floor', category: 'Core & Arena', defaultUrl: './assets/nanobanana/arena_backdrop.png', chromaKeyBlack: false },
  { id: 'breach_core', label: 'Breach Core Reactor', category: 'Core & Arena', defaultUrl: './assets/nanobanana/breach_core.png', chromaKeyBlack: true },
  { id: 'data_shard', label: 'Amber Data Shard', category: 'Core & Arena', defaultUrl: './assets/nanobanana/data_shard.png', chromaKeyBlack: true },
  { id: 'escort_drone', label: 'Orbital Escort Drone', category: 'Core & Arena', defaultUrl: './assets/nanobanana/escort_drone.png', chromaKeyBlack: true },
  { id: 'rail_dart', label: 'Vector Rail Dart', category: 'Core & Arena', defaultUrl: './assets/nanobanana/rail_dart.png', chromaKeyBlack: true },
  { id: 'null_mine', label: 'Armed Null Mine', category: 'Core & Arena', defaultUrl: './assets/nanobanana/null_mine.png', chromaKeyBlack: true },

  // Threats & Boss (8)
  { id: 'enemy_square', label: 'Swarm Packet (Square)', category: 'Threats & Boss', defaultUrl: './assets/nanobanana/enemy_square.png', chromaKeyBlack: true },
  { id: 'enemy_hex', label: 'Armored Bastion (Hex)', category: 'Threats & Boss', defaultUrl: './assets/nanobanana/enemy_hex.png', chromaKeyBlack: true },
  { id: 'enemy_gold', label: 'Shard Harvester (Gold)', category: 'Threats & Boss', defaultUrl: './assets/nanobanana/enemy_gold.png', chromaKeyBlack: true },
  { id: 'enemy_corruptor', label: 'Corruptor Spire', category: 'Threats & Boss', defaultUrl: './assets/nanobanana/enemy_corruptor.png', chromaKeyBlack: true },
  { id: 'elite_aegis', label: 'Aegis Warden (Elite)', category: 'Threats & Boss', defaultUrl: './assets/nanobanana/elite_aegis.png', chromaKeyBlack: true },
  { id: 'elite_vortex', label: 'Vortex Warden (Elite)', category: 'Threats & Boss', defaultUrl: './assets/nanobanana/elite_vortex.png', chromaKeyBlack: true },
  { id: 'boss_nullifier', label: 'Nullifier Sovereign (Boss)', category: 'Threats & Boss', defaultUrl: './assets/nanobanana/boss_nullifier.png', chromaKeyBlack: true },
  { id: 'void_bolt', label: 'Void Plasma Bolt', category: 'Threats & Boss', defaultUrl: './assets/nanobanana/void_bolt.png', chromaKeyBlack: true },

  // Operators & Station AI (5)
  { id: 'op_conductor', label: 'VEX // Conductor', category: 'Operators', defaultUrl: './assets/nanobanana/op_conductor.png', chromaKeyBlack: false },
  { id: 'op_salvager', label: 'KARA // Salvager', category: 'Operators', defaultUrl: './assets/nanobanana/op_salvager.png', chromaKeyBlack: false },
  { id: 'op_overclocker', label: 'ZERO // Overclocker', category: 'Operators', defaultUrl: './assets/nanobanana/op_overclocker.png', chromaKeyBlack: false },
  { id: 'op_architect', label: 'BASTION // Architect', category: 'Operators', defaultUrl: './assets/nanobanana/op_architect.png', chromaKeyBlack: false },
  { id: 'relay_ai_portrait', label: 'AEGIS-9 // Core AI', category: 'Operators', defaultUrl: './assets/nanobanana/relay_ai_portrait.png', chromaKeyBlack: false },

  // Arsenal & Evolutions (13)
  { id: 'atk_pulse_scanner', label: 'Pulse Scanner', category: 'Arsenal & Evolutions', defaultUrl: './assets/nanobanana/atk_pulse_scanner.png', chromaKeyBlack: false },
  { id: 'atk_arc_relay', label: 'Arc Relay', category: 'Arsenal & Evolutions', defaultUrl: './assets/nanobanana/atk_arc_relay.png', chromaKeyBlack: false },
  { id: 'atk_nova_detonator', label: 'Nova Detonator', category: 'Arsenal & Evolutions', defaultUrl: './assets/nanobanana/atk_nova_detonator.png', chromaKeyBlack: false },
  { id: 'atk_drone_swarm', label: 'Drone Swarm', category: 'Arsenal & Evolutions', defaultUrl: './assets/nanobanana/atk_drone_swarm.png', chromaKeyBlack: false },
  { id: 'atk_rail_dart', label: 'Rail Dart', category: 'Arsenal & Evolutions', defaultUrl: './assets/nanobanana/atk_rail_dart.png', chromaKeyBlack: false },
  { id: 'atk_null_mines', label: 'Null Mines', category: 'Arsenal & Evolutions', defaultUrl: './assets/nanobanana/atk_null_mines.png', chromaKeyBlack: false },
  { id: 'atk_blight_weaver', label: 'Blight Weaver', category: 'Arsenal & Evolutions', defaultUrl: './assets/nanobanana/atk_blight_weaver.png', chromaKeyBlack: false },
  { id: 'atk_cryo_lance', label: 'Cryo Lance', category: 'Arsenal & Evolutions', defaultUrl: './assets/nanobanana/atk_cryo_lance.png', chromaKeyBlack: false },
  { id: 'evo_glacial_storm', label: 'Glacial Storm (Evo)', category: 'Arsenal & Evolutions', defaultUrl: './assets/nanobanana/evo_glacial_storm.png', chromaKeyBlack: false },
  { id: 'evo_singularity_virus', label: 'Singularity Virus (Evo)', category: 'Arsenal & Evolutions', defaultUrl: './assets/nanobanana/evo_singularity_virus.png', chromaKeyBlack: false },
  { id: 'evo_tesla_escorts', label: 'Tesla Escorts (Evo)', category: 'Arsenal & Evolutions', defaultUrl: './assets/nanobanana/evo_tesla_escorts.png', chromaKeyBlack: false },
  { id: 'evo_cinder_barrage', label: 'Cinder Barrage (Evo)', category: 'Arsenal & Evolutions', defaultUrl: './assets/nanobanana/evo_cinder_barrage.png', chromaKeyBlack: false },
  { id: 'evo_prism_annihilator', label: 'Prism Annihilator (Evo)', category: 'Arsenal & Evolutions', defaultUrl: './assets/nanobanana/evo_prism_annihilator.png', chromaKeyBlack: false },

  // Decorations (4)
  { id: 'decor_relay_pylon', label: 'Orbital Relay Pylon', category: 'Decorations', defaultUrl: './assets/nanobanana/decor_relay_pylon.png', chromaKeyBlack: true },
  { id: 'decor_nav_beacon', label: 'Orbital Nav Beacon', category: 'Decorations', defaultUrl: './assets/nanobanana/decor_nav_beacon.png', chromaKeyBlack: true },
  { id: 'decor_orbital_debris', label: 'Station Hull Debris', category: 'Decorations', defaultUrl: './assets/nanobanana/decor_orbital_debris.png', chromaKeyBlack: true },
  { id: 'decor_nebula_cloud', label: 'Cosmic Nebula Wisp', category: 'Decorations', defaultUrl: './assets/nanobanana/decor_nebula_cloud.png', chromaKeyBlack: true },
];

export const ASSET_SLOT_MAP: ReadonlyMap<AssetSlotId, AssetSlotDef> = new Map(
  ASSET_SLOT_DEFINITIONS.map((def) => [def.id, def])
);

export function archetypeToAssetSlot(archetype: NodeArchetype): AssetSlotId {
  switch (archetype) {
    case 'square':
      return 'enemy_square';
    case 'hex':
      return 'enemy_hex';
    case 'gold':
      return 'enemy_gold';
    case 'corruptor':
      return 'enemy_corruptor';
    case 'elite_aegis':
      return 'elite_aegis';
    case 'elite_vortex':
      return 'elite_vortex';
    case 'boss_nullifier':
      return 'boss_nullifier';
  }
}

export function kindNumToAssetSlot(kindNum: number, isBoss: boolean, isElite: boolean): AssetSlotId {
  const k = Math.round(kindNum);
  if (k === 5) return isBoss ? 'boss_nullifier' : 'breach_core';
  if (k === 1) return isElite ? 'elite_aegis' : 'enemy_hex';
  if (k === 3) return isElite ? 'elite_vortex' : 'enemy_corruptor';
  if (k === 2) return 'enemy_gold';
  return 'enemy_square';
}

export function attackIdToAssetSlot(definitionId: string): AssetSlotId {
  if (definitionId.startsWith('evo_')) {
    if (ASSET_SLOT_MAP.has(definitionId as AssetSlotId)) {
      return definitionId as AssetSlotId;
    }
  }
  const candidate = `atk_${definitionId}` as AssetSlotId;
  if (ASSET_SLOT_MAP.has(candidate)) return candidate;
  if (definitionId.startsWith('hybrid_')) {
    const basePart = definitionId.split('_')[1] ?? 'pulse';
    const secondPart = definitionId.split('_')[2] ?? 'scanner';
    const guessed = `atk_${basePart}_${secondPart}` as AssetSlotId;
    if (ASSET_SLOT_MAP.has(guessed)) return guessed;
  }
  return 'atk_pulse_scanner';
}

export function operatorIdToAssetSlot(operatorId: string): AssetSlotId {
  if (ASSET_SLOT_MAP.has(operatorId as AssetSlotId)) {
    return operatorId as AssetSlotId;
  }
  return 'op_conductor';
}

export interface AssetPackOverrides {
  version: 1;
  customUrls: Partial<Record<AssetSlotId, string>>;
  disabledSlots: AssetSlotId[];
}

export function createEmptyAssetOverrides(): AssetPackOverrides {
  return {
    version: 1,
    customUrls: {},
    disabledSlots: [],
  };
}

/** Normalizes legacy root-relative NanoBanana URLs so itch.io subpath hosting works cleanly. */
export function normalizeAssetUrl(rawUrl: string): string {
  const trimmed = rawUrl.trim();
  if (trimmed.startsWith('/assets/nanobanana/')) {
    return `.${trimmed}`;
  }
  return trimmed;
}

export function sanitizeAssetOverrides(raw: unknown): AssetPackOverrides {
  const clean = createEmptyAssetOverrides();
  if (!raw || typeof raw !== 'object') return clean;
  const obj = raw as Partial<AssetPackOverrides>;

  if (obj.customUrls && typeof obj.customUrls === 'object') {
    for (const [k, v] of Object.entries(obj.customUrls)) {
      if (!ASSET_SLOT_MAP.has(k as AssetSlotId)) continue;
      if (typeof v === 'string' && v.trim().length > 0 && v.length <= 2_500_000) {
        clean.customUrls[k as AssetSlotId] = normalizeAssetUrl(v);
      }
    }
  }

  if (Array.isArray(obj.disabledSlots)) {
    clean.disabledSlots = Array.from(
      new Set(
        obj.disabledSlots.filter((id): id is AssetSlotId => ASSET_SLOT_MAP.has(id as AssetSlotId))
      )
    ).sort();
  }

  return clean;
}

export function resolveSlotUrl(slotId: AssetSlotId, overrides: AssetPackOverrides): string | null {
  if (overrides.disabledSlots.includes(slotId)) return null;
  return overrides.customUrls[slotId] ?? ASSET_SLOT_MAP.get(slotId)?.defaultUrl ?? null;
}

export function exportAssetManifestJson(overrides: AssetPackOverrides): string {
  return JSON.stringify(sanitizeAssetOverrides(overrides), null, 2);
}

export function importAssetManifestJson(
  rawJson: string
): { ok: true; overrides: AssetPackOverrides } | { ok: false; error: string } {
  let parsed: unknown;
  try {
    parsed = JSON.parse(rawJson);
  } catch {
    return { ok: false, error: 'Invalid JSON syntax in asset manifest.' };
  }
  if (!parsed || typeof parsed !== 'object') {
    return { ok: false, error: 'Asset manifest must be a JSON object.' };
  }
  const obj = parsed as Record<string, unknown>;
  if (obj.version !== 1) {
    return { ok: false, error: `Unsupported asset manifest version: ${String(obj.version)}` };
  }
  return { ok: true, overrides: sanitizeAssetOverrides(parsed) };
}

function resolveStorage(custom?: MinimalStorage): MinimalStorage | null {
  if (custom) return custom;
  if (typeof window !== 'undefined' && window.localStorage) {
    return window.localStorage;
  }
  return null;
}

export function loadAssetOverrides(storage?: MinimalStorage): AssetPackOverrides {
  const target = resolveStorage(storage);
  if (!target) return createEmptyAssetOverrides();
  try {
    const raw = target.getItem(ASSET_OVERRIDE_STORAGE_KEY);
    if (!raw) return createEmptyAssetOverrides();
    return sanitizeAssetOverrides(JSON.parse(raw));
  } catch {
    return createEmptyAssetOverrides();
  }
}

export function persistAssetOverrides(
  overrides: AssetPackOverrides,
  storage?: MinimalStorage
): boolean {
  const target = resolveStorage(storage);
  if (!target) return false;
  try {
    target.setItem(ASSET_OVERRIDE_STORAGE_KEY, JSON.stringify(overrides));
    return true;
  } catch {
    return false;
  }
}
