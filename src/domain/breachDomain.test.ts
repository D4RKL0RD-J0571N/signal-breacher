import test from 'node:test';
import assert from 'node:assert/strict';
import {
  BreachStatDomain,
  UPGRADE_NODES,
  UPGRADE_NODE_MAP,
  UpgradeGraphRuntime,
  computeLegacyV1RefundShards,
  computeUpgradeCost,
  type UpgradeBranch,
} from './breachDomain';
import {
  ATTACK_DEFINITIONS,
  FUSION_RECIPES,
  OPERATOR_DEFINITIONS,
  applyPayloadToAttack,
  createAttackInstance,
  fuseAttackInstances,
  upgradeAttackInstance,
  xpForLevel,
} from './rogueliteContent';
import { generateProceduralWeaponRoll, WEAPON_CHASSIS_DEFS } from './proceduralWeapons';

test('UPGRADE_NODES defines 20-node Research Lattice across 4 branches with valid DAG', () => {
  assert.equal(UPGRADE_NODES.length, 20);
  const byBranch = new Map<UpgradeBranch, number>();
  const ids = new Set<string>();

  for (const node of UPGRADE_NODES) {
    assert.equal(ids.has(node.upgradeId), false);
    ids.add(node.upgradeId);
    assert.equal(node.growthFactor, 1.45);
    byBranch.set(node.branch, (byBranch.get(node.branch) ?? 0) + 1);

    if (node.ring === 1) {
      assert.equal(node.parentId, null);
    } else {
      assert.ok(node.parentId !== null);
      const parent = UPGRADE_NODE_MAP.get(node.parentId!);
      assert.ok(parent);
      assert.equal(parent.ring, node.ring - 1);
    }
  }

  assert.equal(byBranch.get('Arsenal'), 5);
  assert.equal(byBranch.get('Fusion'), 5);
  assert.equal(byBranch.get('Operators'), 5);
  assert.equal(byBranch.get('Firewall Research'), 5);
});

test('1.45^L cost curve, prerequisite gating, and bounded research caps work accurately', () => {
  assert.equal(computeUpgradeCost(24, 0), 24);
  assert.equal(computeUpgradeCost(24, 1), 35);

  const graph = new UpgradeGraphRuntime();
  assert.equal(graph.isUnlocked('res_arsenal_calibration'), true);
  assert.equal(graph.isUnlocked('res_arsenal_cryo'), false);

  const buyR1 = graph.purchase('res_arsenal_calibration', 100);
  assert.equal(buyR1.ok, true);
  assert.equal(graph.isUnlocked('res_arsenal_cryo'), true);

  const maxed: Record<string, number> = {};
  for (const n of UPGRADE_NODES) maxed[n.upgradeId] = n.maxLevel;
  const eff = BreachStatDomain.computeEffectiveResearch(maxed);

  assert.equal(eff.unlockedAttackIds.size, ATTACK_DEFINITIONS.length);
  assert.equal(eff.unlockedOperatorIds.size, OPERATOR_DEFINITIONS.length);
  assert.equal(eff.unlockedRecipeIds.size, FUSION_RECIPES.length);
  assert.equal(eff.coreIntegrityBonus, 30);
  assert.ok(eff.overclockCooldownMult >= 0.84);
  assert.equal(eff.overdriveUnlocked, true);
  assert.equal(eff.extractionBonusUnlocked, true);

  // Legacy v1 refund math check: sb_radius level 2 = 12 + 17 = 29
  assert.equal(computeLegacyV1RefundShards({ sb_radius: 2 }), 29);
});

test('XP curve scales monotonically and fusion validates curated/generic rules cleanly', () => {
  assert.ok(xpForLevel(2) > xpForLevel(1));
  assert.ok(xpForLevel(5) > xpForLevel(4));

  const drone = createAttackInstance('drone_swarm', 'a1');
  const arc = createAttackInstance('arc_relay', 'a2');
  const unlockedRecipes = new Set<string>(['evo_tesla_escorts']);

  // Level 1 rejected when minLevel = 2
  const tooLow = fuseAttackInstances(drone, arc, 'a3', 2, unlockedRecipes);
  assert.equal(tooLow.ok, false);

  // Self-fusion rejected
  upgradeAttackInstance(drone);
  upgradeAttackInstance(arc);
  const selfRes = fuseAttackInstances(drone, drone, 'a3', 2, unlockedRecipes);
  assert.equal(selfRes.ok, false);

  // Curated evolution succeeds
  const curated = fuseAttackInstances(drone, arc, 'a3', 2, unlockedRecipes);
  assert.equal(curated.ok, true);
  if (curated.ok) {
    assert.equal(curated.recipeUsed?.id, 'evo_tesla_escorts');
    assert.equal(curated.result.name, 'Tesla Escorts');
    assert.equal(curated.result.isFused, true);
    assert.equal(curated.result.payload, 'shock');

    // Re-fusing a fused result is rejected
    const pulse = createAttackInstance('pulse_scanner', 'a4');
    upgradeAttackInstance(pulse);
    const reFuse = fuseAttackInstances(curated.result, pulse, 'a5', 2, unlockedRecipes);
    assert.equal(reFuse.ok, false);
  }

  // Generic hybrid succeeds when no curated recipe exists
  const pulse = createAttackInstance('pulse_scanner', 'b1');
  const rail = createAttackInstance('rail_dart', 'b2');
  upgradeAttackInstance(pulse);
  upgradeAttackInstance(rail);
  const hybrid = fuseAttackInstances(pulse, rail, 'b3', 2, unlockedRecipes);
  assert.equal(hybrid.ok, true);
  if (hybrid.ok) {
    assert.equal(hybrid.recipeUsed, null);
    assert.equal(hybrid.result.isFused, true);
    assert.equal(hybrid.result.delivery, 'pulse');
  }
});

test('Procedural weapon generator is deterministic and Lv1/Lv2+ multi-effect fusion scales properly', () => {
  const makeRng = (seedInit: number) => {
    let s = seedInit >>> 0;
    return () => {
      s = (Math.imul(1664525, s) + 1013904223) >>> 0;
      return s / 4294967296;
    };
  };
  const payloads = ['shock', 'freeze', 'void_leech'] as const;
  const mods = ['mod_chain', 'mod_rapid', 'mod_homing'] as const;

  // Deterministic procedural roll
  const r1 = generateProceduralWeaponRoll(makeRng(4242), 3, payloads, mods);
  const r2 = generateProceduralWeaponRoll(makeRng(4242), 3, payloads, mods);
  assert.deepEqual(r1, r2);
  const chassis = WEAPON_CHASSIS_DEFS.find((c) => c.id === r1.visualRecipe.chassisId);
  assert.ok(chassis, 'Generated visualRecipe references a valid chassis');
  assert.ok(chassis.allowedDeliveries.includes(r1.delivery), 'Delivery is allowed by chassis');

  // All Operators allow Lv1 Fusion & KARA carries bonus stack/potency stats
  assert.ok(OPERATOR_DEFINITIONS.every((op) => op.minFusionLevel === 1));
  const kara = OPERATOR_DEFINITIONS.find((o) => o.id === 'op_salvager')!;
  assert.equal(kara.bonusEffectStackCapacity, 1);
  assert.equal(kara.fusedDamageMult, 1.15);

  // Lv1 Fusion works out of the box while Lv2+ yields stronger merged potency and stacked effects
  const a1 = createAttackInstance('pulse_scanner', 'lv1_a');
  const b1 = createAttackInstance('rail_dart', 'lv1_b');
  const fusedLv1 = fuseAttackInstances(a1, b1, 'fused_lv1', 1, new Set(), 6, 1.0, false);
  assert.equal(fusedLv1.ok, true);

  const a3 = createAttackInstance('pulse_scanner', 'lv3_a');
  const b3 = createAttackInstance('rail_dart', 'lv3_b');
  applyPayloadToAttack(a3, 'fire', 6);
  applyPayloadToAttack(b3, 'shock', 6);
  upgradeAttackInstance(a3);
  upgradeAttackInstance(a3);
  upgradeAttackInstance(b3);
  const fusedLv3 = fuseAttackInstances(a3, b3, 'fused_lv3', 1, new Set(), 8, 1.15, false);
  assert.equal(fusedLv3.ok, true);
  if (fusedLv1.ok && fusedLv3.ok) {
    assert.ok(fusedLv3.result.damage > fusedLv1.result.damage);
    assert.ok(fusedLv3.result.payloads.includes('fire'));
    assert.ok(fusedLv3.result.payloads.includes('shock'));
    assert.ok(fusedLv3.result.payloads.length >= 2, 'Hybrid inherits stacked payloads');

    // Re-fusion unlocked in Free Roam mode merges chains cleanly
    const c = createAttackInstance('cryo_lance', 'chain_c');
    const chained = fuseAttackInstances(fusedLv3.result, c, 'fused_chain', 1, new Set(), 12, 1.0, true);
    assert.equal(chained.ok, true);
    if (chained.ok) {
      assert.equal(chained.result.fusionTier, 2);
      assert.ok(chained.result.payloads.includes('freeze'));
    }
  }
});
