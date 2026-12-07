import React, { useEffect, useState } from 'react';
import {
  attackIdToAssetSlot,
  archetypeToAssetSlot,
  operatorIdToAssetSlot,
  type AssetSlotId,
} from '../assets/assetPackRegistry';
import type { MusicStyleId } from '../audio/musicEngine';
import type { OstTrackDef, OstTrackId } from '../audio/ostRegistry';
import { BreachStatDomain, type NodeArchetype } from '../domain/breachDomain';
import {
  ATTACK_DEFINITIONS,
  FUSION_RECIPES,
  OPERATOR_DEFINITIONS,
} from '../domain/rogueliteContent';
import { LOCALE_OPTIONS, useI18n } from '../i18n/i18n';
import type { LocaleId } from '../i18n/types';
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
  type RenderQualityMode,
  type SaveProfile,
  type TouchControlsMode,
} from '../persistence/settingsStore';
import { THEME_OPTIONS, type ThemeId } from '../themes/themeRegistry';
import { OstJukeboxWidget } from './OstJukeboxWidget';
import {
  TacticalActionButton,
  TacticalModalFrame,
  TacticalSelect,
  TacticalSlider,
  TacticalToggle,
} from './TacticalControls';
import type { ShellMenuKind } from './TitleAndSummaryOverlays';

interface GameMenusOverlayProps {
  menu: ShellMenuKind;
  settings: GameSettings;
  keyBindings: KeyBindings;
  profileSnapshot: SaveProfile;
  activeOstTrack: OstTrackDef;
  isManualOst: boolean;
  ostPaused: boolean;
  getSlotSrc: (slotId: AssetSlotId) => string | null;
  onClose: () => void;
  onUpdateSettings: (patch: Partial<GameSettings>) => void;
  onUpdateKeyBindings: (next: KeyBindings) => void;
  onSelectOstTrack: (trackId: OstTrackId) => void;
  onToggleOstPlayPause: () => void;
  onStepOstTrack: (delta: -1 | 1) => void;
  onResumeAutoMood: () => void;
  onResetSave: () => void;
  onImportProfile: (profile: SaveProfile) => void;
  onReplayTutorial?: () => void;
}

const CODEX_ENEMIES: Array<{ arch: NodeArchetype; color: string; role: string }> = [
  { arch: 'square', color: '#FB7185', role: 'Void Raider — arrives in Galaga crescent formations firing plasma volleys and launching curving swoop-and-return bombing runs.' },
  { arch: 'hex', color: '#EA580C', role: 'Armored Bastion — heavy V-wedge vanguard with 4 flat Armor firing twin plasma salvos; weak to Rail Pierce or Corruption shred.' },
  { arch: 'gold', color: '#F59E0B', role: 'Shard Harvester — agile skirmisher that siphons dropped Shards and weaves around your scanner reticle.' },
  { arch: 'corruptor', color: '#F43F5E', role: 'Void Sniper — patrols outer orbital lanes (560-720px), projecting a 1.4s crimson lock-on laser before firing a high-velocity Void Lance (Shock interrupts!).' },
  { arch: 'elite_aegis', color: '#E11D48', role: 'Aegis Warden — Stage 3 Elite leading escort wings with -40% damage aura; opens Extraction on defeat.' },
  { arch: 'elite_vortex', color: '#D946EF', role: 'Vortex Warden — Stage 5 Elite sweeping figure-8 lanes with plasma volleys and inward wave pull.' },
  { arch: 'boss_nullifier', color: '#FB7185', role: 'Nullifier Sovereign — 3-phase Sector Boss with Void Bolt salvos, Galaga wings, Crimson Lance, and Shield/Exposed windows.' },
];

export const GameMenusOverlay: React.FC<GameMenusOverlayProps> = ({
  menu,
  settings,
  keyBindings,
  profileSnapshot,
  activeOstTrack,
  isManualOst,
  ostPaused,
  getSlotSrc,
  onClose,
  onUpdateSettings,
  onUpdateKeyBindings,
  onSelectOstTrack,
  onToggleOstPlayPause,
  onStepOstTrack,
  onResumeAutoMood,
  onResetSave,
  onImportProfile,
  onReplayTutorial,
}) => {
  const { locale, t } = useI18n();
  const [confirmWipe, setConfirmWipe] = useState(false);
  const [rebindingAction, setRebindingAction] = useState<keyof KeyBindings | null>(null);
  const [codexTab, setCodexTab] = useState<'enemies' | 'attacks' | 'fusions' | 'operators'>('enemies');
  const [exportJson, setExportJson] = useState('');
  const [importText, setImportText] = useState('');
  const [cloudMessage, setCloudMessage] = useState<{ ok: boolean; text: string } | null>(null);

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
    settings: t('titleSettings'),
    controls: t('titleControls'),
    codex: t('titleCodex'),
    cloud: t('titleCloudSave'),
    credits: t('titleCredits'),
  };

  const musicStyleOptions: Array<{ id: MusicStyleId; label: string }> = [
    { id: 'music_flow_ost', label: t('musicFlowOst') },
    { id: 'cyber_synthwave', label: t('musicCyberSynthwave') },
    { id: 'retro_arcade', label: t('musicRetroArcade') },
    { id: 'deep_ambient', label: t('musicDeepAmbient') },
  ];

  return (
    <div
      className="absolute inset-0 z-40 flex items-center justify-center bg-slate-950/86 backdrop-blur-[3px] p-2 sm:p-4 select-none"
      data-testid={`modal-${menu}`}
      onPointerDown={(e) => e.stopPropagation()}
    >
      <TacticalModalFrame maxWidthClass="max-w-2xl" accent={menu === 'codex' ? 'cyan' : 'amber'}>
        <div className="flex items-center justify-between px-4 sm:px-5 py-2.5 sm:py-3 border-b border-slate-700/70 bg-slate-950/85">
          <h2 className="font-display text-sm sm:text-base font-extrabold tracking-[0.14em] uppercase text-amber-400">
            {menuTitle[menu]}
          </h2>
          <TacticalActionButton
            variant="tactical"
            dataTestId="modal-close-btn"
            onClick={onClose}
            className="text-[11px] py-1 px-3"
          >
            {t('menuClose')}
          </TacticalActionButton>
        </div>

        <div className="p-3 sm:p-4 overflow-y-auto sb-scroll text-xs text-[var(--sb-text)] space-y-3">
          {menu === 'settings' && (
            <>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <div className="sm:col-span-2 space-y-2 p-2.5 sb-plate sb-chamfer-sm">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-telemetry text-[var(--sb-text)] uppercase tracking-wider text-[11px]">
                      {t('settingsTheme')}
                    </span>
                    <TacticalSelect<ThemeId>
                      dataTestId="settings-theme-select"
                      value={settings.themeId}
                      options={THEME_OPTIONS.map((opt) => ({ id: opt.id, label: opt.label }))}
                      onChange={(id) => onUpdateSettings({ themeId: id })}
                      className="min-w-[210px]"
                    />
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                    {THEME_OPTIONS.map((opt) => {
                      const active = settings.themeId === opt.id;
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          tabIndex={-1}
                          data-testid={`settings-theme-swatch-${opt.id}`}
                          onClick={(e) => {
                            e.currentTarget.blur();
                            onUpdateSettings({ themeId: opt.id });
                          }}
                          className={`p-2 sb-chamfer-sm border text-left transition cursor-pointer ${
                            active
                              ? 'border-[var(--sb-accent)] bg-[var(--sb-accent-soft)] shadow-[0_0_12px_rgba(245,158,11,0.18)]'
                              : 'border-[var(--sb-border)] bg-[var(--sb-surface-alt)] hover:border-[var(--sb-border-strong)]'
                          }`}
                        >
                          <div className="flex items-center gap-1.5 mb-1">
                            <span
                              className="w-3 h-3 border border-white/20"
                              style={{ backgroundColor: opt.swatches[0] }}
                            />
                            <span className="w-3 h-3" style={{ backgroundColor: opt.swatches[1] }} />
                            <span className="w-3 h-3" style={{ backgroundColor: opt.swatches[2] }} />
                          </div>
                          <div className="font-telemetry text-[10px] font-bold text-[var(--sb-text)] truncate">
                            {opt.label}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <TacticalSelect<LocaleId>
                  label={t('settingsLanguage')}
                  dataTestId="settings-locale-select"
                  value={locale}
                  options={LOCALE_OPTIONS.map((opt) => ({ id: opt.id, label: opt.label }))}
                  onChange={(id) => onUpdateSettings({ locale: id })}
                />

                <TacticalSelect<MusicStyleId>
                  label={t('settingsMusicStyle')}
                  dataTestId="settings-music-style"
                  value={settings.musicStyle}
                  options={musicStyleOptions}
                  onChange={(id) => onUpdateSettings({ musicStyle: id })}
                />

                <TacticalSlider
                  label={t('settingsMasterVolume')}
                  valueDisplay={`${Math.round(settings.masterVolume * 100)}%`}
                  min={0}
                  max={100}
                  value={Math.round(settings.masterVolume * 100)}
                  onChange={(val) => onUpdateSettings({ masterVolume: val / 100 })}
                />

                <TacticalSlider
                  label={t('settingsSfxVolume')}
                  valueDisplay={`${Math.round(settings.sfxVolume * 100)}%`}
                  min={0}
                  max={100}
                  value={Math.round(settings.sfxVolume * 100)}
                  onChange={(val) => onUpdateSettings({ sfxVolume: val / 100 })}
                />

                <TacticalSlider
                  label={t('settingsMusicVolume')}
                  valueDisplay={`${Math.round(settings.musicVolume * 100)}%`}
                  dataTestId="settings-music-volume"
                  min={0}
                  max={100}
                  value={Math.round(settings.musicVolume * 100)}
                  onChange={(val) => onUpdateSettings({ musicVolume: val / 100 })}
                />

                <TacticalSlider
                  label={t('settingsScreenShake')}
                  valueDisplay={`${settings.screenShakePct}%`}
                  accentHex="#38bdf8"
                  min={0}
                  max={100}
                  value={settings.screenShakePct}
                  onChange={(val) => onUpdateSettings({ screenShakePct: val })}
                />

                <TacticalSelect<TouchControlsMode>
                  label={t('settingsTouchControls')}
                  dataTestId="settings-touch-select"
                  value={settings.touchControls}
                  options={[
                    { id: 'auto', label: t('touchAuto') },
                    { id: 'always', label: t('touchAlways') },
                    { id: 'off', label: t('touchOff') },
                  ]}
                  onChange={(mode) => onUpdateSettings({ touchControls: mode })}
                />

                <TacticalSelect<RenderQualityMode>
                  label={t('settingsRenderQuality')}
                  dataTestId="settings-quality-select"
                  accent="cyan"
                  value={settings.renderQuality}
                  options={[
                    { id: 'auto', label: t('qualityAuto') },
                    { id: 'performance', label: t('qualityPerf') },
                    { id: 'crisp', label: t('qualityCrisp') },
                  ]}
                  onChange={(mode) => onUpdateSettings({ renderQuality: mode })}
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-2">
                {(
                  [
                    ['muted', t('settingsMuteAll')],
                    ['showFloatingTexts', t('settingsFloatingTexts')],
                    ['highContrastGrid', t('settingsHighContrast')],
                    ['reducedMotion', t('settingsReducedMotion')],
                    ['showFpsCounter', t('settingsFpsCounter')],
                    ['showShortsSafeGuide', t('settingsShortsGuide')],
                    ['autoPauseOnBlur', t('settingsAutoPause')],
                    ['skipStoryBeats', t('settingsSkipStory')],
                    ['showDecorations', t('settingsShowDecorations')],
                  ] as Array<[keyof GameSettings, string]>
                ).map(([field, label]) => (
                  <TacticalToggle
                    key={field}
                    label={label}
                    accent={field === 'muted' ? 'rose' : 'amber'}
                    checked={Boolean(settings[field])}
                    onChange={(checked) =>
                      onUpdateSettings({ [field]: checked } as Partial<GameSettings>)
                    }
                  />
                ))}
              </div>

              <div className="pt-3 border-t border-[var(--sb-border)] flex items-center justify-between">
                <span className="text-[var(--sb-text-muted)]">Local Profile, Codex &amp; Research Lattice</span>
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
                    {t('settingsResetSave')}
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
                      className="px-3 py-1.5 rounded bg-rose-500 hover:bg-rose-400 text-zinc-950 font-bold cursor-pointer"
                    >
                      {t('settingsConfirmWipe')}
                    </button>
                    <button
                      type="button"
                      tabIndex={-1}
                      onClick={(e) => {
                        e.currentTarget.blur();
                        setConfirmWipe(false);
                      }}
                      className="px-2.5 py-1.5 rounded border border-[var(--sb-border)] text-[var(--sb-text-secondary)] cursor-pointer"
                    >
                      {t('settingsCancel')}
                    </button>
                  </div>
                )}
              </div>
            </>
          )}

          {menu === 'controls' && (
            <>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="p-3 sb-plate sb-chamfer-sm">
                  <div className="text-amber-400 font-display text-xs font-bold tracking-wider uppercase mb-1">
                    DEEP VOID CAMERA &amp; RADAR
                  </div>
                  <p className="text-slate-300 font-ui leading-relaxed">
                    Pan across the 3200×1800 sector with <strong>WASD / Arrow keys</strong>, <strong>Right/Middle-Click Drag</strong>, screen-edge scroll, or by clicking/dragging the <strong>Sector Radar</strong>. Scroll wheel zooms (0.4x–2.0x); press <strong>C</strong> or <strong>Home</strong> to snap back to AEGIS-9.
                  </p>
                </div>
                <div className="p-3 sb-plate sb-chamfer-sm">
                  <div className="text-sky-300 font-display text-xs font-bold tracking-wider uppercase mb-1">
                    COMBAT, SKILLS &amp; TOUCH
                  </div>
                  <p className="text-slate-300 font-ui leading-relaxed">
                    Mouse aims &amp; vacuums Shards (XP); Left-Click or Space fires/holds Overclock Pulse. Keys <strong>1–3</strong> pick level cards; <strong>K</strong> opens Skill Tree; <strong>F</strong> opens Fusion Lab. On touch, drag to aim and pinch to zoom.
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
                      className="flex items-center justify-between p-2.5 rounded-lg border border-[var(--sb-border)] bg-[var(--sb-surface-alt)]/80"
                    >
                      <span className="font-medium text-[var(--sb-text)]">{label}</span>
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
                            ? 'border-[var(--sb-accent)] bg-[var(--sb-accent-soft)] text-[var(--sb-accent)]'
                            : 'border-[var(--sb-accent)]/40 bg-[var(--sb-elevated)] text-[var(--sb-accent)] hover:border-[var(--sb-accent)]'
                        }`}
                      >
                        {listening ? 'PRESS ANY KEY...' : formatKeyCodeLabel(keyBindings[action])}
                      </button>
                    </div>
                  );
                })}
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2">
                {onReplayTutorial && (
                  <button
                    type="button"
                    tabIndex={-1}
                    data-testid="controls-replay-tutorial-btn"
                    onClick={(e) => {
                      e.currentTarget.blur();
                      onReplayTutorial();
                    }}
                    className="px-3 py-1.5 rounded border border-[var(--sb-accent)]/55 bg-[var(--sb-accent-soft)] hover:brightness-110 text-[var(--sb-accent)] font-bold cursor-pointer"
                  >
                    {t('tutorialReplayBtn')}
                  </button>
                )}
                <button
                  type="button"
                  tabIndex={-1}
                  onClick={(e) => {
                    e.currentTarget.blur();
                    onUpdateKeyBindings(createDefaultKeyBindings());
                  }}
                  className="ml-auto px-3 py-1.5 rounded border border-[var(--sb-border)] bg-[var(--sb-surface-alt)] hover:border-[var(--sb-border-strong)] text-[var(--sb-text-secondary)] hover:text-[var(--sb-text)] cursor-pointer"
                >
                  Restore Default Bindings
                </button>
              </div>
            </>
          )}

          {menu === 'codex' && (
            <>
              <div className="flex flex-wrap gap-2 border-b border-[var(--sb-border)] pb-2.5">
                {(
                  [
                    ['enemies', `${t('codexThreats')} (${profileSnapshot.codex.enemies.length}/${CODEX_ENEMIES.length})`],
                    ['attacks', `${t('codexArsenal')} (${profileSnapshot.codex.attacks.length}/${ATTACK_DEFINITIONS.length})`],
                    ['fusions', `${t('codexEvolutions')} (${profileSnapshot.codex.fusions.length}/${FUSION_RECIPES.length}+)`],
                    ['operators', `${t('codexOperators')} (${profileSnapshot.codex.operators.length}/${OPERATOR_DEFINITIONS.length})`],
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
                        ? 'border-[var(--sb-accent)] bg-[var(--sb-accent-soft)] text-[var(--sb-accent)]'
                        : 'border-[var(--sb-border)] bg-[var(--sb-surface-alt)] text-[var(--sb-text-muted)]'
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
                        className={`p-3 sb-plate sb-chamfer-sm flex items-start gap-3 ${
                          seen ? '' : 'opacity-75'
                        }`}
                      >
                        <div className="w-11 h-11 border border-[var(--sb-border)] bg-[var(--sb-bg)] shrink-0 flex items-center justify-center overflow-hidden">
                          {src ? (
                            <img src={src} alt={bp.label} className="w-9 h-9 object-contain" />
                          ) : (
                            <span className="font-mono text-[9px] text-[var(--sb-text-muted)]">SDF</span>
                          )}
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center justify-between mb-1 gap-2">
                            <span className="font-bold text-sm" style={{ color }}>
                              {bp.label}
                            </span>
                            <span className="font-mono text-[10px] text-[var(--sb-text-muted)] tabular-nums">
                              {seen ? 'ENCOUNTERED' : 'UNDISCOVERED'} · HP {bp.maxHp} · ARMOR {bp.armor} · CORE DMG {bp.coreDamage}
                            </span>
                          </div>
                          <p className="text-[var(--sb-text-secondary)]">{role}</p>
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
                        className={`p-3 sb-plate sb-chamfer-sm flex items-start gap-2.5 ${
                          seen ? '' : 'opacity-75'
                        }`}
                      >
                        <div className="w-10 h-10 border border-[var(--sb-border)] bg-[var(--sb-bg)] shrink-0 flex items-center justify-center overflow-hidden p-0.5">
                          {src ? (
                            <img src={src} alt={atk.name} className="w-full h-full object-contain" />
                          ) : (
                            <span className="font-mono text-[9px] text-[var(--sb-text-muted)]">SDF</span>
                          )}
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center justify-between mb-1">
                            <span className="font-bold" style={{ color: atk.colorHex }}>
                              {atk.name}
                            </span>
                            <span className="font-mono text-[10px] text-[var(--sb-text-muted)]">
                              {seen ? 'USED' : 'UNSEEN'}
                            </span>
                          </div>
                          <p className="text-[var(--sb-text-secondary)] mb-1.5">{atk.description}</p>
                          <div className="text-[11px] text-emerald-300">+ {atk.strength}</div>
                          <div className="text-[11px] text-[var(--sb-accent)]">- {atk.weakness}</div>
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
                        className={`p-3 sb-plate sb-chamfer-sm flex items-start gap-3 ${
                          seen ? 'border-purple-400/55 bg-purple-500/10' : 'opacity-80'
                        }`}
                      >
                        <div className="w-11 h-11 border border-[var(--sb-border)] bg-[var(--sb-bg)] shrink-0 flex items-center justify-center overflow-hidden p-0.5">
                          {src ? (
                            <img src={src} alt={rec.name} className="w-full h-full object-contain" />
                          ) : (
                            <span className="font-mono text-[9px] text-[var(--sb-text-muted)]">EVO</span>
                          )}
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center justify-between mb-1">
                            <span className="font-bold text-sm" style={{ color: rec.colorHex }}>
                              {seen ? rec.name : '??? (Undiscovered Evolution)'}
                            </span>
                            <span className="font-mono text-[10px] text-[var(--sb-text-muted)]">
                              {rec.inputIds.join(' + ')}
                            </span>
                          </div>
                          <p className="text-[var(--sb-text-secondary)] mb-1">{rec.description}</p>
                          <div className="text-[11px] text-[var(--sb-accent)]">Trade-off: {rec.tradeOff}</div>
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
                        className="p-3 sb-plate sb-chamfer-sm flex items-start gap-3"
                      >
                        <div className="w-12 h-12 border border-[var(--sb-border)] bg-[var(--sb-bg)] shrink-0 flex items-center justify-center overflow-hidden">
                          {src ? (
                            <img src={src} alt={op.name} className="w-full h-full object-cover" />
                          ) : (
                            <span className="font-mono text-[9px] text-[var(--sb-text-muted)]">OP</span>
                          )}
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center justify-between mb-1">
                            <span className="font-bold text-sm" style={{ color: op.accentHex }}>
                              {op.name} — {op.title}
                            </span>
                            <span className="font-mono text-[10px] text-[var(--sb-text-muted)]">
                              {seen ? 'DEPLOYED' : 'READY'}
                            </span>
                          </div>
                          <p className="text-[var(--sb-text-secondary)] mb-1">{op.identity}</p>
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
                <div className="font-mono text-[11px] uppercase tracking-wider text-[var(--sb-text-muted)] mb-2">
                  Achievements ({profileSnapshot.unlockedAchievements.length} / {ACHIEVEMENTS.length})
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {ACHIEVEMENTS.map((ach) => {
                    const unlocked = profileSnapshot.unlockedAchievements.includes(ach.id);
                    return (
                      <div
                        key={ach.id}
                        className={`p-2.5 sb-plate sb-chamfer-sm ${
                          unlocked ? 'sb-plate-accent' : 'opacity-75'
                        }`}
                      >
                        <div className="flex items-center justify-between mb-0.5">
                          <span className="font-semibold text-[var(--sb-text)]">{ach.title}</span>
                          <span
                            className={`text-[10px] font-mono px-1.5 py-0.5 rounded ${
                              unlocked
                                ? 'bg-[var(--sb-accent)]/20 text-[var(--sb-accent)]'
                                : 'bg-[var(--sb-elevated)] text-[var(--sb-text-muted)]'
                            }`}
                          >
                            {ach.tier.toUpperCase()}
                          </span>
                        </div>
                        <p className="text-[11px] text-[var(--sb-text-muted)]">{ach.description}</p>
                      </div>
                    );
                  })}
                </div>
              </div>

              <div className="pt-3 border-t border-[var(--sb-border)] space-y-2.5">
                <div className="flex items-center justify-between">
                  <span className="font-mono text-[11px] uppercase tracking-wider text-[var(--sb-accent)]">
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
                      className="px-2.5 py-1 rounded border border-[var(--sb-accent)]/45 bg-[var(--sb-accent-soft)] hover:bg-[var(--sb-accent)]/25 text-[var(--sb-accent)] cursor-pointer"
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
                      className="px-2.5 py-1 rounded border border-[var(--sb-border)] bg-[var(--sb-surface-alt)] hover:border-[var(--sb-border-strong)] text-[var(--sb-text)] cursor-pointer"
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
                  className="w-full rounded border border-[var(--sb-border)] bg-[var(--sb-bg)] p-2 font-mono text-[10px] text-[var(--sb-text-secondary)] sb-scroll"
                />

                <div className="space-y-1.5">
                  <div className="font-mono text-[11px] text-[var(--sb-text-muted)]">
                    Import Cloud Save JSON (v2 or legacy v1, verified via FNV-1a checksum):
                  </div>
                  <textarea
                    value={importText}
                    onChange={(e) => setImportText(e.target.value)}
                    placeholder="Paste exported JSON envelope here..."
                    rows={3}
                    data-testid="cloud-import-textarea"
                    className="w-full rounded border border-[var(--sb-border)] bg-[var(--sb-bg)] p-2 font-mono text-[10px] text-[var(--sb-text)] sb-scroll"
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
                      className="px-3.5 py-1.5 rounded bg-[var(--sb-accent)] hover:bg-[var(--sb-accent-hover)] text-[var(--sb-accent-contrast)] font-bold cursor-pointer"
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

          {menu === 'credits' && (
            <div className="space-y-3 leading-relaxed text-[var(--sb-text-secondary)]">
              <div className="p-3.5 sb-plate sb-chamfer-sm">
                <div className="text-[var(--sb-accent)] font-display tracking-wider font-bold mb-1">SIGNAL BREACHER</div>
                <p>
                  Arcade roguelite built on a pure TypeScript simulation, modular delivery/payload/modifier
                  combat, irreversible attack fusion, 240-slot zero-GC shard vacuum, Music Flow OST + SFX
                  soundbank with Web Audio fallback, and a 3-draw-call WebGL2 instanced SDF + 37-sprite renderer.
                </p>
              </div>
              <OstJukeboxWidget
                activeTrack={activeOstTrack}
                isManualSelection={isManualOst}
                isPaused={ostPaused}
                onSelectTrack={onSelectOstTrack}
                onTogglePlayPause={onToggleOstPlayPause}
                onStepTrack={onStepOstTrack}
                onResumeAutoMood={onResumeAutoMood}
              />
              <div className="p-3.5 sb-plate sb-chamfer-sm font-telemetry text-[11px] space-y-1 text-[var(--sb-text-muted)]">
                <div>Soundtrack &amp; SFX: Original 10-Track Score &amp; Weapon FX created with Google Music Flow</div>
                <div>Logical Arena: 1280 x 720 (16:9 Aspect Locked) · 4 CV-Calibrated UI/GLSL Themes</div>
                <div>Loadout Rules: 4 Active / 2 Passive Slots · Curated + Generic Hybrid Fusions</div>
                <div>UI &amp; Art Chrome: 37 NanoBanana / Flow Sprites + 15 Titanium UI Chrome Plates</div>
              </div>
            </div>
          )}
        </div>
      </TacticalModalFrame>
    </div>
  );
};
