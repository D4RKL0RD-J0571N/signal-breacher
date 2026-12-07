// Data-driven Orbital Space Decoration Registry for Relay Station AEGIS-9 (3200x1800 Deep Void)
import type { AssetSlotId } from '../assets/assetPackRegistry';
import { CORE_X, CORE_Y, WORLD_HEIGHT, WORLD_WIDTH } from '../renderer/rendererTypes';
import { clamp } from '../utils/math';

export type DecorationKind =
  | 'relay_pylon'
  | 'nav_beacon'
  | 'orbital_debris'
  | 'nebula_cloud';

export type DecorationLayer = 'below_grid' | 'above_grid';

export interface DecorationProp {
  id: string;
  kind: DecorationKind;
  label: string;
  x: number;
  y: number;
  scale: number;
  rotation: number;
  rotSpeed: number;
  alpha: number;
  layer: DecorationLayer;
  enabled: boolean;
}

export interface DecorationKindMeta {
  kind: DecorationKind;
  label: string;
  assetSlot: AssetSlotId;
  defaultScale: number;
  defaultAlpha: number;
  defaultLayer: DecorationLayer;
  defaultRotSpeed: number;
  baseSizePx: number;
}

export const DECORATION_KIND_META: Record<DecorationKind, DecorationKindMeta> = {
  relay_pylon: {
    kind: 'relay_pylon',
    label: 'Relay Pylon',
    assetSlot: 'decor_relay_pylon',
    defaultScale: 1.0,
    defaultAlpha: 0.72,
    defaultLayer: 'above_grid',
    defaultRotSpeed: 0.08,
    baseSizePx: 54,
  },
  nav_beacon: {
    kind: 'nav_beacon',
    label: 'Nav Beacon',
    assetSlot: 'decor_nav_beacon',
    defaultScale: 0.9,
    defaultAlpha: 0.78,
    defaultLayer: 'above_grid',
    defaultRotSpeed: -0.14,
    baseSizePx: 44,
  },
  orbital_debris: {
    kind: 'orbital_debris',
    label: 'Hull Debris',
    assetSlot: 'decor_orbital_debris',
    defaultScale: 1.0,
    defaultAlpha: 0.45,
    defaultLayer: 'below_grid',
    defaultRotSpeed: 0.03,
    baseSizePx: 62,
  },
  nebula_cloud: {
    kind: 'nebula_cloud',
    label: 'Nebula Wisp',
    assetSlot: 'decor_nebula_cloud',
    defaultScale: 1.35,
    defaultAlpha: 0.34,
    defaultLayer: 'below_grid',
    defaultRotSpeed: 0.015,
    baseSizePx: 220,
  },
};

/** Creates the default non-intrusive Deep Void orbital props framing AEGIS-9 in 3200x1800 space. */
export function createDefaultDecorations(): DecorationProp[] {
  return [
    {
      id: 'dec_nebula_nw',
      kind: 'nebula_cloud',
      label: 'Outer Rim Nebula NW',
      x: CORE_X - 780,
      y: CORE_Y - 430,
      scale: 2.1,
      rotation: 0.4,
      rotSpeed: 0.014,
      alpha: 0.34,
      layer: 'below_grid',
      enabled: true,
    },
    {
      id: 'dec_nebula_se',
      kind: 'nebula_cloud',
      label: 'Outer Rim Nebula SE',
      x: CORE_X + 820,
      y: CORE_Y + 420,
      scale: 2.25,
      rotation: 2.3,
      rotSpeed: -0.012,
      alpha: 0.32,
      layer: 'below_grid',
      enabled: true,
    },
    {
      id: 'dec_nebula_ne',
      kind: 'nebula_cloud',
      label: 'Deep Sector Nebula NE',
      x: CORE_X + 960,
      y: CORE_Y - 520,
      scale: 1.9,
      rotation: 1.4,
      rotSpeed: 0.01,
      alpha: 0.24,
      layer: 'below_grid',
      enabled: true,
    },
    {
      id: 'dec_debris_sw',
      kind: 'orbital_debris',
      label: 'Wreckage Cluster SW',
      x: CORE_X - 660,
      y: CORE_Y + 380,
      scale: 1.25,
      rotation: 0.8,
      rotSpeed: 0.03,
      alpha: 0.48,
      layer: 'below_grid',
      enabled: true,
    },
    {
      id: 'dec_debris_ne',
      kind: 'orbital_debris',
      label: 'Wreckage Cluster NE',
      x: CORE_X + 710,
      y: CORE_Y - 360,
      scale: 1.2,
      rotation: 2.1,
      rotSpeed: -0.025,
      alpha: 0.48,
      layer: 'below_grid',
      enabled: true,
    },
    {
      id: 'dec_pylon_w',
      kind: 'relay_pylon',
      label: 'Relay Pylon West',
      x: CORE_X - 510,
      y: CORE_Y,
      scale: 1.15,
      rotation: 0,
      rotSpeed: 0.07,
      alpha: 0.72,
      layer: 'above_grid',
      enabled: true,
    },
    {
      id: 'dec_pylon_e',
      kind: 'relay_pylon',
      label: 'Relay Pylon East',
      x: CORE_X + 510,
      y: CORE_Y,
      scale: 1.15,
      rotation: 1.57,
      rotSpeed: -0.07,
      alpha: 0.72,
      layer: 'above_grid',
      enabled: true,
    },
    {
      id: 'dec_beacon_nw',
      kind: 'nav_beacon',
      label: 'Nav Buoy Alpha',
      x: CORE_X - 340,
      y: CORE_Y - 310,
      scale: 1.05,
      rotation: 0.2,
      rotSpeed: 0.14,
      alpha: 0.76,
      layer: 'above_grid',
      enabled: true,
    },
    {
      id: 'dec_beacon_se',
      kind: 'nav_beacon',
      label: 'Nav Buoy Beta',
      x: CORE_X + 340,
      y: CORE_Y + 310,
      scale: 1.05,
      rotation: 1.1,
      rotSpeed: -0.14,
      alpha: 0.76,
      layer: 'above_grid',
      enabled: true,
    },
  ];
}

function isValidKind(kind: unknown): kind is DecorationKind {
  return (
    kind === 'relay_pylon' ||
    kind === 'nav_beacon' ||
    kind === 'orbital_debris' ||
    kind === 'nebula_cloud'
  );
}

/** Validates and clamps a persisted or imported list of orbital DecorationProps. */
export function sanitizeDecorations(raw: unknown): DecorationProp[] {
  if (!Array.isArray(raw)) return createDefaultDecorations();
  const out: DecorationProp[] = [];
  for (let i = 0; i < raw.length && out.length < 48; i++) {
    const item = raw[i] as Partial<DecorationProp> | null;
    if (!item || typeof item !== 'object' || !isValidKind(item.kind)) continue;
    const meta = DECORATION_KIND_META[item.kind];
    out.push({
      id: typeof item.id === 'string' && item.id.trim() ? item.id.trim().slice(0, 48) : `dec_${i}`,
      kind: item.kind,
      label:
        typeof item.label === 'string' && item.label.trim()
          ? item.label.trim().slice(0, 40)
          : meta.label,
      x: clamp(typeof item.x === 'number' ? item.x : CORE_X, 40, WORLD_WIDTH - 40),
      y: clamp(typeof item.y === 'number' ? item.y : CORE_Y, 40, WORLD_HEIGHT - 40),
      scale: clamp(typeof item.scale === 'number' ? item.scale : meta.defaultScale, 0.3, 3.0),
      rotation: typeof item.rotation === 'number' && Number.isFinite(item.rotation) ? item.rotation : 0,
      rotSpeed: clamp(typeof item.rotSpeed === 'number' ? item.rotSpeed : meta.defaultRotSpeed, -1.5, 1.5),
      alpha: clamp(typeof item.alpha === 'number' ? item.alpha : meta.defaultAlpha, 0.05, 1.0),
      layer: item.layer === 'below_grid' || item.layer === 'above_grid' ? item.layer : meta.defaultLayer,
      enabled: typeof item.enabled === 'boolean' ? item.enabled : true,
    });
  }
  return out;
}
