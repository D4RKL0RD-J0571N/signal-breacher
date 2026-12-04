// Pure Data-Driven Layer Visual Registry for Procedural & Curated Weapons (0 DOM / 0 React)

import type {
  ProceduralDeliveryId,
  ProceduralModifierId,
  WeaponChassisId,
  WeaponVisualRecipe,
} from '../domain/proceduralWeapons';

export type ChassisGlyphKind =
  | 'ring_pulse'
  | 'dual_turret'
  | 'tri_coil'
  | 'lens_emitter'
  | 'pod_salvo'
  | 'blade_rotor'
  | 'mortar_tube'
  | 'harvester_claw';

export type MutationRimStyle =
  | 'chevron'
  | 'orbit_pip'
  | 'prism_shard'
  | 'arc_fang'
  | 'diamond_stud'
  | 'halo_ring';

export interface WeaponChassisVisualSpec {
  chassisId: WeaponChassisId;
  glyphKind: ChassisGlyphKind;
  defaultTrimHex: string;
  optionalPngPath: string;
}

export interface MutationVisualSpec {
  modifierId: ProceduralModifierId;
  rimStyle: MutationRimStyle;
  tintHex: string;
  optionalOverlayPath: string;
}

export const WEAPON_CHASSIS_VISUAL_SPECS: Record<WeaponChassisId, WeaponChassisVisualSpec> = {
  pulse_projector: {
    chassisId: 'pulse_projector',
    glyphKind: 'ring_pulse',
    defaultTrimHex: '#38BDF8',
    optionalPngPath: './assets/nanobanana/weapons/chassis_pulse_projector.png',
  },
  turret_rotary: {
    chassisId: 'turret_rotary',
    glyphKind: 'dual_turret',
    defaultTrimHex: '#F59E0B',
    optionalPngPath: './assets/nanobanana/weapons/chassis_turret_rotary.png',
  },
  coil_pylon: {
    chassisId: 'coil_pylon',
    glyphKind: 'tri_coil',
    defaultTrimHex: '#A78BFA',
    optionalPngPath: './assets/nanobanana/weapons/chassis_coil_pylon.png',
  },
  beam_emitter: {
    chassisId: 'beam_emitter',
    glyphKind: 'lens_emitter',
    defaultTrimHex: '#FB7185',
    optionalPngPath: './assets/nanobanana/weapons/chassis_beam_emitter.png',
  },
  missile_rack: {
    chassisId: 'missile_rack',
    glyphKind: 'pod_salvo',
    defaultTrimHex: '#FB923C',
    optionalPngPath: './assets/nanobanana/weapons/chassis_missile_rack.png',
  },
  saw_satellite: {
    chassisId: 'saw_satellite',
    glyphKind: 'blade_rotor',
    defaultTrimHex: '#22D3EE',
    optionalPngPath: './assets/nanobanana/weapons/chassis_saw_satellite.png',
  },
  siege_mortar: {
    chassisId: 'siege_mortar',
    glyphKind: 'mortar_tube',
    defaultTrimHex: '#F97316',
    optionalPngPath: './assets/nanobanana/weapons/chassis_siege_mortar.png',
  },
  harvester_bay: {
    chassisId: 'harvester_bay',
    glyphKind: 'harvester_claw',
    defaultTrimHex: '#E879F9',
    optionalPngPath: './assets/nanobanana/weapons/chassis_harvester_bay.png',
  },
};

export const MUTATION_VISUAL_SPECS: Record<ProceduralModifierId, MutationVisualSpec> = {
  mod_chain: {
    modifierId: 'mod_chain',
    rimStyle: 'arc_fang',
    tintHex: '#67E8F9',
    optionalOverlayPath: './assets/nanobanana/weapons/overlay_mod_chain.png',
  },
  mod_pierce: {
    modifierId: 'mod_pierce',
    rimStyle: 'chevron',
    tintHex: '#93C5FD',
    optionalOverlayPath: './assets/nanobanana/weapons/overlay_mod_pierce.png',
  },
  mod_split: {
    modifierId: 'mod_split',
    rimStyle: 'prism_shard',
    tintHex: '#FCA5A5',
    optionalOverlayPath: './assets/nanobanana/weapons/overlay_mod_split.png',
  },
  mod_orbit: {
    modifierId: 'mod_orbit',
    rimStyle: 'orbit_pip',
    tintHex: '#FDE047',
    optionalOverlayPath: './assets/nanobanana/weapons/overlay_mod_orbit.png',
  },
  mod_ricochet: {
    modifierId: 'mod_ricochet',
    rimStyle: 'diamond_stud',
    tintHex: '#C4B5FD',
    optionalOverlayPath: './assets/nanobanana/weapons/overlay_mod_ricochet.png',
  },
  mod_detonate: {
    modifierId: 'mod_detonate',
    rimStyle: 'halo_ring',
    tintHex: '#FB923C',
    optionalOverlayPath: './assets/nanobanana/weapons/overlay_mod_detonate.png',
  },
  mod_homing: {
    modifierId: 'mod_homing',
    rimStyle: 'arc_fang',
    tintHex: '#60A5FA',
    optionalOverlayPath: './assets/nanobanana/weapons/overlay_mod_homing.png',
  },
  mod_overcharge: {
    modifierId: 'mod_overcharge',
    rimStyle: 'halo_ring',
    tintHex: '#FACC15',
    optionalOverlayPath: './assets/nanobanana/weapons/overlay_mod_overcharge.png',
  },
  mod_vacuum: {
    modifierId: 'mod_vacuum',
    rimStyle: 'orbit_pip',
    tintHex: '#E879F9',
    optionalOverlayPath: './assets/nanobanana/weapons/overlay_mod_vacuum.png',
  },
  mod_rapid: {
    modifierId: 'mod_rapid',
    rimStyle: 'chevron',
    tintHex: '#34D399',
    optionalOverlayPath: './assets/nanobanana/weapons/overlay_mod_rapid.png',
  },
};

const DELIVERY_TO_DEFAULT_CHASSIS: Record<ProceduralDeliveryId, WeaponChassisId> = {
  pulse: 'pulse_projector',
  chain: 'coil_pylon',
  nova: 'pulse_projector',
  drone: 'harvester_bay',
  projectile: 'missile_rack',
  mine: 'siege_mortar',
  aura: 'coil_pylon',
  turret_volley: 'turret_rotary',
  beam_sweep: 'beam_emitter',
  orbital_saw: 'saw_satellite',
  mortar_strike: 'siege_mortar',
};

/**
 * Computes a deterministic cache key for any WeaponVisualRecipe so layered icons
 * are generated once per unique [Chassis x Payload x Mutations x Tier] combination.
 */
export function computeVisualRecipeKey(recipe: WeaponVisualRecipe): string {
  const modsKey = [...recipe.mutationIds].sort().join(',');
  return `${recipe.chassisId}|${recipe.primaryColorHex}|${recipe.secondaryColorHex}|t${recipe.tier}|${modsKey}`;
}

/**
 * Builds a deterministic fallback WeaponVisualRecipe for curated or legacy weapons
 * that lack an explicit procedural recipe.
 */
export function buildFallbackWeaponRecipe(
  delivery: ProceduralDeliveryId,
  primaryColorHex: string,
  modifiers: readonly ProceduralModifierId[],
  tier: number,
  secondaryColorHex?: string
): WeaponVisualRecipe {
  const chassisId = DELIVERY_TO_DEFAULT_CHASSIS[delivery] ?? 'pulse_projector';
  const spec = WEAPON_CHASSIS_VISUAL_SPECS[chassisId];
  return {
    chassisId,
    primaryColorHex,
    secondaryColorHex: secondaryColorHex ?? spec.defaultTrimHex,
    mutationIds: [...modifiers],
    tier: Math.max(1, Math.round(tier)),
  };
}
