import React, { useMemo, useState } from 'react';
import {
  TACTICAL_SKILL_BRANCHES,
  TACTICAL_SKILL_MAP,
  TACTICAL_SKILL_NODES,
  canUpgradeTacticalSkill,
  countBranchSkillPoints,
  isTacticalSkillUnlocked,
  type TacticalSkillBranch,
  type TacticalSkillNodeDef,
} from '../domain/skillTreeRegistry';
import { useI18n } from '../i18n/i18n';
import { getLocalizedSkillCopy } from '../i18n/skillTreeLocales';
import type { TranslationDictionary } from '../i18n/types';

interface TacticalSkillTreeModalProps {
  unspentSkillPoints: number;
  ranks: Record<string, number>;
  isActiveRun: boolean;
  onUpgradeSkill: (skillId: string) => void;
  onClose: () => void;
}

const BRANCH_TITLE_KEYS: Record<TacticalSkillBranch, keyof TranslationDictionary> = {
  citadel: 'branchCitadel',
  arsenal: 'branchArsenal',
  reactor: 'branchReactor',
  recon: 'branchRecon',
};

const BRANCH_SUB_KEYS: Record<TacticalSkillBranch, keyof TranslationDictionary> = {
  citadel: 'branchCitadelSub',
  arsenal: 'branchArsenalSub',
  reactor: 'branchReactorSub',
  recon: 'branchReconSub',
};

// Fixed normalized percentages for 3 columns x 4 tiers (leaves dedicated left gutter for T1-T4)
const COL_PCT = [22, 53, 84] as const;
const TIER_PCT = [13, 38, 63, 87] as const;

function renderSkillGlyph(icon: string, color: string): React.ReactNode {
  switch (icon) {
    case 'SHIELD':
    case 'BARRIER':
      return (
        <path
          d="M12 3L5 6v5c0 4.6 3 8.5 7 10 4-1.5 7-5.4 7-10V6l-7-3z"
          fill="none"
          stroke={color}
          strokeWidth="1.8"
          strokeLinejoin="round"
        />
      );
    case 'CROWN':
    case 'NOVA':
    case 'SPLIT':
    case 'SLOT':
      return (
        <polygon
          points="12,3 14.8,9 21,9.5 16.2,13.8 17.6,20 12,16.8 6.4,20 7.8,13.8 3,9.5 9.2,9"
          fill="none"
          stroke={color}
          strokeWidth="1.8"
          strokeLinejoin="round"
        />
      );
    case 'LOCK':
    case 'SCAN':
    case 'CRIT':
      return (
        <>
          <circle cx="12" cy="12" r="6" fill="none" stroke={color} strokeWidth="1.7" />
          <path d="M12 3v3M12 18v3M3 12h3M18 12h3" stroke={color} strokeWidth="1.7" />
        </>
      );
    case 'ARC':
    case 'EMP':
    case 'CHARGE':
    case 'HASTE':
      return (
        <polygon
          points="13,2 5,13 11,13 10,22 19,10 13,10"
          fill="none"
          stroke={color}
          strokeWidth="1.8"
          strokeLinejoin="round"
        />
      );
    case 'MAGNET':
    case 'XP':
      return (
        <path
          d="M7 5v7a5 5 0 0 0 10 0V5M7 8h3M14 8h3"
          fill="none"
          stroke={color}
          strokeWidth="1.8"
          strokeLinecap="round"
        />
      );
    default:
      return (
        <>
          <polygon
            points="12,3 20,7.5 20,16.5 12,21 4,16.5 4,7.5"
            fill="none"
            stroke={color}
            strokeWidth="1.7"
          />
          <circle cx="12" cy="12" r="3" fill={color} />
        </>
      );
  }
}

export const TacticalSkillTreeModal: React.FC<TacticalSkillTreeModalProps> = ({
  unspentSkillPoints,
  ranks,
  isActiveRun,
  onUpgradeSkill,
  onClose,
}) => {
  const { locale, t } = useI18n();
  const [branch, setBranch] = useState<TacticalSkillBranch>('citadel');

  const branchNodes = useMemo(
    () => TACTICAL_SKILL_NODES.filter((n) => n.branch === branch),
    [branch]
  );
  const [selectedId, setSelectedId] = useState<string>(branchNodes[0]?.id ?? 'cit_hull_plating');

  const activeBranchMeta =
    TACTICAL_SKILL_BRANCHES.find((b) => b.id === branch) ?? TACTICAL_SKILL_BRANCHES[0];

  const selectedNode: TacticalSkillNodeDef =
    (TACTICAL_SKILL_MAP.get(selectedId)?.branch === branch
      ? TACTICAL_SKILL_MAP.get(selectedId)
      : branchNodes[0]) ?? TACTICAL_SKILL_NODES[0];

  const selectedRank = Math.max(0, Math.floor(ranks[selectedNode.id] ?? 0));
  const selectedMaxed = selectedRank >= selectedNode.maxRank;
  const selectedUnlocked = isTacticalSkillUnlocked(selectedNode.id, ranks);
  const selectedCanBuy =
    isActiveRun && canUpgradeTacticalSkill(selectedNode.id, ranks, unspentSkillPoints);
  const selectedCopy = getLocalizedSkillCopy(locale, selectedNode.id);
  const spentInBranch = countBranchSkillPoints(branch, ranks);

  const selectBranch = (nextBranch: TacticalSkillBranch) => {
    setBranch(nextBranch);
    const first = TACTICAL_SKILL_NODES.find((n) => n.branch === nextBranch);
    if (first) setSelectedId(first.id);
  };

  // Precompute parent -> child circuit trace edges for the active branch
  const circuitEdges = useMemo(() => {
    const edges: Array<{
      key: string;
      x1: number;
      y1: number;
      x2: number;
      y2: number;
      energized: boolean;
      unlocked: boolean;
    }> = [];
    for (const node of branchNodes) {
      const childUnlocked = isTacticalSkillUnlocked(node.id, ranks);
      const childRank = Math.max(0, Math.floor(ranks[node.id] ?? 0));
      const x2 = COL_PCT[node.col] * 6; // 0..600 viewBox X
      const y2 = TIER_PCT[node.tier - 1] * 4.2; // 0..420 viewBox Y
      for (const pid of node.parentIds) {
        const parent = TACTICAL_SKILL_MAP.get(pid);
        if (!parent || parent.branch !== branch) continue;
        const parentRank = Math.max(0, Math.floor(ranks[pid] ?? 0));
        const x1 = COL_PCT[parent.col] * 6;
        const y1 = TIER_PCT[parent.tier - 1] * 4.2;
        edges.push({
          key: `${pid}->${node.id}`,
          x1,
          y1,
          x2,
          y2,
          energized: parentRank > 0 && childRank > 0,
          unlocked: parentRank > 0 && childUnlocked,
        });
      }
    }
    return edges;
  }, [branchNodes, branch, ranks]);

  return (
    <div
      className="absolute inset-0 z-40 flex items-center justify-center bg-slate-950/86 backdrop-blur-[3px] p-2 sm:p-4 select-none"
      data-testid="tactical-skill-tree-modal"
      onPointerDown={(e) => e.stopPropagation()}
    >
      <div className="w-full max-w-4xl max-h-[95%] flex flex-col sb-modal-frame sb-chamfer-lg sb-corner-marks overflow-hidden">
        {/* Aerospace Header Bar */}
        <div className="flex flex-wrap items-center justify-between gap-2 px-4 sm:px-5 py-2.5 border-b border-slate-700/70 bg-slate-950/85">
          <div className="flex flex-wrap items-center gap-2.5">
            <img
              src="./assets/nanobanana/skill_tree_crest.png"
              alt="Tactical Skill Crest"
              className="w-7 h-7 object-contain shrink-0 drop-shadow-[0_0_10px_rgba(245,158,11,0.45)]"
            />
            <div>
              <h2 className="font-display text-sm sm:text-base font-extrabold tracking-[0.14em] uppercase text-amber-400 leading-none">
                {t('skillsTitle')}
              </h2>
              <div className="font-telemetry text-[9px] text-slate-400 tracking-[0.16em] uppercase mt-0.5">
                NEURAL HARDWARE MATRIX · 4 BRANCHES · 28 NODES
              </div>
            </div>
            <span
              data-testid="skills-sp-badge"
              className={`sb-chamfer-sm px-2.5 py-0.5 font-telemetry text-xs font-bold tabular-nums border ${
                unspentSkillPoints > 0
                  ? 'border-amber-400 bg-amber-500/20 text-amber-200 sb-pulse-alert'
                  : 'border-slate-700 bg-slate-900 text-slate-400'
              }`}
            >
              {t('skillsUnspent', { sp: unspentSkillPoints })}
            </span>
          </div>

          <button
            type="button"
            tabIndex={-1}
            data-testid="skills-close-btn"
            onClick={(e) => {
              e.currentTarget.blur();
              onClose();
            }}
            className="sb-btn-tactical sb-chamfer-sm px-3 py-1 font-display text-[11px] font-bold tracking-[0.12em] uppercase cursor-pointer"
          >
            {t('menuClose')}
          </button>
        </div>

        {/* Chamfered Branch Selector Tabs */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5 px-3 sm:px-4 py-2 border-b border-slate-800 bg-slate-950/60">
          {TACTICAL_SKILL_BRANCHES.map((b) => {
            const active = b.id === branch;
            const spent = countBranchSkillPoints(b.id, ranks);
            return (
              <button
                key={b.id}
                type="button"
                tabIndex={-1}
                data-testid={`skill-branch-tab-${b.id}`}
                onClick={(e) => {
                  e.currentTarget.blur();
                  selectBranch(b.id);
                }}
                className={`relative sb-chamfer-sm pl-3.5 pr-3 py-1.5 border text-left cursor-pointer ${
                  active
                    ? 'bg-slate-900/95'
                    : 'bg-slate-950/75 opacity-75 hover:opacity-100'
                }`}
                style={{
                  borderColor: active ? b.accentHex : 'rgba(51, 65, 85, 0.72)',
                }}
              >
                {active && (
                  <span
                    className="pointer-events-none absolute left-0 inset-y-0 w-[3px]"
                    style={{ backgroundColor: b.accentHex }}
                  />
                )}
                <div className="flex items-center justify-between gap-1">
                  <span
                    className="font-display text-xs font-bold tracking-wider uppercase"
                    style={{ color: active ? b.accentHex : '#e2e8f0' }}
                  >
                    {t(BRANCH_TITLE_KEYS[b.id])}
                  </span>
                  <span className="font-telemetry text-[10px] text-slate-400 tabular-nums">
                    {spent} SP
                  </span>
                </div>
                <div className="font-ui text-[10px] text-slate-400 truncate mt-0.5">
                  {t(BRANCH_SUB_KEYS[b.id])}
                </div>
              </button>
            );
          })}
        </div>

        {/* Body: Wired SVG Circuit Graph + Hard-Sci-Fi Node Inspector */}
        <div className="flex-1 min-h-0 flex flex-col md:flex-row overflow-hidden">
          <div className="flex-1 min-h-0 overflow-y-auto sb-scroll p-3 sm:p-4 bg-[#070a10] sb-tech-grid relative">
            <div className="relative w-full max-w-[590px] h-[380px] sm:h-[420px] mx-auto">
              {/* Tier Depth Markers */}
              {([1, 2, 3, 4] as const).map((tier) => (
                <div
                  key={`tier-lbl-${tier}`}
                  style={{ top: `${TIER_PCT[tier - 1]}%` }}
                  className="pointer-events-none absolute left-0 -translate-y-1/2 font-telemetry text-[9px] text-slate-600 tracking-widest uppercase"
                >
                  T{tier}
                </div>
              ))}

              {/* Orthogonal SVG Circuit Traces Linking Parent -> Child Nodes */}
              <svg
                viewBox="0 0 600 420"
                preserveAspectRatio="none"
                className="pointer-events-none absolute inset-0 w-full h-full"
                aria-hidden="true"
              >
                {circuitEdges.map((edge) => {
                  const midY = (edge.y1 + edge.y2) * 0.5;
                  const pathD = `M ${edge.x1} ${edge.y1} L ${edge.x1} ${midY} L ${edge.x2} ${midY} L ${edge.x2} ${edge.y2}`;
                  return (
                    <g key={edge.key}>
                      {edge.energized && (
                        <path
                          d={pathD}
                          fill="none"
                          stroke={activeBranchMeta.accentHex}
                          strokeOpacity="0.32"
                          strokeWidth="6"
                          strokeLinejoin="round"
                        />
                      )}
                      <path
                        d={pathD}
                        fill="none"
                        stroke={
                          edge.energized
                            ? activeBranchMeta.accentHex
                            : edge.unlocked
                              ? '#64748b'
                              : '#1e293b'
                        }
                        strokeWidth={edge.energized ? '2.4' : edge.unlocked ? '1.8' : '1.4'}
                        strokeDasharray={edge.unlocked || edge.energized ? undefined : '5 5'}
                        strokeLinejoin="round"
                      />
                      <circle
                        cx={(edge.x1 + edge.x2) * 0.5}
                        cy={midY}
                        r={edge.energized ? '3.5' : '2.2'}
                        fill={
                          edge.energized
                            ? activeBranchMeta.accentHex
                            : edge.unlocked
                              ? '#94a3b8'
                              : '#334155'
                        }
                      />
                    </g>
                  );
                })}
              </svg>

              {/* Positioned Chamfered Skill Nodes */}
              {branchNodes.map((node) => {
                const rank = Math.max(0, Math.floor(ranks[node.id] ?? 0));
                const maxed = rank >= node.maxRank;
                const unlocked = isTacticalSkillUnlocked(node.id, ranks);
                const canBuy =
                  isActiveRun && canUpgradeTacticalSkill(node.id, ranks, unspentSkillPoints);
                const selected = selectedNode.id === node.id;
                const copy = getLocalizedSkillCopy(locale, node.id);

                return (
                  <button
                    key={node.id}
                    type="button"
                    tabIndex={-1}
                    data-testid={`tactical-skill-node-${node.id}`}
                    style={{
                      left: `${COL_PCT[node.col]}%`,
                      top: `${TIER_PCT[node.tier - 1]}%`,
                      borderColor: maxed
                        ? '#34D399'
                        : selected
                          ? '#F8FAFC'
                          : canBuy
                            ? activeBranchMeta.accentHex
                            : unlocked
                              ? `${activeBranchMeta.accentHex}66`
                              : 'rgba(71, 85, 105, 0.55)',
                      boxShadow: selected
                        ? `0 0 18px ${activeBranchMeta.glowHex}, inset 0 1px 0 rgba(255,255,255,0.28)`
                        : maxed
                          ? '0 0 12px rgba(16,185,129,0.22)'
                          : undefined,
                    }}
                    onClick={(e) => {
                      e.currentTarget.blur();
                      setSelectedId(node.id);
                    }}
                    onDoubleClick={() => {
                      setSelectedId(node.id);
                      if (canBuy) onUpgradeSkill(node.id);
                    }}
                    className={`absolute -translate-x-1/2 -translate-y-1/2 w-[144px] sm:w-[162px] sb-chamfer-sm p-2 border text-left transition cursor-pointer flex flex-col gap-1 ${
                      selected
                        ? 'bg-slate-900 z-20'
                        : unlocked
                          ? 'bg-slate-900/92 hover:bg-slate-800/95 z-10'
                          : 'bg-slate-950/92 opacity-60 hover:opacity-85 z-10'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-1">
                      <div
                        className="w-6 h-6 flex items-center justify-center bg-slate-950/90 border border-slate-700/60"
                        style={
                          unlocked || maxed
                            ? { borderColor: `${activeBranchMeta.accentHex}70` }
                            : undefined
                        }
                      >
                        <svg viewBox="0 0 24 24" className="w-4 h-4 shrink-0">
                          {renderSkillGlyph(
                            node.icon,
                            maxed
                              ? '#34D399'
                              : unlocked
                                ? activeBranchMeta.accentHex
                                : '#64748b'
                          )}
                        </svg>
                      </div>
                      <div className="flex items-center gap-[3px]">
                        {Array.from({ length: node.maxRank }).map((_, pIdx) => (
                          <span
                            key={pIdx}
                            className="w-2 h-2 border"
                            style={{
                              borderColor: maxed ? '#34D399' : activeBranchMeta.accentHex,
                              backgroundColor:
                                pIdx < rank
                                  ? maxed
                                    ? '#34D399'
                                    : activeBranchMeta.accentHex
                                  : 'transparent',
                            }}
                          />
                        ))}
                      </div>
                    </div>
                    <div>
                      <div className="font-display text-[11px] font-bold text-slate-100 leading-tight truncate">
                        {copy.title}
                      </div>
                      <div
                        className="font-telemetry text-[9.5px] mt-0.5 truncate"
                        style={{ color: maxed ? '#34D399' : activeBranchMeta.accentHex }}
                      >
                        {node.statBadge}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Right Hard-Sci-Fi Telemetry Inspector */}
          <div className="w-full md:w-72 shrink-0 border-t md:border-t-0 md:border-l border-slate-800 bg-slate-950/90 p-3.5 sm:p-4 flex flex-col justify-between gap-3">
            <div className="space-y-2.5">
              <div className="flex items-center justify-between text-[10px] font-telemetry uppercase tracking-wider">
                <span style={{ color: activeBranchMeta.accentHex }} className="font-bold">
                  {t(BRANCH_TITLE_KEYS[branch])} · TIER 0{selectedNode.tier}
                </span>
                <span className="text-slate-300 tabular-nums">
                  {t('treeRank', { lvl: selectedRank, max: selectedNode.maxRank })}
                </span>
              </div>

              <div className="flex items-center gap-2.5">
                <div
                  className="w-10 h-10 sb-chamfer-sm border flex items-center justify-center shrink-0"
                  style={{
                    borderColor: `${activeBranchMeta.accentHex}80`,
                    backgroundColor: activeBranchMeta.glowHex,
                  }}
                >
                  <svg viewBox="0 0 24 24" className="w-5 h-5">
                    {renderSkillGlyph(selectedNode.icon, activeBranchMeta.accentHex)}
                  </svg>
                </div>
                <div className="min-w-0">
                  <h3 className="font-display text-sm font-extrabold tracking-wide uppercase text-slate-100 leading-tight">
                    {selectedCopy.title}
                  </h3>
                  <div
                    className="font-telemetry text-[11px] font-bold mt-0.5"
                    style={{ color: activeBranchMeta.accentHex }}
                  >
                    {selectedNode.statBadge}
                  </div>
                </div>
              </div>

              <p className="font-ui text-xs text-slate-300 leading-relaxed p-2.5 sb-plate sb-chamfer-sm">
                {selectedCopy.desc}
              </p>

              {!selectedUnlocked &&
                selectedNode.minBranchPoints &&
                spentInBranch < selectedNode.minBranchPoints && (
                  <div className="font-telemetry text-[11px] text-amber-300 bg-amber-500/10 border border-amber-500/35 px-2.5 py-1.5">
                    {t('skillsBranchMin', { n: selectedNode.minBranchPoints })} ({spentInBranch}/
                    {selectedNode.minBranchPoints})
                  </div>
                )}

              {!selectedUnlocked && selectedNode.parentIds.length > 0 && (
                <div className="font-telemetry text-[11px] text-rose-300 bg-rose-500/10 border border-rose-500/35 px-2.5 py-1.5">
                  {t('skillsRequires', {
                    name: selectedNode.parentIds
                      .map((pid) => getLocalizedSkillCopy(locale, pid).title)
                      .join(' / '),
                  })}
                </div>
              )}
            </div>

            <div className="space-y-2">
              {!isActiveRun && (
                <div className="font-ui text-[11px] text-slate-400 text-center">
                  {t('skillsPreviewHint')}
                </div>
              )}
              <button
                type="button"
                tabIndex={-1}
                disabled={!selectedCanBuy}
                data-testid="tactical-skill-upgrade-btn"
                onClick={(e) => {
                  e.currentTarget.blur();
                  onUpgradeSkill(selectedNode.id);
                }}
                className={`w-full py-2.5 sb-chamfer-sm font-display font-extrabold text-xs tracking-[0.14em] uppercase transition ${
                  selectedMaxed
                    ? 'bg-emerald-500/18 border border-emerald-400/55 text-emerald-300 cursor-default'
                    : selectedCanBuy
                      ? 'sb-btn-primary cursor-pointer'
                      : 'bg-slate-900 border border-slate-700/70 text-slate-500 cursor-not-allowed'
                }`}
              >
                {selectedMaxed
                  ? t('skillsMaxed')
                  : !selectedUnlocked
                    ? t('skillsLocked')
                    : !isActiveRun || unspentSkillPoints <= 0
                      ? t('skillsNoSp')
                      : t('skillsUpgradeBtn')}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
