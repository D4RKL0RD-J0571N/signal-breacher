import React, { useMemo, useState } from 'react';
import {
  attackIdToAssetSlot,
  type ArtRenderMode,
  type AssetSlotId,
} from '../assets/assetPackRegistry';
import { sharedWeaponComposer } from '../assets/layeredWeaponComposer';
import {
  ATTACK_DEFINITIONS,
  canFusePair,
  FUSION_RECIPES,
  fuseAttackInstances,
  OPERATOR_DEFINITIONS,
  PAYLOAD_RULES,
} from '../domain/rogueliteContent';
import type { HudSnapshot } from '../engine/signalBreacherEngine';
import { useI18n } from '../i18n/i18n';
import { IconFusion } from './TacticalIcons';
import {
  TacticalActionButton,
  TacticalHoloCard,
  TacticalModalFrame,
} from './TacticalControls';

interface LevelChoiceModalProps {
  hud: HudSnapshot;
  artMode: ArtRenderMode;
  showKeyboardHints?: boolean;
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
  showKeyboardHints = true,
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
        className="absolute inset-0 z-30 flex items-center justify-center bg-slate-950/86 backdrop-blur-[3px] p-3 select-none"
        data-testid="replacement-modal"
        onPointerDown={(e) => e.stopPropagation()}
      >
        <TacticalModalFrame maxWidthClass="max-w-xl" accent="rose">
          <div className="overflow-y-auto sb-scroll p-4 sm:p-5">
          <div className="font-telemetry text-[10px] uppercase tracking-[0.2em] text-amber-400 mb-1">
            HARDPOINTS FULL ({hud.activeAttacks.length}/{hud.maxActiveSlots} BAYS)
          </div>
          <h2 className="font-display text-lg font-extrabold tracking-wider uppercase text-slate-100 mb-1">
            Replace a Hardpoint or Fuse Bays
          </h2>
          <p className="font-ui text-xs text-slate-300 mb-4">
            Incoming:{' '}
            <span className="text-sky-300 font-bold">{replacing.title}</span> — {replacing.pros}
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
                  className="text-left p-3 sb-weapon-socket sb-chamfer-sm hover:border-rose-400/80 transition cursor-pointer flex items-center gap-2.5"
                >
                  {iconSrc && (
                    <img
                      src={iconSrc}
                      alt={atk.name}
                      className="w-10 h-10 bg-slate-950 border border-slate-700 object-contain p-0.5 shrink-0"
                    />
                  )}
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between text-[10px] font-telemetry mb-0.5">
                      <span style={{ color: atk.colorHex }}>
                        BAY 0{idx + 1} · MK.{atk.level}
                      </span>
                      <span className="text-rose-400 font-bold">REPLACE</span>
                    </div>
                    <div className="font-display text-sm font-bold text-slate-100 truncate">
                      {atk.name}
                    </div>
                    <div className="text-[10px] text-slate-400 font-telemetry uppercase">
                      {atk.delivery} · {atk.payload} · {atk.damage} DMG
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
              className="sb-btn-tactical sb-chamfer-sm px-3.5 py-2 border-purple-400/55 text-purple-200 font-display font-bold text-xs tracking-wider uppercase cursor-pointer"
            >
              Open Fusion Lab to Free a Bay
            </button>
            <button
              type="button"
              tabIndex={-1}
              onClick={(e) => {
                e.currentTarget.blur();
                onCancelReplacement();
              }}
              className="sb-btn-tactical sb-chamfer-sm px-3.5 py-2 font-display text-xs font-semibold tracking-wider uppercase cursor-pointer"
            >
              Back to Choices
            </button>
          </div>
          </div>
        </TacticalModalFrame>
      </div>
    );
  }

  if (!pending) return null;

  return (
    <div
      className="absolute inset-0 z-30 flex items-center justify-center bg-slate-950/86 backdrop-blur-[3px] p-2.5 sm:p-4 select-none"
      data-testid="level-choice-modal"
      onPointerDown={(e) => e.stopPropagation()}
    >
      <TacticalModalFrame maxWidthClass="max-w-3xl" accent="amber">
        <div className="overflow-y-auto sb-scroll p-4 sm:p-5">
        {/* Aerospace Header Strip */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-700/70 pb-3 mb-3">
          <div>
            <div className="font-telemetry text-[10px] uppercase tracking-[0.2em] text-amber-400">
              {pending.sourceLabel} · {t('levelSuspended')}
            </div>
            <h2 className="font-display text-lg sm:text-xl font-extrabold tracking-wider uppercase text-slate-100">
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
              className="sb-btn-tactical sb-chamfer-sm px-2.5 py-1.5 border-purple-400/55 text-purple-200 font-display font-bold text-[11px] tracking-wider uppercase inline-flex items-center gap-1 cursor-pointer"
            >
              <IconFusion size={13} />
              <span>{t('levelFusionLab')}</span>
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
              className={`sb-chamfer-sm px-2.5 py-1.5 border text-[11px] font-display font-bold tracking-wider uppercase ${
                pending.rerollsRemaining > 0
                  ? 'border-amber-400/60 bg-amber-500/16 hover:bg-amber-500/28 text-amber-300 cursor-pointer'
                  : 'border-slate-800 bg-slate-900/70 text-slate-600 cursor-not-allowed'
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
              className="sb-chamfer-sm px-2.5 py-1.5 border border-emerald-400/50 bg-emerald-500/12 hover:bg-emerald-500/24 text-emerald-300 text-[11px] font-display font-bold tracking-wider uppercase cursor-pointer"
            >
              {t('levelSalvage')}
            </button>
          </div>
        </div>

        {/* Tactical Comms Strip */}
        {hud.levelUpComms && (
          <div
            data-testid="levelup-comms-bar"
            className="mb-3.5 sb-plate sb-chamfer-sm px-3 py-2 flex items-center gap-2.5"
            style={{
              borderColor: `${hud.levelUpComms.accentHex}55`,
              boxShadow: `inset 3px 0 0 ${hud.levelUpComms.accentHex}`,
            }}
          >
            {artMode === 'nanobanana_sprites' && getSlotSrc(hud.levelUpComms.portraitSlot) && (
              <img
                src={getSlotSrc(hud.levelUpComms.portraitSlot) ?? undefined}
                alt={hud.levelUpComms.callsign}
                className="w-8 h-8 border border-slate-700 object-cover shrink-0"
              />
            )}
            <div className="min-w-0 text-xs font-ui leading-snug">
              <span
                className="font-display font-bold tracking-wider uppercase mr-2 text-[11px]"
                style={{ color: hud.levelUpComms.accentHex }}
              >
                {hud.levelUpComms.callsign}:
              </span>
              <span className="text-slate-200">{hud.levelUpComms.text}</span>
            </div>
          </div>
        )}

        {/* 3 Chamfered Aerospace Holocards */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          {pending.offers.map((offer, idx) => {
            const targetAtk = offer.targetInstanceId
              ? hud.activeAttacks.find((a) => a.instanceId === offer.targetInstanceId)
              : undefined;
            const targetDefId = offer.attackDefId ?? targetAtk?.definitionId;
            const hasDedicatedSprite =
              artMode === 'nanobanana_sprites' &&
              Boolean(targetDefId && ATTACK_DEFINITIONS.some((d) => d.id === targetDefId));
            const iconSrc = offer.proceduralRoll
              ? sharedWeaponComposer.getRecipeIconUrl(
                  offer.proceduralRoll.visualRecipe,
                  offer.proceduralRoll.payloads.map((p) => PAYLOAD_RULES[p].colorHex)
                )
              : hasDedicatedSprite && targetDefId
                ? getSlotSrc(attackIdToAssetSlot(targetDefId))
                : targetAtk
                  ? sharedWeaponComposer.getAttackIconUrl(targetAtk)
                  : null;
            const stackBadges = offer.proceduralRoll
              ? offer.proceduralRoll.payloads.map((p) => ({
                  label: PAYLOAD_RULES[p].name,
                  color: PAYLOAD_RULES[p].colorHex,
                }))
              : (targetAtk?.payloads ?? []).map((p) => ({
                  label: PAYLOAD_RULES[p].name,
                  color: PAYLOAD_RULES[p].colorHex,
                }));

            return (
              <TacticalHoloCard
                key={offer.offerId}
                dataTestId={`choice-card-${idx}`}
                accentHex={offer.accentHex}
                onClick={() => onSelectOffer(offer.offerId)}
                className="min-h-[168px]"
              >
                <div>
                  <div className="flex items-center justify-between text-[10px] font-telemetry uppercase tracking-wider mb-2">
                    <span style={{ color: offer.accentHex }} className="font-bold">
                      {offer.subtitle}
                    </span>
                    {showKeyboardHints && (
                      <span className="px-1.5 py-0.5 bg-slate-950/90 border border-slate-700/80 text-slate-300 font-bold group-hover:border-amber-400/70 group-hover:text-amber-300">
                        [{idx + 1}]
                      </span>
                    )}
                  </div>
                  <div className="flex items-center gap-2.5 mb-2.5">
                    {iconSrc && (
                      <div className="w-11 h-11 bg-slate-950/90 border border-slate-700/80 p-1 flex items-center justify-center shrink-0">
                        <img
                          src={iconSrc}
                          alt={offer.title}
                          className="w-full h-full object-contain"
                        />
                      </div>
                    )}
                    <div className="min-w-0">
                      <div className="font-display text-sm font-extrabold tracking-wide uppercase text-slate-100 leading-tight">
                        {offer.title}
                      </div>
                      {stackBadges.length > 0 && (
                        <div className="flex flex-wrap gap-1 mt-1">
                          {stackBadges.slice(0, 3).map((b, bi) => (
                            <span
                              key={`${b.label}-${bi}`}
                              className="px-1.5 py-0.2 text-[9px] font-telemetry uppercase border bg-slate-950/90"
                              style={{ color: b.color, borderColor: `${b.color}60` }}
                            >
                              {b.label}
                            </span>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                  <div className="font-ui text-xs text-emerald-300 leading-snug mb-2.5">
                    + {offer.pros}
                  </div>
                </div>

                <div className="pt-2 border-t border-slate-700/60 font-ui text-[11px] text-amber-300/90 leading-snug">
                  <span className="font-telemetry text-[9px] uppercase tracking-wider text-slate-400 block mb-0.5">
                    TRADE-OFF
                  </span>
                  {offer.tradeOff}
                </div>
              </TacticalHoloCard>
            );
          })}
        </div>
        </div>
      </TacticalModalFrame>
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
  const opFusedMult =
    OPERATOR_DEFINITIONS.find((o) => o.id === hud.selectedOperatorId)?.fusedDamageMult ?? 1.0;

  const preview = useMemo(() => {
    if (!atkA || !atkB) {
      return { ok: false as const, reason: 'Select two different weapon bays.' };
    }
    return fuseAttackInstances(
      atkA,
      atkB,
      'preview',
      hud.minFusionLevel,
      hud.researchProfile.unlockedRecipeIds,
      hud.maxEffectsPerWeapon,
      opFusedMult,
      hud.allowFusedReFusion
    );
  }, [
    atkA,
    atkB,
    hud.minFusionLevel,
    hud.researchProfile.unlockedRecipeIds,
    hud.maxEffectsPerWeapon,
    opFusedMult,
    hud.allowFusedReFusion,
  ]);

  const check = canFusePair(
    atkA,
    atkB,
    hud.minFusionLevel,
    hud.researchProfile.unlockedRecipeIds,
    hud.allowFusedReFusion
  );

  const previewIconSrc = preview.ok
    ? artMode === 'nanobanana_sprites' && preview.recipeUsed
      ? getSlotSrc(attackIdToAssetSlot(preview.result.definitionId))
      : sharedWeaponComposer.getAttackIconUrl(preview.result)
    : null;

  return (
    <div
      className="absolute inset-0 z-40 flex items-center justify-center bg-slate-950/88 backdrop-blur-[3px] p-3 select-none"
      data-testid="fusion-lab-modal"
      onPointerDown={(e) => e.stopPropagation()}
    >
      <TacticalModalFrame maxWidthClass="max-w-2xl" accent="purple">
        <div className="overflow-y-auto sb-scroll p-4 sm:p-5">
        <div className="flex items-center justify-between border-b border-slate-700/70 pb-3 mb-3">
          <div>
            <div className="font-telemetry text-[10px] uppercase tracking-[0.2em] text-purple-300">
              {t('fusionSubtitle')} · MK.{hud.minFusionLevel}+
            </div>
            <h2 className="font-display text-lg font-extrabold tracking-wider uppercase text-slate-100">
              {t('fusionTitle')}
            </h2>
          </div>
          <TacticalActionButton
            variant="tactical"
            dataTestId="fusion-close-btn"
            onClick={onClose}
            className="text-xs py-1 px-3"
          >
            {t('fusionClose')}
          </TacticalActionButton>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 mb-3">
          {hud.activeAttacks.map((atk) => {
            const isA = slotA === atk.instanceId;
            const isB = slotB === atk.instanceId;
            const eligible =
              (hud.allowFusedReFusion || !atk.isFused) && atk.level >= hud.minFusionLevel;
            const isCuratedKnown =
              ATTACK_DEFINITIONS.some((d) => d.id === atk.definitionId) ||
              FUSION_RECIPES.some((r) => r.id === atk.definitionId);
            const iconSrc =
              artMode === 'nanobanana_sprites' && isCuratedKnown
                ? getSlotSrc(attackIdToAssetSlot(atk.definitionId)) ??
                  sharedWeaponComposer.getAttackIconUrl(atk)
                : sharedWeaponComposer.getAttackIconUrl(atk);

            return (
              <div
                key={atk.instanceId}
                className={`p-2.5 sb-chamfer-sm border flex items-start gap-2.5 ${
                  isA || isB
                    ? 'border-purple-400/80 bg-purple-500/14'
                    : 'border-slate-700/70 bg-slate-900/75'
                }`}
              >
                {iconSrc && (
                  <img
                    src={iconSrc}
                    alt={atk.name}
                    className="w-10 h-10 bg-slate-950 border border-slate-700 object-contain p-0.5 shrink-0"
                  />
                )}
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between text-[11px] font-display font-bold mb-0.5">
                    <span style={{ color: atk.colorHex }} className="truncate uppercase">
                      {atk.name} (MK.{atk.level})
                    </span>
                    <span className="font-telemetry text-[9px] text-slate-400 uppercase">
                      {atk.delivery}
                    </span>
                  </div>
                  <div className="text-[10px] font-telemetry text-slate-400 mb-2">
                    STACK: {(atk.payloads?.length ?? 0) + (atk.modifiers?.length ?? 0)}/
                    {hud.maxEffectsPerWeapon >= 99 ? '∞' : hud.maxEffectsPerWeapon} ·{' '}
                    {atk.payloads?.length
                      ? atk.payloads.map((p) => PAYLOAD_RULES[p].name).join(' + ')
                      : atk.payload === 'kinetic'
                        ? 'Kinetic'
                        : PAYLOAD_RULES[atk.payload].name}{' '}
                    · {atk.damage} DMG
                  </div>
                  <div className="flex items-center gap-1.5">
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
                      className={`sb-chamfer-sm px-2.5 py-1 text-[10px] font-display font-bold tracking-wider uppercase cursor-pointer ${
                        isA
                          ? 'sb-btn-primary'
                          : eligible
                            ? 'sb-btn-tactical'
                            : 'bg-slate-950 text-slate-600 opacity-50 cursor-not-allowed'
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
                      className={`sb-chamfer-sm px-2.5 py-1 text-[10px] font-display font-bold tracking-wider uppercase cursor-pointer ${
                        isB
                          ? 'bg-sky-400 text-slate-950 font-extrabold'
                          : eligible
                            ? 'sb-btn-tactical'
                            : 'bg-slate-950 text-slate-600 opacity-50 cursor-not-allowed'
                      }`}
                    >
                      Source B
                    </button>
                    {!eligible && (
                      <span className="text-[10px] font-telemetry text-rose-400">
                        {atk.isFused ? 'FUSED' : `MK.${hud.minFusionLevel}+`}
                      </span>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        <div className="p-3 sb-plate sb-chamfer-sm border-purple-400/35 mb-3">
          {preview.ok ? (
            <div className="flex items-start gap-3">
              {previewIconSrc && (
                <img
                  src={previewIconSrc}
                  alt={preview.result.name}
                  className="w-12 h-12 bg-slate-950 border border-purple-400/60 object-contain p-1 shrink-0"
                />
              )}
              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between text-[10px] font-telemetry mb-0.5 uppercase">
                  <span className="text-purple-300 font-bold">
                    {preview.recipeUsed ? 'CURATED EVOLUTION RECIPE' : 'GENERIC HYBRID SYNTHESIS'}
                  </span>
                  <span className="text-amber-300">
                    {preview.result.delivery} · {preview.result.payload}
                  </span>
                </div>
                <div className="font-display text-base font-extrabold tracking-wide uppercase text-slate-100 mb-0.5">
                  {preview.result.name}
                </div>
                <p className="font-ui text-xs text-slate-300 mb-1">{preview.result.description}</p>
                <div className="text-[11px] font-telemetry text-emerald-300 mb-0.5">
                  OUTPUT: {preview.result.damage} DMG · {preview.result.cooldownSec}s CD ·{' '}
                  {preview.result.radius}px RADIUS
                </div>
                <div className="font-ui text-[11px] text-amber-300">
                  Consumes {atkA?.name} + {atkB?.name}. {preview.result.tradeOffNote}
                </div>
              </div>
            </div>
          ) : (
            <div className="text-xs font-telemetry text-slate-400">
              {check.reason ?? preview.reason}
            </div>
          )}
        </div>

        <div className="flex items-center justify-between gap-2">
          <div className="text-xs font-telemetry text-rose-400">{errorMsg ?? ''}</div>
          <TacticalActionButton
            variant="primary"
            disabled={!preview.ok}
            dataTestId="fusion-confirm-btn"
            onClick={() => {
              const res = onConfirmFusion(slotA, slotB);
              if (!res.ok) {
                setErrorMsg(res.reason ?? 'Fusion failed.');
              } else {
                onClose();
              }
            }}
            className="text-xs py-1.5 px-5"
          >
            {t('fusionExecute')}
          </TacticalActionButton>
        </div>
        </div>
      </TacticalModalFrame>
    </div>
  );
};
