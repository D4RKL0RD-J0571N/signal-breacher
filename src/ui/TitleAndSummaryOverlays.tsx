import React from 'react';
import {
  operatorIdToAssetSlot,
  type ArtRenderMode,
  type AssetSlotId,
} from '../assets/assetPackRegistry';
import { OPERATOR_DEFINITIONS } from '../domain/rogueliteContent';
import type { HudSnapshot } from '../engine/signalBreacherEngine';
import { useI18n } from '../i18n/i18n';

export type ShellMenuKind = 'settings' | 'controls' | 'codex' | 'cloud' | 'credits';

interface TitleOverlayProps {
  hud: HudSnapshot;
  artMode: ArtRenderMode;
  getSlotSrc: (slotId: AssetSlotId) => string | null;
  onToggleArtMode: () => void;
  onSelectOperator: (operatorId: string) => void;
  onToggleOverdrive: (enabled: boolean) => void;
  onStartRun: () => void;
  onOpenUpgradeTree: () => void;
  onOpenMenu: (menu: ShellMenuKind) => void;
  onOpenStudio: () => void;
}

export const TitleOverlay: React.FC<TitleOverlayProps> = ({
  hud,
  artMode,
  getSlotSrc,
  onToggleArtMode,
  onSelectOperator,
  onToggleOverdrive,
  onStartRun,
  onOpenUpgradeTree,
  onOpenMenu,
  onOpenStudio,
}) => {
  const { t } = useI18n();
  const selectedOp =
    OPERATOR_DEFINITIONS.find((o) => o.id === hud.selectedOperatorId) ?? OPERATOR_DEFINITIONS[0];
  const emblemSrc = artMode === 'nanobanana_sprites' ? getSlotSrc('title_emblem') : null;

  return (
    <div className="absolute inset-0 z-20 flex flex-col items-center justify-between px-4 py-2.5 overflow-y-auto sb-scroll select-none">
      {/* Top status strip */}
      <div className="w-full flex flex-wrap items-center justify-between gap-2 text-xs font-mono text-slate-400">
        <div className="flex items-center gap-2">
          <span className="px-2.5 py-1 rounded border border-slate-700/70 bg-[#0B0E14]/90 text-cyan-300 tracking-wider">
            {t('titleBadge')}
          </span>
          <button
            type="button"
            tabIndex={-1}
            data-testid="title-art-toggle"
            onClick={(e) => {
              e.currentTarget.blur();
              onToggleArtMode();
            }}
            className="px-2.5 py-1 rounded border border-purple-400/45 bg-purple-500/15 hover:bg-purple-500/25 text-purple-200 font-semibold cursor-pointer"
          >
            ART: {artMode === 'nanobanana_sprites' ? 'NANOBANANA SPRITES' : 'VECTOR SDF'}
          </button>
        </div>
        <div className="flex items-center gap-3 px-3 py-1 rounded border border-slate-700/70 bg-[#0B0E14]/90 tabular-nums">
          <span className="text-amber-400 font-semibold">{hud.walletShards} SHARDS</span>
          <span className="text-slate-600">|</span>
          <span>RUNS: {hud.runNumber}</span>
          <span className="text-slate-600">|</span>
          <span className="text-emerald-300">WINS: {hud.victories}</span>
          <span className="text-slate-600">|</span>
          <span className="text-cyan-300">{hud.unlockedNodes}/20 RESEARCH</span>
        </div>
      </div>

      {/* Centered Lockup + Operator Preparation */}
      <div className="flex flex-col items-center text-center w-full max-w-3xl px-5 py-3.5 rounded-xl border border-cyan-400/25 bg-[#0B0E14]/92 shadow-2xl">
        <div className="flex items-center justify-center gap-3 mb-2">
          {emblemSrc ? (
            <img
              src={emblemSrc}
              alt="Signal Breacher Crest"
              className="w-14 h-14 object-contain shrink-0 drop-shadow-[0_0_12px_rgba(34,211,238,0.45)]"
            />
          ) : (
            <svg viewBox="0 0 48 48" className="w-12 h-12 shrink-0" aria-hidden="true">
              <polygon
                points="24,4 42,14 42,34 24,44 6,34 6,14"
                fill="#0E1726"
                stroke="#22D3EE"
                strokeWidth="2.4"
              />
              <polygon
                points="24,13 35,24 24,35 13,24"
                fill="#22D3EE"
                fillOpacity="0.24"
                stroke="#67E8F9"
                strokeWidth="1.6"
              />
              <circle cx="24" cy="24" r="3.5" fill="#F59E0B" />
            </svg>
          )}
          <div className="text-left">
            <h1
              className="text-2xl sm:text-3xl font-extrabold font-mono tracking-[0.22em] bg-gradient-to-r from-cyan-300 via-cyan-400 to-amber-400 bg-clip-text text-transparent"
              aria-label="Signal Breacher Logo"
            >
              SIGNAL BREACHER
            </h1>
            <div className="text-[10px] font-mono tracking-[0.24em] text-slate-400">
              {t('titleTagline')}
            </div>
          </div>
        </div>

        {/* Operator Selector Strip with Portrait Previews */}
        <div className="w-full grid grid-cols-2 sm:grid-cols-4 gap-2 mb-2.5 text-left">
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
                className={`p-2 rounded-lg border transition cursor-pointer flex items-center gap-2 ${
                  selected
                    ? 'border-cyan-400 bg-cyan-500/15'
                    : unlocked
                    ? 'border-slate-700 bg-slate-900/75 hover:border-slate-500'
                    : 'border-slate-800 bg-slate-950/70 opacity-50 cursor-not-allowed'
                }`}
              >
                {portraitSrc && (
                  <img
                    src={portraitSrc}
                    alt={op.name}
                    className="w-10 h-10 rounded border border-slate-700/80 object-cover shrink-0"
                  />
                )}
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between text-[10px] font-mono mb-0.5">
                    <span style={{ color: op.accentHex }}>{op.name.split(' ')[0]}</span>
                    <span className="text-slate-400">
                      {unlocked ? `${op.maxCoreIntegrity}HP` : t('titleLocked')}
                    </span>
                  </div>
                  <div className="text-[11px] font-semibold text-slate-200 truncate">
                    {op.title}
                  </div>
                </div>
              </button>
            );
          })}
        </div>

        {/* Selected Operator Brief */}
        <div className="w-full rounded-lg border border-slate-800 bg-[#07090E]/90 px-3.5 py-2 mb-3 text-left text-xs">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-0.5">
            <span className="font-bold" style={{ color: selectedOp.accentHex }}>
              {selectedOp.name} — {selectedOp.title}
            </span>
            <span className="font-mono text-[11px] text-slate-400">
              Slots: {selectedOp.maxActiveSlots} Active / {selectedOp.maxPassiveSlots} Passive · Core:{' '}
              {selectedOp.maxCoreIntegrity + hud.researchProfile.coreIntegrityBonus}
            </span>
          </div>
          <div className="text-emerald-300 leading-snug">+ {selectedOp.advantage}</div>
          <div className="text-rose-300 leading-snug">- {selectedOp.disadvantage}</div>
        </div>

        <div className="flex flex-wrap items-center justify-center gap-2.5">
          <button
            type="button"
            tabIndex={-1}
            data-testid="start-breach-btn"
            onClick={(e) => {
              e.currentTarget.blur();
              onStartRun();
            }}
            className="px-6 py-2 rounded-lg bg-cyan-400 hover:bg-cyan-300 text-slate-950 font-bold text-sm tracking-wide transition cursor-pointer shadow-lg shadow-cyan-500/20"
          >
            {t('titleEnterBreach', { run: hud.runNumber + 1 })}
          </button>

          <button
            type="button"
            tabIndex={-1}
            data-testid="title-upgrade-tree-btn"
            onClick={(e) => {
              e.currentTarget.blur();
              onOpenUpgradeTree();
            }}
            className="px-4 py-2 rounded-lg border border-amber-400/50 bg-amber-500/15 hover:bg-amber-500/25 text-amber-300 font-semibold text-sm transition cursor-pointer"
          >
            {t('titleResearchLattice', { count: hud.unlockedNodes })}
          </button>

          {hud.researchProfile.overdriveUnlocked ? (
            <label className="flex items-center gap-2 px-3 py-1.5 rounded-lg border border-rose-500/40 bg-rose-500/10 text-xs font-mono text-rose-200 cursor-pointer">
              <input
                type="checkbox"
                checked={hud.overdriveEnabled}
                onChange={(e) => onToggleOverdrive(e.target.checked)}
                className="accent-rose-500"
              />
              {hud.overdriveEnabled ? t('titleOverdriveActive') : t('titleOverdriveEnable')}
            </label>
          ) : (
            <span className="px-2.5 py-1.5 rounded-lg border border-slate-800 bg-slate-950/70 text-[10px] font-mono text-slate-500">
              {t('titleOverdriveLocked')}
            </span>
          )}
        </div>
      </div>

      {/* Bottom shell navigation bar */}
      <div className="flex flex-wrap items-center justify-center gap-2">
        <button
          type="button"
          tabIndex={-1}
          data-testid="open-studio-btn"
          onClick={(e) => {
            e.currentTarget.blur();
            onOpenStudio();
          }}
          className="px-3.5 py-1.5 rounded-md border border-purple-400/50 bg-purple-500/15 hover:bg-purple-500/25 text-purple-200 text-xs font-medium transition cursor-pointer"
        >
          {t('titleStudioEditor')}
        </button>
        {(
          [
            ['codex', t('titleCodex')],
            ['settings', t('titleSettings')],
            ['controls', t('titleControls')],
            ['cloud', t('titleCloudSave')],
            ['credits', t('titleCredits')],
          ] as Array<[ShellMenuKind, string]>
        ).map(([key, label]) => (
          <button
            key={key}
            type="button"
            tabIndex={-1}
            data-testid={`menu-btn-${key}`}
            onClick={(e) => {
              e.currentTarget.blur();
              onOpenMenu(key);
            }}
            className="px-3.5 py-1.5 rounded-md border border-slate-700/80 bg-[#0B0E14]/90 hover:border-cyan-400/50 hover:text-cyan-200 text-slate-300 text-xs font-medium transition cursor-pointer"
          >
            {label}
          </button>
        ))}
      </div>
    </div>
  );
};

interface PauseOverlayProps {
  onResume: () => void;
  onRestart: () => void;
  onOpenMenu: (menu: ShellMenuKind) => void;
  onOpenStudio: () => void;
  onReturnToTitle: () => void;
}

export const PauseOverlay: React.FC<PauseOverlayProps> = ({
  onResume,
  onRestart,
  onOpenMenu,
  onOpenStudio,
  onReturnToTitle,
}) => {
  const { t } = useI18n();
  return (
    <div
      className="absolute inset-0 z-30 flex items-center justify-center bg-[#07090E]/82 select-none"
      data-testid="pause-overlay"
    >
      <div className="w-80 rounded-xl border border-cyan-400/30 bg-[#0B0E14] p-6 shadow-2xl text-center">
        <div className="text-xs font-mono tracking-widest text-cyan-400 mb-1">{t('pauseTag')}</div>
        <h2 className="text-xl font-bold text-slate-100 mb-5">{t('pauseTitle')}</h2>

        <div className="flex flex-col gap-2.5">
          <button
            type="button"
            tabIndex={-1}
            data-testid="pause-resume-btn"
            onClick={(e) => {
              e.currentTarget.blur();
              onResume();
            }}
            className="w-full py-2 rounded-lg bg-cyan-400 hover:bg-cyan-300 text-slate-950 font-bold text-sm transition cursor-pointer"
          >
            {t('pauseResume')}
          </button>
          <button
            type="button"
            tabIndex={-1}
            onClick={(e) => {
              e.currentTarget.blur();
              onRestart();
            }}
            className="w-full py-2 rounded-lg border border-slate-700 bg-slate-900/90 hover:border-cyan-400/50 text-slate-200 text-sm font-medium transition cursor-pointer"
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
              className="py-1.5 rounded-lg border border-slate-700 bg-slate-900/80 hover:border-cyan-400/40 text-slate-300 text-xs font-medium cursor-pointer"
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
              className="py-1.5 rounded-lg border border-slate-700 bg-slate-900/80 hover:border-cyan-400/40 text-slate-300 text-xs font-medium cursor-pointer"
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
              className="py-1.5 rounded-lg border border-slate-700 bg-slate-900/80 hover:border-cyan-400/40 text-slate-300 text-xs font-medium cursor-pointer"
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
              className="py-1.5 rounded-lg border border-purple-400/40 bg-purple-500/10 hover:bg-purple-500/20 text-purple-200 text-xs font-medium cursor-pointer"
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
            className="w-full py-2 mt-1 rounded-lg border border-rose-500/40 bg-rose-500/10 hover:bg-rose-500/20 text-rose-300 text-xs font-semibold cursor-pointer"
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
      ? 'border-emerald-400/50 bg-emerald-500/15 text-emerald-300'
      : summary.outcome === 'EXTRACTION'
      ? 'border-cyan-400/50 bg-cyan-500/15 text-cyan-300'
      : 'border-rose-400/50 bg-rose-500/15 text-rose-300';

  return (
    <div
      className="absolute inset-0 z-20 flex items-center justify-center bg-[#07090E]/86 px-3 py-2 select-none"
      data-testid="run-summary-overlay"
    >
      <div className="w-full max-w-xl max-h-[94%] overflow-y-auto sb-scroll rounded-xl border border-cyan-400/30 bg-[#0B0E14] p-4 shadow-2xl">
        <div className="flex items-center justify-between mb-3">
          <div>
            <div className="text-[11px] font-mono uppercase tracking-widest text-cyan-400">
              {summary.operatorName} · Sector 0{summary.stageReached}/06 · Lv {summary.levelReached}
            </div>
            <h2 className="text-2xl font-bold text-slate-100">
              Run #{summary.runNumber} — {outcomeLabel}
            </h2>
          </div>
          <span
            data-testid="summary-outcome-badge"
            className={`px-3 py-1 rounded-full text-xs font-mono font-bold border ${badgeClass}`}
          >
            {outcomeLabel}
          </span>
        </div>

        {summary.failureReason && (
          <div className="mb-3 rounded-lg border border-rose-500/40 bg-rose-950/35 px-3 py-2 text-xs text-rose-200">
            <span className="font-mono font-bold text-rose-300">{t('summaryCoreCompromised')}: </span>
            {summary.failureReason}
          </div>
        )}

        <div
          data-testid="summary-debrief-comms"
          className="mb-3 rounded-lg border bg-slate-900/70 px-3 py-2 flex items-center gap-2.5"
          style={{ borderColor: `${summary.debriefComms.accentHex}45` }}
        >
          {artMode === 'nanobanana_sprites' &&
            getSlotSrc(summary.debriefComms.portraitSlot) && (
              <img
                src={getSlotSrc(summary.debriefComms.portraitSlot) ?? undefined}
                alt={summary.debriefComms.callsign}
                className="w-9 h-9 rounded border border-slate-700 object-cover shrink-0"
              />
            )}
          <div className="min-w-0 text-xs leading-snug">
            <div
              className="font-mono font-bold text-[10px]"
              style={{ color: summary.debriefComms.accentHex }}
            >
              {summary.debriefComms.callsign}
            </div>
            <div className="text-slate-200">{summary.debriefComms.text}</div>
          </div>
        </div>

        <div className="grid grid-cols-4 gap-2.5 mb-3">
          <div className="rounded-lg border border-slate-800 bg-slate-900/70 p-2.5">
            <div className="text-[10px] font-mono text-slate-400">{t('summaryCleared')}</div>
            <div className="text-lg font-bold text-cyan-300 tabular-nums">
              {summary.nodesCleared}
            </div>
          </div>
          <div className="rounded-lg border border-slate-800 bg-slate-900/70 p-2.5">
            <div className="text-[10px] font-mono text-slate-400">{t('summaryBanked')}</div>
            <div className="text-lg font-bold text-amber-400 tabular-nums">
              +{summary.shardsBanked}
            </div>
          </div>
          <div className="rounded-lg border border-slate-800 bg-slate-900/70 p-2.5">
            <div className="text-[10px] font-mono text-slate-400">{t('summaryPeakCombo')}</div>
            <div className="text-lg font-bold text-purple-300 tabular-nums">
              {summary.peakCombo}x
            </div>
          </div>
          <div className="rounded-lg border border-slate-800 bg-slate-900/70 p-2.5">
            <div className="text-[10px] font-mono text-slate-400">{t('summaryWallet')}</div>
            <div className="text-lg font-bold text-amber-300 tabular-nums">
              {hud.walletShards}
            </div>
          </div>
        </div>

        <div className="mb-3">
          <div className="text-[10px] font-mono uppercase tracking-wider text-slate-400 mb-1.5">
            Final Run Build ({summary.finalAttacks.length} Slots)
          </div>
          <div className="grid grid-cols-2 gap-1.5">
            {summary.finalAttacks.map((a, i) => (
              <div
                key={`${a.name}-${i}`}
                className="flex items-center justify-between px-2.5 py-1.5 rounded border border-slate-800 bg-slate-900/60 text-[11px]"
              >
                <span className="text-slate-200 font-semibold truncate">
                  {a.name} {a.isFused ? '★' : ''}
                </span>
                <span className="font-mono text-slate-400 tabular-nums">
                  Lv{a.level} · {a.damageDealt}dmg
                </span>
              </div>
            ))}
          </div>
        </div>

        {summary.newlyDiscovered.length > 0 && (
          <div className="mb-3 px-3 py-1.5 rounded border border-purple-400/35 bg-purple-500/10 text-[11px] text-purple-200">
            <span className="font-mono font-bold">NEW CODEX ENTRIES: </span>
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
            className="w-full py-2.5 rounded-lg bg-cyan-400 hover:bg-cyan-300 text-slate-950 font-bold text-sm transition cursor-pointer"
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
              className="py-2 rounded-lg border border-amber-400/50 bg-amber-500/15 hover:bg-amber-500/25 text-amber-300 font-semibold text-xs transition cursor-pointer"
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
              className="py-2 rounded-lg border border-slate-700 bg-slate-900/80 hover:border-slate-500 text-slate-300 font-medium text-xs transition cursor-pointer"
            >
              {t('summaryReturnTitle')}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
