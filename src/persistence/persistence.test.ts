import test from 'node:test';
import assert from 'node:assert/strict';
import { UPGRADE_NODES } from './../domain/breachDomain';
import {
  LEGACY_STORAGE_KEY,
  STORAGE_KEY,
  createDefaultSaveProfile,
  createDefaultSettings,
  createDefaultKeyBindings,
  fitAspect16By9,
  loadSaveProfile,
  migrateLegacyV1Profile,
  sanitizeSettings,
  type LegacyV1SaveProfile,
  type MinimalStorage,
} from './settingsStore';
import {
  ACHIEVEMENTS,
  evaluateAchievements,
  exportCloudSaveEnvelope,
  importCloudSaveEnvelope,
} from './cloudSaveBridge';

function createMemoryStorage(): MinimalStorage {
  const map = new Map<string, string>();
  return {
    getItem: (k) => map.get(k) ?? null,
    setItem: (k, v) => map.set(k, v),
    removeItem: (k) => map.delete(k),
  };
}

test('fitAspect16By9 locks stage strictly to 16:9 within any container', () => {
  const wide = fitAspect16By9(1920, 900);
  assert.equal(wide.height, 900);
  assert.equal(wide.width, 1600);

  const tall = fitAspect16By9(800, 900);
  assert.equal(tall.width, 800);
  assert.equal(tall.height, 450);

  const clean = sanitizeSettings({
    masterVolume: 5,
    screenShakePct: -20,
    viewMode: 'theater',
    themeId: 'titanium_aerospace',
  });
  assert.equal(clean.masterVolume, 1);
  assert.equal(clean.screenShakePct, 0);
  assert.equal(clean.viewMode, 'theater');
  assert.equal(clean.themeId, 'titanium_aerospace');
  assert.equal(sanitizeSettings({ themeId: 'non_existent' as never }).themeId, 'carbon_amber');
  assert.equal(createDefaultSettings().themeId, 'carbon_amber');
  assert.equal(createDefaultSettings().touchControls, 'auto');
  assert.equal(sanitizeSettings({ touchControls: 'always' }).touchControls, 'always');
  assert.equal(sanitizeSettings({ touchControls: 'bad' as never }).touchControls, 'auto');
});

test('Legacy v1 profile migrates non-destructively to v2 with 100% shard refund', () => {
  const storage = createMemoryStorage();
  const legacyV1: LegacyV1SaveProfile = {
    version: 1,
    walletShards: 50,
    runNumber: 4,
    bestNodesCleared: 28,
    bestShardsInRun: 80,
    lifetimeNodesCleared: 110,
    upgradeLevels: { sb_radius: 2 }, // spent 12 + 17 = 29 shards
    unlockedAchievements: ['sb_first_breach'],
    settings: createDefaultSettings(),
    keyBindings: createDefaultKeyBindings(),
  };

  storage.setItem(LEGACY_STORAGE_KEY, JSON.stringify(legacyV1));
  const loaded = loadSaveProfile(storage);

  assert.equal(loaded.version, 2);
  assert.equal(loaded.walletShards, 79); // 50 + 29 refunded
  assert.equal(loaded.runNumber, 4);
  assert.equal(loaded.migratedFromV1, true);
  assert.ok(storage.getItem(STORAGE_KEY) !== null);
  assert.ok(storage.getItem(LEGACY_STORAGE_KEY) !== null, 'Legacy v1 backup is preserved');
});

test('FNV-1a Cloud Save v2 round-trips, migrates v1 envelopes, and rejects tampered payloads', () => {
  const profile = createDefaultSaveProfile();
  profile.walletShards = 420;
  profile.runNumber = 5;
  profile.victories = 2;
  profile.researchLevels = { res_arsenal_calibration: 1 };
  profile.codex.fusions = ['evo_tesla_escorts'];
  profile.unlockedAchievements = ['sb_first_breach', 'sb_first_victory'];

  const envelope = exportCloudSaveEnvelope(profile, '2026-12-03T12:00:00.000Z');
  assert.equal(envelope.schemaVersion, 2);
  assert.equal(envelope.appId, 2910410);
  assert.equal(envelope.gameId, 'signal_breacher');
  assert.equal(envelope.checksum.length, 8);

  const imported = importCloudSaveEnvelope(JSON.stringify(envelope));
  assert.equal(imported.ok, true);
  if (imported.ok) {
    assert.equal(imported.profile.walletShards, 420);
    assert.equal(imported.profile.victories, 2);
    assert.equal(imported.profile.researchLevels.res_arsenal_calibration, 1);
    assert.deepEqual(imported.profile.codex.fusions, ['evo_tesla_escorts']);
  }

  // Tamper walletShards -> rejected
  const tampered = structuredClone(envelope);
  tampered.payload.walletShards = 999999;
  const tamperRes = importCloudSaveEnvelope(JSON.stringify(tampered));
  assert.equal(tamperRes.ok, false);

  // Wrong gameId -> rejected
  const wrongGame = { ...envelope, gameId: 'other_game' };
  const wrongGameRes = importCloudSaveEnvelope(JSON.stringify(wrongGame));
  assert.equal(wrongGameRes.ok, false);

  // Legacy v1 migration helper
  const v1Migrated = migrateLegacyV1Profile({
    version: 1,
    walletShards: 10,
    upgradeLevels: { sb_damage: 1 }, // 14 shards
  });
  assert.equal(v1Migrated.walletShards, 24);
});

test('All 8 Roguelite Achievements unlock at exact thresholds', () => {
  assert.equal(ACHIEVEMENTS.length, 8);

  const empty = evaluateAchievements({
    runNumber: 0,
    nodesClearedThisRun: 0,
    shardsEarnedThisRun: 0,
    lifetimeNodesCleared: 0,
    victories: 0,
    overdriveVictory: false,
    discoveredFusionsCount: 0,
    researchLevels: {},
    previouslyUnlocked: [],
  });
  assert.equal(empty.unlocked.length, 0);

  const allResearch: Record<string, number> = {};
  for (const n of UPGRADE_NODES) allResearch[n.upgradeId] = 1;

  const full = evaluateAchievements({
    runNumber: 3,
    nodesClearedThisRun: 28,
    shardsEarnedThisRun: 120,
    lifetimeNodesCleared: 250,
    victories: 1,
    overdriveVictory: true,
    discoveredFusionsCount: 1,
    researchLevels: allResearch,
    previouslyUnlocked: [],
  });

  assert.equal(full.unlocked.length, 8);
  assert.equal(full.newlyUnlocked.length, 8);
});
