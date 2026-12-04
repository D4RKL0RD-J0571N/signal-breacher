import React from 'react';
import { useI18n } from '../i18n/i18n';
import {
  createDefaultRunConfig,
  type RunCustomizationConfig,
} from '../persistence/runConfigStore';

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
      className="absolute inset-0 z-40 flex items-center justify-center bg-black/82 backdrop-blur-[2px] p-2.5 sm:p-3 select-none"
      data-testid="freeroam-customizer-modal"
      onPointerDown={(e) => e.stopPropagation()}
    >
      <div className="w-full max-w-2xl max-h-[94%] overflow-y-auto sb-scroll rounded-xl border border-[var(--sb-accent)]/45 bg-[var(--sb-surface)] p-3.5 sm:p-4 shadow-2xl">
        <div className="flex items-start justify-between gap-2 mb-3">
          <div>
            <div className="text-[11px] font-mono uppercase tracking-widest text-[var(--sb-accent)]">
              {t('modeFreeRoam')}
            </div>
            <h2 className="text-lg font-bold text-[var(--sb-text)]">{t('customTabTitle')}</h2>
          </div>
          <button
            type="button"
            tabIndex={-1}
            data-testid="customizer-close-btn"
            onClick={(e) => {
              e.currentTarget.blur();
              onClose();
            }}
            className="px-3 py-1.5 rounded border border-[var(--sb-border)] bg-[var(--sb-surface-alt)] text-xs font-mono text-[var(--sb-text-secondary)] hover:text-[var(--sb-text)] cursor-pointer shrink-0"
          >
            {t('fusionClose')}
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs font-mono mb-3">
          {/* Active Slots */}
          <div className="p-2.5 rounded-lg border border-[var(--sb-border)] bg-[var(--sb-surface-alt)]/80 space-y-1.5">
            <div className="flex items-center justify-between gap-2">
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
                  className={`px-2 py-0.5 rounded border text-[10px] cursor-pointer ${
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
            <input
              type="range"
              min={2}
              max={16}
              value={Math.min(16, config.maxActiveSlots)}
              onChange={(e) =>
                onUpdateConfig({ mode: 'free_roam', maxActiveSlots: Number(e.target.value) })
              }
              className="w-full sb-range"
            />
          </div>

          {/* Passive Slots */}
          <div className="p-2.5 rounded-lg border border-[var(--sb-border)] bg-[var(--sb-surface-alt)]/80 space-y-1.5">
            <div className="flex items-center justify-between">
              <span className="text-[var(--sb-text)]">{t('customMaxPassives')}</span>
              <span className="text-[var(--sb-accent)] tabular-nums font-bold">
                {config.maxPassiveSlots}
              </span>
            </div>
            <input
              type="range"
              min={1}
              max={12}
              value={config.maxPassiveSlots}
              onChange={(e) =>
                onUpdateConfig({ mode: 'free_roam', maxPassiveSlots: Number(e.target.value) })
              }
              className="w-full sb-range"
            />
          </div>

          {/* Max Turrets */}
          <div className="p-2.5 rounded-lg border border-[var(--sb-border)] bg-[var(--sb-surface-alt)]/80 space-y-1.5">
            <div className="flex items-center justify-between">
              <span className="text-[var(--sb-text)]">{t('customMaxTurrets')}</span>
              <span className="text-[var(--sb-secondary)] tabular-nums font-bold">
                {config.maxTurrets}
              </span>
            </div>
            <input
              type="range"
              min={1}
              max={24}
              value={config.maxTurrets}
              onChange={(e) =>
                onUpdateConfig({ mode: 'free_roam', maxTurrets: Number(e.target.value) })
              }
              className="w-full sb-range"
            />
          </div>

          {/* Max Effects Per Weapon (Unlimited Chaos preset included) */}
          <div className="p-2.5 rounded-lg border border-[var(--sb-border)] bg-[var(--sb-surface-alt)]/80 space-y-1.5">
            <div className="flex items-center justify-between gap-2">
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
                  className={`px-2 py-0.5 rounded border text-[10px] cursor-pointer ${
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
            <input
              type="range"
              min={2}
              max={16}
              value={Math.min(16, config.maxEffectsPerWeapon)}
              onChange={(e) =>
                onUpdateConfig({
                  mode: 'free_roam',
                  maxEffectsPerWeapon: Number(e.target.value),
                })
              }
              className="w-full sb-range"
            />
          </div>

          {/* Enemy Swarm Density */}
          <div className="p-2.5 rounded-lg border border-[var(--sb-border)] bg-[var(--sb-surface-alt)]/80 space-y-1.5">
            <div className="flex items-center justify-between">
              <span className="text-[var(--sb-text)]">{t('customSpawnRate')}</span>
              <span className="text-rose-300 tabular-nums font-bold">
                {config.enemySpawnMult.toFixed(1)}x
              </span>
            </div>
            <input
              type="range"
              min={5}
              max={30}
              value={Math.round(config.enemySpawnMult * 10)}
              onChange={(e) =>
                onUpdateConfig({
                  mode: 'free_roam',
                  enemySpawnMult: Number(e.target.value) / 10,
                })
              }
              className="w-full sb-range"
            />
          </div>

          {/* XP Rate */}
          <div className="p-2.5 rounded-lg border border-[var(--sb-border)] bg-[var(--sb-surface-alt)]/80 space-y-1.5">
            <div className="flex items-center justify-between">
              <span className="text-[var(--sb-text)]">{t('customXpRate')}</span>
              <span className="text-emerald-300 tabular-nums font-bold">
                {config.xpGainMult.toFixed(1)}x
              </span>
            </div>
            <input
              type="range"
              min={5}
              max={40}
              value={Math.round(config.xpGainMult * 10)}
              onChange={(e) =>
                onUpdateConfig({
                  mode: 'free_roam',
                  xpGainMult: Number(e.target.value) / 10,
                })
              }
              className="w-full sb-range"
            />
          </div>
        </div>

        {/* Fusion & Seed Row */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs mb-3">
          <label className="flex items-center justify-between p-2.5 rounded-lg border border-[var(--sb-border)] bg-[var(--sb-surface-alt)]/80 cursor-pointer">
            <span className="text-[var(--sb-text)]">{t('customChainFusion')}</span>
            <input
              type="checkbox"
              data-testid="custom-refusion-toggle"
              checked={config.allowFusedReFusion}
              onChange={(e) =>
                onUpdateConfig({ mode: 'free_roam', allowFusedReFusion: e.target.checked })
              }
              className="accent-[var(--sb-accent)]"
            />
          </label>

          <div className="flex items-center justify-between p-2.5 rounded-lg border border-[var(--sb-border)] bg-[var(--sb-surface-alt)]/80">
            <span className="text-[var(--sb-text)]">{t('customMinFusion')}</span>
            <div className="flex items-center gap-1 font-mono">
              {([1, 2] as const).map((lvl) => (
                <button
                  key={lvl}
                  type="button"
                  tabIndex={-1}
                  onClick={() => onUpdateConfig({ mode: 'free_roam', minFusionLevel: lvl })}
                  className={`px-2.5 py-1 rounded border text-[11px] cursor-pointer ${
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

          <label className="sm:col-span-2 block p-2.5 rounded-lg border border-[var(--sb-border)] bg-[var(--sb-surface-alt)]/80">
            <input
              type="text"
              data-testid="custom-seed-input"
              value={config.seedOverride}
              placeholder={t('customSeed')}
              onChange={(e) =>
                onUpdateConfig({ mode: 'free_roam', seedOverride: e.target.value })
              }
              className="w-full rounded border border-[var(--sb-border)] bg-[var(--sb-bg)] px-2.5 py-1.5 text-xs font-mono text-[var(--sb-accent)] placeholder:text-[var(--sb-text-muted)]"
            />
          </label>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[var(--sb-border)]">
          <button
            type="button"
            tabIndex={-1}
            data-testid="custom-reset-btn"
            onClick={() => {
              onResetDefaults();
            }}
            className="px-3 py-1.5 rounded border border-[var(--sb-border)] bg-[var(--sb-surface-alt)] text-xs font-mono text-[var(--sb-text-secondary)] hover:text-[var(--sb-text)] cursor-pointer"
          >
            {t('customResetDefaults')} ({createDefaultRunConfig('free_roam').maxActiveSlots}A / ∞FX)
          </button>

          <button
            type="button"
            tabIndex={-1}
            data-testid="custom-done-btn"
            onClick={onClose}
            className="px-5 py-1.5 rounded-lg bg-[var(--sb-accent)] hover:bg-[var(--sb-accent-hover)] text-[var(--sb-accent-contrast)] font-bold text-xs cursor-pointer"
          >
            {t('fusionClose')}
          </button>
        </div>
      </div>
    </div>
  );
};
