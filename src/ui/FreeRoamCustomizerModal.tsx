import React from 'react';
import { useI18n } from '../i18n/i18n';
import {
  createDefaultRunConfig,
  type RunCustomizationConfig,
} from '../persistence/runConfigStore';
import {
  TacticalActionButton,
  TacticalModalFrame,
  TacticalSlider,
  TacticalToggle,
} from './TacticalControls';

interface FreeRoamCustomizerModalProps {
  config: RunCustomizationConfig;
  onUpdateConfig: (patch: Partial<RunCustomizationConfig>) => void;
  onResetDefaults: () => void;
  onClose: () => void;
}

export const FreeRoamCustomizerModal: React.FC<FreeRoamCustomizerModalProps> = ({
  config,
  onUpdateConfig,
  onResetDefaults,
  onClose,
}) => {
  const { t } = useI18n();
  const infiniteActive = config.maxActiveSlots >= 99;
  const infiniteEffects = config.maxEffectsPerWeapon >= 99;

  return (
    <div
      className="absolute inset-0 z-40 flex items-center justify-center bg-slate-950/84 backdrop-blur-[3px] p-2.5 sm:p-3 select-none"
      data-testid="freeroam-customizer-modal"
      onPointerDown={(e) => e.stopPropagation()}
    >
      <TacticalModalFrame maxWidthClass="max-w-2xl" accent="purple">
        <div className="flex items-start justify-between gap-2 px-3.5 sm:px-5 py-2.5 border-b border-slate-700/70 bg-slate-950/85">
          <div>
            <div className="text-[10px] font-telemetry uppercase tracking-[0.2em] text-purple-300">
              {t('modeFreeRoam')}
            </div>
            <h2 className="font-display text-base sm:text-lg font-extrabold tracking-wider uppercase text-slate-100">
              {t('customTabTitle')}
            </h2>
          </div>
          <TacticalActionButton
            variant="tactical"
            dataTestId="customizer-close-btn"
            onClick={onClose}
            className="text-[11px] py-1 px-3 shrink-0"
          >
            {t('fusionClose')}
          </TacticalActionButton>
        </div>

        <div className="p-3.5 sm:p-4 overflow-y-auto sb-scroll space-y-3">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
            {/* Active Slots */}
            <div className="sb-plate sb-chamfer-sm p-2.5 space-y-1.5">
              <div className="flex items-center justify-between gap-2 font-telemetry text-[11px]">
                <span className="text-[var(--sb-text)]">{t('customMaxWeapons')}</span>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    tabIndex={-1}
                    data-testid="custom-infinite-slots-btn"
                    onClick={() =>
                      onUpdateConfig({
                        mode: 'free_roam',
                        maxActiveSlots: infiniteActive ? 12 : 99,
                      })
                    }
                    className={`sb-chamfer-sm px-2 py-0.5 border text-[10px] cursor-pointer ${
                      infiniteActive
                        ? 'border-[var(--sb-accent)] bg-[var(--sb-accent-soft)] text-[var(--sb-accent)] font-bold'
                        : 'border-[var(--sb-border)] text-[var(--sb-text-muted)]'
                    }`}
                  >
                    ∞ (99)
                  </button>
                  <span className="text-[var(--sb-accent)] tabular-nums font-bold">
                    {infiniteActive ? '∞' : config.maxActiveSlots}
                  </span>
                </div>
              </div>
              <TacticalSlider
                compact
                min={2}
                max={16}
                ariaLabel={t('customMaxWeapons')}
                value={Math.min(16, config.maxActiveSlots)}
                onChange={(val) => onUpdateConfig({ mode: 'free_roam', maxActiveSlots: val })}
              />
            </div>

            {/* Passive Slots */}
            <TacticalSlider
              label={t('customMaxPassives')}
              valueDisplay={`${config.maxPassiveSlots}`}
              min={1}
              max={12}
              value={config.maxPassiveSlots}
              onChange={(val) => onUpdateConfig({ mode: 'free_roam', maxPassiveSlots: val })}
            />

            {/* Max Turrets */}
            <TacticalSlider
              label={t('customMaxTurrets')}
              valueDisplay={`${config.maxTurrets}`}
              accentHex="#38bdf8"
              min={1}
              max={24}
              value={config.maxTurrets}
              onChange={(val) => onUpdateConfig({ mode: 'free_roam', maxTurrets: val })}
            />

            {/* Max Effects Per Weapon */}
            <div className="sb-plate sb-chamfer-sm p-2.5 space-y-1.5">
              <div className="flex items-center justify-between gap-2 font-telemetry text-[11px]">
                <span className="text-[var(--sb-text)]">{t('customMaxEffects')}</span>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    tabIndex={-1}
                    data-testid="custom-infinite-effects-btn"
                    onClick={() =>
                      onUpdateConfig({
                        mode: 'free_roam',
                        maxEffectsPerWeapon: infiniteEffects ? 8 : 99,
                      })
                    }
                    className={`sb-chamfer-sm px-2 py-0.5 border text-[10px] cursor-pointer ${
                      infiniteEffects
                        ? 'border-purple-400 bg-purple-500/25 text-purple-200 font-bold'
                        : 'border-[var(--sb-border)] text-[var(--sb-text-muted)]'
                    }`}
                  >
                    ∞ (99)
                  </button>
                  <span className="text-purple-300 tabular-nums font-bold">
                    {infiniteEffects ? '∞' : config.maxEffectsPerWeapon}
                  </span>
                </div>
              </div>
              <TacticalSlider
                compact
                accentHex="#c084fc"
                min={2}
                max={16}
                ariaLabel={t('customMaxEffects')}
                value={Math.min(16, config.maxEffectsPerWeapon)}
                onChange={(val) => onUpdateConfig({ mode: 'free_roam', maxEffectsPerWeapon: val })}
              />
            </div>

            {/* Enemy Swarm Density */}
            <TacticalSlider
              label={t('customSpawnRate')}
              valueDisplay={`${config.enemySpawnMult.toFixed(1)}x`}
              accentHex="#fb7185"
              min={5}
              max={30}
              value={Math.round(config.enemySpawnMult * 10)}
              onChange={(val) => onUpdateConfig({ mode: 'free_roam', enemySpawnMult: val / 10 })}
            />

            {/* XP Rate */}
            <TacticalSlider
              label={t('customXpRate')}
              valueDisplay={`${config.xpGainMult.toFixed(1)}x`}
              accentHex="#34d399"
              min={5}
              max={40}
              value={Math.round(config.xpGainMult * 10)}
              onChange={(val) => onUpdateConfig({ mode: 'free_roam', xpGainMult: val / 10 })}
            />
          </div>

          {/* Fusion & Seed Row */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
            <TacticalToggle
              label={t('customChainFusion')}
              accent="purple"
              dataTestId="custom-refusion-toggle"
              checked={config.allowFusedReFusion}
              onChange={(checked) =>
                onUpdateConfig({ mode: 'free_roam', allowFusedReFusion: checked })
              }
            />

            <div className="flex items-center justify-between p-2.5 sb-plate sb-chamfer-sm">
              <span className="text-[var(--sb-text)]">{t('customMinFusion')}</span>
              <div className="flex items-center gap-1 font-telemetry">
                {([1, 2] as const).map((lvl) => (
                  <button
                    key={lvl}
                    type="button"
                    tabIndex={-1}
                    onClick={() => onUpdateConfig({ mode: 'free_roam', minFusionLevel: lvl })}
                    className={`sb-chamfer-sm px-2.5 py-1 border text-[11px] cursor-pointer ${
                      config.minFusionLevel === lvl
                        ? 'border-[var(--sb-accent)] bg-[var(--sb-accent-soft)] text-[var(--sb-accent)] font-bold'
                        : 'border-[var(--sb-border)] text-[var(--sb-text-muted)]'
                    }`}
                  >
                    Lv {lvl}+
                  </button>
                ))}
              </div>
            </div>

            <label className="sm:col-span-2 block p-2.5 sb-plate sb-chamfer-sm">
              <input
                type="text"
                data-testid="custom-seed-input"
                value={config.seedOverride}
                placeholder={t('customSeed')}
                onChange={(e) => onUpdateConfig({ mode: 'free_roam', seedOverride: e.target.value })}
                className="w-full border border-[var(--sb-border)] bg-[var(--sb-bg)] px-2.5 py-1.5 text-xs font-telemetry text-[var(--sb-accent)] placeholder:text-[var(--sb-text-muted)] focus:outline-none focus:border-amber-400/70"
              />
            </label>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-700/70">
            <TacticalActionButton
              variant="tactical"
              dataTestId="custom-reset-btn"
              onClick={onResetDefaults}
              className="text-[11px] py-1.5 px-3"
            >
              {t('customResetDefaults')} ({createDefaultRunConfig('free_roam').maxActiveSlots}A / ∞FX)
            </TacticalActionButton>

            <TacticalActionButton
              variant="primary"
              dataTestId="custom-done-btn"
              onClick={onClose}
              className="text-xs py-1.5 px-5"
            >
              {t('fusionClose')}
            </TacticalActionButton>
          </div>
        </div>
      </TacticalModalFrame>
    </div>
  );
};
