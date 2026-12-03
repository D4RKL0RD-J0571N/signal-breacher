import React, { useEffect, useState } from 'react';
import {
  ASSET_SLOT_DEFINITIONS,
  attackIdToAssetSlot,
  archetypeToAssetSlot,
  createEmptyAssetOverrides,
  exportAssetManifestJson,
  importAssetManifestJson,
  operatorIdToAssetSlot,
  type AssetCategory,
  type AssetPackOverrides,
  type AssetSlotId,
} from '../assets/assetPackRegistry';
import { BreachStatDomain, type NodeArchetype } from '../domain/breachDomain';
import {
  ATTACK_DEFINITIONS,
  FUSION_RECIPES,
  OPERATOR_DEFINITIONS,
} from '../domain/rogueliteContent';
import {
  ACHIEVEMENTS,
  exportCloudSaveEnvelope,
  importCloudSaveEnvelope,
} from '../persistence/cloudSaveBridge';
import {
  createDefaultKeyBindings,
  formatKeyCodeLabel,
  type GameSettings,
  type KeyBindings,
  type SaveProfile,
} from '../persistence/settingsStore';
import type { ShellMenuKind } from './TitleAndSummaryOverlays';

interface GameMenusOverlayProps {
  menu: ShellMenuKind;
  settings: GameSettings;
  keyBindings: KeyBindings;
  profileSnapshot: SaveProfile;
  assetOverrides: AssetPackOverrides;
  getSlotSrc: (slotId: AssetSlotId) => string | null;
  onClose: () => void;
  onUpdateSettings: (patch: Partial<GameSettings>) => void;
  onUpdateKeyBindings: (next: KeyBindings) => void;
  onUpdateAssetOverrides: (next: AssetPackOverrides) => void;
  onResetSave: () => void;
  onImportProfile: (profile: SaveProfile) => void;
}

const CODEX_ENEMIES: Array<{ arch: NodeArchetype; color: string; role: string }> = [
  { arch: 'square', color: '#22D3EE', role: 'Swarm Packet — rushes Core in packs; cleared efficiently by Pulse/Chain.' },
  { arch: 'hex', color: '#818CF8', role: 'Armored Bastion — 4 flat Armor; weak to Rail Dart Pierce or Corruption shred.' },
  { arch: 'gold', color: '#F59E0B', role: 'Shard Harvester — flees cursor and siphons dropped shards before warping away.' },
  { arch: 'corruptor', color: '#F43F5E', role: 'Corruptor Spire — orbits Core channeling a 3.2s drain tether; interrupted by Shock.' },
  { arch: 'elite_aegis', color: '#818CF8', role: 'Aegis Warden — Stage 3 Elite projecting -40% damage aura; opens Extraction on defeat.' },
  { arch: 'elite_vortex', color: '#C084FC', role: 'Vortex Warden — Stage 5 Elite accelerating nearby waves inward toward the Core.' },
  { arch: 'boss_nullifier', color: '#FB7185', role: 'Nullifier Sovereign — 3-phase Sector Boss with Crimson Lance, Shield, and Exposed windows.' },
];

export const GameMenusOverlay: React.FC<GameMenusOverlayProps> = ({
  menu,
  settings,
  keyBindings,
  profileSnapshot,
  assetOverrides,
  getSlotSrc,
  onClose,
  onUpdateSettings,
  onUpdateKeyBindings,
  onUpdateAssetOverrides,
  onResetSave,
  onImportProfile,
}) => {
  const [confirmWipe, setConfirmWipe] = useState(false);
  const [rebindingAction, setRebindingAction] = useState<keyof KeyBindings | null>(null);
  const [codexTab, setCodexTab] = useState<'enemies' | 'attacks' | 'fusions' | 'operators'>('enemies');
  const [exportJson, setExportJson] = useState('');
  const [importText, setImportText] = useState('');
  const [cloudMessage, setCloudMessage] = useState<{ ok: boolean; text: string } | null>(null);
  const [assetCategoryFilter, setAssetCategoryFilter] = useState<'All' | AssetCategory>('All');
  const [assetUrlDrafts, setAssetUrlDrafts] = useState<Partial<Record<AssetSlotId, string>>>({});
  const [assetManifestInput, setAssetManifestInput] = useState('');
  const [assetStudioMsg, setAssetStudioMsg] = useState<{ ok: boolean; text: string } | null>(null);

  useEffect(() => {
    if (menu === 'cloud') {
      const env = exportCloudSaveEnvelope(profileSnapshot);
      setExportJson(JSON.stringify(env, null, 2));
    }
  }, [menu, profileSnapshot]);

  useEffect(() => {
    if (!rebindingAction) return;
    const onKeyDown = (e: KeyboardEvent) => {
      e.preventDefault();
      e.stopPropagation();
      if (e.code === 'Escape') {
        setRebindingAction(null);
        return;
      }
      onUpdateKeyBindings({
        ...keyBindings,
        [rebindingAction]: e.code,
      });
      setRebindingAction(null);
    };
    window.addEventListener('keydown', onKeyDown, true);
    return () => window.removeEventListener('keydown', onKeyDown, true);
  }, [rebindingAction, keyBindings, onUpdateKeyBindings]);

  const menuTitle: Record<ShellMenuKind, string> = {
    settings: 'System Settings',
    controls: 'Controls & Live Key Rebinding',
    codex: 'Discovery Codex',
    cloud: 'Cloud Save & 8 Achievements',
    assets: 'Art Asset Replacer Studio',
    credits: 'Credits & Architecture',
  };

  return (
    <div
      className="absolute inset-0 z-40 flex items-center justify-center bg-[#07090E]/86 p-4 select-none"
      data-testid={`modal-${menu}`}
    >
      <div className="w-full max-w-2xl max-h-[90%] flex flex-col rounded-xl border border-cyan-400/30 bg-[#0B0E14] shadow-2xl overflow-hidden">
        <div className="flex items-center justify-between px-5 py-3 border-b border-slate-800 bg-[#07090E]">
          <h2 className="text-base font-bold font-mono tracking-wide text-cyan-300">
            {menuTitle[menu]}
          </h2>
          <button
            type="button"
            tabIndex={-1}
            data-testid="modal-close-btn"
            onClick={(e) => {
              e.currentTarget.blur();
              onClose();
            }}
            className="px-3 py-1 rounded border border-slate-700 bg-slate-900 hover:border-cyan-400/60 text-xs font-mono text-slate-300 cursor-pointer"
          >
            CLOSE
          </button>
        </div>

        <div className="p-5 overflow-y-auto sb-scroll text-xs text-slate-200 space-y-4">
          {menu === 'settings' && (
            <>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <label className="block space-y-1.5">
                  <div className="flex justify-between font-mono">
                    <span>Master Volume</span>
                    <span className="text-cyan-300 tabular-nums">
                      {Math.round(settings.masterVolume * 100)}%
                    </span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={100}
                    value={Math.round(settings.masterVolume * 100)}
                    onChange={(e) =>
                      onUpdateSettings({ masterVolume: Number(e.target.value) / 100 })
                    }
                    className="w-full sb-range"
                  />
                </label>

                <label className="block space-y-1.5">
                  <div className="flex justify-between font-mono">
                    <span>SFX Volume</span>
                    <span className="text-cyan-300 tabular-nums">
                      {Math.round(settings.sfxVolume * 100)}%
                    </span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={100}
                    value={Math.round(settings.sfxVolume * 100)}
                    onChange={(e) =>
                      onUpdateSettings({ sfxVolume: Number(e.target.value) / 100 })
                    }
                    className="w-full sb-range"
                  />
                </label>

                <label className="block space-y-1.5 sm:col-span-2">
                  <div className="flex justify-between font-mono">
                    <span>Screen Shake Intensity</span>
                    <span className="text-cyan-300 tabular-nums">
                      {settings.screenShakePct}%
                    </span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={100}
                    value={settings.screenShakePct}
                    onChange={(e) =>
                      onUpdateSettings({ screenShakePct: Number(e.target.value) })
                    }
                    className="w-full sb-range"
                  />
                </label>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-2">
                {(
                  [
                    ['muted', 'Mute All Audio'],
                    ['showFloatingTexts', 'Floating Combat Texts'],
                    ['highContrastGrid', 'High-Contrast Obsidian Grid'],
                    ['reducedMotion', 'Reduced Motion (Disable Hit-Stop & Shake)'],
                    ['showFpsCounter', 'Live FPS Counter'],
                    ['showShortsSafeGuide', '9:16 Shorts Safe-Zone Guide (304px)'],
                    ['autoPauseOnBlur', 'Auto-Pause on Window Blur'],
                  ] as Array<[keyof GameSettings, string]>
                ).map(([field, label]) => (
                  <label
                    key={field}
                    className="flex items-center justify-between p-2.5 rounded-lg border border-slate-800 bg-slate-900/60 cursor-pointer"
                  >
                    <span className="text-slate-200">{label}</span>
                    <input
                      type="checkbox"
                      checked={Boolean(settings[field])}
                      onChange={(e) =>
                        onUpdateSettings({ [field]: e.target.checked } as Partial<GameSettings>)
                      }
                      className="h-4 w-4 accent-cyan-400"
                    />
                  </label>
                ))}
              </div>

              <div className="pt-3 border-t border-slate-800 flex items-center justify-between">
                <span className="text-slate-400">Local Profile, Codex &amp; Research Lattice</span>
                {!confirmWipe ? (
                  <button
                    type="button"
                    tabIndex={-1}
                    onClick={(e) => {
                      e.currentTarget.blur();
                      setConfirmWipe(true);
                    }}
                    className="px-3 py-1.5 rounded border border-rose-500/40 bg-rose-500/10 hover:bg-rose-500/20 text-rose-300 font-semibold cursor-pointer"
                  >
                    Reset Save Data
                  </button>
                ) : (
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      tabIndex={-1}
                      onClick={(e) => {
                        e.currentTarget.blur();
                        onResetSave();
                        setConfirmWipe(false);
                      }}
                      className="px-3 py-1.5 rounded bg-rose-500 hover:bg-rose-400 text-slate-950 font-bold cursor-pointer"
                    >
                      Confirm Permanent Wipe
                    </button>
                    <button
                      type="button"
                      tabIndex={-1}
                      onClick={(e) => {
                        e.currentTarget.blur();
                        setConfirmWipe(false);
                      }}
                      className="px-2.5 py-1.5 rounded border border-slate-700 text-slate-300 cursor-pointer"
                    >
                      Cancel
                    </button>
                  </div>
                )}
              </div>
            </>
          )}

          {menu === 'controls' && (
            <>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="p-3 rounded-lg border border-slate-800 bg-slate-900/60">
                  <div className="text-cyan-300 font-mono font-bold mb-1">MOUSE SWEEP</div>
                  <p className="text-slate-300">
                    Aim scanner, pulses, mines, and Core-launched darts; sweep across dropped shards to vacuum.
                  </p>
                </div>
                <div className="p-3 rounded-lg border border-slate-800 bg-slate-900/60">
                  <div className="text-cyan-300 font-mono font-bold mb-1">LEFT-CLICK / 1-3</div>
                  <p className="text-slate-300">
                    Left-Click fires Overclock Pulse. Keys 1, 2, 3 pick cards during Level-Up; F opens Fusion Lab.
                  </p>
                </div>
              </div>

              <div className="space-y-2">
                {(
                  [
                    ['overclock', 'Trigger Overclock Pulse'],
                    ['pause', 'Pause / Resume Run'],
                    ['mute', 'Toggle Audio Mute'],
                    ['restart', 'Quick Restart Active Run'],
                  ] as Array<[keyof KeyBindings, string]>
                ).map(([action, label]) => {
                  const listening = rebindingAction === action;
                  return (
                    <div
                      key={action}
                      className="flex items-center justify-between p-2.5 rounded-lg border border-slate-800 bg-slate-900/60"
                    >
                      <span className="font-medium text-slate-200">{label}</span>
                      <button
                        type="button"
                        tabIndex={-1}
                        data-testid={`rebind-${action}`}
                        onClick={(e) => {
                          e.currentTarget.blur();
                          setRebindingAction(action);
                        }}
                        className={`px-3 py-1 rounded font-mono font-bold border cursor-pointer ${
                          listening
                            ? 'border-amber-400 bg-amber-500/20 text-amber-200'
                            : 'border-cyan-400/40 bg-slate-800 text-cyan-300 hover:border-cyan-300'
                        }`}
                      >
                        {listening ? 'PRESS ANY KEY...' : formatKeyCodeLabel(keyBindings[action])}
                      </button>
                    </div>
                  );
                })}
              </div>

              <div className="flex justify-end">
                <button
                  type="button"
                  tabIndex={-1}
                  onClick={(e) => {
                    e.currentTarget.blur();
                    onUpdateKeyBindings(createDefaultKeyBindings());
                  }}
                  className="px-3 py-1.5 rounded border border-slate-700 bg-slate-900 hover:border-slate-500 text-slate-300 cursor-pointer"
                >
                  Restore Default Bindings
                </button>
              </div>
            </>
          )}

          {menu === 'codex' && (
            <>
              <div className="flex flex-wrap gap-2 border-b border-slate-800 pb-2.5">
                {(
                  [
                    ['enemies', `Threats (${profileSnapshot.codex.enemies.length}/${CODEX_ENEMIES.length})`],
                    ['attacks', `Arsenal (${profileSnapshot.codex.attacks.length}/${ATTACK_DEFINITIONS.length})`],
                    ['fusions', `Evolutions (${profileSnapshot.codex.fusions.length}/${FUSION_RECIPES.length}+)`],
                    ['operators', `Operators (${profileSnapshot.codex.operators.length}/${OPERATOR_DEFINITIONS.length})`],
                  ] as const
                ).map(([tab, label]) => (
                  <button
                    key={tab}
                    type="button"
                    tabIndex={-1}
                    data-testid={`codex-tab-${tab}`}
                    onClick={(e) => {
                      e.currentTarget.blur();
                      setCodexTab(tab);
                    }}
                    className={`px-3 py-1 rounded text-xs font-mono border cursor-pointer ${
                      codexTab === tab
                        ? 'border-cyan-400 bg-cyan-400/20 text-cyan-200'
                        : 'border-slate-700 bg-slate-900 text-slate-400'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>

              {codexTab === 'enemies' && (
                <div className="grid grid-cols-1 gap-2.5">
                  {CODEX_ENEMIES.map(({ arch, color, role }) => {
                    const bp = BreachStatDomain.getNodeBlueprint(arch);
                    const seen = profileSnapshot.codex.enemies.includes(arch);
                    const src = getSlotSrc(archetypeToAssetSlot(arch));
                    return (
                      <div
                        key={arch}
                        className={`p-3 rounded-lg border flex items-start gap-3 ${
                          seen ? 'border-slate-700 bg-slate-900/70' : 'border-slate-800/70 bg-slate-950/60 opacity-75'
                        }`}
                      >
                        <div className="w-11 h-11 rounded border border-slate-800 bg-[#07090E] shrink-0 flex items-center justify-center overflow-hidden">
                          {src ? (
                            <img src={src} alt={bp.label} className="w-9 h-9 object-contain" />
                          ) : (
                            <span className="font-mono text-[9px] text-slate-500">SDF</span>
                          )}
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center justify-between mb-1 gap-2">
                            <span className="font-bold text-sm" style={{ color }}>
                              {bp.label}
                            </span>
                            <span className="font-mono text-[10px] text-slate-400 tabular-nums">
                              {seen ? 'ENCOUNTERED' : 'UNDISCOVERED'} · HP {bp.maxHp} · ARMOR {bp.armor} · CORE DMG {bp.coreDamage}
                            </span>
                          </div>
                          <p className="text-slate-300">{role}</p>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}

              {codexTab === 'attacks' && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {ATTACK_DEFINITIONS.map((atk) => {
                    const seen = profileSnapshot.codex.attacks.includes(atk.id);
                    const src = getSlotSrc(attackIdToAssetSlot(atk.id));
                    return (
                      <div
                        key={atk.id}
                        className={`p-3 rounded-lg border flex items-start gap-2.5 ${
                          seen ? 'border-slate-700 bg-slate-900/70' : 'border-slate-800 bg-slate-950/60 opacity-75'
                        }`}
                      >
                        <div className="w-10 h-10 rounded border border-slate-800 bg-[#07090E] shrink-0 flex items-center justify-center overflow-hidden">
                          {src ? (
                            <img src={src} alt={atk.name} className="w-full h-full object-cover" />
                          ) : (
                            <span className="font-mono text-[9px] text-slate-500">SDF</span>
                          )}
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center justify-between mb-1">
                            <span className="font-bold" style={{ color: atk.colorHex }}>
                              {atk.name}
                            </span>
                            <span className="font-mono text-[10px] text-slate-400">
                              {seen ? 'USED' : 'UNSEEN'}
                            </span>
                          </div>
                          <p className="text-slate-300 mb-1.5">{atk.description}</p>
                          <div className="text-[11px] text-emerald-300">+ {atk.strength}</div>
                          <div className="text-[11px] text-amber-300">- {atk.weakness}</div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}

              {codexTab === 'fusions' && (
                <div className="grid grid-cols-1 gap-2.5">
                  {FUSION_RECIPES.map((rec) => {
                    const seen = profileSnapshot.codex.fusions.includes(rec.id);
                    const src = getSlotSrc(attackIdToAssetSlot(rec.id));
                    return (
                      <div
                        key={rec.id}
                        className={`p-3 rounded-lg border flex items-start gap-3 ${
                          seen ? 'border-purple-400/45 bg-purple-500/10' : 'border-slate-800 bg-slate-900/60'
                        }`}
                      >
                        <div className="w-11 h-11 rounded border border-slate-800 bg-[#07090E] shrink-0 flex items-center justify-center overflow-hidden">
                          {src ? (
                            <img src={src} alt={rec.name} className="w-full h-full object-cover" />
                          ) : (
                            <span className="font-mono text-[9px] text-slate-500">EVO</span>
                          )}
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center justify-between mb-1">
                            <span className="font-bold text-sm" style={{ color: rec.colorHex }}>
                              {seen ? rec.name : '??? (Undiscovered Evolution)'}
                            </span>
                            <span className="font-mono text-[10px] text-slate-400">
                              {rec.inputIds.join(' + ')}
                            </span>
                          </div>
                          <p className="text-slate-300 mb-1">{rec.description}</p>
                          <div className="text-[11px] text-amber-300">Trade-off: {rec.tradeOff}</div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}

              {codexTab === 'operators' && (
                <div className="grid grid-cols-1 gap-2.5">
                  {OPERATOR_DEFINITIONS.map((op) => {
                    const seen = profileSnapshot.codex.operators.includes(op.id);
                    const src = getSlotSrc(operatorIdToAssetSlot(op.id));
                    return (
                      <div
                        key={op.id}
                        className="p-3 rounded-lg border border-slate-800 bg-slate-900/70 flex items-start gap-3"
                      >
                        <div className="w-12 h-12 rounded border border-slate-800 bg-[#07090E] shrink-0 flex items-center justify-center overflow-hidden">
                          {src ? (
                            <img src={src} alt={op.name} className="w-full h-full object-cover" />
                          ) : (
                            <span className="font-mono text-[9px] text-slate-500">OP</span>
                          )}
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center justify-between mb-1">
                            <span className="font-bold text-sm" style={{ color: op.accentHex }}>
                              {op.name} — {op.title}
                            </span>
                            <span className="font-mono text-[10px] text-slate-400">
                              {seen ? 'DEPLOYED' : 'READY'}
                            </span>
                          </div>
                          <p className="text-slate-300 mb-1">{op.identity}</p>
                          <div className="text-[11px] text-emerald-300">+ {op.advantage}</div>
                          <div className="text-[11px] text-rose-300">- {op.disadvantage}</div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </>
          )}

          {menu === 'cloud' && (
            <>
              <div>
                <div className="font-mono text-[11px] uppercase tracking-wider text-slate-400 mb-2">
                  Achievements ({profileSnapshot.unlockedAchievements.length} / {ACHIEVEMENTS.length})
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {ACHIEVEMENTS.map((ach) => {
                    const unlocked = profileSnapshot.unlockedAchievements.includes(ach.id);
                    return (
                      <div
                        key={ach.id}
                        className={`p-2.5 rounded-lg border ${
                          unlocked
                            ? 'border-amber-400/45 bg-amber-500/10'
                            : 'border-slate-800 bg-slate-900/50 opacity-70'
                        }`}
                      >
                        <div className="flex items-center justify-between mb-0.5">
                          <span className="font-semibold text-slate-100">{ach.title}</span>
                          <span
                            className={`text-[10px] font-mono px-1.5 py-0.5 rounded ${
                              unlocked
                                ? 'bg-amber-400/20 text-amber-300'
                                : 'bg-slate-800 text-slate-500'
                            }`}
                          >
                            {ach.tier.toUpperCase()}
                          </span>
                        </div>
                        <p className="text-[11px] text-slate-400">{ach.description}</p>
                      </div>
                    );
                  })}
                </div>
              </div>

              <div className="pt-3 border-t border-slate-800 space-y-2.5">
                <div className="flex items-center justify-between">
                  <span className="font-mono text-[11px] uppercase tracking-wider text-cyan-300">
                    FNV-1a Checksummed Cloud Save (Schema v2 + v1 Migration)
                  </span>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      tabIndex={-1}
                      onClick={(e) => {
                        e.currentTarget.blur();
                        void navigator.clipboard?.writeText(exportJson);
                        setCloudMessage({ ok: true, text: 'Copied checksummed JSON to clipboard.' });
                      }}
                      className="px-2.5 py-1 rounded border border-cyan-400/40 bg-cyan-500/10 hover:bg-cyan-500/20 text-cyan-200 cursor-pointer"
                    >
                      Copy JSON
                    </button>
                    <button
                      type="button"
                      tabIndex={-1}
                      onClick={(e) => {
                        e.currentTarget.blur();
                        const blob = new Blob([exportJson], { type: 'application/json' });
                        const url = URL.createObjectURL(blob);
                        const a = document.createElement('a');
                        a.href = url;
                        a.download = 'signal_breacher_cloud_save_v2.json';
                        a.click();
                        URL.revokeObjectURL(url);
                      }}
                      className="px-2.5 py-1 rounded border border-slate-700 bg-slate-800 hover:border-slate-500 text-slate-200 cursor-pointer"
                    >
                      Download .json
                    </button>
                  </div>
                </div>

                <textarea
                  readOnly
                  value={exportJson}
                  rows={4}
                  data-testid="cloud-export-textarea"
                  className="w-full rounded border border-slate-800 bg-[#07090E] p-2 font-mono text-[10px] text-slate-300 sb-scroll"
                />

                <div className="space-y-1.5">
                  <div className="font-mono text-[11px] text-slate-400">
                    Import Cloud Save JSON (v2 or legacy v1, verified via FNV-1a checksum):
                  </div>
                  <textarea
                    value={importText}
                    onChange={(e) => setImportText(e.target.value)}
                    placeholder="Paste exported JSON envelope here..."
                    rows={3}
                    data-testid="cloud-import-textarea"
                    className="w-full rounded border border-slate-700 bg-[#07090E] p-2 font-mono text-[10px] text-slate-200 sb-scroll"
                  />
                  <div className="flex items-center justify-between gap-2">
                    <button
                      type="button"
                      tabIndex={-1}
                      data-testid="cloud-import-btn"
                      onClick={(e) => {
                        e.currentTarget.blur();
                        const res = importCloudSaveEnvelope(importText);
                        if (res.ok) {
                          onImportProfile(res.profile);
                          setCloudMessage({
                            ok: true,
                            text: res.migratedFromV1
                              ? 'Legacy v1 save verified, refunded, and migrated to v2!'
                              : 'Cloud save verified and imported!',
                          });
                        } else {
                          setCloudMessage({ ok: false, text: res.error });
                        }
                      }}
                      className="px-3.5 py-1.5 rounded bg-amber-400 hover:bg-amber-300 text-slate-950 font-bold cursor-pointer"
                    >
                      Verify &amp; Import Save
                    </button>
                    {cloudMessage && (
                      <span
                        data-testid="cloud-status-msg"
                        className={`font-mono text-[11px] ${
                          cloudMessage.ok ? 'text-emerald-400' : 'text-rose-400'
                        }`}
                      >
                        {cloudMessage.text}
                      </span>
                    )}
                  </div>
                </div>
              </div>
            </>
          )}

          {menu === 'assets' && (
            <div className="space-y-4">
              {/* Global Art Pipeline Mode Switcher */}
              <div className="p-3 rounded-lg border border-cyan-500/35 bg-slate-900/80 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <div className="font-mono text-[11px] font-bold text-cyan-300 uppercase tracking-wider">
                    Global Art Pipeline
                  </div>
                  <div className="text-[11px] text-slate-400">
                    Hot-swap every arena sprite, portrait, and icon vs zero-sprite GLSL ES 3.00 SDF shaders.
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    tabIndex={-1}
                    data-testid="studio-mode-sprites"
                    onClick={(e) => {
                      e.currentTarget.blur();
                      onUpdateSettings({ artMode: 'nanobanana_sprites' });
                    }}
                    className={`px-3 py-1.5 rounded font-mono text-[11px] font-bold border cursor-pointer ${
                      settings.artMode === 'nanobanana_sprites'
                        ? 'border-amber-400 bg-amber-400/20 text-amber-200'
                        : 'border-slate-700 bg-slate-950 text-slate-400 hover:border-slate-500'
                    }`}
                  >
                    NanoBanana Sprites ({ASSET_SLOT_DEFINITIONS.length})
                  </button>
                  <button
                    type="button"
                    tabIndex={-1}
                    data-testid="studio-mode-sdf"
                    onClick={(e) => {
                      e.currentTarget.blur();
                      onUpdateSettings({ artMode: 'procedural_sdf' });
                    }}
                    className={`px-3 py-1.5 rounded font-mono text-[11px] font-bold border cursor-pointer ${
                      settings.artMode === 'procedural_sdf'
                        ? 'border-cyan-400 bg-cyan-400/20 text-cyan-200'
                        : 'border-slate-700 bg-slate-950 text-slate-400 hover:border-slate-500'
                    }`}
                  >
                    Procedural Vector SDF
                  </button>
                </div>
              </div>

              {/* Category Filters */}
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 pb-2.5">
                <div className="flex flex-wrap gap-1.5">
                  {(
                    [
                      'All',
                      'Core & Arena',
                      'Threats & Boss',
                      'Operators',
                      'Arsenal & Evolutions',
                    ] as const
                  ).map((cat) => (
                    <button
                      key={cat}
                      type="button"
                      tabIndex={-1}
                      data-testid={`asset-cat-${cat}`}
                      onClick={(e) => {
                        e.currentTarget.blur();
                        setAssetCategoryFilter(cat);
                      }}
                      className={`px-2.5 py-1 rounded text-[11px] font-mono border cursor-pointer ${
                        assetCategoryFilter === cat
                          ? 'border-cyan-400 bg-cyan-400/20 text-cyan-200'
                          : 'border-slate-700 bg-slate-900 text-slate-400 hover:border-slate-500'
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
                  onClick={(e) => {
                    e.currentTarget.blur();
                    onUpdateAssetOverrides(createEmptyAssetOverrides());
                    setAssetUrlDrafts({});
                    setAssetStudioMsg({ ok: true, text: 'Restored all 31 default NanoBanana assets.' });
                  }}
                  className="px-2.5 py-1 rounded border border-rose-500/40 bg-rose-500/10 hover:bg-rose-500/20 text-rose-200 font-mono text-[10px] cursor-pointer"
                >
                  Reset All Overrides
                </button>
              </div>

              {/* 31-Slot Grid */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {ASSET_SLOT_DEFINITIONS.filter(
                  (slot) => assetCategoryFilter === 'All' || slot.category === assetCategoryFilter
                ).map((slot) => {
                  const isDisabled = assetOverrides.disabledSlots.includes(slot.id);
                  const customUrl = assetOverrides.customUrls[slot.id];
                  const activeSrc = getSlotSrc(slot.id);
                  const draftUrl = assetUrlDrafts[slot.id] ?? '';

                  return (
                    <div
                      key={slot.id}
                      data-testid={`asset-slot-${slot.id}`}
                      className={`p-2.5 rounded-lg border flex flex-col gap-2 ${
                        isDisabled
                          ? 'border-slate-800 bg-slate-950/70 opacity-75'
                          : customUrl
                            ? 'border-amber-400/50 bg-amber-500/10'
                            : 'border-slate-800 bg-slate-900/70'
                      }`}
                    >
                      <div className="flex items-start gap-2.5">
                        <div className="w-12 h-12 rounded border border-slate-700 bg-[#07090E] shrink-0 flex items-center justify-center overflow-hidden">
                          {activeSrc && !isDisabled ? (
                            <img
                              src={activeSrc}
                              alt={slot.label}
                              className="w-11 h-11 object-contain"
                            />
                          ) : (
                            <span className="font-mono text-[9px] text-cyan-400">SDF</span>
                          )}
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center justify-between gap-1">
                            <span className="font-bold text-slate-100 truncate">{slot.label}</span>
                            <span
                              className={`font-mono text-[9px] px-1.5 py-0.5 rounded shrink-0 ${
                                isDisabled
                                  ? 'bg-slate-800 text-slate-400'
                                  : customUrl
                                    ? 'bg-amber-400/20 text-amber-200'
                                    : 'bg-cyan-500/15 text-cyan-300'
                              }`}
                            >
                              {isDisabled ? 'SDF FORCED' : customUrl ? 'CUSTOM' : 'DEFAULT'}
                            </span>
                          </div>
                          <div className="font-mono text-[10px] text-slate-500 truncate">
                            {slot.id} · {slot.category}
                          </div>
                          <div className="flex flex-wrap items-center gap-1.5 mt-1.5">
                            <label className="px-2 py-0.5 rounded border border-cyan-400/40 bg-cyan-500/10 hover:bg-cyan-500/20 text-cyan-200 font-mono text-[10px] cursor-pointer">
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
                                      const nextDisabled = assetOverrides.disabledSlots.filter(
                                        (id) => id !== slot.id
                                      );
                                      onUpdateAssetOverrides({
                                        ...assetOverrides,
                                        customUrls: {
                                          ...assetOverrides.customUrls,
                                          [slot.id]: reader.result,
                                        },
                                        disabledSlots: nextDisabled,
                                      });
                                      setAssetStudioMsg({
                                        ok: true,
                                        text: `Updated ${slot.label} from ${file.name}.`,
                                      });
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
                              onClick={(e) => {
                                e.currentTarget.blur();
                                const nextDisabled = isDisabled
                                  ? assetOverrides.disabledSlots.filter((id) => id !== slot.id)
                                  : [...assetOverrides.disabledSlots, slot.id];
                                onUpdateAssetOverrides({
                                  ...assetOverrides,
                                  disabledSlots: nextDisabled,
                                });
                              }}
                              className="px-2 py-0.5 rounded border border-slate-700 bg-slate-900 hover:border-slate-500 text-slate-300 font-mono text-[10px] cursor-pointer"
                            >
                              {isDisabled ? 'Use Sprite' : 'Force SDF'}
                            </button>
                            {(customUrl || isDisabled) && (
                              <button
                                type="button"
                                tabIndex={-1}
                                onClick={(e) => {
                                  e.currentTarget.blur();
                                  const nextUrls = { ...assetOverrides.customUrls };
                                  delete nextUrls[slot.id];
                                  onUpdateAssetOverrides({
                                    ...assetOverrides,
                                    customUrls: nextUrls,
                                    disabledSlots: assetOverrides.disabledSlots.filter(
                                      (id) => id !== slot.id
                                    ),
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
                          onChange={(e) =>
                            setAssetUrlDrafts((prev) => ({ ...prev, [slot.id]: e.target.value }))
                          }
                          placeholder="Custom URL or data:image/... override"
                          className="flex-1 min-w-0 rounded border border-slate-800 bg-[#07090E] px-2 py-1 font-mono text-[10px] text-slate-200"
                        />
                        <button
                          type="button"
                          tabIndex={-1}
                          onClick={(e) => {
                            e.currentTarget.blur();
                            const trimmed = draftUrl.trim();
                            if (!trimmed) return;
                            onUpdateAssetOverrides({
                              ...assetOverrides,
                              customUrls: { ...assetOverrides.customUrls, [slot.id]: trimmed },
                              disabledSlots: assetOverrides.disabledSlots.filter(
                                (id) => id !== slot.id
                              ),
                            });
                            setAssetUrlDrafts((prev) => ({ ...prev, [slot.id]: '' }));
                            setAssetStudioMsg({ ok: true, text: `Applied custom URL for ${slot.label}.` });
                          }}
                          className="px-2 py-1 rounded border border-slate-700 bg-slate-800 hover:border-cyan-400/60 text-slate-200 font-mono text-[10px] cursor-pointer shrink-0"
                        >
                          Apply
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Manifest Export / Import */}
              <div className="pt-3 border-t border-slate-800 space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-[11px] text-cyan-300 uppercase tracking-wider">
                    Manifest Bundle JSON
                  </span>
                  <button
                    type="button"
                    tabIndex={-1}
                    onClick={(e) => {
                      e.currentTarget.blur();
                      const json = exportAssetManifestJson(assetOverrides);
                      setAssetManifestInput(json);
                      void navigator.clipboard?.writeText(json);
                      setAssetStudioMsg({ ok: true, text: 'Exported pack manifest JSON to box & clipboard.' });
                    }}
                    className="px-2.5 py-1 rounded border border-cyan-400/40 bg-cyan-500/10 hover:bg-cyan-500/20 text-cyan-200 font-mono text-[10px] cursor-pointer"
                  >
                    Export Manifest
                  </button>
                </div>
                <textarea
                  rows={3}
                  value={assetManifestInput}
                  onChange={(e) => setAssetManifestInput(e.target.value)}
                  placeholder="Exported pack manifest JSON appears here; paste JSON and click Import Manifest..."
                  className="w-full rounded border border-slate-800 bg-[#07090E] p-2 font-mono text-[10px] text-slate-300 sb-scroll"
                />
                <div className="flex items-center justify-between gap-2">
                  <button
                    type="button"
                    tabIndex={-1}
                    onClick={(e) => {
                      e.currentTarget.blur();
                      const parsed = importAssetManifestJson(assetManifestInput);
                      if (parsed.ok) {
                        onUpdateAssetOverrides(parsed.overrides);
                        setAssetStudioMsg({ ok: true, text: 'Imported custom asset pack manifest!' });
                      } else {
                        setAssetStudioMsg({ ok: false, text: parsed.error });
                      }
                    }}
                    className="px-3 py-1 rounded bg-cyan-400 hover:bg-cyan-300 text-slate-950 font-bold text-[11px] cursor-pointer"
                  >
                    Import Manifest
                  </button>
                  {assetStudioMsg && (
                    <span
                      className={`font-mono text-[11px] ${
                        assetStudioMsg.ok ? 'text-emerald-400' : 'text-rose-400'
                      }`}
                    >
                      {assetStudioMsg.text}
                    </span>
                  )}
                </div>
              </div>
            </div>
          )}

          {menu === 'credits' && (
            <div className="space-y-3 leading-relaxed text-slate-300">
              <div className="p-3.5 rounded-lg border border-slate-800 bg-slate-900/60">
                <div className="text-cyan-300 font-mono font-bold mb-1">SIGNAL BREACHER</div>
                <p>
                  Arcade roguelite built on a pure TypeScript simulation, modular delivery/payload/modifier
                  combat, irreversible attack fusion, 240-slot zero-GC shard vacuum, procedural Web Audio
                  synth, and a 3-draw-call WebGL2 instanced SDF renderer.
                </p>
              </div>
              <div className="p-3.5 rounded-lg border border-slate-800 bg-slate-900/60 font-mono text-[11px] space-y-1 text-slate-400">
                <div>Logical Arena: 960 x 540 (16:9 Aspect Locked)</div>
                <div>Loadout Rules: 4 Active / 2 Passive Slots · Curated + Generic Hybrid Fusions</div>
                <div>Cloud Envelope: Schema v2 (with v1 Refund Migration) · AppID 2910410</div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
