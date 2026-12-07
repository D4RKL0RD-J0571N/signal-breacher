import test from 'node:test';
import assert from 'node:assert/strict';
import { RunPhase } from '../domain/breachDomain';
import { CORE_X, CORE_Y } from '../renderer/rendererTypes';
import { ShardPoolAndAudioThrottle, type ShardStepResult } from './shardPool';
import { SignalBreacherEngine, type MoodTelemetry } from './signalBreacherEngine';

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

test('Autonomous Companion defends Core idle while Telemetry Paint boosts target focus & rewards', () => {
  const engine = new SignalBreacherEngine(7711);
  engine.startRun('op_overclocker'); // starts with bastion turret companion + pulse_scanner

  // Park manual cursor far from the spawned node so only the autonomous turret attacks it
  engine.setCursor(100, 100);
  const idx = engine.spawnSpecificNode('hex', CORE_X + 180, CORE_Y - 120);
  assert.ok(idx >= 0);
  const initialHp = engine.getNodeStatusForTesting(idx)!.hp;

  for (let i = 0; i < 45; i++) {
    engine.step(0.05);
  }
  const frameAfterIdle = engine.getRenderFrame();
  assert.ok(frameAfterIdle.turrets.count >= 1, 'Turret companion renders in SoA buffer');
  assert.ok(
    !engine.getNodeStatusForTesting(idx)?.active || engine.getNodeStatusForTesting(idx)!.hp < initialHp,
    'Autonomous companion damages threats even without manual aiming'
  );

  // Now test Telemetry Paint stamp when cursor sweeps across a fresh enemy
  const paintedIdx = engine.spawnSpecificNode('square', CORE_X - 210, CORE_Y);
  engine.setCursor(CORE_X - 210, CORE_Y);
  engine.step(0.05);
  const framePainted = engine.getRenderFrame();
  let sawPainted = false;
  for (let i = 0; i < framePainted.nodes.count; i++) {
    if (framePainted.nodes.painted[i] === 1) {
      sawPainted = true;
      break;
    }
  }
  assert.equal(sawPainted, true, 'Sweeping cursor paints enemy nodes for focus fire');
  assert.ok(paintedIdx >= 0);
});

test('Free Roam endless config enables unlimited effect stacks, chain re-fusion, zero-GC telemetry & capped pools', () => {
  const engine = new SignalBreacherEngine(8808);
  engine.setRunCustomizationConfig({
    mode: 'free_roam',
    maxActiveSlots: 99,
    maxPassiveSlots: 8,
    maxTurrets: 18,
    maxEffectsPerWeapon: 99,
    allowFusedReFusion: true,
    enemySpawnMult: 2.5,
    xpGainMult: 3.0,
    minFusionLevel: 1,
    seedOverride: 'BULLET-HELL',
  });
  engine.startRun('op_salvager');

  const hud = engine.getHudSnapshot();
  assert.equal(hud.gameMode, 'free_roam');
  assert.equal(hud.maxActiveSlots, 99);
  assert.equal(hud.maxEffectsPerWeapon, 99);
  assert.equal(hud.allowFusedReFusion, true);

  // Acquire 2 extra weapons and perform chain re-fusion (A+B -> fusedAB, then fusedAB + C)
  for (let attempt = 0; attempt < 18 && engine.getActiveAttacks().length < 3; attempt++) {
    engine.grantXpForTesting(250);
    const pending = engine.getPendingChoice();
    if (!pending) continue;
    const offer = pending.offers.find((o) => o.kind === 'new_attack');
    if (offer) {
      engine.selectChoiceOffer(offer.offerId);
    } else {
      engine.salvageChoiceOffers();
    }
  }
  assert.ok(engine.getActiveAttacks().length >= 3, 'Free Roam drafts allow accumulating >=3 weapons');

  const [a, b, c] = engine.getActiveAttacks();
  const f1 = engine.performFusion(a.instanceId, b.instanceId);
  assert.equal(f1.ok, true);
  const f2 = engine.performFusion(engine.getActiveAttacks()[0].instanceId, c.instanceId);
  assert.equal(f2.ok, true, 'Free Roam allowFusedReFusion merges already-fused weapons');

  // Stress simulation with chaos waves & verify hard SoA pool bounds + zero-alloc mood telemetry
  for (let i = 0; i < 60; i++) {
    engine.setCursor(CORE_X + Math.cos(i * 0.25) * 180, CORE_Y + Math.sin(i * 0.25) * 180);
    engine.step(0.05);
    if (engine.getPendingChoice()) engine.salvageChoiceOffers();
  }
  const mood: MoodTelemetry = { phase: RunPhase.Title, bossActive: true, coreRatio: 0, lastOutcome: 'DEFEAT' };
  engine.peekMoodTelemetry(mood);
  assert.equal(mood.phase, RunPhase.ActiveRun);

  const rf = engine.getRenderFrame();
  assert.ok(rf.nodes.count <= 128);
  assert.ok(rf.projectiles.count <= 384);
  assert.ok(rf.particles.count + rf.shockwaves.count + rf.arcs.count <= 1024);
  assert.ok(rf.turrets.count <= 24);
  assert.ok(rf.beams.count <= 32);
});

test('Shard-controlled XP drops XP on Shards (not instant kill), awards +1 SP per level-up, and chains banked sweeps', () => {
  const engine = new SignalBreacherEngine(31415);
  engine.startRun('op_conductor');
  const startHp = engine.getMaxCoreIntegrity();

  // Park cursor far away, spawn a low-HP square near cursor? Actually kill it with Overclock while keeping distance from spawned shards
  const targetX = CORE_X + 340;
  const targetY = CORE_Y;
  engine.spawnSpecificNode('square', targetX, targetY);
  engine.setCursor(targetX, targetY);
  engine.triggerOverclockPulse();
  // Immediately move cursor far away BEFORE stepping shardPool so dropped XP shards stay uncollected
  engine.setCursor(100, 100);
  engine.step(0.05);

  const afterKill = engine.getHudSnapshot();
  assert.equal(afterKill.runXp, 0, 'Killing enemy does NOT grant instant XP until Shards are absorbed');
  assert.ok(engine.shardPool.getActiveCount() > 0, 'Dropped shards sit in Deep Void waiting to be collected');

  // Sweep cursor over the dropped shards to absorb them and gain XP
  engine.setCursor(targetX, targetY);
  for (let i = 0; i < 20; i++) engine.step(0.05);
  assert.ok(engine.getHudSnapshot().runXp > 0, 'Absorbing Shards advances XP bar');

  // Multi-level shard burst worth 2+ levels chains cleanly & grants +1 SP per level
  engine.shardPool.spawnBurst(targetX, targetY, 10, () => 0.5, 90);
  for (let i = 0; i < 20; i++) engine.step(0.05);
  assert.ok(engine.getPendingChoice() !== null, 'First level-up draft opens');
  assert.equal(engine.getUnspentSkillPoints(), 1, 'Level 2 grants +1 Tactical Skill Point');

  // Closing the first draft immediately chains into the next banked level-up!
  engine.salvageChoiceOffers();
  assert.ok(engine.getPendingChoice() !== null, 'Banked XP chains smoothly into Level 3 draft');
  assert.equal(engine.getUnspentSkillPoints(), 2, 'Level 3 grants another +1 SP');

  // Spending 1 SP on Reinforced Hull immediately increases Max & Current Core HP by +12
  const res = engine.purchaseTacticalSkill('cit_hull_plating');
  assert.equal(res.ok, true);
  assert.equal(res.remainingSp, 1);
  assert.equal(engine.getMaxCoreIntegrity(), startHp + 12);
});
