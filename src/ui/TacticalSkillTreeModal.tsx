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

  return (
    <div
      className="absolute inset-0 z-40 flex items-center justify-center bg-black/82 backdrop-blur-[2px] p-2 sm:p-4 select-none"
      data-testid="tactical-skill-tree-modal"
    >
      <div className="w-full max-w-4xl max-h-[95%] flex flex-col rounded-xl border border-[var(--sb-accent)]/40 bg-[var(--sb-surface)] shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-2 px-3.5 sm:px-5 py-2.5 border-b border-[var(--sb-border)] bg-[var(--sb-bg)]">
          <div className="flex flex-wrap items-center gap-2.5">
            <img
              src="./assets/nanobanana/skill_tree_crest.png"
              alt="Tactical Skill Crest"
              className="w-7 h-7 object-contain shrink-0 drop-shadow-[0_0_8px_rgba(245,158,11,0.35)]"
            />
            <h2 className="text-sm sm:text-base font-bold font-mono tracking-wide text-[var(--sb-accent)]">
              {t('skillsTitle')}
            </h2>
            <span
              data-testid="skills-sp-badge"
              className={`px-2.5 py-0.5 rounded-full font-mono text-xs font-bold tabular-nums border ${
                unspentSkillPoints > 0
                  ? 'border-amber-400 bg-amber-500/20 text-amber-200 animate-pulse'
                  : 'border-[var(--sb-border)] bg-[var(--sb-surface-alt)] text-[var(--sb-text-muted)]'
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
            className="px-3 py-1 rounded border border-[var(--sb-border)] bg-[var(--sb-surface-alt)] hover:border-[var(--sb-accent)] text-xs font-mono text-[var(--sb-text-secondary)] hover:text-[var(--sb-text)] cursor-pointer"
          >
            {t('menuClose')}
          </button>
        </div>

        {/* Branch Tabs */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5 px-3 sm:px-4 py-2 border-b border-[var(--sb-border)] bg-[var(--sb-surface-alt)]/70">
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
                className={`px-2.5 py-1.5 rounded-lg border text-left transition cursor-pointer ${
                  active
                    ? 'bg-[var(--sb-surface)] shadow-sm'
                    : 'border-[var(--sb-border)] bg-[var(--sb-bg)]/70 opacity-80 hover:opacity-100'
                }`}
                style={active ? { borderColor: b.accentHex } : undefined}
              >
                <div className="flex items-center justify-between gap-1">
                  <span
                    className="font-mono text-xs font-bold"
                    style={{ color: active ? b.accentHex : 'var(--sb-text)' }}
                  >
                    {t(BRANCH_TITLE_KEYS[b.id])}
                  </span>
                  <span className="font-mono text-[10px] text-[var(--sb-text-muted)] tabular-nums">
                    {spent} SP
                  </span>
                </div>
                <div className="text-[10px] text-[var(--sb-text-muted)] truncate">
                  {t(BRANCH_SUB_KEYS[b.id])}
                </div>
              </button>
            );
          })}
        </div>

        {/* Body: 4-Tier Visual Skill Tree + Clean Inspector */}
        <div className="flex-1 min-h-0 flex flex-col md:flex-row overflow-hidden">
          <div className="flex-1 min-h-0 overflow-y-auto sb-scroll p-3 sm:p-4 bg-[var(--sb-bg)]/80">
            <div className="max-w-lg mx-auto space-y-2.5">
              {([1, 2, 3, 4] as const).map((tier) => {
                const rowNodes = branchNodes.filter((n) => n.tier === tier);
                return (
                  <div key={tier} className="grid grid-cols-3 gap-2 sm:gap-3 items-stretch">
                    {[0, 1, 2].map((colIdx) => {
                      const node = rowNodes.find((n) => n.col === colIdx);
                      if (!node) return <div key={`empty-${tier}-${colIdx}`} />;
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
                          onClick={(e) => {
                            e.currentTarget.blur();
                            setSelectedId(node.id);
                          }}
                          onDoubleClick={() => {
                            setSelectedId(node.id);
                            if (canBuy) onUpgradeSkill(node.id);
                          }}
                          className={`relative p-2 sm:p-2.5 rounded-lg border text-left transition cursor-pointer flex flex-col justify-between gap-1.5 ${
                            selected
                              ? 'ring-2 ring-white/75 bg-[var(--sb-surface)]'
                              : unlocked
                                ? 'bg-[var(--sb-surface-alt)] hover:bg-[var(--sb-elevated)]'
                                : 'bg-[var(--sb-bg)] opacity-55'
                          }`}
                          style={{
                            borderColor: maxed
                              ? '#34D399'
                              : canBuy
                                ? activeBranchMeta.accentHex
                                : unlocked
                                  ? `${activeBranchMeta.accentHex}66`
                                  : 'var(--sb-border)',
                          }}
                        >
                          <div className="flex items-center justify-between gap-1">
                            <svg viewBox="0 0 24 24" className="w-5 h-5 shrink-0">
                              {renderSkillGlyph(
                                node.icon,
                                maxed
                                  ? '#34D399'
                                  : unlocked
                                    ? activeBranchMeta.accentHex
                                    : '#71717A'
                              )}
                            </svg>
                            <div className="flex items-center gap-0.5">
                              {Array.from({ length: node.maxRank }).map((_, pIdx) => (
                                <span
                                  key={pIdx}
                                  className="w-2 h-2 rounded-full border"
                                  style={{
                                    borderColor: activeBranchMeta.accentHex,
                                    backgroundColor:
                                      pIdx < rank ? activeBranchMeta.accentHex : 'transparent',
                                  }}
                                />
                              ))}
                            </div>
                          </div>
                          <div>
                            <div className="text-[11px] sm:text-xs font-bold text-[var(--sb-text)] leading-tight">
                              {copy.title}
                            </div>
                            <div
                              className="text-[10px] font-mono mt-0.5 truncate"
                              style={{ color: activeBranchMeta.accentHex }}
                            >
                              {node.statBadge}
                            </div>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                );
              })}
            </div>
          </div>

          {/* Right / Bottom Concise Node Inspector */}
          <div className="w-full md:w-72 shrink-0 border-t md:border-t-0 md:border-l border-[var(--sb-border)] bg-[var(--sb-surface)] p-3.5 sm:p-4 flex flex-col justify-between gap-3">
            <div className="space-y-2.5">
              <div className="flex items-center justify-between text-[11px] font-mono">
                <span style={{ color: activeBranchMeta.accentHex }}>
                  {t(BRANCH_TITLE_KEYS[branch]).toUpperCase()} · T{selectedNode.tier}
                </span>
                <span className="text-[var(--sb-text-secondary)] tabular-nums">
                  {t('treeRank', { lvl: selectedRank, max: selectedNode.maxRank })}
                </span>
              </div>

              <div className="flex items-center gap-2.5">
                <div
                  className="w-9 h-9 rounded-lg border flex items-center justify-center shrink-0"
                  style={{
                    borderColor: `${activeBranchMeta.accentHex}70`,
                    backgroundColor: activeBranchMeta.glowHex,
                  }}
                >
                  <svg viewBox="0 0 24 24" className="w-5 h-5">
                    {renderSkillGlyph(selectedNode.icon, activeBranchMeta.accentHex)}
                  </svg>
                </div>
                <div>
                  <h3 className="text-sm font-bold text-[var(--sb-text)] leading-tight">
                    {selectedCopy.title}
                  </h3>
                  <div
                    className="text-[11px] font-mono font-semibold"
                    style={{ color: activeBranchMeta.accentHex }}
                  >
                    {selectedNode.statBadge}
                  </div>
                </div>
              </div>

              <p className="text-xs text-[var(--sb-text-secondary)] leading-relaxed p-2.5 rounded-lg border border-[var(--sb-border)] bg-[var(--sb-surface-alt)]">
                {selectedCopy.desc}
              </p>

              {!selectedUnlocked && selectedNode.minBranchPoints && spentInBranch < selectedNode.minBranchPoints && (
                <div className="text-[11px] font-mono text-amber-300">
                  {t('skillsBranchMin', { n: selectedNode.minBranchPoints })} ({spentInBranch}/
                  {selectedNode.minBranchPoints})
                </div>
              )}

              {!selectedUnlocked && selectedNode.parentIds.length > 0 && (
                <div className="text-[11px] font-mono text-rose-300">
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
                <div className="text-[11px] text-[var(--sb-text-muted)] text-center">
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
                className={`w-full py-2 rounded-lg font-bold text-xs font-mono transition cursor-pointer ${
                  selectedMaxed
                    ? 'bg-emerald-500/20 border border-emerald-400/40 text-emerald-300 cursor-default'
                    : selectedCanBuy
                      ? 'bg-[var(--sb-accent)] hover:bg-[var(--sb-accent-hover)] text-[var(--sb-accent-contrast)]'
                      : 'bg-[var(--sb-elevated)] border border-[var(--sb-border)] text-[var(--sb-text-muted)] cursor-not-allowed'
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
