import React from 'react';
import {
  DECORATION_KIND_META,
  createDefaultDecorations,
  type DecorationKind,
  type DecorationProp,
} from '../decorations/decorationRegistry';
import { useI18n } from '../i18n/i18n';
import { CORE_X, CORE_Y } from '../renderer/rendererTypes';
import { TacticalSlider, TacticalToggle } from '../ui/TacticalControls';

interface DecorationEditorTabProps {
  decorations: DecorationProp[];
  showDecorations: boolean;
  onToggleShowDecorations: (show: boolean) => void;
  onUpdateDecorations: (next: DecorationProp[]) => void;
  onStartPlaceOnStage: (kind: DecorationKind) => void;
}

const DECOR_KINDS: readonly DecorationKind[] = [
  'relay_pylon',
  'nav_beacon',
  'orbital_debris',
  'nebula_cloud',
];

export const DecorationEditorTab: React.FC<DecorationEditorTabProps> = ({
  decorations,
  showDecorations,
  onToggleShowDecorations,
  onUpdateDecorations,
  onStartPlaceOnStage,
}) => {
  const { t } = useI18n();

  const patchProp = (id: string, patch: Partial<DecorationProp>) => {
    onUpdateDecorations(decorations.map((d) => (d.id === id ? { ...d, ...patch } : d)));
  };

  const addProp = (kind: DecorationKind) => {
    const meta = DECORATION_KIND_META[kind];
    const next: DecorationProp = {
      id: `dec_${kind}_${Date.now().toString(36)}`,
      kind,
      label: `${meta.label} #${decorations.length + 1}`,
      x: CORE_X - 420 + ((decorations.length * 167) % 840),
      y: CORE_Y - 260 + ((decorations.length * 113) % 520),
      scale: meta.defaultScale,
      rotation: 0,
      rotSpeed: meta.defaultRotSpeed,
      alpha: meta.defaultAlpha,
      layer: meta.defaultLayer,
      enabled: true,
    };
    onUpdateDecorations([...decorations, next]);
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <TacticalToggle
          label={`${t('settingsShowDecorations')} (${decorations.filter((d) => d.enabled).length}/${decorations.length})`}
          checked={showDecorations}
          onChange={onToggleShowDecorations}
          className="flex-1 min-w-[240px]"
        />

        <button
          type="button"
          tabIndex={-1}
          onClick={() => onUpdateDecorations(createDefaultDecorations())}
          className="px-3 py-2 sb-chamfer-sm border border-rose-500/45 bg-rose-500/12 hover:bg-rose-500/22 text-rose-200 font-telemetry text-[11px] font-bold uppercase tracking-wider cursor-pointer"
        >
          Reset Default Station Props
        </button>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
        {DECOR_KINDS.map((kind) => {
          const meta = DECORATION_KIND_META[kind];
          return (
            <div
              key={kind}
              className="p-2.5 sb-plate sb-chamfer-sm space-y-1.5"
            >
              <div className="font-telemetry text-[11px] font-bold text-[var(--sb-accent)]">{meta.label}</div>
              <div className="flex gap-1.5">
                <button
                  type="button"
                  tabIndex={-1}
                  onClick={() => addProp(kind)}
                  className="flex-1 sb-btn-tactical sb-chamfer-sm px-2 py-1 text-[10px] font-telemetry cursor-pointer"
                >
                  + Add
                </button>
                <button
                  type="button"
                  tabIndex={-1}
                  data-testid={`place-decor-${kind}`}
                  onClick={() => onStartPlaceOnStage(kind)}
                  className="flex-1 px-2 py-1 sb-chamfer-sm border border-[var(--sb-border-accent)] bg-[var(--sb-secondary-soft)] hover:opacity-90 text-[10px] font-telemetry text-[var(--sb-accent)] cursor-pointer"
                >
                  {t('studioPlaceOnStage')}
                </button>
              </div>
            </div>
          );
        })}
      </div>

      <div className="space-y-2">
        {decorations.map((prop) => (
          <div
            key={prop.id}
            className="p-2.5 sb-plate sb-chamfer-sm grid grid-cols-1 sm:grid-cols-[1.2fr_1fr_1fr_auto] items-center gap-2.5 text-[11px]"
          >
            <div className="flex items-center gap-2 min-w-0">
              <TacticalToggle
                compact
                label=""
                checked={prop.enabled}
                onChange={(checked) => patchProp(prop.id, { enabled: checked })}
                className="!p-1 shrink-0"
              />
              <div className="min-w-0">
                <div className="font-bold text-[var(--sb-text)] truncate">{prop.label}</div>
                <div className="font-telemetry text-[10px] text-[var(--sb-text-muted)]">
                  {prop.kind} · {Math.round(prop.x)},{Math.round(prop.y)} · {prop.layer}
                </div>
              </div>
            </div>

            <TacticalSlider
              compact
              label="Scale"
              valueDisplay={prop.scale.toFixed(2)}
              min={0.4}
              max={2.4}
              step={0.05}
              value={prop.scale}
              onChange={(val) => patchProp(prop.id, { scale: val })}
            />

            <TacticalSlider
              compact
              label="Alpha"
              valueDisplay={`${Math.round(prop.alpha * 100)}%`}
              accentHex="#38bdf8"
              min={0.1}
              max={1.0}
              step={0.05}
              value={prop.alpha}
              onChange={(val) => patchProp(prop.id, { alpha: val })}
            />

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                tabIndex={-1}
                onClick={() =>
                  patchProp(prop.id, {
                    layer: prop.layer === 'below_grid' ? 'above_grid' : 'below_grid',
                  })
                }
                className="px-2 py-1 rounded border border-[var(--sb-border)] bg-[var(--sb-elevated)] text-[10px] font-mono text-[var(--sb-accent)] cursor-pointer"
              >
                {prop.layer === 'below_grid' ? 'BG' : 'FG'}
              </button>
              <button
                type="button"
                tabIndex={-1}
                onClick={() => onUpdateDecorations(decorations.filter((d) => d.id !== prop.id))}
                className="px-2 py-1 rounded border border-rose-500/40 bg-rose-500/10 text-[10px] font-mono text-rose-300 cursor-pointer"
              >
                Del
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
