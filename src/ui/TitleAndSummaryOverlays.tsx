import React from 'react';
import {
  operatorIdToAssetSlot,
  type ArtRenderMode,
  type AssetSlotId,
} from '../assets/assetPackRegistry';
import { OPERATOR_COMPANIONS, OPERATOR_DEFINITIONS } from '../domain/rogueliteContent';
import type { HudSnapshot } from '../engine/signalBreacherEngine';
import { useI18n } from '../i18n/i18n';
import type { RunCustomizationConfig } from '../persistence/runConfigStore';
import {
  IconCloud,
  IconCodex,
  IconInfo,
  IconKeyboard,
  IconSettings,
  IconShard,
  IconShieldCore,
  IconSkillTree,
  IconSliders,
  IconStudio,
} from './TacticalIcons';

export type ShellMenuKind = 'settings' | 'controls' | 'codex' | 'cloud' | 'credits';

interface TitleOverlayProps {
  hud: HudSnapshot;
  artMode: ArtRenderMode;
  runConfig: RunCustomizationConfig;
  getSlotSrc: (slotId: AssetSlotId) => string | null;
  onToggleArtMode: () => void;
  onSelectOperator: (operatorId: string) => void;
  onToggleOverdrive: (enabled: boolean) => void;
  onChangeRunConfig: (patch: Partial<RunCustomizationConfig>) => void;
  onOpenCustomizations: () => void;
  onStartRun: () => void;
  onOpenUpgradeTree: () => void;
  onOpenMenu: (menu: ShellMenuKind) => void;
  onOpenStudio: () => void;
}

export const TitleOverlay: React.FC<TitleOverlayProps> = ({
  hud,
  artMode,
  runConfig,
  getSlotSrc,
  onToggleArtMode,
  onSelectOperator,
  onToggleOverdrive,
  onChangeRunConfig,
  onOpenCustomizations,
  onStartRun,
  onOpenUpgradeTree,
  onOpenMenu,
  onOpenStudio,
}) => {
  const { t } = useI18n();
  const selectedOp =
    OPERATOR_DEFINITIONS.find((o) => o.id === hud.selectedOperatorId) ?? OPERATOR_DEFINITIONS[0];
  const companionDef = OPERATOR_COMPANIONS[selectedOp.companionId];
  const emblemSrc = artMode === 'nanobanana_sprites' ? getSlotSrc('title_emblem') : null;

  return (
    <div className="absolute inset-0 z-20 flex flex-col justify-between overflow-y-auto sb-scroll select-none bg-gradient-to-br from-[#060910]/92 via-[#090d16]/72 to-[#060910]/90">
      {/* Subtle tactical vignette & horizontal scan accent */}
      <div
        className="pointer-events-none absolute inset-0 opacity-30 sb-tech-grid"
        aria-hidden="true"
      />
      <div
        className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-amber-400/50 to-transparent"
        aria-hidden="true"
      />

      {/* Top Orbital Command Telemetry Rail */}
      <div className="relative z-10 w-full flex flex-wrap items-center justify-between gap-2 px-3 sm:px-6 pt-2.5 sm:pt-3.5 shrink-0">
        <div className="flex items-center gap-2">
          <div className="sb-plate sb-chamfer-sm px-2.5 py-1 flex items-center gap-2 text-[10px] font-display tracking-[0.16em] text-slate-300 uppercase">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 shadow-[0_0_8px_rgba(16,185,129,0.9)]" />
            <span className="hidden md:inline">AEGIS-9 ORBITAL COMMAND</span>
            <span className="md:hidden">AEGIS-9</span>
          </div>
          <button
            type="button"
            tabIndex={-1}
            data-testid="title-art-toggle"
            onClick={(e) => {
              e.currentTarget.blur();
              onToggleArtMode();
            }}
            className="sb-btn-tactical sb-chamfer-sm px-2.5 py-1 text-[10px] font-telemetry font-bold tracking-wider text-purple-200 border-purple-400/40 cursor-pointer"
          >
            {artMode === 'nanobanana_sprites' ? 'RENDER: SPRITES' : 'RENDER: VECTOR'}
          </button>
        </div>

        <div className="sb-plate sb-chamfer-sm px-3 py-1 flex items-center gap-2.5 sm:gap-3.5 text-[11px] font-telemetry text-slate-300 tabular-nums">
          <span className="inline-flex items-center gap-1 text-amber-300 font-bold">
            <IconShard size={12} className="text-amber-400" />
            {hud.walletShards}
          </span>
          <span className="text-slate-600">|</span>
          <span>
            RUNS <strong className="text-slate-100">{hud.runNumber}</strong>
          </span>
          <span className="hidden sm:inline text-slate-600">|</span>
          <span className="hidden sm:inline text-emerald-300">
            WINS <strong>{hud.victories}</strong>
          </span>
          <span className="hidden md:inline text-slate-600">|</span>
          <span className="hidden md:inline text-sky-300">
            RESEARCH <strong>{hud.unlockedNodes}/20</strong>
          </span>
        </div>
      </div>

      {/* Main Asymmetric 2-Column Command Bridge */}
      <div className="relative z-10 w-full max-w-6xl mx-auto px-3 sm:px-6 py-1.5 sm:py-3 grid grid-cols-1 md:grid-cols-[1.04fr_1fr] gap-3 sm:gap-5 items-center my-auto">
        {/* Left Hero Command Column */}
        <div className="flex flex-col items-start text-left gap-2.5 sm:gap-4">
          <div className="flex items-center gap-3 sm:gap-4">
            {emblemSrc ? (
              <div className="relative p-1.5 sb-plate sb-plate-accent sb-chamfer shrink-0">
                <img
                  src={emblemSrc}
                  alt="Signal Breacher Crest"
                  className="w-12 h-12 sm:w-16 sm:h-16 object-contain drop-shadow-[0_0_14px_rgba(245,158,11,0.42)]"
                />
              </div>
            ) : (
              <div className="p-2 sb-plate sb-plate-accent sb-chamfer shrink-0">
                <svg viewBox="0 0 48 48" className="w-11 h-11 sm:w-14 sm:h-14" aria-hidden="true">
                  <polygon
                    points="24,4 42,14 42,34 24,44 6,34 6,14"
                    fill="#10151e"
                    stroke="#F59E0B"
                    strokeWidth="2.4"
                  />
                  <polygon
                    points="24,13 35,24 24,35 13,24"
                    fill="#F59E0B"
                    fillOpacity="0.22"
                    stroke="#FDE68A"
                    strokeWidth="1.6"
                  />
                  <circle cx="24" cy="24" r="3.5" fill="#38BDF8" />
                </svg>
              </div>
            )}
            <div>
              <div className="font-telemetry text-[10px] tracking-[0.26em] text-sky-400/90 uppercase mb-0.5">
                DEEP VOID DEFENSE PROTOCOL
              </div>
              <h1
                className="font-display text-2xl sm:text-4xl lg:text-[42px] font-extrabold leading-none tracking-[0.12em] bg-gradient-to-r from-slate-50 via-amber-200 to-amber-500 bg-clip-text text-transparent drop-shadow-[0_2px_14px_rgba(245,158,11,0.22)]"
                aria-label="Signal Breacher Logo"
              >
                SIGNAL BREACHER
              </h1>
              <p className="hidden sm:block font-ui text-xs tracking-[0.14em] text-slate-400 uppercase mt-1">
                {t('titleTagline')}
              </p>
            </div>
          </div>

          {/* Deployment Mode Selector + Customizer */}
          <div className="flex flex-wrap items-center gap-2">
            <div className="sb-plate sb-chamfer-sm p-1 inline-flex items-center gap-1">
              <button
                type="button"
                tabIndex={-1}
                data-testid="mode-standard-btn"
                onClick={(e) => {
                  e.currentTarget.blur();
                  onChangeRunConfig({ mode: 'standard' });
                }}
                className={`sb-chamfer-sm px-3 py-1 font-display text-[11px] font-bold tracking-[0.1em] uppercase transition cursor-pointer ${
                  runConfig.mode === 'standard'
                    ? 'sb-btn-primary'
                    : 'text-slate-400 hover:text-slate-100'
                }`}
              >
                {t('modeStandard')}
              </button>
              <button
                type="button"
                tabIndex={-1}
                data-testid="mode-freeroam-btn"
                onClick={(e) => {
                  e.currentTarget.blur();
                  onChangeRunConfig({ mode: 'free_roam' });
                }}
                className={`sb-chamfer-sm px-3 py-1 font-display text-[11px] font-bold tracking-[0.1em] uppercase transition cursor-pointer ${
                  runConfig.mode === 'free_roam'
                    ? 'bg-purple-500 text-slate-950 font-extrabold shadow-[0_0_14px_rgba(168,85,247,0.45)]'
                    : 'text-slate-400 hover:text-slate-100'
                }`}
              >
                {t('modeFreeRoam')}
              </button>
            </div>

            <button
              type="button"
              tabIndex={-1}
              data-testid="title-customizer-btn"
              onClick={(e) => {
                e.currentTarget.blur();
                onChangeRunConfig({ mode: 'free_roam' });
                onOpenCustomizations();
              }}
              className="sb-btn-tactical sb-chamfer-sm px-2.5 py-1.5 inline-flex items-center gap-1.5 text-[11px] font-display font-semibold tracking-wider uppercase text-purple-200 border-purple-400/45 cursor-pointer"
            >
              <IconSliders size={13} className="text-purple-300" />
              <span>{t('customTabTitle')}</span>
              <span className="font-telemetry text-[10px] text-purple-300/80">
                {runConfig.maxActiveSlots >= 99 ? '∞' : runConfig.maxActiveSlots}A
              </span>
            </button>
          </div>

          {/* Primary Launch Action Deck */}
          <div className="flex flex-wrap items-center gap-2.5 w-full">
            <button
              type="button"
              tabIndex={-1}
              data-testid="start-breach-btn"
              onClick={(e) => {
                e.currentTarget.blur();
                onStartRun();
              }}
              className="sb-btn-primary sb-chamfer px-6 sm:px-8 py-2.5 sm:py-3 font-display text-sm sm:text-base font-extrabold tracking-[0.14em] uppercase cursor-pointer inline-flex items-center gap-2"
            >
              <IconShieldCore size={17} />
              <span>{t('titleEnterBreach', { run: hud.runNumber + 1 })}</span>
            </button>

            <button
              type="button"
              tabIndex={-1}
              data-testid="title-upgrade-tree-btn"
              onClick={(e) => {
                e.currentTarget.blur();
                onOpenUpgradeTree();
              }}
              className="sb-btn-tactical sb-plate-cyan sb-chamfer px-4 sm:px-5 py-2.5 sm:py-3 font-display text-xs sm:text-sm font-bold tracking-[0.1em] uppercase text-sky-300 hover:text-sky-100 cursor-pointer inline-flex items-center gap-2"
            >
              <IconSkillTree size={15} />
              <span>{t('titleResearchLattice', { count: hud.unlockedNodes })}</span>
            </button>
          </div>

          {/* Overdrive Difficulty Protocol Strip */}
          <div className="flex items-center gap-2 text-[11px] font-telemetry">
            {hud.researchProfile.overdriveUnlocked ? (
              <label className="sb-plate sb-chamfer-sm px-3 py-1.5 flex items-center gap-2 border-rose-500/45 text-rose-200 cursor-pointer">
                <input
                  type="checkbox"
                  checked={hud.overdriveEnabled}
                  onChange={(e) => onToggleOverdrive(e.target.checked)}
                  className="accent-rose-500"
                />
                <span className="font-display tracking-wider uppercase font-bold">
                  {hud.overdriveEnabled ? t('titleOverdriveActive') : t('titleOverdriveEnable')}
                </span>
              </label>
            ) : (
              <span className="text-slate-500 tracking-wide uppercase text-[10px]">
                [{t('titleOverdriveLocked')}]
              </span>
            )}
          </div>
        </div>

        {/* Right Tactical Operator Deployment Bay */}
        <div className="sb-plate sb-chamfer-lg sb-corner-marks p-3 sm:p-4 flex flex-col gap-2.5">
          <div className="flex items-center justify-between border-b border-slate-700/60 pb-1.5">
            <span className="font-display text-[11px] font-bold tracking-[0.18em] text-amber-400 uppercase">
              OPERATOR DEPLOYMENT BAY
            </span>
            <span className="font-telemetry text-[10px] text-slate-400">
              SLOTS {selectedOp.maxActiveSlots}A / {selectedOp.maxPassiveSlots}P · HULL{' '}
              {selectedOp.maxCoreIntegrity + hud.researchProfile.coreIntegrityBonus}
            </span>
          </div>

          {/* 2x2 Chamfered Operator Roster */}
          <div className="grid grid-cols-2 gap-2">
            {OPERATOR_DEFINITIONS.map((op) => {
              const unlocked = hud.researchProfile.unlockedOperatorIds.has(op.id);
              const selected = hud.selectedOperatorId === op.id;
              const portraitSrc =
                artMode === 'nanobanana_sprites'
                  ? getSlotSrc(operatorIdToAssetSlot(op.id))
                  : null;
              return (
                <button
                  key={op.id}
                  type="button"
                  tabIndex={-1}
                  disabled={!unlocked}
                  data-testid={`select-op-${op.id}`}
                  onClick={(e) => {
                    e.currentTarget.blur();
                    onSelectOperator(op.id);
                  }}
                  className={`sb-chamfer-sm p-2 border transition text-left flex items-center gap-2.5 ${
                    selected
                      ? 'bg-amber-500/14 border-amber-400/80 shadow-[inset_3px_0_0_#f59e0b,0_0_14px_rgba(245,158,11,0.18)] cursor-pointer'
                      : unlocked
                        ? 'bg-slate-900/75 border-slate-700/70 hover:border-slate-400/70 cursor-pointer'
                        : 'bg-slate-950/80 border-slate-800/80 opacity-45 cursor-not-allowed'
                  }`}
                >
                  {portraitSrc && (
                    <div
                      className="w-10 h-10 sm:w-11 sm:h-11 bg-slate-950 border shrink-0 overflow-hidden"
                      style={{ borderColor: selected ? op.accentHex : 'rgba(148,163,184,0.28)' }}
                    >
                      <img
                        src={portraitSrc}
                        alt={op.name}
                        className="w-full h-full object-cover"
                      />
                    </div>
                  )}
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-1 font-display text-[11px] font-bold tracking-wider uppercase">
                      <span style={{ color: op.accentHex }} className="truncate">
                        {op.name.split(' ')[0]}
                      </span>
                      <span className="font-telemetry text-[10px] text-slate-400 shrink-0">
                        {unlocked ? `${op.maxCoreIntegrity}HP` : t('titleLocked')}
                      </span>
                    </div>
                    <div className="font-ui text-[11px] font-semibold text-slate-200 leading-tight line-clamp-1 mt-0.5">
                      {op.title}
                    </div>
                  </div>
                </button>
              );
            })}
          </div>

          {/* Selected Operator Tactical Brief */}
          <div className="bg-slate-950/75 border border-slate-800/90 px-3 py-2 text-xs space-y-1">
            <div className="flex items-center justify-between gap-2">
              <span className="font-display text-xs font-bold tracking-wider uppercase" style={{ color: selectedOp.accentHex }}>
                {selectedOp.name}
              </span>
              <span className="font-telemetry text-[10px] text-sky-300 truncate">
                AUTO: {companionDef.name}
              </span>
            </div>
            <div className="text-emerald-300 font-ui text-[11px] leading-snug">
              + {selectedOp.advantage}
            </div>
            <div className="text-rose-300/95 font-ui text-[11px] leading-snug">
              − {selectedOp.disadvantage}
            </div>
          </div>
        </div>
      </div>

      {/* Unified Bottom Aerospace Command Rail */}
      <div className="relative z-10 w-full px-3 sm:px-6 pb-2.5 sm:pb-3.5 shrink-0 flex justify-center">
        <div className="sb-plate sb-chamfer px-2 py-1 flex flex-wrap items-center justify-center gap-1 sm:gap-1.5">
          <button
            type="button"
            tabIndex={-1}
            data-testid="open-studio-btn"
            onClick={(e) => {
              e.currentTarget.blur();
              onOpenStudio();
            }}
            className="px-2.5 py-1 inline-flex items-center gap-1.5 font-display text-[11px] font-bold tracking-wider uppercase text-purple-200 hover:bg-purple-500/20 transition cursor-pointer"
          >
            <IconStudio size={13} className="text-purple-300" />
            <span>{t('titleStudioEditor')}</span>
          </button>

          <span className="hidden sm:inline h-4 w-px bg-slate-700/70" />

          {(
            [
              ['codex', t('titleCodex'), IconCodex],
              ['settings', t('titleSettings'), IconSettings],
              ['controls', t('titleControls'), IconKeyboard],
              ['cloud', t('titleCloudSave'), IconCloud],
              ['credits', t('titleCredits'), IconInfo],
            ] as Array<[ShellMenuKind, string, React.FC<{ size?: number; className?: string }>]>
          ).map(([key, label, IconComp]) => (
            <button
              key={key}
              type="button"
              tabIndex={-1}
              data-testid={`menu-btn-${key}`}
              onClick={(e) => {
                e.currentTarget.blur();
                onOpenMenu(key);
              }}
              className="px-2.5 py-1 inline-flex items-center gap-1.5 font-display text-[11px] font-semibold tracking-wider uppercase text-slate-300 hover:text-amber-300 hover:bg-amber-500/10 transition cursor-pointer"
            >
              <IconComp size={13} className="opacity-80" />
              <span>{label}</span>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
};

interface PauseOverlayProps {
  unspentSkillPoints?: number;
  onOpenSkillTree?: () => void;
  onResume: () => void;
  onRestart: () => void;
  onOpenMenu: (menu: ShellMenuKind) => void;
  onOpenStudio: () => void;
  onReturnToTitle: () => void;
}

export const PauseOverlay: React.FC<PauseOverlayProps> = ({
  unspentSkillPoints = 0,
  onOpenSkillTree,
  onResume,
  onRestart,
  onOpenMenu,
  onOpenStudio,
  onReturnToTitle,
}) => {
  const { t } = useI18n();
  return (
    <div
      className="absolute inset-0 z-30 flex items-center justify-center bg-slate-950/82 backdrop-blur-[3px] p-3 select-none"
      data-testid="pause-overlay"
    >
      <div className="w-full max-w-xs max-h-[92%] overflow-y-auto sb-scroll sb-modal-frame sb-chamfer-lg sb-corner-marks p-5 sm:p-6 text-center">
        <div className="font-telemetry text-[10px] tracking-[0.24em] text-amber-400 uppercase mb-1">
          {t('pauseTag')}
        </div>
        <h2 className="font-display text-2xl font-extrabold tracking-[0.14em] uppercase text-slate-100 mb-5">
          {t('pauseTitle')}
        </h2>

        <div className="flex flex-col gap-2">
          <button
            type="button"
            tabIndex={-1}
            data-testid="pause-resume-btn"
            onClick={(e) => {
              e.currentTarget.blur();
              onResume();
            }}
            className="w-full py-2.5 sb-btn-primary sb-chamfer-sm font-display font-extrabold text-sm tracking-[0.14em] uppercase cursor-pointer"
          >
            {t('pauseResume')}
          </button>
          {onOpenSkillTree && (
            <button
              type="button"
              tabIndex={-1}
              data-testid="pause-skills-btn"
              onClick={(e) => {
                e.currentTarget.blur();
                onOpenSkillTree();
              }}
              className="w-full py-2 sb-btn-tactical sb-plate-accent sb-chamfer-sm text-amber-300 font-display font-bold text-xs tracking-[0.12em] uppercase cursor-pointer"
            >
              {t('skillsTitle')}
              {unspentSkillPoints > 0 ? ` (+${unspentSkillPoints} SP)` : ''}
            </button>
          )}
          <button
            type="button"
            tabIndex={-1}
            onClick={(e) => {
              e.currentTarget.blur();
              onRestart();
            }}
            className="w-full py-2 sb-btn-tactical sb-chamfer-sm text-slate-200 font-display text-xs font-bold tracking-[0.12em] uppercase cursor-pointer"
          >
            {t('pauseRestart')}
          </button>
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              tabIndex={-1}
              onClick={(e) => {
                e.currentTarget.blur();
                onOpenMenu('settings');
              }}
              className="py-1.5 sb-btn-tactical sb-chamfer-sm font-display text-[11px] font-semibold tracking-wider uppercase cursor-pointer"
            >
              {t('titleSettings')}
            </button>
            <button
              type="button"
              tabIndex={-1}
              onClick={(e) => {
                e.currentTarget.blur();
                onOpenMenu('controls');
              }}
              className="py-1.5 sb-btn-tactical sb-chamfer-sm font-display text-[11px] font-semibold tracking-wider uppercase cursor-pointer"
            >
              {t('titleControls')}
            </button>
          </div>
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              tabIndex={-1}
              onClick={(e) => {
                e.currentTarget.blur();
                onOpenMenu('codex');
              }}
              className="py-1.5 sb-btn-tactical sb-chamfer-sm font-display text-[11px] font-semibold tracking-wider uppercase cursor-pointer"
            >
              {t('titleCodex')}
            </button>
            <button
              type="button"
              tabIndex={-1}
              data-testid="pause-studio-btn"
              onClick={(e) => {
                e.currentTarget.blur();
                onOpenStudio();
              }}
              className="py-1.5 sb-btn-tactical sb-chamfer-sm border-purple-400/45 text-purple-200 font-display text-[11px] font-semibold tracking-wider uppercase cursor-pointer"
            >
              {t('titleStudioEditor')}
            </button>
          </div>
          <button
            type="button"
            tabIndex={-1}
            onClick={(e) => {
              e.currentTarget.blur();
              onReturnToTitle();
            }}
            className="w-full py-2 mt-1 sb-chamfer-sm border border-rose-500/50 bg-rose-500/12 hover:bg-rose-500/24 text-rose-300 font-display text-xs font-bold tracking-[0.12em] uppercase cursor-pointer"
          >
            {t('pauseAbandon')}
          </button>
        </div>
      </div>
    </div>
  );
};

interface RunSummaryOverlayProps {
  hud: HudSnapshot;
  artMode: ArtRenderMode;
  getSlotSrc: (slotId: AssetSlotId) => string | null;
  onOpenUpgradeTree: () => void;
  onLaunchNextRun: () => void;
  onReturnToTitle: () => void;
}

export const RunSummaryOverlay: React.FC<RunSummaryOverlayProps> = ({
  hud,
  artMode,
  getSlotSrc,
  onOpenUpgradeTree,
  onLaunchNextRun,
  onReturnToTitle,
}) => {
  const { t } = useI18n();
  const summary = hud.lastRunSummary;
  if (!summary) return null;

  const outcomeLabel =
    summary.outcome === 'VICTORY'
      ? t('summaryOutcomeVictory')
      : summary.outcome === 'EXTRACTION'
        ? t('summaryOutcomeExtraction')
        : t('summaryOutcomeDefeat');

  const badgeClass =
    summary.outcome === 'VICTORY'
      ? 'border-emerald-400/65 bg-emerald-500/18 text-emerald-300'
      : summary.outcome === 'EXTRACTION'
        ? 'border-amber-400/65 bg-amber-500/18 text-amber-300'
        : 'border-rose-400/65 bg-rose-500/18 text-rose-300';

  return (
    <div
      className="absolute inset-0 z-20 flex items-center justify-center bg-slate-950/84 backdrop-blur-[3px] px-3 py-2 select-none"
      data-testid="run-summary-overlay"
    >
      <div className="w-full max-w-xl max-h-[94%] overflow-y-auto sb-scroll sb-modal-frame sb-chamfer-lg sb-corner-marks p-4 sm:p-5">
        <div className="flex items-center justify-between border-b border-slate-700/60 pb-3 mb-3">
          <div>
            <div className="font-telemetry text-[10px] uppercase tracking-[0.2em] text-amber-400">
              {summary.operatorName} · SECTOR {String(summary.stageReached).padStart(2, '0')}
              {hud.gameMode === 'free_roam' ? ' ∞' : '/06'} · LVL {summary.levelReached}
            </div>
            <h2 className="font-display text-2xl font-extrabold tracking-wider uppercase text-slate-100">
              RUN #{summary.runNumber} — {outcomeLabel}
            </h2>
          </div>
          <span
            data-testid="summary-outcome-badge"
            className={`sb-chamfer-sm px-3 py-1 text-xs font-display font-bold tracking-[0.14em] uppercase border ${badgeClass}`}
          >
            {outcomeLabel}
          </span>
        </div>

        {summary.failureReason && (
          <div className="mb-3 sb-chamfer-sm border border-rose-500/50 bg-rose-950/45 px-3 py-2 text-xs text-rose-200">
            <span className="font-display font-bold uppercase tracking-wider text-rose-300">
              {t('summaryCoreCompromised')}:{' '}
            </span>
            {summary.failureReason}
          </div>
        )}

        <div
          data-testid="summary-debrief-comms"
          className="mb-3 sb-plate sb-chamfer-sm px-3 py-2 flex items-center gap-2.5"
          style={{ borderColor: `${summary.debriefComms.accentHex}55` }}
        >
          {artMode === 'nanobanana_sprites' &&
            getSlotSrc(summary.debriefComms.portraitSlot) && (
              <img
                src={getSlotSrc(summary.debriefComms.portraitSlot) ?? undefined}
                alt={summary.debriefComms.callsign}
                className="w-9 h-9 border border-slate-700 object-cover shrink-0"
              />
            )}
          <div className="min-w-0 text-xs leading-snug">
            <div
              className="font-display font-bold text-[10px] tracking-wider uppercase"
              style={{ color: summary.debriefComms.accentHex }}
            >
              {summary.debriefComms.callsign}
            </div>
            <div className="text-slate-200 font-ui">{summary.debriefComms.text}</div>
          </div>
        </div>

        <div className="grid grid-cols-4 gap-2 mb-3">
          <div className="sb-plate sb-chamfer-sm p-2.5">
            <div className="font-telemetry text-[9px] uppercase text-slate-400">
              {t('summaryCleared')}
            </div>
            <div className="font-display text-lg font-extrabold text-sky-300 tabular-nums">
              {summary.nodesCleared}
            </div>
          </div>
          <div className="sb-plate sb-chamfer-sm p-2.5">
            <div className="font-telemetry text-[9px] uppercase text-slate-400">
              {t('summaryBanked')}
            </div>
            <div className="font-display text-lg font-extrabold text-amber-300 tabular-nums">
              +{summary.shardsBanked}
            </div>
          </div>
          <div className="sb-plate sb-chamfer-sm p-2.5">
            <div className="font-telemetry text-[9px] uppercase text-slate-400">
              {t('summaryPeakCombo')}
            </div>
            <div className="font-display text-lg font-extrabold text-purple-300 tabular-nums">
              {summary.peakCombo}×
            </div>
          </div>
          <div className="sb-plate sb-chamfer-sm p-2.5">
            <div className="font-telemetry text-[9px] uppercase text-slate-400">
              {t('summaryWallet')}
            </div>
            <div className="font-display text-lg font-extrabold text-amber-400 tabular-nums">
              {hud.walletShards}
            </div>
          </div>
        </div>

        <div className="mb-3">
          <div className="font-display text-[10px] font-bold uppercase tracking-[0.16em] text-slate-400 mb-1.5">
            FINAL ARSENAL ({summary.finalAttacks.length} BAYS)
          </div>
          <div className="grid grid-cols-2 gap-1.5">
            {summary.finalAttacks.map((a, i) => (
              <div
                key={`${a.name}-${i}`}
                className="flex items-center justify-between px-2.5 py-1.5 sb-plate sb-chamfer-sm text-[11px]"
              >
                <span className="text-slate-100 font-ui font-semibold truncate">
                  {a.name} {a.isFused ? '★' : ''}
                </span>
                <span className="font-telemetry text-[10px] text-slate-400 tabular-nums">
                  MK.{a.level} · {a.damageDealt}
                </span>
              </div>
            ))}
          </div>
        </div>

        {summary.newlyDiscovered.length > 0 && (
          <div className="mb-3 px-3 py-1.5 sb-chamfer-sm border border-purple-400/45 bg-purple-500/12 text-[11px] text-purple-200">
            <span className="font-display font-bold tracking-wider uppercase">NEW CODEX: </span>
            {summary.newlyDiscovered.join(', ')}
          </div>
        )}

        <div className="flex flex-col gap-2">
          <button
            type="button"
            tabIndex={-1}
            data-testid="summary-open-tree-btn"
            onClick={(e) => {
              e.currentTarget.blur();
              onOpenUpgradeTree();
            }}
            className="w-full py-2.5 sb-btn-primary sb-chamfer-sm font-display font-extrabold text-sm tracking-[0.14em] uppercase cursor-pointer"
          >
            {t('titleResearchLattice', { count: hud.unlockedNodes })}
          </button>

          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              tabIndex={-1}
              data-testid="summary-next-run-btn"
              onClick={(e) => {
                e.currentTarget.blur();
                onLaunchNextRun();
              }}
              className="py-2 sb-btn-tactical sb-plate-cyan sb-chamfer-sm text-sky-300 font-display font-bold text-xs tracking-[0.1em] uppercase cursor-pointer"
            >
              {t('summaryNextRun')} (#{summary.runNumber + 1})
            </button>
            <button
              type="button"
              tabIndex={-1}
              onClick={(e) => {
                e.currentTarget.blur();
                onReturnToTitle();
              }}
              className="py-2 sb-btn-tactical sb-chamfer-sm font-display font-semibold text-xs tracking-[0.1em] uppercase cursor-pointer"
            >
              {t('summaryReturnTitle')}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
