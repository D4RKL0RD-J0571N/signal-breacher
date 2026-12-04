// Layered Procedural Weapon Icon Composer (Cached Vector Layers + Optional Drop-in PNGs)

import type { ProceduralModifierId, WeaponVisualRecipe } from '../domain/proceduralWeapons';
import type { AttackInstance, StatusPayloadType } from '../domain/rogueliteContent';
import { PAYLOAD_RULES } from '../domain/rogueliteContent';
import {
  buildFallbackWeaponRecipe,
  computeVisualRecipeKey,
  MUTATION_VISUAL_SPECS,
  WEAPON_CHASSIS_VISUAL_SPECS,
  type ChassisGlyphKind,
  type MutationRimStyle,
} from './weaponLayerRegistry';

function renderChassisVectorGroup(kind: ChassisGlyphKind, trimHex: string): string {
  switch (kind) {
    case 'ring_pulse':
      return `<circle cx="48" cy="48" r="24" fill="none" stroke="#2D333D" stroke-width="6"/>
        <circle cx="48" cy="48" r="24" fill="none" stroke="${trimHex}" stroke-width="2" stroke-dasharray="14 6"/>
        <polygon points="48,18 53,27 43,27" fill="${trimHex}"/>`;
    case 'dual_turret':
      return `<rect x="26" y="42" width="44" height="22" rx="4" fill="#1E242E" stroke="#475569" stroke-width="2"/>
        <rect x="35" y="18" width="9" height="28" rx="2" fill="#334155" stroke="${trimHex}" stroke-width="1.8"/>
        <rect x="52" y="18" width="9" height="28" rx="2" fill="#334155" stroke="${trimHex}" stroke-width="1.8"/>`;
    case 'tri_coil':
      return `<polygon points="48,16 74,64 22,64" fill="#181D26" stroke="${trimHex}" stroke-width="2.4"/>
        <circle cx="48" cy="24" r="5" fill="${trimHex}"/>
        <circle cx="29" cy="60" r="5" fill="${trimHex}"/>
        <circle cx="67" cy="60" r="5" fill="${trimHex}"/>`;
    case 'lens_emitter':
      return `<polygon points="48,14 64,46 48,76 32,46" fill="#1A202B" stroke="#64748B" stroke-width="2"/>
        <polygon points="48,21 56,45 48,68 40,45" fill="${trimHex}" fill-opacity="0.35" stroke="${trimHex}" stroke-width="1.8"/>`;
    case 'pod_salvo':
      return `<rect x="22" y="30" width="52" height="36" rx="5" fill="#1B212A" stroke="${trimHex}" stroke-width="2"/>
        <circle cx="34" cy="42" r="5" fill="${trimHex}"/><circle cx="48" cy="42" r="5" fill="${trimHex}"/><circle cx="62" cy="42" r="5" fill="${trimHex}"/>
        <circle cx="34" cy="56" r="5" fill="${trimHex}"/><circle cx="48" cy="56" r="5" fill="${trimHex}"/><circle cx="62" cy="56" r="5" fill="${trimHex}"/>`;
    case 'blade_rotor':
      return `<path d="M48 14 L58 34 L82 48 L58 62 L48 82 L38 62 L14 48 L38 34 Z" fill="#1A222D" stroke="${trimHex}" stroke-width="2.2"/>
        <circle cx="48" cy="48" r="10" fill="#0B0D11" stroke="${trimHex}" stroke-width="2"/>`;
    case 'mortar_tube':
      return `<rect x="34" y="18" width="28" height="44" rx="6" fill="#1E232B" stroke="${trimHex}" stroke-width="2.4"/>
        <rect x="24" y="54" width="48" height="16" rx="4" fill="#334155" stroke="#64748B" stroke-width="1.8"/>
        <line x1="36" y1="26" x2="60" y2="26" stroke="${trimHex}" stroke-width="3"/>`;
    case 'harvester_claw':
      return `<path d="M26 24 L42 42 L28 70 M70 24 L54 42 L68 70" fill="none" stroke="${trimHex}" stroke-width="4" stroke-linecap="round"/>
        <polygon points="48,26 60,48 48,70 36,48" fill="#1B222C" stroke="#94A3B8" stroke-width="2"/>`;
  }
}

function renderMutationTrim(style: MutationRimStyle, tintHex: string, slotIdx: number): string {
  const positions: readonly [number, number][] = [
    [16, 16],
    [80, 16],
    [80, 80],
    [16, 80],
    [48, 12],
    [48, 84],
  ];
  const [cx, cy] = positions[slotIdx % positions.length];
  switch (style) {
    case 'chevron':
      return `<polygon points="${cx},${cy - 6} ${cx + 6},${cy + 4} ${cx - 6},${cy + 4}" fill="${tintHex}"/>`;
    case 'orbit_pip':
      return `<circle cx="${cx}" cy="${cy}" r="4.5" fill="${tintHex}" stroke="#090A0D" stroke-width="1.4"/>`;
    case 'prism_shard':
      return `<polygon points="${cx},${cy - 6} ${cx + 5},${cy} ${cx},${cy + 6} ${cx - 5},${cy}" fill="${tintHex}"/>`;
    case 'arc_fang':
      return `<path d="M${cx - 5} ${cy + 3} Q${cx} ${cy - 8} ${cx + 5} ${cy + 3}" fill="none" stroke="${tintHex}" stroke-width="2.5"/>`;
    case 'diamond_stud':
      return `<rect x="${cx - 4}" y="${cy - 4}" width="8" height="8" transform="rotate(45 ${cx} ${cy})" fill="${tintHex}"/>`;
    case 'halo_ring':
      return `<circle cx="${cx}" cy="${cy}" r="5.5" fill="none" stroke="${tintHex}" stroke-width="2"/>`;
  }
}

function renderPayloadStackNodes(payloadColors: readonly string[]): string {
  if (payloadColors.length <= 1) return '';
  return payloadColors
    .slice(0, 6)
    .map((hex, i) => {
      const ang = (i / Math.min(6, payloadColors.length)) * Math.PI * 2 - Math.PI / 2;
      const x = (48 + Math.cos(ang) * 14).toFixed(1);
      const y = (48 + Math.sin(ang) * 14).toFixed(1);
      return `<circle cx="${x}" cy="${y}" r="3.4" fill="${hex}" stroke="#0B0D11" stroke-width="1.2"/>`;
    })
    .join('');
}

function renderTierMarkers(tier: number, accentHex: string): string {
  if (tier <= 1) return '';
  const count = Math.min(5, tier - 1);
  return Array.from({ length: count }, (_, idx) => {
    const x = 48 + (idx - (count - 1) / 2) * 10;
    return `<rect x="${x - 3}" y="86" width="6" height="4" rx="1" fill="${accentHex}"/>`;
  }).join('');
}

function buildWeaponSvgMarkup(
  recipe: WeaponVisualRecipe,
  payloadColors: readonly string[]
): string {
  const chassis = WEAPON_CHASSIS_VISUAL_SPECS[recipe.chassisId] ?? WEAPON_CHASSIS_VISUAL_SPECS.pulse_projector;
  const modsMarkup = recipe.mutationIds
    .slice(0, 6)
    .map((modId: ProceduralModifierId, idx) => {
      const spec = MUTATION_VISUAL_SPECS[modId];
      return spec ? renderMutationTrim(spec.rimStyle, spec.tintHex, idx) : '';
    })
    .join('');
  const primary = recipe.primaryColorHex || payloadColors[0] || chassis.defaultTrimHex;
  const secondary = recipe.secondaryColorHex || chassis.defaultTrimHex;

  return `<svg xmlns="http://www.w3.org/2000/svg" width="96" height="96" viewBox="0 0 96 96">
    <defs>
      <radialGradient id="coreGlow" cx="50%" cy="50%" r="50%">
        <stop offset="0%" stop-color="${primary}" stop-opacity="0.92"/>
        <stop offset="65%" stop-color="${primary}" stop-opacity="0.22"/>
        <stop offset="100%" stop-color="#0E0F11" stop-opacity="0"/>
      </radialGradient>
    </defs>
    <polygon points="10,4 86,4 92,10 92,86 86,92 10,92 4,86 4,10" fill="#0E0F11" stroke="#2D333F" stroke-width="2"/>
    <circle cx="48" cy="48" r="34" fill="url(#coreGlow)"/>
    ${renderChassisVectorGroup(chassis.glyphKind, secondary)}
    <circle cx="48" cy="48" r="8.5" fill="${primary}" stroke="#F8FAFC" stroke-width="1.6"/>
    ${renderPayloadStackNodes(payloadColors)}
    ${modsMarkup}
    ${renderTierMarkers(recipe.tier, secondary)}
  </svg>`;
}

export class LayeredWeaponComposer {
  private readonly cache = new Map<string, string>();
  private readonly pngProbeAttempted = new Set<string>();
  private readonly loadedPngImages = new Map<string, HTMLImageElement>();

  /**
   * Returns a cached 96x96 layered weapon icon URL for an AttackInstance or raw recipe.
   * Synchronous & safe in both browser DOM and headless Node tests.
   */
  getAttackIconUrl(
    attack: Pick<AttackInstance, 'delivery' | 'colorHex' | 'modifiers' | 'fusionTier' | 'payloads' | 'visualRecipe'>,
    onAssetUpgrade?: () => void
  ): string {
    const recipe =
      attack.visualRecipe ??
      buildFallbackWeaponRecipe(attack.delivery, attack.colorHex, attack.modifiers, attack.fusionTier + 1);
    const payloadColors = (attack.payloads ?? []).map(
      (p: StatusPayloadType) => PAYLOAD_RULES[p]?.colorHex ?? attack.colorHex
    );
    return this.getRecipeIconUrl(recipe, payloadColors, onAssetUpgrade);
  }

  getRecipeIconUrl(
    recipe: WeaponVisualRecipe,
    payloadColors: readonly string[] = [],
    onAssetUpgrade?: () => void
  ): string {
    const colorTag = payloadColors.join(',');
    const key = `${computeVisualRecipeKey(recipe)}|${colorTag}`;
    const existing = this.cache.get(key);
    if (existing) return existing;

    const spec = WEAPON_CHASSIS_VISUAL_SPECS[recipe.chassisId] ?? WEAPON_CHASSIS_VISUAL_SPECS.pulse_projector;
    const loadedImg = this.loadedPngImages.get(recipe.chassisId);
    if (loadedImg && typeof document !== 'undefined') {
      const pngUrl = this.composeCanvasPng(loadedImg, recipe, payloadColors);
      if (pngUrl) {
        this.cache.set(key, pngUrl);
        return pngUrl;
      }
    } else if (typeof window !== 'undefined' && typeof Image !== 'undefined' && !this.pngProbeAttempted.has(recipe.chassisId)) {
      this.probeOptionalPng(recipe.chassisId, spec.optionalPngPath, () => {
        this.cache.delete(key);
        onAssetUpgrade?.();
      });
    }

    const svg = buildWeaponSvgMarkup(recipe, payloadColors);
    const dataUrl = `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
    this.cache.set(key, dataUrl);
    return dataUrl;
  }

  private probeOptionalPng(chassisId: WeaponVisualRecipe['chassisId'], url: string, onLoad: () => void): void {
    this.pngProbeAttempted.add(chassisId);
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      if (img.naturalWidth > 0 && img.naturalHeight > 0) {
        this.loadedPngImages.set(chassisId, img);
        onLoad();
      }
    };
    img.onerror = () => {
      // Optional Google Flow drop-in PNG absent — crisp SVG layers remain active.
    };
    img.src = url;
  }

  private composeCanvasPng(
    chassisImg: HTMLImageElement,
    recipe: WeaponVisualRecipe,
    payloadColors: readonly string[]
  ): string | null {
    const canvas = document.createElement('canvas');
    canvas.width = 96;
    canvas.height = 96;
    const ctx = canvas.getContext('2d');
    if (!ctx) return null;

    ctx.fillStyle = '#0E0F11';
    ctx.fillRect(0, 0, 96, 96);

    const glow = ctx.createRadialGradient(48, 48, 4, 48, 48, 40);
    glow.addColorStop(0, recipe.primaryColorHex);
    glow.addColorStop(1, 'rgba(14,15,17,0)');
    ctx.globalAlpha = 0.45;
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, 96, 96);
    ctx.globalAlpha = 1;

    ctx.drawImage(chassisImg, 12, 12, 72, 72);
    payloadColors.slice(0, 6).forEach((hex, idx) => {
      const ang = (idx / Math.min(6, payloadColors.length)) * Math.PI * 2 - Math.PI / 2;
      ctx.fillStyle = hex;
      ctx.beginPath();
      ctx.arc(48 + Math.cos(ang) * 32, 48 + Math.sin(ang) * 32, 4, 0, Math.PI * 2);
      ctx.fill();
    });
    return canvas.toDataURL('image/png');
  }
}

export const sharedWeaponComposer = new LayeredWeaponComposer();
