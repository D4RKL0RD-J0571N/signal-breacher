import React, { useState } from 'react';
import type { ArtRenderMode, AssetPackOverrides, AssetSlotId } from '../assets/assetPackRegistry';
import type { MusicMood, MusicStyleId } from '../audio/musicEngine';
import type { OstTrackDef, OstTrackId } from '../audio/ostRegistry';
import type { DecorationKind, DecorationProp } from '../decorations/decorationRegistry';
import { useI18n } from '../i18n/i18n';
import type { ShaderConfig } from '../shaders/shaderConfig';
import type { ThemeId } from '../themes/themeRegistry';
import { AssetEditorTab } from './AssetEditorTab';
import { DecorationEditorTab } from './DecorationEditorTab';
import { SandboxAudioTab } from './SandboxAudioTab';
import { ShaderFxEditorTab } from './ShaderFxEditorTab';
import { exportModPackJson, importModPackJson, type StudioModPackV2 } from './modPackCodec';

export type StudioTabId = 'assets' | 'decorations' | 'shaders' | 'sandbox';

interface InGameEditorOverlayProps {
  themeId: ThemeId;
  artMode: ArtRenderMode;
  assetOverrides: AssetPackOverrides;
  decorations: DecorationProp[];
  showDecorations: boolean;
  shaderConfig: ShaderConfig;
  musicStyle: MusicStyleId;
  musicVolume: number;
  isActiveRun: boolean;
  activeOstTrack: OstTrackDef;
  isManualOst: boolean;
  ostPaused: boolean;
  getSlotSrc: (slotId: AssetSlotId) => string | null;
  onChangeThemeId: (id: ThemeId) => void;
  onChangeArtMode: (mode: ArtRenderMode) => void;
  onUpdateAssetOverrides: (next: AssetPackOverrides) => void;
  onUpdateDecorations: (next: DecorationProp[]) => void;
  onToggleShowDecorations: (show: boolean) => void;
  onStartPlaceOnStage: (kind: DecorationKind) => void;
  onChangeShaderConfig: (next: ShaderConfig) => void;
  onChangeMusicStyle: (style: MusicStyleId) => void;
  onChangeMusicVolume: (vol: number) => void;
  onPreviewMood: (mood: MusicMood) => void;
  onSelectOstTrack: (trackId: OstTrackId) => void;
  onToggleOstPlayPause: () => void;
  onStepOstTrack: (delta: -1 | 1) => void;
  onResumeAutoMood: () => void;
  onTriggerSandbox: (kind: 'shockwave' | 'shatter' | 'wing' | 'bolts') => void;
  onApplyImportedPack: (pack: Partial<StudioModPackV2>) => void;
  onClose: () => void;
}

export const InGameEditorOverlay: React.FC<InGameEditorOverlayProps> = ({
  themeId,
  artMode,
  assetOverrides,
  decorations,
  showDecorations,
  shaderConfig,
  musicStyle,
  musicVolume,
  isActiveRun,
  activeOstTrack,
  isManualOst,
  ostPaused,
  getSlotSrc,
  onChangeThemeId,
  onChangeArtMode,
  onUpdateAssetOverrides,
  onUpdateDecorations,
  onToggleShowDecorations,
  onStartPlaceOnStage,
  onChangeShaderConfig,
  onChangeMusicStyle,
  onChangeMusicVolume,
  onPreviewMood,
  onSelectOstTrack,
  onToggleOstPlayPause,
  onStepOstTrack,
  onResumeAutoMood,
  onTriggerSandbox,
  onApplyImportedPack,
  onClose,
}) => {
  const { t } = useI18n();
  const [tab, setTab] = useState<StudioTabId>('assets');
  const [manifestText, setManifestText] = useState('');
  const [statusMsg, setStatusMsg] = useState<{ ok: boolean; text: string } | null>(null);

  const tabs: ReadonlyArray<{ id: StudioTabId; label: string }> = [
    { id: 'assets', label: t('studioTabAssets') },
    { id: 'decorations', label: t('studioTabDecorations') },
    { id: 'shaders', label: t('studioTabShaders') },
    { id: 'sandbox', label: t('studioTabSandbox') },
  ];

  return (
    <div
      className="absolute inset-0 z-40 flex items-center justify-center p-2 sm:p-4 select-none"
      style={{ backgroundColor: 'color-mix(in srgb, var(--sb-bg) 88%, transparent)' }}
      data-testid="studio-editor-overlay"
      onPointerDown={(e) => e.stopPropagation()}
    >
      <div className="w-full max-w-4xl max-h-[92%] flex flex-col rounded-xl border border-[var(--sb-border-accent)] bg-[var(--sb-surface)] shadow-2xl overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-2 px-3 sm:px-5 py-2.5 sm:py-3 border-b border-[var(--sb-border)] bg-[var(--sb-bg)]">
          <div>
            <h2 className="text-base font-bold font-mono text-[var(--sb-accent)]">{t('studioTitle')}</h2>
            <p className="text-xs text-[var(--sb-text-muted)]">{t('studioSubtitle')}</p>
          </div>
          <div className="flex flex-wrap items-center gap-1.5">
            {tabs.map((item) => (
              <button
                key={item.id}
                type="button"
                tabIndex={-1}
                data-testid={`studio-tab-${item.id}`}
                onClick={() => setTab(item.id)}
                className={`px-2.5 py-1.5 rounded border font-mono text-xs font-semibold cursor-pointer ${
                  tab === item.id
                    ? 'border-[var(--sb-accent)] bg-[var(--sb-secondary-soft)] text-[var(--sb-accent)]'
                    : 'border-[var(--sb-border)] bg-[var(--sb-surface-alt)] text-[var(--sb-text-secondary)] hover:border-[var(--sb-text-muted)]'
                }`}
              >
                {item.label}
              </button>
            ))}
            <button
              type="button"
              tabIndex={-1}
              data-testid="studio-close-btn"
              onClick={onClose}
              className="ml-1 px-3 py-1.5 rounded border border-[var(--sb-border)] bg-[var(--sb-surface-alt)] hover:border-[var(--sb-accent)] text-[var(--sb-text)] text-xs font-mono cursor-pointer"
            >
              {t('menuClose')}
            </button>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto sb-scroll p-3 sm:p-5 space-y-5 text-xs text-[var(--sb-text)]">
          {tab === 'assets' && (
            <AssetEditorTab
              artMode={artMode}
              assetOverrides={assetOverrides}
              getSlotSrc={getSlotSrc}
              onChangeArtMode={onChangeArtMode}
              onUpdateAssetOverrides={onUpdateAssetOverrides}
              onStatusMsg={setStatusMsg}
            />
          )}

          {tab === 'decorations' && (
            <DecorationEditorTab
              decorations={decorations}
              showDecorations={showDecorations}
              onToggleShowDecorations={onToggleShowDecorations}
              onUpdateDecorations={onUpdateDecorations}
              onStartPlaceOnStage={onStartPlaceOnStage}
            />
          )}

          {tab === 'shaders' && (
            <ShaderFxEditorTab
              themeId={themeId}
              shaderConfig={shaderConfig}
              onChangeThemeId={onChangeThemeId}
              onChangeShaderConfig={onChangeShaderConfig}
            />
          )}

          {tab === 'sandbox' && (
            <SandboxAudioTab
              musicStyle={musicStyle}
              musicVolume={musicVolume}
              isActiveRun={isActiveRun}
              activeOstTrack={activeOstTrack}
              isManualOst={isManualOst}
              ostPaused={ostPaused}
              onChangeMusicStyle={onChangeMusicStyle}
              onChangeMusicVolume={onChangeMusicVolume}
              onPreviewMood={onPreviewMood}
              onSelectOstTrack={onSelectOstTrack}
              onToggleOstPlayPause={onToggleOstPlayPause}
              onStepOstTrack={onStepOstTrack}
              onResumeAutoMood={onResumeAutoMood}
              onTriggerSandbox={onTriggerSandbox}
            />
          )}

          <div className="pt-3 border-t border-[var(--sb-border)] space-y-2">
            <div className="flex items-center justify-between gap-2">
              <span className="font-mono text-[11px] text-[var(--sb-accent)] uppercase tracking-wider">
                Mod Pack v2 / Asset Manifest JSON
              </span>
              <button
                type="button"
                tabIndex={-1}
                onClick={() => {
                  const json = exportModPackJson({
                    version: 2,
                    assets: assetOverrides,
                    decorations,
                    shaderConfig,
                    musicStyle,
                    themeId,
                  });
                  setManifestText(json);
                  void navigator.clipboard?.writeText(json);
                  setStatusMsg({ ok: true, text: 'Exported Mod Pack v2 JSON to box & clipboard.' });
                }}
                className="px-2.5 py-1 rounded border border-[var(--sb-border-accent)] bg-[var(--sb-secondary-soft)] hover:opacity-90 text-[var(--sb-accent)] font-mono text-[10px] cursor-pointer"
              >
                {t('studioModExport')}
              </button>
            </div>
            <textarea
              rows={3}
              value={manifestText}
              onChange={(e) => setManifestText(e.target.value)}
              placeholder="Paste Studio Mod Pack v2 JSON or legacy v1 Asset Manifest JSON..."
              className="w-full rounded border border-[var(--sb-border)] bg-[var(--sb-bg)] p-2 font-mono text-[10px] text-[var(--sb-text-secondary)] sb-scroll"
            />
            <div className="flex items-center justify-between gap-2">
              <button
                type="button"
                tabIndex={-1}
                onClick={() => {
                  const res = importModPackJson(manifestText);
                  if (res.ok) {
                    onApplyImportedPack(res.pack);
                    setStatusMsg({
                      ok: true,
                      text:
                        res.kind === 'v1_assets'
                          ? 'Imported legacy v1 Asset Manifest!'
                          : 'Imported full Studio Mod Pack v2!',
                    });
                  } else {
                    setStatusMsg({ ok: false, text: res.error });
                  }
                }}
                className="px-3 py-1 rounded bg-[var(--sb-accent)] hover:bg-[var(--sb-accent-hover)] text-[var(--sb-accent-contrast)] font-bold text-[11px] cursor-pointer"
              >
                {t('studioModImport')}
              </button>
              {statusMsg && (
                <span
                  className={`font-mono text-[11px] ${
                    statusMsg.ok ? 'text-emerald-400' : 'text-rose-400'
                  }`}
                >
                  {statusMsg.text}
                </span>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
