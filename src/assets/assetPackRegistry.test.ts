import test from 'node:test';
import assert from 'node:assert/strict';
import {
  ATTACK_DEFINITIONS,
  FUSION_RECIPES,
  OPERATOR_DEFINITIONS,
} from '../domain/rogueliteContent';
import type { NodeArchetype } from '../domain/breachDomain';
import {
  ASSET_SLOT_DEFINITIONS,
  ASSET_SLOT_MAP,
  archetypeToAssetSlot,
  attackIdToAssetSlot,
  createEmptyAssetOverrides,
  exportAssetManifestJson,
  importAssetManifestJson,
  operatorIdToAssetSlot,
  resolveSlotUrl,
} from './assetPackRegistry';

test('ASSET_SLOT_DEFINITIONS covers every enemy, operator, attack, and curated evolution', () => {
  assert.equal(ASSET_SLOT_DEFINITIONS.length, 31);

  const archetypes: NodeArchetype[] = [
    'square',
    'hex',
    'gold',
    'corruptor',
    'elite_aegis',
    'elite_vortex',
    'boss_nullifier',
  ];
  for (const arch of archetypes) {
    assert.ok(ASSET_SLOT_MAP.has(archetypeToAssetSlot(arch)));
  }

  for (const op of OPERATOR_DEFINITIONS) {
    assert.ok(ASSET_SLOT_MAP.has(operatorIdToAssetSlot(op.id)));
  }

  for (const atk of ATTACK_DEFINITIONS) {
    assert.ok(ASSET_SLOT_MAP.has(attackIdToAssetSlot(atk.id)));
  }

  for (const evo of FUSION_RECIPES) {
    assert.ok(ASSET_SLOT_MAP.has(attackIdToAssetSlot(evo.id)));
  }
});

test('AssetOverrideStore supports custom URLs, per-slot SDF disable, and manifest import/export', () => {
  const overrides = createEmptyAssetOverrides();
  overrides.customUrls.breach_core = 'data:image/png;base64,AAAA';
  overrides.disabledSlots = ['enemy_square'];

  assert.equal(resolveSlotUrl('breach_core', overrides), 'data:image/png;base64,AAAA');
  assert.equal(resolveSlotUrl('enemy_square', overrides), null);
  assert.equal(resolveSlotUrl('boss_nullifier', overrides), '/assets/nanobanana/boss_nullifier.png');

  const json = exportAssetManifestJson(overrides);
  const imported = importAssetManifestJson(json);
  assert.equal(imported.ok, true);
  if (imported.ok) {
    assert.equal(imported.overrides.customUrls.breach_core, 'data:image/png;base64,AAAA');
    assert.deepEqual(imported.overrides.disabledSlots, ['enemy_square']);
  }

  const bad = importAssetManifestJson('{"version": 99}');
  assert.equal(bad.ok, false);
});
