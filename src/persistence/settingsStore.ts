import type { ArtRenderMode } from '../assets/assetPackRegistry';
import { sanitizeMusicStyle, type MusicStyleId } from '../audio/musicEngine';
import {
  UPGRADE_NODE_MAP,
  computeLegacyV1RefundShards,
} from '../domain/breachDomain';
import { OPERATOR_DEFINITION_MAP } from '../domain/rogueliteContent';
import type { CodexDiscoveryState } from '../engine/signalBreacherEngine';
import { sanitizeLocale, type LocaleId } from '../i18n/i18n';
import {
  createDefaultShaderConfig,
  sanitizeShaderConfig,
  type ShaderConfig,
} from '../shaders/shaderConfig';
import { sanitizeThemeId, type ThemeId } from '../themes/themeRegistry';
import { fitAspect16By9 } from '../utils/math';
import {
  resolveBrowserStorage,
  type MinimalStorage,
} from '../utils/storage';

export { fitAspect16By9, type MinimalStorage };

export type ViewMode = 'standard' | 'theater';
export type TouchControlsMode = 'auto' | 'always' | 'off';
export type RenderQualityMode = 'auto' | 'performance' | 'crisp';

export interface GameSettings {
  locale: LocaleId;
  masterVolume: number;
  sfxVolume: number;
  musicVolume: number;
  musicStyle: MusicStyleId;
  muted: boolean;
  screenShakePct: number;
  showFloatingTexts: boolean;
  highContrastGrid: boolean;
  reducedMotion: boolean;
  showFpsCounter: boolean;
  showShortsSafeGuide: boolean;
  autoPauseOnBlur: boolean;
  skipStoryBeats: boolean;
  showDecorations: boolean;
  viewMode: ViewMode;
  artMode: ArtRenderMode;
  shaderConfig: ShaderConfig;
  themeId: ThemeId;
  touchControls: TouchControlsMode;
  renderQuality: RenderQualityMode;
  tutorialCompleted: boolean;
}

/** Resolves effective canvas DPR with desktop supersampling (SSAA up to 2.5x) while keeping mobile/software fast. */
export function resolveTargetRenderDpr(
  quality: RenderQualityMode,
  isSoftwareRenderer: boolean,
  isCompactOrTouch: boolean,
  deviceDpr = typeof window !== 'undefined' ? window.devicePixelRatio || 1 : 1,
  stageDisplayScale = 1
): number {
  if (quality === 'performance') return 0.85;
  if (isSoftwareRenderer) return 1;
  const effectiveDisplay = Math.max(1, stageDisplayScale);
  if (quality === 'crisp') {
    const ssaa = isCompactOrTouch
      ? deviceDpr
      : Math.max(2.0, deviceDpr * effectiveDisplay * 1.35);
    return Math.min(2.5, Math.max(1, ssaa));
  }
  if (isCompactOrTouch) return 1;
  return Math.min(2.5, Math.max(1.5, deviceDpr * effectiveDisplay * 1.25));
}

export interface KeyBindings {
  pause: string;
  mute: string;
  overclock: string;
  restart: string;
}

export interface SaveProfile {
  version: 2;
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
  migratedFromV1?: boolean;
}

export interface LegacyV1SaveProfile {
  version: 1;
  walletShards: number;
  runNumber: number;
  bestNodesCleared: number;
  bestShardsInRun: number;
  lifetimeNodesCleared: number;
  upgradeLevels: Record<string, number>;
  unlockedAchievements: string[];
  settings: GameSettings;
  keyBindings: KeyBindings;
}

export const STORAGE_KEY = 'signal_breacher_profile_v2';
export const LEGACY_STORAGE_KEY = 'signal_breacher_profile_v1';

export function createDefaultSettings(): GameSettings {
  return {
    locale: 'en',
    masterVolume: 0.75,
    sfxVolume: 0.85,
    musicVolume: 0.55,
    musicStyle: 'music_flow_ost',
    muted: false,
    screenShakePct: 100,
    showFloatingTexts: true,
    highContrastGrid: false,
    reducedMotion: false,
    showFpsCounter: false,
    showShortsSafeGuide: false,
    autoPauseOnBlur: true,
    skipStoryBeats: false,
    showDecorations: true,
    viewMode: 'standard',
    artMode: 'nanobanana_sprites',
    shaderConfig: createDefaultShaderConfig(),
    themeId: 'carbon_amber',
    touchControls: 'auto',
    renderQuality: 'auto',
    tutorialCompleted: false,
  };
}

export function createDefaultKeyBindings(): KeyBindings {
  return {
    pause: 'KeyP',
    mute: 'KeyM',
    overclock: 'Space',
    restart: 'KeyR',
  };
}

export function createDefaultCodex(): CodexDiscoveryState {
  return {
    attacks: [],
    fusions: [],
    operators: [],
    enemies: [],
  };
}

export function createDefaultSaveProfile(): SaveProfile {
  return {
    version: 2,
    walletShards: 0,
    runNumber: 0,
    bestNodesCleared: 0,
    bestShardsInRun: 0,
    lifetimeNodesCleared: 0,
    victories: 0,
    selectedOperatorId: 'op_conductor',
    researchLevels: {},
    codex: createDefaultCodex(),
    unlockedAchievements: [],
    settings: createDefaultSettings(),
    keyBindings: createDefaultKeyBindings(),
  };
}

function clamp(n: unknown, min: number, max: number, fallback: number): number {
  if (typeof n !== 'number' || !Number.isFinite(n)) return fallback;
  return Math.max(min, Math.min(max, n));
}

function boolOr(v: unknown, fallback: boolean): boolean {
  return typeof v === 'boolean' ? v : fallback;
}

export function sanitizeSettings(raw: Partial<GameSettings> | undefined): GameSettings {
  const def = createDefaultSettings();
  if (!raw || typeof raw !== 'object') return def;
  return {
    locale: sanitizeLocale(raw.locale),
    masterVolume: clamp(raw.masterVolume, 0, 1, def.masterVolume),
    sfxVolume: clamp(raw.sfxVolume, 0, 1, def.sfxVolume),
    musicVolume: clamp(raw.musicVolume, 0, 1, def.musicVolume),
    musicStyle: sanitizeMusicStyle(raw.musicStyle),
    muted: boolOr(raw.muted, def.muted),
    screenShakePct: Math.round(clamp(raw.screenShakePct, 0, 100, def.screenShakePct)),
    showFloatingTexts: boolOr(raw.showFloatingTexts, def.showFloatingTexts),
    highContrastGrid: boolOr(raw.highContrastGrid, def.highContrastGrid),
    reducedMotion: boolOr(raw.reducedMotion, def.reducedMotion),
    showFpsCounter: boolOr(raw.showFpsCounter, def.showFpsCounter),
    showShortsSafeGuide: boolOr(raw.showShortsSafeGuide, def.showShortsSafeGuide),
    autoPauseOnBlur: boolOr(raw.autoPauseOnBlur, def.autoPauseOnBlur),
    skipStoryBeats: boolOr(raw.skipStoryBeats, def.skipStoryBeats),
    showDecorations: boolOr(raw.showDecorations, def.showDecorations),
    viewMode: raw.viewMode === 'theater' ? 'theater' : 'standard',
    artMode: raw.artMode === 'procedural_sdf' ? 'procedural_sdf' : 'nanobanana_sprites',
    shaderConfig: sanitizeShaderConfig(raw.shaderConfig),
    themeId: sanitizeThemeId(raw.themeId),
    touchControls:
      raw.touchControls === 'always' || raw.touchControls === 'off' ? raw.touchControls : 'auto',
    renderQuality:
      raw.renderQuality === 'performance' || raw.renderQuality === 'crisp'
        ? raw.renderQuality
        : 'auto',
    tutorialCompleted: boolOr(raw.tutorialCompleted, def.tutorialCompleted),
  };
}

function validKeyCode(v: unknown, fallback: string): string {
  if (typeof v !== 'string' || v.trim().length === 0 || v.length > 24) return fallback;
  return v.trim();
}

export function sanitizeKeyBindings(raw: Partial<KeyBindings> | undefined): KeyBindings {
  const def = createDefaultKeyBindings();
  if (!raw || typeof raw !== 'object') return def;
  return {
    pause: validKeyCode(raw.pause, def.pause),
    mute: validKeyCode(raw.mute, def.mute),
    overclock: validKeyCode(raw.overclock, def.overclock),
    restart: validKeyCode(raw.restart, def.restart),
  };
}

export function sanitizeResearchLevels(raw: unknown): Record<string, number> {
  const clean: Record<string, number> = {};
  if (!raw || typeof raw !== 'object') return clean;
  for (const [id, lvl] of Object.entries(raw as Record<string, unknown>)) {
    const def = UPGRADE_NODE_MAP.get(id);
    if (!def || typeof lvl !== 'number' || !Number.isFinite(lvl)) continue;
    const clamped = Math.max(0, Math.min(def.maxLevel, Math.floor(lvl)));
    if (clamped > 0) clean[id] = clamped;
  }
  return clean;
}

function cleanStringList(raw: unknown): string[] {
  if (!Array.isArray(raw)) return [];
  return Array.from(new Set(raw.filter((s): s is string => typeof s === 'string'))).sort();
}

export function sanitizeCodex(raw: Partial<CodexDiscoveryState> | undefined): CodexDiscoveryState {
  if (!raw || typeof raw !== 'object') return createDefaultCodex();
  return {
    attacks: cleanStringList(raw.attacks),
    fusions: cleanStringList(raw.fusions),
    operators: cleanStringList(raw.operators),
    enemies: cleanStringList(raw.enemies),
  };
}

export function migrateLegacyV1Profile(v1: Partial<LegacyV1SaveProfile>): SaveProfile {
  const refund = computeLegacyV1RefundShards(v1.upgradeLevels);
  const existingWallet = Math.floor(clamp(v1.walletShards, 0, 1e9, 0));
  return {
    version: 2,
    walletShards: existingWallet + refund,
    runNumber: Math.floor(clamp(v1.runNumber, 0, 1e6, 0)),
    bestNodesCleared: Math.floor(clamp(v1.bestNodesCleared, 0, 1e6, 0)),
    bestShardsInRun: Math.floor(clamp(v1.bestShardsInRun, 0, 1e9, 0)),
    lifetimeNodesCleared: Math.floor(clamp(v1.lifetimeNodesCleared, 0, 1e9, 0)),
    victories: 0,
    selectedOperatorId: 'op_conductor',
    researchLevels: {},
    codex: createDefaultCodex(),
    unlockedAchievements: cleanStringList(v1.unlockedAchievements),
    settings: sanitizeSettings(v1.settings),
    keyBindings: sanitizeKeyBindings(v1.keyBindings),
    migratedFromV1: true,
  };
}

export function sanitizeSaveProfile(raw: unknown): SaveProfile {
  const def = createDefaultSaveProfile();
  if (!raw || typeof raw !== 'object') return def;

  const obj = raw as Record<string, unknown>;
  if (obj.version === 1 || ('upgradeLevels' in obj && !('researchLevels' in obj))) {
    return migrateLegacyV1Profile(obj as Partial<LegacyV1SaveProfile>);
  }

  const p = obj as Partial<SaveProfile>;
  const opId =
    typeof p.selectedOperatorId === 'string' && OPERATOR_DEFINITION_MAP.has(p.selectedOperatorId)
      ? p.selectedOperatorId
      : 'op_conductor';

  return {
    version: 2,
    walletShards: Math.floor(clamp(p.walletShards, 0, 1e9, 0)),
    runNumber: Math.floor(clamp(p.runNumber, 0, 1e6, 0)),
    bestNodesCleared: Math.floor(clamp(p.bestNodesCleared, 0, 1e6, 0)),
    bestShardsInRun: Math.floor(clamp(p.bestShardsInRun, 0, 1e9, 0)),
    lifetimeNodesCleared: Math.floor(clamp(p.lifetimeNodesCleared, 0, 1e9, 0)),
    victories: Math.floor(clamp(p.victories, 0, 1e6, 0)),
    selectedOperatorId: opId,
    researchLevels: sanitizeResearchLevels(p.researchLevels),
    codex: sanitizeCodex(p.codex),
    unlockedAchievements: cleanStringList(p.unlockedAchievements),
    settings: sanitizeSettings(p.settings),
    keyBindings: sanitizeKeyBindings(p.keyBindings),
    migratedFromV1: Boolean(p.migratedFromV1),
  };
}

export function formatKeyCodeLabel(code: string): string {
  if (code === 'Space') return 'SPACE';
  if (code.startsWith('Key')) return code.slice(3).toUpperCase();
  if (code.startsWith('Digit')) return code.slice(5);
  return code;
}

export function loadSaveProfile(storage?: MinimalStorage): SaveProfile {
  const target = resolveBrowserStorage(storage);
  if (!target) return createDefaultSaveProfile();
  try {
    const rawV2 = target.getItem(STORAGE_KEY);
    if (rawV2) {
      return sanitizeSaveProfile(JSON.parse(rawV2));
    }
    // Check legacy v1 profile and migrate without deleting v1 backup
    const rawV1 = target.getItem(LEGACY_STORAGE_KEY);
    if (rawV1) {
      const migrated = migrateLegacyV1Profile(JSON.parse(rawV1) as Partial<LegacyV1SaveProfile>);
      persistSaveProfile(migrated, target);
      return migrated;
    }
    return createDefaultSaveProfile();
  } catch {
    return createDefaultSaveProfile();
  }
}

export function persistSaveProfile(profile: SaveProfile, storage?: MinimalStorage): void {
  const target = resolveBrowserStorage(storage);
  if (!target) return;
  try {
    target.setItem(STORAGE_KEY, JSON.stringify(profile));
  } catch {
    // Ignore storage quota errors gracefully
  }
}

export function clearSaveProfile(storage?: MinimalStorage): void {
  const target = resolveBrowserStorage(storage);
  if (!target) return;
  try {
    target.removeItem(STORAGE_KEY);
    target.removeItem(LEGACY_STORAGE_KEY);
  } catch {
    // Ignore
  }
}
