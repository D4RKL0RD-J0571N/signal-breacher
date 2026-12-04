import React, { useState } from 'react';
import type { ArtRenderMode, AssetPackOverrides, AssetSlotId } from '../assets/assetPackRegistry';
import type { MusicMood, MusicStyleId } from '../audio/musicEngine';
import type { DecorationKind, DecorationProp } from '../decorations/decorationRegistry';
import { useI18n } from '../i18n/i18n';
import type { ShaderConfig } from '../shaders/shaderConfig';
import { AssetEditorTab } from './AssetEditorTab';
import { DecorationEditorTab } from './DecorationEditorTab';
import { SandboxAudioTab } from './SandboxAudioTab';
import { ShaderFxEditorTab } from './ShaderFxEditorTab';
import { exportModPackJson, importModPackJson, type StudioModPackV2 } from './modPackCodec';

export type StudioTabId = 'assets' | 'decorations' | 'shaders' | 'sandbox';

interface InGameEditorOverlayProps {
  artMode: ArtRenderMode;
  assetOverrides: AssetPackOverrides;
  decorations: DecorationProp[];
  showDecorations: boolean;
  shaderConfig: ShaderConfig;
  musicStyle: MusicStyleId;
  musicVolume: number;
  isActiveRun: boolean;
  getSlotSrc: (slotId: AssetSlotId) => string | null;
  onChangeArtMode: (mode: ArtRenderMode) => void;
  onUpdateAssetOverrides: (next: AssetPackOverrides) => void;
  onUpdateDecorations: (next: DecorationProp[]) => void;
  onToggleShowDecorations: (show: boolean) => void;
  onStartPlaceOnStage: (kind: DecorationKind) => void;
  onChangeShaderConfig: (next: ShaderConfig) => void;
  onChangeMusicStyle: (style: MusicStyleId) => void;
  onChangeMusicVolume: (vol: number) => void;
  onPreviewMood: (mood: MusicMood) => void;
  onTriggerSandbox: (kind: 'shockwave' | 'shatter' | 'wing' | 'bolts') => void;
  onApplyImportedPack: (pack: Partial<StudioModPackV2>) => void;
  onClose: () => void;
}

export const InGameEditorOverlay: React.FC<InGameEditorOverlayProps> = ({
  artMode,
  assetOverrides,
  decorations,
  showDecorations,
  shaderConfig,
  musicStyle,
  musicVolume,
  isActiveRun,
  getSlotSrc,
  onChangeArtMode,
  onUpdateAssetOverrides,
  onUpdateDecorations,
  onToggleShowDecorations,
  onStartPlaceOnStage,
  onChangeShaderConfig,
  onChangeMusicStyle,
  onChangeMusicVolume,
  onPreviewMood,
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
      className="absolute inset-0 z-40 flex items-center justify-center bg-[#07090E]/90 p-4 select-none"
      data-testid="studio-editor-overlay"
      onPointerDown={(e) => e.stopPropagation()}
    >
      <div className="w-full max-w-4xl max-h-[92%] flex flex-col rounded-xl border border-cyan-400/30 bg-[#0B0E14] shadow-2xl overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-2 px-5 py-3 border-b border-slate-800">
          <div>
            <h2 className="text-base font-bold font-mono text-cyan-300">{t('studioTitle')}</h2>
            <p className="text-[11px] text-slate-400">{t('studioSubtitle')}</p>
          </div>
          <div className="flex items-center gap-1.5">
            {tabs.map((item) => (
              <button
                key={item.id}
                type="button"
                tabIndex={-1}
                data-testid={`studio-tab-${item.id}`}
                onClick={() => setTab(item.id)}
                className={`px-2.5 py-1 rounded border font-mono text-[11px] font-semibold cursor-pointer ${
                  tab === item.id
                    ? 'border-cyan-400 bg-cyan-400/20 text-cyan-200'
                    : 'border-slate-700 bg-slate-900 text-slate-400 hover:border-slate-500'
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
              className="ml-2 px-3 py-1 rounded border border-slate-700 bg-slate-900 hover:border-cyan-400/50 text-slate-200 text-xs font-mono cursor-pointer"
            >
              {t('menuClose')}
            </button>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto sb-scroll p-5 space-y-5 text-xs text-slate-200">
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
              shaderConfig={shaderConfig}
              onChangeShaderConfig={onChangeShaderConfig}
            />
          )}

          {tab === 'sandbox' && (
            <SandboxAudioTab
              musicStyle={musicStyle}
              musicVolume={musicVolume}
              isActiveRun={isActiveRun}
              onChangeMusicStyle={onChangeMusicStyle}
              onChangeMusicVolume={onChangeMusicVolume}
              onPreviewMood={onPreviewMood}
              onTriggerSandbox={onTriggerSandbox}
            />
          )}

          <div className="pt-3 border-t border-slate-800 space-y-2">
            <div className="flex items-center justify-between gap-2">
              <span className="font-mono text-[11px] text-cyan-300 uppercase tracking-wider">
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
                  });
                  setManifestText(json);
                  void navigator.clipboard?.writeText(json);
                  setStatusMsg({ ok: true, text: 'Exported Mod Pack v2 JSON to box & clipboard.' });
                }}
                className="px-2.5 py-1 rounded border border-cyan-400/40 bg-cyan-500/10 hover:bg-cyan-500/20 text-cyan-200 font-mono text-[10px] cursor-pointer"
              >
                {t('studioModExport')}
              </button>
            </div>
            <textarea
              rows={3}
              value={manifestText}
              onChange={(e) => setManifestText(e.target.value)}
              placeholder="Paste Studio Mod Pack v2 JSON or legacy v1 Asset Manifest JSON..."
              className="w-full rounded border border-slate-800 bg-[#07090E] p-2 font-mono text-[10px] text-slate-300 sb-scroll"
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
                className="px-3 py-1 rounded bg-cyan-400 hover:bg-cyan-300 text-slate-950 font-bold text-[11px] cursor-pointer"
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
