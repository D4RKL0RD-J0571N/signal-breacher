// Data-driven Orbital Space Decoration Registry for Relay Station AEGIS-9
import type { AssetSlotId } from '../assets/assetPackRegistry';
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

/** Creates the default non-intrusive orbital props framing AEGIS-9 in 1280x720. */
export function createDefaultDecorations(): DecorationProp[] {
  return [
    {
      id: 'dec_nebula_nw',
      kind: 'nebula_cloud',
      label: 'Outer Rim Nebula NW',
      x: 195,
      y: 135,
      scale: 1.4,
      rotation: 0.4,
      rotSpeed: 0.014,
      alpha: 0.32,
      layer: 'below_grid',
      enabled: true,
    },
    {
      id: 'dec_nebula_se',
      kind: 'nebula_cloud',
      label: 'Outer Rim Nebula SE',
      x: 1095,
      y: 590,
      scale: 1.5,
      rotation: 2.3,
      rotSpeed: -0.012,
      alpha: 0.3,
      layer: 'below_grid',
      enabled: true,
    },
    {
      id: 'dec_debris_sw',
      kind: 'orbital_debris',
      label: 'Wreckage Cluster SW',
      x: 170,
      y: 585,
      scale: 0.95,
      rotation: 0.8,
      rotSpeed: 0.03,
      alpha: 0.42,
      layer: 'below_grid',
      enabled: true,
    },
    {
      id: 'dec_debris_ne',
      kind: 'orbital_debris',
      label: 'Wreckage Cluster NE',
      x: 1125,
      y: 145,
      scale: 0.9,
      rotation: 2.1,
      rotSpeed: -0.025,
      alpha: 0.42,
      layer: 'below_grid',
      enabled: true,
    },
    {
      id: 'dec_pylon_w',
      kind: 'relay_pylon',
      label: 'Relay Pylon West',
      x: 245,
      y: 360,
      scale: 0.95,
      rotation: 0,
      rotSpeed: 0.07,
      alpha: 0.68,
      layer: 'above_grid',
      enabled: true,
    },
    {
      id: 'dec_pylon_e',
      kind: 'relay_pylon',
      label: 'Relay Pylon East',
      x: 1035,
      y: 360,
      scale: 0.95,
      rotation: 1.57,
      rotSpeed: -0.07,
      alpha: 0.68,
      layer: 'above_grid',
      enabled: true,
    },
    {
      id: 'dec_beacon_nw',
      kind: 'nav_beacon',
      label: 'Nav Buoy Alpha',
      x: 410,
      y: 118,
      scale: 0.85,
      rotation: 0.2,
      rotSpeed: 0.14,
      alpha: 0.72,
      layer: 'above_grid',
      enabled: true,
    },
    {
      id: 'dec_beacon_se',
      kind: 'nav_beacon',
      label: 'Nav Buoy Beta',
      x: 870,
      y: 602,
      scale: 0.85,
      rotation: 1.1,
      rotSpeed: -0.14,
      alpha: 0.72,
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
      x: clamp(typeof item.x === 'number' ? item.x : 640, 20, 1260),
      y: clamp(typeof item.y === 'number' ? item.y : 360, 20, 700),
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
