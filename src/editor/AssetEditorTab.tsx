import React, { useState } from 'react';
import {
  ASSET_SLOT_DEFINITIONS,
  createEmptyAssetOverrides,
  type ArtRenderMode,
  type AssetCategory,
  type AssetPackOverrides,
  type AssetSlotId,
} from '../assets/assetPackRegistry';

interface AssetEditorTabProps {
  artMode: ArtRenderMode;
  assetOverrides: AssetPackOverrides;
  getSlotSrc: (slotId: AssetSlotId) => string | null;
  onChangeArtMode: (mode: ArtRenderMode) => void;
  onUpdateAssetOverrides: (next: AssetPackOverrides) => void;
  onStatusMsg: (msg: { ok: boolean; text: string }) => void;
}

const CATEGORIES: ReadonlyArray<'All' | AssetCategory> = [
  'All',
  'Core & Arena',
  'Threats & Boss',
  'Operators',
  'Arsenal & Evolutions',
  'Decorations',
];

export const AssetEditorTab: React.FC<AssetEditorTabProps> = ({
  artMode,
  assetOverrides,
  getSlotSrc,
  onChangeArtMode,
  onUpdateAssetOverrides,
  onStatusMsg,
}) => {
  const [category, setCategory] = useState<'All' | AssetCategory>('All');
  const [urlDrafts, setUrlDrafts] = useState<Partial<Record<AssetSlotId, string>>>({});

  const visibleSlots = ASSET_SLOT_DEFINITIONS.filter(
    (slot) => category === 'All' || slot.category === category
  );

  return (
    <div className="space-y-4">
      <div className="p-3 rounded-lg border border-[var(--sb-border-accent)] bg-[var(--sb-surface-alt)] flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="font-mono text-[11px] font-bold text-[var(--sb-accent)] uppercase tracking-wider">
            Global Art Pipeline
          </div>
          <div className="text-[11px] text-[var(--sb-text-muted)]">
            Hot-swap every arena sprite, portrait, and prop vs zero-sprite GLSL ES 3.00 SDF shaders.
          </div>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            tabIndex={-1}
            data-testid="studio-mode-sprites"
            onClick={() => onChangeArtMode('nanobanana_sprites')}
            className={`px-3 py-1.5 rounded font-mono text-[11px] font-bold border cursor-pointer ${
              artMode === 'nanobanana_sprites'
                ? 'border-[var(--sb-accent)] bg-[var(--sb-secondary-soft)] text-[var(--sb-accent)]'
                : 'border-[var(--sb-border)] bg-[var(--sb-bg)] text-[var(--sb-text-muted)] hover:border-[var(--sb-text-muted)]'
            }`}
          >
            NanoBanana Sprites ({ASSET_SLOT_DEFINITIONS.length})
          </button>
          <button
            type="button"
            tabIndex={-1}
            data-testid="studio-mode-sdf"
            onClick={() => onChangeArtMode('procedural_sdf')}
            className={`px-3 py-1.5 rounded font-mono text-[11px] font-bold border cursor-pointer ${
              artMode === 'procedural_sdf'
                ? 'border-[var(--sb-accent)] bg-[var(--sb-secondary-soft)] text-[var(--sb-accent)]'
                : 'border-[var(--sb-border)] bg-[var(--sb-bg)] text-[var(--sb-text-muted)] hover:border-[var(--sb-text-muted)]'
            }`}
          >
            Procedural Vector SDF
          </button>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--sb-border)] pb-2.5">
        <div className="flex flex-wrap gap-1.5">
          {CATEGORIES.map((cat) => (
            <button
              key={cat}
              type="button"
              tabIndex={-1}
              data-testid={`asset-cat-${cat}`}
              onClick={() => setCategory(cat)}
              className={`px-2.5 py-1 rounded text-[11px] font-mono border cursor-pointer ${
                category === cat
                  ? 'border-[var(--sb-accent)] bg-[var(--sb-secondary-soft)] text-[var(--sb-accent)]'
                  : 'border-[var(--sb-border)] bg-[var(--sb-surface-alt)] text-[var(--sb-text-secondary)] hover:border-[var(--sb-text-muted)]'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        <button
          type="button"
          tabIndex={-1}
          data-testid="assets-reset-all"
          onClick={() => {
            onUpdateAssetOverrides(createEmptyAssetOverrides());
            setUrlDrafts({});
            onStatusMsg({
              ok: true,
              text: `Restored all ${ASSET_SLOT_DEFINITIONS.length} default NanoBanana assets.`,
            });
          }}
          className="px-2.5 py-1 rounded border border-rose-500/40 bg-rose-500/10 hover:bg-rose-500/20 text-rose-200 font-mono text-[10px] cursor-pointer"
        >
          Reset All Overrides
        </button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
        {visibleSlots.map((slot) => {
          const isDisabled = assetOverrides.disabledSlots.includes(slot.id);
          const customUrl = assetOverrides.customUrls[slot.id];
          const activeSrc = getSlotSrc(slot.id);
          const draftUrl = urlDrafts[slot.id] ?? '';

          return (
            <div
              key={slot.id}
              data-testid={`asset-slot-${slot.id}`}
              className={`p-2.5 rounded-lg border flex flex-col gap-2 ${
                isDisabled
                  ? 'border-[var(--sb-border)] bg-[var(--sb-bg)] opacity-75'
                  : customUrl
                    ? 'border-[var(--sb-accent)] bg-[var(--sb-secondary-soft)]'
                    : 'border-[var(--sb-border)] bg-[var(--sb-surface-alt)]'
              }`}
            >
              <div className="flex items-start gap-2.5">
                <div className="w-12 h-12 rounded border border-[var(--sb-border)] bg-[var(--sb-bg)] shrink-0 flex items-center justify-center overflow-hidden">
                  {activeSrc && !isDisabled ? (
                    <img src={activeSrc} alt={slot.label} className="w-11 h-11 object-contain" />
                  ) : (
                    <span className="font-mono text-[9px] text-[var(--sb-accent)]">SDF</span>
                  )}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between gap-1">
                    <span className="font-bold text-[var(--sb-text)] truncate">{slot.label}</span>
                    <span
                      className={`font-mono text-[9px] px-1.5 py-0.5 rounded shrink-0 ${
                        isDisabled
                          ? 'bg-[var(--sb-elevated)] text-[var(--sb-text-muted)]'
                          : 'bg-[var(--sb-secondary-soft)] text-[var(--sb-accent)]'
                      }`}
                    >
                      {isDisabled ? 'SDF FORCED' : customUrl ? 'CUSTOM' : 'DEFAULT'}
                    </span>
                  </div>
                  <div className="font-mono text-[10px] text-[var(--sb-text-muted)] truncate">
                    {slot.id} · {slot.category}
                  </div>
                  <div className="flex flex-wrap items-center gap-1.5 mt-1.5">
                    <label className="px-2 py-0.5 rounded border border-[var(--sb-border-accent)] bg-[var(--sb-secondary-soft)] hover:opacity-90 text-[var(--sb-accent)] font-mono text-[10px] cursor-pointer">
                      Upload Img
                      <input
                        type="file"
                        accept="image/*"
                        className="hidden"
                        onChange={(e) => {
                          const file = e.target.files?.[0];
                          if (!file) return;
                          const reader = new FileReader();
                          reader.onload = () => {
                            if (typeof reader.result === 'string') {
                              onUpdateAssetOverrides({
                                ...assetOverrides,
                                customUrls: { ...assetOverrides.customUrls, [slot.id]: reader.result },
                                disabledSlots: assetOverrides.disabledSlots.filter((id) => id !== slot.id),
                              });
                              onStatusMsg({ ok: true, text: `Updated ${slot.label} from ${file.name}.` });
                            }
                          };
                          reader.readAsDataURL(file);
                          e.target.value = '';
                        }}
                      />
                    </label>
                    <button
                      type="button"
                      tabIndex={-1}
                      onClick={() => {
                        const nextDisabled = isDisabled
                          ? assetOverrides.disabledSlots.filter((id) => id !== slot.id)
                          : [...assetOverrides.disabledSlots, slot.id];
                        onUpdateAssetOverrides({ ...assetOverrides, disabledSlots: nextDisabled });
                      }}
                      className="px-2 py-0.5 rounded border border-[var(--sb-border)] bg-[var(--sb-surface)] hover:border-[var(--sb-text-muted)] text-[var(--sb-text-secondary)] font-mono text-[10px] cursor-pointer"
                    >
                      {isDisabled ? 'Use Sprite' : 'Force SDF'}
                    </button>
                    {(customUrl || isDisabled) && (
                      <button
                        type="button"
                        tabIndex={-1}
                        onClick={() => {
                          const nextUrls = { ...assetOverrides.customUrls };
                          delete nextUrls[slot.id];
                          onUpdateAssetOverrides({
                            ...assetOverrides,
                            customUrls: nextUrls,
                            disabledSlots: assetOverrides.disabledSlots.filter((id) => id !== slot.id),
                          });
                        }}
                        className="px-2 py-0.5 rounded border border-rose-500/35 bg-rose-500/10 text-rose-200 font-mono text-[10px] cursor-pointer"
                      >
                        Reset
                      </button>
                    )}
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-1.5">
                <input
                  type="text"
                  value={draftUrl}
                  onChange={(e) => setUrlDrafts((prev) => ({ ...prev, [slot.id]: e.target.value }))}
                  placeholder="Custom URL or data:image/... override"
                  className="flex-1 min-w-0 rounded border border-[var(--sb-border)] bg-[var(--sb-bg)] px-2 py-1 font-mono text-[10px] text-[var(--sb-text)]"
                />
                <button
                  type="button"
                  tabIndex={-1}
                  onClick={() => {
                    const trimmed = draftUrl.trim();
                    if (!trimmed) return;
                    onUpdateAssetOverrides({
                      ...assetOverrides,
                      customUrls: { ...assetOverrides.customUrls, [slot.id]: trimmed },
                      disabledSlots: assetOverrides.disabledSlots.filter((id) => id !== slot.id),
                    });
                    setUrlDrafts((prev) => ({ ...prev, [slot.id]: '' }));
                    onStatusMsg({ ok: true, text: `Applied custom URL for ${slot.label}.` });
                  }}
                  className="px-2 py-1 rounded border border-[var(--sb-border)] bg-[var(--sb-elevated)] hover:border-[var(--sb-accent)] text-[var(--sb-text)] font-mono text-[10px] cursor-pointer shrink-0"
                >
                  Apply
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
