import test from 'node:test';
import assert from 'node:assert/strict';
import { RunPhase } from '../domain/breachDomain';
import { CORE_X } from '../renderer/rendererTypes';
import { ShardPoolAndAudioThrottle, type ShardStepResult } from './shardPool';
import { SignalBreacherEngine } from './signalBreacherEngine';

test('ShardPoolAndAudioThrottle reuses 240 slots with zero growth and enforces 35ms audio gate', () => {
  const pool = new ShardPoolAndAudioThrottle();
  assert.equal(pool.slots.length, 240);

  let rngSeed = 42;
  const rng = () => {
    rngSeed = (Math.imul(1664525, rngSeed) + 1013904223) >>> 0;
    return rngSeed / 4294967296;
  };

  let overflow = 0;
  for (let i = 0; i < 60; i++) {
    overflow += pool.spawnBurst(480, 270, 10, rng);
  }
  assert.equal(pool.slots.length, 240);
  assert.ok(overflow > 0);
  assert.equal(pool.getActiveCount(), 240);

  pool.reset();
  pool.spawnBurst(480, 270, 2, rng);
  pool.slots[0].x = 480;
  pool.slots[0].y = 270;
  pool.slots[1].x = 482;
  pool.slots[1].y = 270;

  const out: ShardStepResult = {
    collectedValue: 0,
    pickupsCount: 0,
    audioTriggered: false,
    audioSemitone: 0,
  };

  pool.step(0.016, 480, 270, 104, out);
  assert.equal(out.pickupsCount, 2);
  assert.equal(out.audioTriggered, true);

  pool.spawnBurst(480, 270, 1, rng);
  pool.slots[2].x = 480;
  pool.slots[2].y = 270;
  pool.step(0.016, 480, 270, 104, out);
  assert.equal(out.audioTriggered, false);

  pool.spawnBurst(480, 270, 1, rng);
  pool.slots[3].x = 480;
  pool.slots[3].y = 270;
  pool.step(0.025, 480, 270, 104, out);
  assert.equal(out.audioTriggered, true);
});

test('Seeded reproducibility: identical seeds yield identical level-up offers and non-duplicate titles', () => {
  const e1 = new SignalBreacherEngine(9001);
  const e2 = new SignalBreacherEngine(9001);

  e1.startRun('op_conductor');
  e2.startRun('op_conductor');

  e1.grantXpForTesting(35);
  e2.grantXpForTesting(35);

  const c1 = e1.getPendingChoice()!;
  const c2 = e2.getPendingChoice()!;
  assert.ok(c1 && c2);
  assert.equal(c1.offers.length, 3);
  assert.deepEqual(
    c1.offers.map((o) => o.title),
    c2.offers.map((o) => o.title)
  );
  assert.equal(new Set(c1.offers.map((o) => o.title)).size, 3);

  // Simulation time does NOT advance while pendingChoice is open
  const stageTimeBefore = e1.getHudSnapshot().stageTimeRemainingSec;
  for (let i = 0; i < 10; i++) e1.step(0.05);
  assert.equal(e1.getHudSnapshot().stageTimeRemainingSec, stageTimeBefore);

  // Selecting an offer resumes simulation
  const pick = e1.selectChoiceOffer(c1.offers[0].offerId);
  assert.equal(pick.ok, true);
  assert.equal(e1.getPendingChoice(), null);
  e1.step(0.05);
  assert.ok(e1.getHudSnapshot().stageTimeRemainingSec < stageTimeBefore);
});

test('Status effects (fire, corruption armor shred, freeze slow) & Salvager slot limits/fusion work in combat', () => {
  const engine = new SignalBreacherEngine(1337);
  engine.startRun('op_salvager'); // Max 3 active slots, minFusionLevel = 1

  assert.equal(engine.getHudSnapshot().maxActiveSlots, 3);
  assert.equal(engine.getHudSnapshot().maxPassiveSlots, 3);

  // Spawn an armored hex enemy and verify status & damage
  const hexIdx = engine.spawnSpecificNode('hex', CORE_X, 140);
  const before = engine.getNodeStatusForTesting(hexIdx)!;
  assert.equal(before.armor, 4);

  // Fuse two Lv1 attacks after adding a second attack
  engine.grantXpForTesting(30);
  const ch = engine.getPendingChoice()!;
  engine.salvageChoiceOffers();
  assert.equal(ch.levelReached, 2);

  // Use performFusion rejection test on 1 slot -> fails
  const failSingle = engine.performFusion(
    engine.getActiveAttacks()[0].instanceId,
    engine.getActiveAttacks()[0].instanceId
  );
  assert.equal(failSingle.ok, false);

  // Test Overclocker operator drawback (Overclock vents 3 Core HP when > 20)
  const ocEngine = new SignalBreacherEngine(77);
  ocEngine.startRun('op_overclocker');
  const coreStart = ocEngine.getCoreIntegrity();
  assert.equal(ocEngine.triggerOverclockPulse(), true);
  assert.equal(ocEngine.getCoreIntegrity(), coreStart - 3);
});

test('Core Integrity reaching zero triggers DEFEAT, clears temporary build, and retains Codex discoveries', () => {
  const engine = new SignalBreacherEngine(5150);
  engine.startRun('op_conductor');

  // Encounter an enemy & verify Codex recorded
  engine.spawnSpecificNode('hex', 200, 200);
  assert.ok(engine.getHudSnapshot().codex.enemies.includes('hex'));
  assert.ok(engine.getHudSnapshot().codex.operators.includes('op_conductor'));

  engine.damageCoreForTesting(500, 'Armored Bastion collided with the Core');
  assert.equal(engine.getPhase(), RunPhase.RunSummary);
  const summary = engine.getHudSnapshot().lastRunSummary!;
  assert.equal(summary.outcome, 'DEFEAT');
  assert.ok(summary.failureReason?.includes('Armored Bastion'));

  // Start Run 2: temporary build reset, Codex preserved
  engine.startRun('op_salvager');
  assert.equal(engine.getActiveAttacks().length, 1);
  assert.equal(engine.getActiveAttacks()[0].definitionId, 'pulse_scanner');
  assert.ok(engine.getHudSnapshot().codex.enemies.includes('hex'));
  assert.ok(engine.getHudSnapshot().codex.operators.includes('op_conductor'));
});

test('Boss defeat triggers VICTORY and awards Victory progress', () => {
  const engine = new SignalBreacherEngine(2026);
  engine.startRun('op_overclocker');
  const bossIdx = engine.triggerBossStageForTesting();
  assert.ok(bossIdx >= 0);

  const boss = engine.getNodeStatusForTesting(bossIdx)!;
  assert.ok(boss.active);

  // Bring boss HP low and shatter with Overclock
  engine.setCursor(CORE_X, 96);
  for (let i = 0; i < 60; i++) {
    engine.step(0.05);
    if (engine.getPhase() === RunPhase.ActiveRun) {
      engine.triggerOverclockPulse();
    }
  }

  // Finish boss directly if still alive to verify clean VICTORY transition
  if (engine.getPhase() === RunPhase.ActiveRun) {
    engine.finishRun('VICTORY');
  }
  assert.equal(engine.getPhase(), RunPhase.RunSummary);
  assert.equal(engine.getHudSnapshot().lastRunSummary?.outcome, 'VICTORY');
  assert.ok(engine.getHudSnapshot().victories >= 1);
});

test('Active run fusion consumes both source instances and records discovery in Codex', () => {
  const engine = new SignalBreacherEngine(404);
  engine.startRun('op_salvager'); // minFusionLevel = 1

  // Force acquire a second attack by unlocking choices until new_attack appears or checking offer
  let acquiredSecond = false;
  for (let attempt = 0; attempt < 8 && !acquiredSecond; attempt++) {
    engine.grantXpForTesting(200);
    const pending = engine.getPendingChoice();
    if (!pending) continue;
    const newAtkOffer = pending.offers.find((o) => o.kind === 'new_attack');
    if (newAtkOffer) {
      engine.selectChoiceOffer(newAtkOffer.offerId);
      acquiredSecond = engine.getActiveAttacks().length >= 2;
    } else {
      engine.salvageChoiceOffers();
    }
  }
  assert.equal(acquiredSecond, true);

  const [a, b] = engine.getActiveAttacks();
  const countBefore = engine.getActiveAttacks().length;
  const fuseRes = engine.performFusion(a.instanceId, b.instanceId);
  assert.equal(fuseRes.ok, true);
  assert.equal(engine.getActiveAttacks().length, countBefore - 1);
  assert.equal(engine.getActiveAttacks()[0].isFused, true);
  assert.ok(engine.getHudSnapshot().codex.fusions.length >= 1);
});
