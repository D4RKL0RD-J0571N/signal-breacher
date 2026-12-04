import React, { useMemo, useState } from 'react';
import {
  attackIdToAssetSlot,
  type ArtRenderMode,
  type AssetSlotId,
} from '../assets/assetPackRegistry';
import { canFusePair, fuseAttackInstances, PAYLOAD_RULES } from '../domain/rogueliteContent';
import type { HudSnapshot } from '../engine/signalBreacherEngine';
import { useI18n } from '../i18n/i18n';

interface LevelChoiceModalProps {
  hud: HudSnapshot;
  artMode: ArtRenderMode;
  getSlotSrc: (slotId: AssetSlotId) => string | null;
  onSelectOffer: (offerId: string, replaceSlotIndex?: number) => void;
  onReroll: () => void;
  onSalvage: () => void;
  onOpenFusionLab: () => void;
  onCancelReplacement: () => void;
}

export const LevelChoiceModal: React.FC<LevelChoiceModalProps> = ({
  hud,
  artMode,
  getSlotSrc,
  onSelectOffer,
  onReroll,
  onSalvage,
  onOpenFusionLab,
  onCancelReplacement,
}) => {
  const { t } = useI18n();
  const pending = hud.pendingChoice;
  const replacing = hud.pendingReplacementOffer;

  if (replacing) {
    return (
      <div
        className="absolute inset-0 z-30 flex items-center justify-center bg-[#07090E]/88 p-3 select-none"
        data-testid="replacement-modal"
        onPointerDown={(e) => e.stopPropagation()}
      >
        <div className="w-full max-w-xl max-h-[94%] overflow-y-auto sb-scroll rounded-xl border border-amber-400/45 bg-[#0B0E14] p-4 shadow-2xl">
          <div className="text-[11px] font-mono uppercase tracking-widest text-amber-400 mb-1">
            Loadout Full ({hud.activeAttacks.length}/{hud.maxActiveSlots} Slots)
          </div>
          <h2 className="text-lg font-bold text-slate-100 mb-1">
            Replace an Attack or Fuse Slots
          </h2>
          <p className="text-xs text-slate-300 mb-4">
            Incoming: <span className="text-cyan-300 font-semibold">{replacing.title}</span> —{' '}
            {replacing.pros}
          </p>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 mb-4">
            {hud.activeAttacks.map((atk, idx) => {
              const iconSrc =
                artMode === 'nanobanana_sprites'
                  ? getSlotSrc(attackIdToAssetSlot(atk.definitionId))
                  : null;
              return (
                <button
                  key={atk.instanceId}
                  type="button"
                  tabIndex={-1}
                  data-testid={`replace-slot-${idx}`}
                  onClick={(e) => {
                    e.currentTarget.blur();
                    onSelectOffer(replacing.offerId, idx);
                  }}
                  className="text-left p-3 rounded-lg border border-slate-700 bg-slate-900/80 hover:border-rose-400/70 transition cursor-pointer flex items-center gap-2.5"
                >
                  {iconSrc && (
                    <img
                      src={iconSrc}
                      alt={atk.name}
                      className="w-10 h-10 rounded border border-slate-700 object-cover shrink-0"
                    />
                  )}
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between text-[11px] font-mono mb-0.5">
                      <span style={{ color: atk.colorHex }}>
                        SLOT #{idx + 1} · LV {atk.level}
                      </span>
                      <span className="text-rose-300">REPLACE</span>
                    </div>
                    <div className="text-sm font-bold text-slate-100 truncate">{atk.name}</div>
                    <div className="text-[11px] text-slate-400 font-mono">
                      {atk.delivery.toUpperCase()} · {atk.payload.toUpperCase()} · {atk.damage} DMG
                    </div>
                  </div>
                </button>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2">
            <button
              type="button"
              tabIndex={-1}
              onClick={(e) => {
                e.currentTarget.blur();
                onOpenFusionLab();
              }}
              className="px-3.5 py-2 rounded-lg border border-purple-400/50 bg-purple-500/15 hover:bg-purple-500/25 text-purple-200 font-semibold text-xs cursor-pointer"
            >
              Open Fusion Lab to Free a Slot
            </button>
            <button
              type="button"
              tabIndex={-1}
              onClick={(e) => {
                e.currentTarget.blur();
                onCancelReplacement();
              }}
              className="px-3.5 py-2 rounded-lg border border-slate-700 bg-slate-900 text-slate-300 text-xs cursor-pointer"
            >
              Back to Choices
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (!pending) return null;

  return (
    <div
      className="absolute inset-0 z-30 flex items-center justify-center bg-[#07090E]/86 p-2.5 select-none"
      data-testid="level-choice-modal"
      onPointerDown={(e) => e.stopPropagation()}
    >
      <div className="w-full max-w-3xl max-h-[94%] overflow-y-auto sb-scroll rounded-xl border border-cyan-400/35 bg-[#0B0E14] p-3.5 shadow-2xl">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
          <div>
            <div className="text-[11px] font-mono uppercase tracking-widest text-cyan-400">
              {pending.sourceLabel} · {t('levelSuspended')}
            </div>
            <h2 className="text-lg font-bold text-slate-100">
              {t('levelSelectTitle', { lvl: pending.levelReached })}
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              tabIndex={-1}
              data-testid="choice-fusion-btn"
              onClick={(e) => {
                e.currentTarget.blur();
                onOpenFusionLab();
              }}
              className="px-2.5 py-1.5 rounded-lg border border-purple-400/50 bg-purple-500/15 hover:bg-purple-500/25 text-purple-200 font-semibold text-xs cursor-pointer"
            >
              {t('levelFusionLab')}
            </button>
            <button
              type="button"
              tabIndex={-1}
              disabled={pending.rerollsRemaining <= 0}
              data-testid="choice-reroll-btn"
              onClick={(e) => {
                e.currentTarget.blur();
                onReroll();
              }}
              className={`px-2.5 py-1.5 rounded-lg border text-xs font-mono font-bold cursor-pointer ${
                pending.rerollsRemaining > 0
                  ? 'border-amber-400/50 bg-amber-500/15 hover:bg-amber-500/25 text-amber-300'
                  : 'border-slate-800 bg-slate-900 text-slate-500 cursor-not-allowed'
              }`}
            >
              {t('levelReroll', { n: pending.rerollsRemaining })}
            </button>
            <button
              type="button"
              tabIndex={-1}
              data-testid="choice-salvage-btn"
              onClick={(e) => {
                e.currentTarget.blur();
                onSalvage();
              }}
              className="px-2.5 py-1.5 rounded-lg border border-emerald-400/40 bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-300 text-xs font-medium cursor-pointer"
            >
              {t('levelSalvage')}
            </button>
          </div>
        </div>

        {hud.levelUpComms && (
          <div
            data-testid="levelup-comms-bar"
            className="mb-3 rounded-lg border bg-[#07090E]/90 px-3 py-2 flex items-center gap-2.5"
            style={{ borderColor: `${hud.levelUpComms.accentHex}45` }}
          >
            {artMode === 'nanobanana_sprites' && getSlotSrc(hud.levelUpComms.portraitSlot) && (
              <img
                src={getSlotSrc(hud.levelUpComms.portraitSlot) ?? undefined}
                alt={hud.levelUpComms.callsign}
                className="w-8 h-8 rounded border border-slate-700 object-cover shrink-0"
              />
            )}
            <div className="min-w-0 text-xs leading-snug">
              <span
                className="font-mono font-bold mr-2"
                style={{ color: hud.levelUpComms.accentHex }}
              >
                {hud.levelUpComms.callsign}:
              </span>
              <span className="text-slate-200">{hud.levelUpComms.text}</span>
            </div>
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
          {pending.offers.map((offer, idx) => {
            const targetDefId =
              offer.attackDefId ??
              hud.activeAttacks.find((a) => a.instanceId === offer.targetInstanceId)?.definitionId;
            const iconSrc =
              artMode === 'nanobanana_sprites' && targetDefId
                ? getSlotSrc(attackIdToAssetSlot(targetDefId))
                : null;

            return (
              <button
                key={offer.offerId}
                type="button"
                tabIndex={-1}
                data-testid={`choice-card-${idx}`}
                onClick={(e) => {
                  e.currentTarget.blur();
                  onSelectOffer(offer.offerId);
                }}
                className="text-left flex flex-col justify-between p-3 rounded-xl border border-slate-700/90 bg-slate-900/75 hover:border-cyan-400 hover:bg-slate-800/85 transition cursor-pointer"
              >
                <div>
                  <div className="flex items-center justify-between text-[10px] font-mono mb-1.5">
                    <span style={{ color: offer.accentHex }}>{offer.subtitle}</span>
                    <span className="px-1.5 py-0.5 rounded bg-slate-800 text-slate-300">
                      [{idx + 1}]
                    </span>
                  </div>
                  <div className="flex items-center gap-2 mb-1.5">
                    {iconSrc && (
                      <img
                        src={iconSrc}
                        alt={offer.title}
                        className="w-9 h-9 rounded border border-slate-700 object-cover shrink-0"
                      />
                    )}
                    <div className="text-sm font-bold text-slate-100 leading-tight">{offer.title}</div>
                  </div>
                  <div className="text-xs text-emerald-300/95 leading-snug mb-2">
                    + {offer.pros}
                  </div>
                </div>

                <div className="pt-2 border-t border-slate-800 text-[11px] text-amber-300/90 leading-snug">
                  Trade-off: {offer.tradeOff}
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
};

interface FusionLabModalProps {
  hud: HudSnapshot;
  artMode: ArtRenderMode;
  getSlotSrc: (slotId: AssetSlotId) => string | null;
  onConfirmFusion: (instanceIdA: string, instanceIdB: string) => { ok: boolean; reason?: string };
  onClose: () => void;
}

export const FusionLabModal: React.FC<FusionLabModalProps> = ({
  hud,
  artMode,
  getSlotSrc,
  onConfirmFusion,
  onClose,
}) => {
  const { t } = useI18n();
  const [slotA, setSlotA] = useState<string>(hud.activeAttacks[0]?.instanceId ?? '');
  const [slotB, setSlotB] = useState<string>(hud.activeAttacks[1]?.instanceId ?? '');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const atkA = hud.activeAttacks.find((a) => a.instanceId === slotA);
  const atkB = hud.activeAttacks.find((a) => a.instanceId === slotB);

  const preview = useMemo(() => {
    if (!atkA || !atkB) {
      return { ok: false as const, reason: 'Select two different attack slots.' };
    }
    return fuseAttackInstances(
      atkA,
      atkB,
      'preview',
      hud.minFusionLevel,
      hud.researchProfile.unlockedRecipeIds
    );
  }, [atkA, atkB, hud.minFusionLevel, hud.researchProfile.unlockedRecipeIds]);

  const check = canFusePair(
    atkA,
    atkB,
    hud.minFusionLevel,
    hud.researchProfile.unlockedRecipeIds
  );

  const previewIconSrc =
    preview.ok && artMode === 'nanobanana_sprites'
      ? getSlotSrc(attackIdToAssetSlot(preview.result.definitionId))
      : null;

  return (
    <div
      className="absolute inset-0 z-40 flex items-center justify-center bg-[#07090E]/90 p-3 select-none"
      data-testid="fusion-lab-modal"
      onPointerDown={(e) => e.stopPropagation()}
    >
      <div className="w-full max-w-2xl max-h-[94%] overflow-y-auto sb-scroll rounded-xl border border-purple-400/45 bg-[#0B0E14] p-4 shadow-2xl">
        <div className="flex items-center justify-between mb-3">
          <div>
            <div className="text-[11px] font-mono uppercase tracking-widest text-purple-300">
              {t('fusionSubtitle')} · Lv {hud.minFusionLevel}+
            </div>
            <h2 className="text-lg font-bold text-slate-100">{t('fusionTitle')}</h2>
          </div>
          <button
            type="button"
            tabIndex={-1}
            data-testid="fusion-close-btn"
            onClick={(e) => {
              e.currentTarget.blur();
              onClose();
            }}
            className="px-3 py-1 rounded border border-slate-700 bg-slate-900 text-xs font-mono text-slate-300 cursor-pointer"
          >
            {t('fusionClose')}
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 mb-3">
          {hud.activeAttacks.map((atk) => {
            const isA = slotA === atk.instanceId;
            const isB = slotB === atk.instanceId;
            const eligible = !atk.isFused && atk.level >= hud.minFusionLevel;
            const iconSrc =
              artMode === 'nanobanana_sprites'
                ? getSlotSrc(attackIdToAssetSlot(atk.definitionId))
                : null;

            return (
              <div
                key={atk.instanceId}
                className={`p-2.5 rounded-lg border flex items-start gap-2.5 ${
                  isA || isB
                    ? 'border-purple-400 bg-purple-500/15'
                    : 'border-slate-800 bg-slate-900/70'
                }`}
              >
                {iconSrc && (
                  <img
                    src={iconSrc}
                    alt={atk.name}
                    className="w-10 h-10 rounded border border-slate-700 object-cover shrink-0"
                  />
                )}
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between text-[11px] font-mono mb-0.5">
                    <span style={{ color: atk.colorHex }} className="truncate">
                      {atk.name} (Lv {atk.level})
                    </span>
                    <span className="text-slate-400">{atk.delivery.toUpperCase()}</span>
                  </div>
                  <div className="text-[11px] text-slate-400 mb-2">
                    Payload: {atk.payload === 'kinetic' ? 'Kinetic' : PAYLOAD_RULES[atk.payload].name} ·{' '}
                    {atk.damage} DMG
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      tabIndex={-1}
                      disabled={!eligible}
                      data-testid={`fusion-pick-a-${atk.instanceId}`}
                      onClick={(e) => {
                        e.currentTarget.blur();
                        setSlotA(atk.instanceId);
                        setErrorMsg(null);
                      }}
                      className={`px-2 py-1 rounded text-[11px] font-mono cursor-pointer ${
                        isA
                          ? 'bg-cyan-400 text-slate-950 font-bold'
                          : eligible
                          ? 'bg-slate-800 text-slate-200 hover:bg-slate-700'
                          : 'bg-slate-900 text-slate-600 cursor-not-allowed'
                      }`}
                    >
                      Source A
                    </button>
                    <button
                      type="button"
                      tabIndex={-1}
                      disabled={!eligible}
                      data-testid={`fusion-pick-b-${atk.instanceId}`}
                      onClick={(e) => {
                        e.currentTarget.blur();
                        setSlotB(atk.instanceId);
                        setErrorMsg(null);
                      }}
                      className={`px-2 py-1 rounded text-[11px] font-mono cursor-pointer ${
                        isB
                          ? 'bg-amber-400 text-slate-950 font-bold'
                          : eligible
                          ? 'bg-slate-800 text-slate-200 hover:bg-slate-700'
                          : 'bg-slate-900 text-slate-600 cursor-not-allowed'
                      }`}
                    >
                      Source B
                    </button>
                    {!eligible && (
                      <span className="text-[10px] font-mono text-rose-400">
                        {atk.isFused ? 'FUSED' : `LV ${hud.minFusionLevel}+`}
                      </span>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        <div className="p-3 rounded-lg border border-slate-800 bg-[#07090E] mb-3">
          {preview.ok ? (
            <div className="flex items-start gap-3">
              {previewIconSrc && (
                <img
                  src={previewIconSrc}
                  alt={preview.result.name}
                  className="w-12 h-12 rounded border border-purple-400/50 object-cover shrink-0"
                />
              )}
              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between text-[11px] font-mono mb-0.5">
                  <span className="text-purple-300">
                    {preview.recipeUsed ? 'CURATED EVOLUTION RECIPE' : 'GENERIC HYBRID SYNTHESIS'}
                  </span>
                  <span className="text-amber-300">
                    {preview.result.delivery.toUpperCase()} · {preview.result.payload.toUpperCase()}
                  </span>
                </div>
                <div className="text-base font-bold text-slate-100 mb-0.5">{preview.result.name}</div>
                <p className="text-xs text-slate-300 mb-1">{preview.result.description}</p>
                <div className="text-[11px] font-mono text-emerald-300 mb-0.5">
                  Output: {preview.result.damage} DMG · {preview.result.cooldownSec}s CD ·{' '}
                  {preview.result.radius}px Radius
                </div>
                <div className="text-[11px] text-amber-300">
                  Sacrifice &amp; Trade-off: Consumes {atkA?.name} + {atkB?.name}.{' '}
                  {preview.result.tradeOffNote}
                </div>
              </div>
            </div>
          ) : (
            <div className="text-xs font-mono text-slate-400">
              {check.reason ?? preview.reason}
            </div>
          )}
        </div>

        <div className="flex items-center justify-between gap-2">
          <div className="text-xs font-mono text-rose-400">{errorMsg ?? ''}</div>
          <button
            type="button"
            tabIndex={-1}
            disabled={!preview.ok}
            data-testid="fusion-confirm-btn"
            onClick={(e) => {
              e.currentTarget.blur();
              const res = onConfirmFusion(slotA, slotB);
              if (!res.ok) {
                setErrorMsg(res.reason ?? 'Fusion failed.');
              } else {
                onClose();
              }
            }}
            className={`px-5 py-2 rounded-lg font-bold text-xs transition cursor-pointer ${
              preview.ok
                ? 'bg-purple-400 hover:bg-purple-300 text-slate-950'
                : 'bg-slate-800 text-slate-500 cursor-not-allowed'
            }`}
          >
            {t('fusionExecute')}
          </button>
        </div>
      </div>
    </div>
  );
};
