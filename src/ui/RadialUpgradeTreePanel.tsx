import React, { useMemo, useState } from 'react';
import {
  UPGRADE_NODES,
  UPGRADE_NODE_MAP,
  type UpgradeBranch,
  type UpgradeGraphRuntime,
  type UpgradeNodeSO,
} from '../domain/breachDomain';
import type { HudSnapshot } from '../engine/signalBreacherEngine';

interface RadialUpgradeTreePanelProps {
  hud: HudSnapshot;
  graph: UpgradeGraphRuntime;
  onPurchaseUpgrade: (upgradeId: string) => void;
  onLaunchNextRun: () => void;
  onReturnToTitle: () => void;
}

const BRANCH_COLORS: Record<UpgradeBranch, string> = {
  Arsenal: '#22D3EE',
  Fusion: '#F59E0B',
  Operators: '#C084FC',
  'Firewall Research': '#10B981',
};

const RING_RADII: Record<1 | 2 | 3, number> = {
  1: 88,
  2: 158,
  3: 224,
};

const CENTER_X = 400;
const CENTER_Y = 276;

function nodePosition(node: UpgradeNodeSO): { x: number; y: number } {
  const rad = (node.angleDeg * Math.PI) / 180;
  const r = RING_RADII[node.ring];
  return {
    x: CENTER_X + Math.cos(rad) * r,
    y: CENTER_Y + Math.sin(rad) * r,
  };
}

export const RadialUpgradeTreePanel: React.FC<RadialUpgradeTreePanelProps> = ({
  hud,
  graph,
  onPurchaseUpgrade,
  onLaunchNextRun,
  onReturnToTitle,
}) => {
  const [selectedId, setSelectedId] = useState<string>(UPGRADE_NODES[0].upgradeId);
  const [branchFilter, setBranchFilter] = useState<'All' | UpgradeBranch>('All');
  const [viewMode, setViewMode] = useState<'radial' | 'grid'>('radial');
  const [zoomPct, setZoomPct] = useState<number>(100);

  const selectedNode = UPGRADE_NODE_MAP.get(selectedId) ?? UPGRADE_NODES[0];
  const selectedLevel = graph.getLevel(selectedNode.upgradeId);
  const selectedUnlocked = graph.isUnlocked(selectedNode.upgradeId);
  const selectedMaxed = graph.isMaxed(selectedNode.upgradeId);
  const selectedCost = graph.getCost(selectedNode.upgradeId);
  const selectedCanBuy = graph.canPurchase(selectedNode.upgradeId, hud.walletShards);

  const positions = useMemo(() => {
    const map = new Map<string, { x: number; y: number }>();
    for (const n of UPGRADE_NODES) {
      map.set(n.upgradeId, nodePosition(n));
    }
    return map;
  }, []);

  const filteredNodes = useMemo(() => {
    if (branchFilter === 'All') return UPGRADE_NODES;
    return UPGRADE_NODES.filter((n) => n.branch === branchFilter);
  }, [branchFilter]);

  const rp = hud.researchProfile;

  return (
    <div
      className="absolute inset-0 z-20 flex flex-col bg-[#0B0E14]/96 text-slate-100 select-none"
      data-testid="upgrade-tree-panel"
    >
      {/* Top Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5 border-b border-slate-800 bg-[#07090E]">
        <div className="flex items-center gap-3">
          <span className="text-sm font-bold tracking-wide text-cyan-300 font-mono">
            RESEARCH LATTICE
          </span>
          <span
            className="px-2.5 py-0.5 rounded bg-amber-500/15 border border-amber-400/40 text-amber-300 font-mono text-xs font-bold tabular-nums"
            data-testid="tree-wallet-shards"
          >
            {hud.walletShards} SHARDS
          </span>
          <span className="text-xs font-mono text-slate-400 tabular-nums">
            {hud.unlockedNodes}/20 UNLOCKED
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {(['All', 'Arsenal', 'Fusion', 'Operators', 'Firewall Research'] as const).map((b) => {
            const active = branchFilter === b;
            return (
              <button
                key={b}
                type="button"
                tabIndex={-1}
                onClick={(e) => {
                  e.currentTarget.blur();
                  setBranchFilter(b);
                }}
                className={`px-2 py-1 rounded text-[11px] font-medium border transition cursor-pointer ${
                  active
                    ? 'border-cyan-400 bg-cyan-400/20 text-cyan-200'
                    : 'border-slate-700 bg-slate-900 text-slate-400 hover:text-slate-200'
                }`}
              >
                {b}
              </button>
            );
          })}

          <button
            type="button"
            tabIndex={-1}
            data-testid="tree-toggle-view-btn"
            onClick={(e) => {
              e.currentTarget.blur();
              setViewMode((v) => (v === 'radial' ? 'grid' : 'radial'));
            }}
            className="ml-1 px-2.5 py-1 rounded border border-slate-600 bg-slate-800 hover:border-cyan-400/50 text-xs font-mono text-slate-200 cursor-pointer"
          >
            {viewMode === 'radial' ? 'Grid View' : 'Radial View'}
          </button>

          {viewMode === 'radial' && (
            <div className="flex items-center gap-1 ml-1 px-2 py-0.5 rounded border border-slate-700 bg-slate-900 text-[11px] font-mono">
              <button
                type="button"
                tabIndex={-1}
                onClick={(e) => {
                  e.currentTarget.blur();
                  setZoomPct((z) => Math.max(85, z - 15));
                }}
                className="px-1 text-slate-300 hover:text-cyan-300 cursor-pointer"
              >
                -
              </button>
              <span className="tabular-nums w-9 text-center">{zoomPct}%</span>
              <button
                type="button"
                tabIndex={-1}
                onClick={(e) => {
                  e.currentTarget.blur();
                  setZoomPct((z) => Math.min(145, z + 15));
                }}
                className="px-1 text-slate-300 hover:text-cyan-300 cursor-pointer"
              >
                +
              </button>
            </div>
          )}

          <button
            type="button"
            tabIndex={-1}
            data-testid="tree-launch-next-btn"
            onClick={(e) => {
              e.currentTarget.blur();
              onLaunchNextRun();
            }}
            className="ml-2 px-3.5 py-1 rounded bg-cyan-400 hover:bg-cyan-300 text-slate-950 font-bold text-xs cursor-pointer"
          >
            Enter Run #{hud.runNumber + 1}
          </button>
          <button
            type="button"
            tabIndex={-1}
            onClick={(e) => {
              e.currentTarget.blur();
              onReturnToTitle();
            }}
            className="px-2.5 py-1 rounded border border-slate-700 bg-slate-900 hover:border-slate-500 text-slate-300 text-xs cursor-pointer"
          >
            Operators
          </button>
        </div>
      </div>

      {/* Main Split Body */}
      <div className="flex-1 min-h-0 flex">
        <div className="flex-1 min-w-0 relative overflow-auto sb-scroll bg-[#07090E]/70 flex items-center justify-center">
          {viewMode === 'radial' ? (
            <div
              className="transition-transform duration-150 origin-center"
              style={{ transform: `scale(${zoomPct / 100})` }}
            >
              <svg
                viewBox="0 0 800 552"
                className="w-[700px] max-w-none h-auto"
                data-testid="radial-tree-svg"
              >
                {([1, 2, 3] as const).map((ring) => (
                  <circle
                    key={ring}
                    cx={CENTER_X}
                    cy={CENTER_Y}
                    r={RING_RADII[ring]}
                    fill="none"
                    stroke={ring === 3 ? 'rgba(245, 158, 11, 0.2)' : 'rgba(148, 163, 184, 0.14)'}
                    strokeDasharray={ring === 3 ? '4 4' : '2 4'}
                    strokeWidth="1"
                  />
                ))}

                <text x="115" y="42" fill="#22D3EE" fontSize="11" fontFamily="monospace" fontWeight="700">
                  ARSENAL
                </text>
                <text x="615" y="42" fill="#F59E0B" fontSize="11" fontFamily="monospace" fontWeight="700">
                  FUSION
                </text>
                <text x="605" y="522" fill="#C084FC" fontSize="11" fontFamily="monospace" fontWeight="700">
                  OPERATORS
                </text>
                <text x="108" y="522" fill="#10B981" fontSize="11" fontFamily="monospace" fontWeight="700">
                  FIREWALL RESEARCH
                </text>

                <circle
                  cx={CENTER_X}
                  cy={CENTER_Y}
                  r="26"
                  fill="#0B0E14"
                  stroke="#22D3EE"
                  strokeWidth="2"
                />
                <text
                  x={CENTER_X}
                  y={CENTER_Y + 3}
                  textAnchor="middle"
                  fill="#E0F2FE"
                  fontSize="9"
                  fontFamily="monospace"
                  fontWeight="700"
                >
                  NEXUS
                </text>

                {UPGRADE_NODES.map((node) => {
                  const pos = positions.get(node.upgradeId)!;
                  const parentPos = node.parentId
                    ? positions.get(node.parentId)!
                    : { x: CENTER_X, y: CENTER_Y };
                  const dim = branchFilter !== 'All' && node.branch !== branchFilter;
                  const unlocked = graph.isUnlocked(node.upgradeId);
                  const branchColor = BRANCH_COLORS[node.branch];

                  return (
                    <line
                      key={`edge-${node.upgradeId}`}
                      x1={parentPos.x}
                      y1={parentPos.y}
                      x2={pos.x}
                      y2={pos.y}
                      stroke={unlocked ? branchColor : '#334155'}
                      strokeOpacity={dim ? 0.12 : unlocked ? 0.6 : 0.3}
                      strokeWidth={unlocked ? 1.8 : 1}
                    />
                  );
                })}

                {UPGRADE_NODES.map((node) => {
                  const pos = positions.get(node.upgradeId)!;
                  const lvl = graph.getLevel(node.upgradeId);
                  const unlocked = graph.isUnlocked(node.upgradeId);
                  const canBuy = graph.canPurchase(node.upgradeId, hud.walletShards);
                  const isSelected = selectedId === node.upgradeId;
                  const dim = branchFilter !== 'All' && node.branch !== branchFilter;
                  const color = BRANCH_COLORS[node.branch];
                  const r = node.isPrestigeCapstone ? 17 : 14;

                  return (
                    <g
                      key={node.upgradeId}
                      transform={`translate(${pos.x}, ${pos.y})`}
                      opacity={dim ? 0.2 : 1}
                      className="cursor-pointer"
                      data-testid={`tree-node-${node.upgradeId}`}
                      onClick={() => setSelectedId(node.upgradeId)}
                      onDoubleClick={() => {
                        setSelectedId(node.upgradeId);
                        onPurchaseUpgrade(node.upgradeId);
                      }}
                    >
                      {isSelected && (
                        <circle r={r + 5} fill="none" stroke="#E0F2FE" strokeWidth="1.8" />
                      )}
                      {node.isPrestigeCapstone ? (
                        <polygon
                          points={`0,${-r} ${r},0 0,${r} ${-r},0`}
                          fill={lvl > 0 ? color : unlocked ? '#0F172A' : '#090D16'}
                          fillOpacity={lvl > 0 ? 0.38 : 1}
                          stroke={canBuy ? '#FEF08A' : unlocked ? color : '#475569'}
                          strokeWidth={canBuy ? 2.4 : 1.6}
                        />
                      ) : (
                        <circle
                          r={r}
                          fill={lvl > 0 ? color : unlocked ? '#0F172A' : '#090D16'}
                          fillOpacity={lvl > 0 ? 0.35 : 1}
                          stroke={canBuy ? '#FEF08A' : unlocked ? color : '#475569'}
                          strokeWidth={canBuy ? 2.4 : 1.5}
                        />
                      )}
                      <text
                        y="3.5"
                        textAnchor="middle"
                        fill={lvl > 0 ? '#F8FAFC' : unlocked ? color : '#64748B'}
                        fontSize="10"
                        fontFamily="monospace"
                        fontWeight="700"
                      >
                        {lvl}/{node.maxLevel}
                      </text>
                    </g>
                  );
                })}
              </svg>
            </div>
          ) : (
            <div className="w-full h-full p-3 grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-2 content-start overflow-y-auto sb-scroll">
              {filteredNodes.map((node) => {
                const lvl = graph.getLevel(node.upgradeId);
                const unlocked = graph.isUnlocked(node.upgradeId);
                const maxed = graph.isMaxed(node.upgradeId);
                const cost = graph.getCost(node.upgradeId);
                const canBuy = graph.canPurchase(node.upgradeId, hud.walletShards);
                const color = BRANCH_COLORS[node.branch];

                return (
                  <button
                    key={node.upgradeId}
                    type="button"
                    tabIndex={-1}
                    onClick={(e) => {
                      e.currentTarget.blur();
                      setSelectedId(node.upgradeId);
                    }}
                    className={`text-left p-2.5 rounded-lg border transition cursor-pointer ${
                      selectedId === node.upgradeId
                        ? 'border-cyan-300 bg-slate-800/90'
                        : 'border-slate-800 bg-slate-900/70 hover:border-slate-600'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-1 mb-1">
                      <span className="text-[10px] font-mono uppercase" style={{ color }}>
                        {node.branch} · R{node.ring}
                      </span>
                      <span className="text-[10px] font-mono text-slate-300 tabular-nums">
                        {lvl}/{node.maxLevel}
                      </span>
                    </div>
                    <div className="text-xs font-semibold text-slate-100 truncate">
                      {node.displayName}
                    </div>
                    <div className="text-[11px] font-mono mt-1 tabular-nums">
                      {maxed ? (
                        <span className="text-emerald-400">UNLOCKED</span>
                      ) : !unlocked ? (
                        <span className="text-slate-500">LOCKED</span>
                      ) : (
                        <span className={canBuy ? 'text-amber-300' : 'text-slate-400'}>
                          Cost: {cost}
                        </span>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Right: Inspector */}
        <div className="w-72 shrink-0 border-l border-slate-800 bg-[#0B0E14] p-3.5 flex flex-col justify-between overflow-y-auto sb-scroll">
          <div>
            <div className="flex items-center justify-between text-[11px] font-mono mb-1">
              <span style={{ color: BRANCH_COLORS[selectedNode.branch] }}>
                {selectedNode.branch.toUpperCase()}
              </span>
              <span className="text-slate-400">RING {selectedNode.ring}</span>
            </div>

            <h3 className="text-base font-bold text-slate-100 mb-1" data-testid="inspector-title">
              {selectedNode.displayName}
            </h3>

            <div className="text-xs font-mono text-slate-300 mb-2.5 tabular-nums">
              Rank {selectedLevel} / {selectedNode.maxLevel}
            </div>

            <p className="text-xs text-slate-300 leading-relaxed mb-3 rounded border border-slate-800 bg-slate-900/60 p-2.5">
              {selectedNode.effectSummary}
            </p>

            {selectedNode.parentId && !selectedUnlocked && (
              <div className="text-[11px] font-mono text-rose-400 mb-3">
                Requires:{' '}
                {UPGRADE_NODE_MAP.get(selectedNode.parentId)?.displayName ?? selectedNode.parentId}
              </div>
            )}

            <button
              type="button"
              tabIndex={-1}
              disabled={!selectedCanBuy}
              data-testid="inspector-buy-btn"
              onClick={(e) => {
                e.currentTarget.blur();
                onPurchaseUpgrade(selectedNode.upgradeId);
              }}
              className={`w-full py-2 rounded-lg font-bold text-xs transition cursor-pointer tabular-nums ${
                selectedMaxed
                  ? 'bg-emerald-500/20 border border-emerald-400/40 text-emerald-300 cursor-default'
                  : selectedCanBuy
                  ? 'bg-amber-400 hover:bg-amber-300 text-slate-950'
                  : 'bg-slate-800 border border-slate-700 text-slate-500 cursor-not-allowed'
              }`}
            >
              {selectedMaxed
                ? 'RESEARCH COMPLETE'
                : !selectedUnlocked
                ? 'PREREQUISITE LOCKED'
                : `RESEARCH (${selectedCost} SHARDS)`}
            </button>
          </div>

          <div className="mt-4 pt-3 border-t border-slate-800">
            <div className="text-[10px] font-mono uppercase tracking-wider text-slate-400 mb-2">
              Active Research Profile
            </div>
            <div className="grid grid-cols-2 gap-x-2 gap-y-1 text-[11px] font-mono tabular-nums">
              <span className="text-slate-400">Attacks Pool:</span>
              <span className="text-right text-cyan-300">{rp.unlockedAttackIds.size}/8</span>
              <span className="text-slate-400">Modifiers Pool:</span>
              <span className="text-right text-cyan-300">{rp.unlockedModifierIds.size}/6</span>
              <span className="text-slate-400">Recipes Pool:</span>
              <span className="text-right text-amber-300">{rp.unlockedRecipeIds.size}/5</span>
              <span className="text-slate-400">Operators:</span>
              <span className="text-right text-purple-300">{rp.unlockedOperatorIds.size}/4</span>
              <span className="text-slate-400">Core Bonus:</span>
              <span className="text-right text-emerald-300">+{rp.coreIntegrityBonus} HP</span>
              <span className="text-slate-400">Bonus Rerolls:</span>
              <span className="text-right text-slate-200">+{rp.bonusRerolls}</span>
              <span className="text-slate-400">Overdrive:</span>
              <span className="text-right text-rose-300">
                {rp.overdriveUnlocked ? 'READY' : 'LOCKED'}
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
