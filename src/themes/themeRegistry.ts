// Data-driven CV-Calibrated Theme Registry (UI Tokens, WebGL2 Uniforms & Arena Palettes)
import { hexToRgbTuple } from '../utils/color';

export type ThemeId =
  | 'carbon_amber'
  | 'titanium_aerospace'
  | 'crimson_breach'
  | 'crt_phosphor';

export interface ThemeUiTokens {
  bgVoid: string;
  bgSurface: string;
  bgSurfaceAlt: string;
  bgElevated: string;
  borderSubtle: string;
  borderAccent: string;
  textPrimary: string;
  textSecondary: string;
  textMuted: string;
  accentPrimary: string;
  accentPrimaryHover: string;
  accentPrimaryContrast: string;
  accentSecondary: string;
  accentSecondarySoft: string;
  accentDanger: string;
  accentSuccess: string;
  accentPurple: string;
  scrollThumb: string;
  scrollTrack: string;
}

export interface ThemeShaderPalette {
  bgBaseRgb: [number, number, number];
  bgContrastRgb: [number, number, number];
  gridRgb: [number, number, number];
  coreGlowRgb: [number, number, number];
  starRgb: [number, number, number];
}

export interface ThemeArenaPalette {
  reticlePrimary: string;
  reticleSecondary: string;
  reticlePulse: string;
  coreShield: string;
  coreRing: string;
  shardFill: string;
  droneFriendly: string;
  threatPrimary: string;
  threatHeavy: string;
  threatHarvester: string;
  threatBoss: string;
  voidBolt: string;
  flightTrail: string;
  diveTelegraph: string;
}

export interface ThemeDefinition {
  id: ThemeId;
  name: string;
  tagline: string;
  ui: ThemeUiTokens;
  shader: ThemeShaderPalette;
  arena: ThemeArenaPalette;
}

export const THEME_DEFINITIONS: Record<ThemeId, ThemeDefinition> = {
  carbon_amber: {
    id: 'carbon_amber',
    name: 'Command Carbon',
    tagline: 'Neutral graphite hardware + Signal Amber station defense vs. Crimson raiders',
    ui: {
      bgVoid: '#0E0F11',
      bgSurface: '#151619',
      bgSurfaceAlt: '#1B1C20',
      bgElevated: '#222429',
      borderSubtle: '#2D3036',
      borderAccent: 'rgba(245, 158, 11, 0.45)',
      textPrimary: '#F4F4F5',
      textSecondary: '#D4D4D8',
      textMuted: '#A1A1AA',
      accentPrimary: '#F59E0B',
      accentPrimaryHover: '#FBBF24',
      accentPrimaryContrast: '#111214',
      accentSecondary: '#E4E4E7',
      accentSecondarySoft: 'rgba(245, 158, 11, 0.14)',
      accentDanger: '#F43F5E',
      accentSuccess: '#10B981',
      accentPurple: '#C084FC',
      scrollThumb: 'rgba(245, 158, 11, 0.34)',
      scrollTrack: 'rgba(24, 24, 27, 0.72)',
    },
    shader: {
      bgBaseRgb: hexToRgbTuple('#111214'),
      bgContrastRgb: hexToRgbTuple('#0B0C0E'),
      gridRgb: hexToRgbTuple('#686A70'),
      coreGlowRgb: hexToRgbTuple('#F59E0B'),
      starRgb: hexToRgbTuple('#E8E2D6'),
    },
    arena: {
      reticlePrimary: '#F59E0B',
      reticleSecondary: '#E4E4E7',
      reticlePulse: 'rgba(245, 158, 11, 0.72)',
      coreShield: '#F59E0B',
      coreRing: '#E4E4E7',
      shardFill: '#FBBF24',
      droneFriendly: '#F59E0B',
      threatPrimary: '#FB7185',
      threatHeavy: '#EA580C',
      threatHarvester: '#FBBF24',
      threatBoss: '#F43F5E',
      voidBolt: '#FB7185',
      flightTrail: 'rgba(244, 63, 94, 0.45)',
      diveTelegraph: 'rgba(251, 113, 133, 0.8)',
    },
  },
  titanium_aerospace: {
    id: 'titanium_aerospace',
    name: 'Orbital Aerospace',
    tagline: 'Clean drydock steel, Titanium White & Safety Orange telemetry',
    ui: {
      bgVoid: '#101113',
      bgSurface: '#181A1D',
      bgSurfaceAlt: '#1F2226',
      bgElevated: '#272A30',
      borderSubtle: '#343840',
      borderAccent: 'rgba(251, 146, 60, 0.48)',
      textPrimary: '#FAFAFA',
      textSecondary: '#E4E4E7',
      textMuted: '#A1A1AA',
      accentPrimary: '#FB923C',
      accentPrimaryHover: '#FDBA74',
      accentPrimaryContrast: '#101113',
      accentSecondary: '#F4F4F5',
      accentSecondarySoft: 'rgba(251, 146, 60, 0.14)',
      accentDanger: '#E11D48',
      accentSuccess: '#22C55E',
      accentPurple: '#D946EF',
      scrollThumb: 'rgba(251, 146, 60, 0.36)',
      scrollTrack: 'rgba(24, 24, 27, 0.72)',
    },
    shader: {
      bgBaseRgb: hexToRgbTuple('#141518'),
      bgContrastRgb: hexToRgbTuple('#0C0D0F'),
      gridRgb: hexToRgbTuple('#787B82'),
      coreGlowRgb: hexToRgbTuple('#FB923C'),
      starRgb: hexToRgbTuple('#F2EFE9'),
    },
    arena: {
      reticlePrimary: '#FB923C',
      reticleSecondary: '#FAFAFA',
      reticlePulse: 'rgba(251, 146, 60, 0.72)',
      coreShield: '#FB923C',
      coreRing: '#FAFAFA',
      shardFill: '#FACC15',
      droneFriendly: '#FB923C',
      threatPrimary: '#F43F5E',
      threatHeavy: '#DC2626',
      threatHarvester: '#FACC15',
      threatBoss: '#BE123C',
      voidBolt: '#FB7185',
      flightTrail: 'rgba(225, 29, 72, 0.45)',
      diveTelegraph: 'rgba(251, 113, 133, 0.8)',
    },
  },
  crimson_breach: {
    id: 'crimson_breach',
    name: 'Red Alert Reactor',
    tagline: 'Warm obsidian hull with emergency Crimson & Gold command readout',
    ui: {
      bgVoid: '#110D0E',
      bgSurface: '#181315',
      bgSurfaceAlt: '#21191C',
      bgElevated: '#2A1F23',
      borderSubtle: '#3B2B30',
      borderAccent: 'rgba(244, 63, 94, 0.5)',
      textPrimary: '#F5F5F4',
      textSecondary: '#E7E5E4',
      textMuted: '#A8A29E',
      accentPrimary: '#FB7185',
      accentPrimaryHover: '#FDA4AF',
      accentPrimaryContrast: '#140C0E',
      accentSecondary: '#FBBF24',
      accentSecondarySoft: 'rgba(244, 63, 94, 0.16)',
      accentDanger: '#F43F5E',
      accentSuccess: '#10B981',
      accentPurple: '#E879F9',
      scrollThumb: 'rgba(251, 113, 133, 0.36)',
      scrollTrack: 'rgba(28, 20, 22, 0.75)',
    },
    shader: {
      bgBaseRgb: hexToRgbTuple('#141011'),
      bgContrastRgb: hexToRgbTuple('#0D090A'),
      gridRgb: hexToRgbTuple('#786468'),
      coreGlowRgb: hexToRgbTuple('#FB7185'),
      starRgb: hexToRgbTuple('#F4E4DF'),
    },
    arena: {
      reticlePrimary: '#FBBF24',
      reticleSecondary: '#FB7185',
      reticlePulse: 'rgba(251, 191, 36, 0.72)',
      coreShield: '#FBBF24',
      coreRing: '#F5F5F4',
      shardFill: '#FACC15',
      droneFriendly: '#FBBF24',
      threatPrimary: '#FB7185',
      threatHeavy: '#EA580C',
      threatHarvester: '#FBBF24',
      threatBoss: '#F43F5E',
      voidBolt: '#E879F9',
      flightTrail: 'rgba(251, 113, 133, 0.45)',
      diveTelegraph: 'rgba(251, 191, 36, 0.8)',
    },
  },
  crt_phosphor: {
    id: 'crt_phosphor',
    name: 'Phosphor Terminal',
    tagline: 'Charcoal console with warm Amber & Tactical Emerald readouts',
    ui: {
      bgVoid: '#0E100E',
      bgSurface: '#141814',
      bgSurfaceAlt: '#1B201B',
      bgElevated: '#232A23',
      borderSubtle: '#2E382E',
      borderAccent: 'rgba(52, 211, 153, 0.46)',
      textPrimary: '#F2F5F0',
      textSecondary: '#D6DDD4',
      textMuted: '#9BA699',
      accentPrimary: '#34D399',
      accentPrimaryHover: '#6EE7B7',
      accentPrimaryContrast: '#0A100C',
      accentSecondary: '#F59E0B',
      accentSecondarySoft: 'rgba(52, 211, 153, 0.14)',
      accentDanger: '#F43F5E',
      accentSuccess: '#34D399',
      accentPurple: '#C084FC',
      scrollThumb: 'rgba(52, 211, 153, 0.34)',
      scrollTrack: 'rgba(20, 24, 20, 0.75)',
    },
    shader: {
      bgBaseRgb: hexToRgbTuple('#101310'),
      bgContrastRgb: hexToRgbTuple('#0A0D0A'),
      gridRgb: hexToRgbTuple('#5E7060'),
      coreGlowRgb: hexToRgbTuple('#34D399'),
      starRgb: hexToRgbTuple('#DFEAE0'),
    },
    arena: {
      reticlePrimary: '#34D399',
      reticleSecondary: '#F59E0B',
      reticlePulse: 'rgba(52, 211, 153, 0.72)',
      coreShield: '#34D399',
      coreRing: '#F59E0B',
      shardFill: '#FBBF24',
      droneFriendly: '#34D399',
      threatPrimary: '#FB7185',
      threatHeavy: '#EA580C',
      threatHarvester: '#FBBF24',
      threatBoss: '#F43F5E',
      voidBolt: '#FB7185',
      flightTrail: 'rgba(244, 63, 94, 0.45)',
      diveTelegraph: 'rgba(251, 113, 133, 0.8)',
    },
  },
};

export const THEME_OPTIONS: ReadonlyArray<{
  id: ThemeId;
  label: string;
  swatches: [string, string, string];
}> = [
  {
    id: 'carbon_amber',
    label: THEME_DEFINITIONS.carbon_amber.name,
    swatches: ['#151619', '#F59E0B', '#F43F5E'],
  },
  {
    id: 'titanium_aerospace',
    label: THEME_DEFINITIONS.titanium_aerospace.name,
    swatches: ['#181A1D', '#FB923C', '#E11D48'],
  },
  {
    id: 'crimson_breach',
    label: THEME_DEFINITIONS.crimson_breach.name,
    swatches: ['#181315', '#FB7185', '#FBBF24'],
  },
  {
    id: 'crt_phosphor',
    label: THEME_DEFINITIONS.crt_phosphor.name,
    swatches: ['#141814', '#34D399', '#F59E0B'],
  },
];

/** Normalizes arbitrary persisted or imported input into a valid ThemeId. */
export function sanitizeThemeId(raw: unknown): ThemeId {
  if (
    raw === 'carbon_amber' ||
    raw === 'titanium_aerospace' ||
    raw === 'crimson_breach' ||
    raw === 'crt_phosphor'
  ) {
    return raw;
  }
  return 'carbon_amber';
}

/** Resolves a ThemeDefinition safely with Command Carbon as fallback. */
export function getThemeDefinition(id?: ThemeId | string | null): ThemeDefinition {
  return THEME_DEFINITIONS[sanitizeThemeId(id)];
}

/** Injects active theme CSS variables onto :root so UI & Tailwind surfaces update live. */
export function applyThemeToDocument(theme: ThemeDefinition): void {
  if (typeof document === 'undefined') return;
  const root = document.documentElement;
  const u = theme.ui;
  root.style.setProperty('--sb-bg', u.bgVoid);
  root.style.setProperty('--sb-surface', u.bgSurface);
  root.style.setProperty('--sb-surface-alt', u.bgSurfaceAlt);
  root.style.setProperty('--sb-elevated', u.bgElevated);
  root.style.setProperty('--sb-border', u.borderSubtle);
  root.style.setProperty('--sb-border-strong', 'rgba(244, 244, 245, 0.26)');
  root.style.setProperty('--sb-border-accent', u.borderAccent);
  root.style.setProperty('--sb-text', u.textPrimary);
  root.style.setProperty('--sb-text-secondary', u.textSecondary);
  root.style.setProperty('--sb-text-muted', u.textMuted);
  root.style.setProperty('--sb-accent', u.accentPrimary);
  root.style.setProperty('--sb-accent-hover', u.accentPrimaryHover);
  root.style.setProperty('--sb-accent-soft', u.accentSecondarySoft);
  root.style.setProperty('--sb-accent-contrast', u.accentPrimaryContrast);
  root.style.setProperty('--sb-secondary', u.accentSecondary);
  root.style.setProperty('--sb-secondary-soft', u.accentSecondarySoft);
  root.style.setProperty('--sb-danger', u.accentDanger);
  root.style.setProperty('--sb-success', u.accentSuccess);
  root.style.setProperty('--sb-purple', u.accentPurple);
  root.style.setProperty('--sb-scroll-thumb', u.scrollThumb);
  root.style.setProperty('--sb-scroll-track', u.scrollTrack);
}
