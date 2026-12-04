import React from 'react';
import {
  SHADER_PRESETS,
  type ShaderConfig,
  type ShaderPresetId,
} from '../shaders/shaderConfig';

interface ShaderFxEditorTabProps {
  shaderConfig: ShaderConfig;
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
  shaderConfig,
  onChangeShaderConfig,
}) => {
  return (
    <div className="space-y-4">
      <div>
        <div className="font-mono text-[11px] font-bold text-cyan-300 uppercase tracking-wider mb-2">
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
              className={`px-3 py-2 rounded-lg border font-mono text-[11px] font-bold cursor-pointer ${
                shaderConfig.presetId === preset.id
                  ? 'border-cyan-400 bg-cyan-400/20 text-cyan-200'
                  : 'border-slate-700 bg-slate-900 text-slate-300 hover:border-slate-500'
              }`}
            >
              {preset.label}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        {SLIDER_FIELDS.map(({ key, label, min, max, step }) => (
          <label
            key={key}
            className="block p-2.5 rounded-lg border border-slate-800 bg-slate-900/65 space-y-1.5"
          >
            <div className="flex justify-between font-mono text-[11px]">
              <span className="text-slate-200">{label}</span>
              <span className="text-cyan-300 tabular-nums">{shaderConfig[key].toFixed(2)}</span>
            </div>
            <input
              type="range"
              min={min}
              max={max}
              step={step}
              value={shaderConfig[key]}
              onChange={(e) =>
                onChangeShaderConfig({
                  ...shaderConfig,
                  presetId: 'custom',
                  [key]: Number(e.target.value),
                })
              }
              className="w-full sb-range"
            />
          </label>
        ))}
      </div>
    </div>
  );
};
