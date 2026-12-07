import React from 'react';
import { useI18n } from '../i18n/i18n';
import {
  SHADER_PRESETS,
  type ShaderConfig,
  type ShaderPresetId,
} from '../shaders/shaderConfig';
import { THEME_OPTIONS, type ThemeId } from '../themes/themeRegistry';
import { TacticalSlider } from '../ui/TacticalControls';

interface ShaderFxEditorTabProps {
  themeId: ThemeId;
  shaderConfig: ShaderConfig;
  onChangeThemeId: (id: ThemeId) => void;
  onChangeShaderConfig: (next: ShaderConfig) => void;
}

const PRESET_LIST: ReadonlyArray<{ id: Exclude<ShaderPresetId, 'custom'>; label: string }> = [
  { id: 'obsidian_default', label: 'Obsidian Default' },
  { id: 'neon_overdrive', label: 'Neon Overdrive' },
  { id: 'retro_crt', label: 'Retro CRT' },
  { id: 'deep_void', label: 'Deep Void' },
];

const SLIDER_FIELDS: ReadonlyArray<{
  key: keyof Omit<ShaderConfig, 'presetId'>;
  label: string;
  min: number;
  max: number;
  step: number;
}> = [
  { key: 'gridOpacity', label: 'Grid Intensity', min: 0, max: 2, step: 0.05 },
  { key: 'coreGlowIntensity', label: 'Core Glow Intensity', min: 0, max: 2.5, step: 0.05 },
  { key: 'starfieldDensity', label: 'Starfield Density', min: 0, max: 1.5, step: 0.05 },
  { key: 'vignetteStrength', label: 'Edge Vignette', min: 0, max: 1, step: 0.02 },
  { key: 'scanlineIntensity', label: 'CRT Scanlines', min: 0, max: 1, step: 0.02 },
  { key: 'glowBoost', label: 'SDF & FX Bloom Boost', min: 0.5, max: 2, step: 0.05 },
  { key: 'particleDensity', label: 'GPU Particle Density', min: 0, max: 1.5, step: 0.05 },
];

export const ShaderFxEditorTab: React.FC<ShaderFxEditorTabProps> = ({
  themeId,
  shaderConfig,
  onChangeThemeId,
  onChangeShaderConfig,
}) => {
  const { t } = useI18n();

  return (
    <div className="space-y-4">
      <div>
        <div className="font-mono text-[11px] font-bold text-[var(--sb-accent)] uppercase tracking-wider mb-2">
          {t('settingsTheme')}
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
          {THEME_OPTIONS.map((theme) => (
            <button
              key={theme.id}
              type="button"
              tabIndex={-1}
              data-testid={`studio-theme-${theme.id}`}
              onClick={() => onChangeThemeId(theme.id)}
              className={`px-2.5 py-2 sb-plate sb-chamfer-sm font-telemetry text-[11px] font-bold cursor-pointer flex items-center justify-between gap-2 ${
                themeId === theme.id ? 'sb-plate-accent text-[var(--sb-accent)]' : 'text-[var(--sb-text-secondary)] hover:border-[var(--sb-text-muted)]'
              }`}
            >
              <span className="truncate">{theme.label}</span>
              <span className="flex items-center gap-0.5 shrink-0">
                {theme.swatches.map((hex, idx) => (
                  <span
                    key={`${theme.id}-sw-${idx}`}
                    className="w-2.5 h-2.5 rounded-sm border border-white/20"
                    style={{ backgroundColor: hex }}
                  />
                ))}
              </span>
            </button>
          ))}
        </div>
      </div>

      <div>
        <div className="font-mono text-[11px] font-bold text-[var(--sb-accent)] uppercase tracking-wider mb-2">
          GLSL ES 3.00 Shader Presets
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
          {PRESET_LIST.map((preset) => (
            <button
              key={preset.id}
              type="button"
              tabIndex={-1}
              data-testid={`shader-preset-${preset.id}`}
              onClick={() => onChangeShaderConfig({ ...SHADER_PRESETS[preset.id] })}
              className={`px-3 py-2 sb-plate sb-chamfer-sm font-telemetry text-[11px] font-bold cursor-pointer ${
                shaderConfig.presetId === preset.id
                  ? 'sb-plate-cyan text-sky-300'
                  : 'text-[var(--sb-text-secondary)] hover:border-[var(--sb-text-muted)]'
              }`}
            >
              {preset.label}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        {SLIDER_FIELDS.map(({ key, label, min, max, step }) => (
          <TacticalSlider
            key={key}
            label={label}
            valueDisplay={shaderConfig[key].toFixed(2)}
            accentHex={key === 'starfieldDensity' || key === 'glowBoost' ? '#38bdf8' : '#f59e0b'}
            min={min}
            max={max}
            step={step}
            value={shaderConfig[key]}
            onChange={(val) =>
              onChangeShaderConfig({
                ...shaderConfig,
                presetId: 'custom',
                [key]: val,
              })
            }
          />
        ))}
      </div>
    </div>
  );
};
