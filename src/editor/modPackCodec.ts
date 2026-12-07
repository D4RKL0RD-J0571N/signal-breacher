// Unified Studio Mod Pack Codec (v2 full pack + backward-compatible v1 asset manifests)
import {
  createEmptyAssetOverrides,
  sanitizeAssetOverrides,
  type AssetPackOverrides,
} from '../assets/assetPackRegistry';
import { sanitizeMusicStyle, type MusicStyleId } from '../audio/musicEngine';
import {
  createDefaultDecorations,
  sanitizeDecorations,
  type DecorationProp,
} from '../decorations/decorationRegistry';
import { CORE_X, CORE_Y } from '../renderer/rendererTypes';
import {
  createDefaultShaderConfig,
  sanitizeShaderConfig,
  type ShaderConfig,
} from '../shaders/shaderConfig';
import { sanitizeThemeId, type ThemeId } from '../themes/themeRegistry';
import { safeReadJson, safeWriteJson, type MinimalStorage } from '../utils/storage';

export const DECORATIONS_STORAGE_KEY = 'signal_breacher_decorations_v2';
const LEGACY_DECORATIONS_STORAGE_KEY = 'signal_breacher_decorations_v1';

export interface StudioModPackV2 {
  version: 2;
  assets: AssetPackOverrides;
  decorations: DecorationProp[];
  shaderConfig: ShaderConfig;
  musicStyle: MusicStyleId;
  themeId?: ThemeId;
}

/** Loads persisted orbital decorations (auto-migrating legacy v1 1280x720 coordinates to 3200x1800). */
export function loadDecorations(storage?: MinimalStorage): DecorationProp[] {
  const parsed = safeReadJson<unknown>(DECORATIONS_STORAGE_KEY, storage);
  if (parsed) return sanitizeDecorations(parsed);
  const legacy = safeReadJson<unknown>(LEGACY_DECORATIONS_STORAGE_KEY, storage);
  if (Array.isArray(legacy) && legacy.length > 0) {
    const offsetX = CORE_X - 640;
    const offsetY = CORE_Y - 360;
    const migrated = legacy.map((entry) => {
      if (!entry || typeof entry !== 'object') return entry;
      const rec = entry as Record<string, unknown>;
      return {
        ...rec,
        x: typeof rec.x === 'number' ? rec.x + offsetX : CORE_X,
        y: typeof rec.y === 'number' ? rec.y + offsetY : CORE_Y,
      };
    });
    return sanitizeDecorations(migrated);
  }
  return createDefaultDecorations();
}

/** Saves orbital decorations to localStorage. */
export function persistDecorations(
  decorations: readonly DecorationProp[],
  storage?: MinimalStorage
): boolean {
  return safeWriteJson(DECORATIONS_STORAGE_KEY, decorations, storage);
}

/** Exports a portable Mod Pack v2 JSON string combining assets, props, shaders, and music. */
export function exportModPackJson(pack: StudioModPackV2): string {
  const normalized: StudioModPackV2 = {
    version: 2,
    assets: sanitizeAssetOverrides(pack.assets),
    decorations: sanitizeDecorations(pack.decorations),
    shaderConfig: sanitizeShaderConfig(pack.shaderConfig),
    musicStyle: sanitizeMusicStyle(pack.musicStyle),
    themeId: sanitizeThemeId(pack.themeId),
  };
  return JSON.stringify(normalized, null, 2);
}

/** Imports either a full StudioModPackV2 or a legacy v1 asset-only manifest safely. */
export function importModPackJson(
  rawJson: string
):
  | { ok: true; pack: Partial<StudioModPackV2>; kind: 'v2' | 'v1_assets' }
  | { ok: false; error: string } {
  let parsed: unknown;
  try {
    parsed = JSON.parse(rawJson);
  } catch {
    return { ok: false, error: 'Invalid JSON syntax in Mod Pack / Manifest.' };
  }
  if (!parsed || typeof parsed !== 'object') {
    return { ok: false, error: 'Mod Pack must be a JSON object.' };
  }

  const obj = parsed as Record<string, unknown>;
  if (obj.version === 1) {
    return {
      ok: true,
      kind: 'v1_assets',
      pack: { assets: sanitizeAssetOverrides(obj) },
    };
  }
  if (obj.version !== 2) {
    return { ok: false, error: `Unsupported Mod Pack version: ${String(obj.version)}` };
  }

  return {
    ok: true,
    kind: 'v2',
    pack: {
      version: 2,
      assets: obj.assets ? sanitizeAssetOverrides(obj.assets) : createEmptyAssetOverrides(),
      decorations: obj.decorations ? sanitizeDecorations(obj.decorations) : undefined,
      shaderConfig: obj.shaderConfig ? sanitizeShaderConfig(obj.shaderConfig) : createDefaultShaderConfig(),
      musicStyle: obj.musicStyle ? sanitizeMusicStyle(obj.musicStyle) : undefined,
      themeId: obj.themeId ? sanitizeThemeId(obj.themeId) : undefined,
    },
  };
}
