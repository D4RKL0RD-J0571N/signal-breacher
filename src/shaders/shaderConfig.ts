// Runtime Shader Configuration & Presets for Signal Breacher WebGL2 Pipeline
import { clamp } from '../utils/math';

export type ShaderPresetId =
  | 'obsidian_default'
  | 'neon_overdrive'
  | 'retro_crt'
  | 'deep_void'
  | 'custom';

export interface ShaderConfig {
  presetId: ShaderPresetId;
  gridOpacity: number;
  coreGlowIntensity: number;
  starfieldDensity: number;
  vignetteStrength: number;
  scanlineIntensity: number;
  glowBoost: number;
  particleDensity: number;
}

export const SHADER_PRESETS: Record<Exclude<ShaderPresetId, 'custom'>, ShaderConfig> = {
  obsidian_default: {
    presetId: 'obsidian_default',
    gridOpacity: 1.0,
    coreGlowIntensity: 1.0,
    starfieldDensity: 0.45,
    vignetteStrength: 0.32,
    scanlineIntensity: 0.0,
    glowBoost: 1.0,
    particleDensity: 1.0,
  },
  neon_overdrive: {
    presetId: 'neon_overdrive',
    gridOpacity: 1.45,
    coreGlowIntensity: 1.65,
    starfieldDensity: 0.75,
    vignetteStrength: 0.25,
    scanlineIntensity: 0.08,
    glowBoost: 1.45,
    particleDensity: 1.4,
  },
  retro_crt: {
    presetId: 'retro_crt',
    gridOpacity: 1.2,
    coreGlowIntensity: 1.15,
    starfieldDensity: 0.55,
    vignetteStrength: 0.58,
    scanlineIntensity: 0.42,
    glowBoost: 1.2,
    particleDensity: 1.0,
  },
  deep_void: {
    presetId: 'deep_void',
    gridOpacity: 0.45,
    coreGlowIntensity: 0.85,
    starfieldDensity: 1.0,
    vignetteStrength: 0.48,
    scanlineIntensity: 0.0,
    glowBoost: 0.9,
    particleDensity: 0.85,
  },
};

/** Returns a fresh copy of the default Obsidian ShaderConfig. */
export function createDefaultShaderConfig(): ShaderConfig {
  return { ...SHADER_PRESETS.obsidian_default };
}

/** Validates and clamps arbitrary partial ShaderConfig data safely. */
export function sanitizeShaderConfig(raw: unknown): ShaderConfig {
  const def = createDefaultShaderConfig();
  if (!raw || typeof raw !== 'object') return def;
  const obj = raw as Partial<ShaderConfig>;
  const presetId: ShaderPresetId =
    obj.presetId === 'obsidian_default' ||
    obj.presetId === 'neon_overdrive' ||
    obj.presetId === 'retro_crt' ||
    obj.presetId === 'deep_void' ||
    obj.presetId === 'custom'
      ? obj.presetId
      : def.presetId;

  return {
    presetId,
    gridOpacity: clamp(typeof obj.gridOpacity === 'number' ? obj.gridOpacity : def.gridOpacity, 0, 2),
    coreGlowIntensity: clamp(
      typeof obj.coreGlowIntensity === 'number' ? obj.coreGlowIntensity : def.coreGlowIntensity,
      0,
      2.5
    ),
    starfieldDensity: clamp(
      typeof obj.starfieldDensity === 'number' ? obj.starfieldDensity : def.starfieldDensity,
      0,
      1.5
    ),
    vignetteStrength: clamp(
      typeof obj.vignetteStrength === 'number' ? obj.vignetteStrength : def.vignetteStrength,
      0,
      1
    ),
    scanlineIntensity: clamp(
      typeof obj.scanlineIntensity === 'number' ? obj.scanlineIntensity : def.scanlineIntensity,
      0,
      1
    ),
    glowBoost: clamp(typeof obj.glowBoost === 'number' ? obj.glowBoost : def.glowBoost, 0.4, 2),
    particleDensity: clamp(
      typeof obj.particleDensity === 'number' ? obj.particleDensity : def.particleDensity,
      0,
      1.5
    ),
  };
}
