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
import { LayeredWeaponComposer } from './layeredWeaponComposer';
import { buildFallbackWeaponRecipe, computeVisualRecipeKey } from './weaponLayerRegistry';

test('ASSET_SLOT_DEFINITIONS covers every enemy, operator, attack, decoration, and curated evolution', () => {
  assert.equal(ASSET_SLOT_DEFINITIONS.length, 37);
  assert.ok(ASSET_SLOT_MAP.has('void_bolt'));
  assert.ok(ASSET_SLOT_MAP.has('relay_ai_portrait'));
  assert.ok(ASSET_SLOT_MAP.has('decor_relay_pylon'));
  assert.ok(ASSET_SLOT_MAP.has('decor_nav_beacon'));
  assert.ok(ASSET_SLOT_MAP.has('decor_orbital_debris'));
  assert.ok(ASSET_SLOT_MAP.has('decor_nebula_cloud'));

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
  assert.equal(resolveSlotUrl('boss_nullifier', overrides), './assets/nanobanana/boss_nullifier.png');

  const json = exportAssetManifestJson(overrides);
  const imported = importAssetManifestJson(json);
  assert.equal(imported.ok, true);
  if (imported.ok) {
    assert.equal(imported.overrides.customUrls.breach_core, 'data:image/png;base64,AAAA');
    assert.deepEqual(imported.overrides.disabledSlots, ['enemy_square']);
  }

  const legacyManifest = importAssetManifestJson(
    JSON.stringify({
      version: 1,
      customUrls: { breach_core: '/assets/nanobanana/breach_core.png' },
      disabledSlots: [],
    })
  );
  assert.equal(legacyManifest.ok, true);
  if (legacyManifest.ok) {
    assert.equal(
      legacyManifest.overrides.customUrls.breach_core,
      './assets/nanobanana/breach_core.png'
    );
  }

  const bad = importAssetManifestJson('{"version": 99}');
  assert.equal(bad.ok, false);
});

test('LayeredWeaponComposer generates & caches deterministic layered weapon SVG URLs', () => {
  const composer = new LayeredWeaponComposer();
  const recipeA = buildFallbackWeaponRecipe('turret_volley', '#F59E0B', ['mod_rapid', 'mod_homing'], 2);
  const recipeB = buildFallbackWeaponRecipe('turret_volley', '#F59E0B', ['mod_homing', 'mod_rapid'], 2);

  assert.equal(computeVisualRecipeKey(recipeA), computeVisualRecipeKey(recipeB));

  const url1 = composer.getRecipeIconUrl(recipeA, ['#67E8F9', '#FB923C']);
  const url2 = composer.getRecipeIconUrl(recipeB, ['#67E8F9', '#FB923C']);
  assert.equal(url1, url2);
  assert.ok(url1.startsWith('data:image/svg+xml;utf8,'));
});
