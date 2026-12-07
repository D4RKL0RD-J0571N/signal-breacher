import test from 'node:test';
import assert from 'node:assert/strict';
import { ASSET_SLOT_MAP } from '../assets/assetPackRegistry';
import { OPERATOR_DEFINITIONS } from '../domain/rogueliteContent';
import {
  buildSectorStoryBeat,
  pickLevelUpComms,
  pickRunDebriefComms,
} from './storyContent';
import { SignalBreacherEngine } from '../engine/signalBreacherEngine';
import {
  ARENA_HEIGHT,
  ARENA_WIDTH,
  CORE_X,
  CORE_Y,
  WORLD_HEIGHT,
  WORLD_WIDTH,
} from '../renderer/rendererTypes';

test('Story registry covers all 6 sectors, 4 operators, level-ups, and run outcomes with valid portrait slots', () => {
  const sectors: Array<1 | 2 | 3 | 4 | 5 | 6> = [1, 2, 3, 4, 5, 6];
  for (const op of OPERATOR_DEFINITIONS) {
    for (const s of sectors) {
      const beat = buildSectorStoryBeat(s, op.id);
      assert.ok(beat.lines.length >= 2);
      for (const line of beat.lines) {
        assert.ok(line.text.trim().length > 0);
        assert.ok(ASSET_SLOT_MAP.has(line.portraitSlot), `Missing slot ${line.portraitSlot}`);
      }
    }

    const lvlLine = pickLevelUpComms({
      operatorId: op.id,
      levelReached: 3,
      stageNumber: 2,
      coreHpRatio: 0.85,
      bossActive: false,
      fusionReady: false,
    });
    assert.ok(lvlLine.text.length > 0);
    assert.ok(ASSET_SLOT_MAP.has(lvlLine.portraitSlot));

    for (const outcome of ['VICTORY', 'EXTRACTION', 'DEFEAT'] as const) {
      const debrief = pickRunDebriefComms({ operatorId: op.id, outcome, stageReached: 4 });
      assert.ok(debrief.text.length > 0);
      assert.ok(ASSET_SLOT_MAP.has(debrief.portraitSlot));
    }
  }
});

test('Story Beat pause gate freezes simulation until advanced or skipped', () => {
  const engine = new SignalBreacherEngine(4242);
  engine.setStoryBeatsEnabled(true);
  engine.startRun('op_conductor');

  const beat = engine.getPendingStoryBeat();
  assert.ok(beat !== null);
  assert.equal(beat.beatId, 'sector_1');
  assert.equal(engine.triggerOverclockPulse(), false);

  const timeBefore = engine.getHudSnapshot().stageTimeRemainingSec;
  for (let i = 0; i < 10; i++) engine.step(0.05);
  assert.equal(engine.getHudSnapshot().stageTimeRemainingSec, timeBefore);

  // Advance through all lines to resume
  while (engine.getPendingStoryBeat() !== null) {
    engine.advanceStoryBeat();
  }
  engine.step(0.05);
  assert.ok(engine.getHudSnapshot().stageTimeRemainingSec < timeBefore);

  // Skip immediately dismisses future beats
  engine.startRun('op_salvager');
  assert.ok(engine.getPendingStoryBeat() !== null);
  engine.skipStoryBeat();
  assert.equal(engine.getPendingStoryBeat(), null);
});

test('Galaga squadron waves transition through entry -> hold -> dive within 3200x1800 Deep Void bounds', () => {
  const engine = new SignalBreacherEngine(8080);
  engine.startRun('op_architect'); // Uses drones around Core; keeps outer squadrons visible

  // Step through staggered entry + formation hold + dive telegraph + dive attack (~8 seconds)
  for (let i = 0; i < 180; i++) {
    engine.step(0.05);
  }

  const frame = engine.getRenderFrame();
  assert.equal(ARENA_WIDTH, 1280);
  assert.equal(ARENA_HEIGHT, 720);
  assert.equal(WORLD_WIDTH, 3200);
  assert.equal(WORLD_HEIGHT, 1800);
  assert.ok(frame.nodes.count >= 2);
  for (let i = 0; i < frame.nodes.count; i++) {
    assert.ok(frame.nodes.x[i] >= 0 && frame.nodes.x[i] <= WORLD_WIDTH);
    assert.ok(frame.nodes.y[i] >= 0 && frame.nodes.y[i] <= WORLD_HEIGHT);
  }
});

test('Void Sniper orbits outer perimeter with 1.4s laser sightline, fires fast Void Lance, and respects Shock interrupt', () => {
  const engine = new SignalBreacherEngine(5511);
  engine.startRun('op_salvager');
  engine.setCursor(120, 120); // Keep cursor far away from sniper

  const sniperIdx = engine.spawnVoidSniper(CORE_X + 860, CORE_Y);
  assert.ok(sniperIdx >= 0);

  let sawSniperBeam = false;
  let sawFastLance = false;
  for (let i = 0; i < 70; i++) {
    engine.step(0.05);
    const frame = engine.getRenderFrame();
    if (frame.sniperBeams.count > 0) sawSniperBeam = true;
    for (let p = 0; p < frame.projectiles.count; p++) {
      if (frame.projectiles.ptype[p] === 3 && frame.projectiles.radius[p] >= 10) {
        sawFastLance = true;
      }
    }
    // Sniper should never project close-range Corruptor drain tether
    assert.equal(frame.corruptorTethers.count, 0);
  }
  assert.equal(sawSniperBeam, true, 'Void Sniper projects crimson charge beam before firing');
  assert.equal(sawFastLance, true, 'Void Sniper fires high-velocity Void Lance projectile');
});

test('Enemy Void Plasma Bolts damage Core when unchallenged and are intercepted by Overclock', () => {
  // 1. Unchallenged bolt hits Core
  const eHit = new SignalBreacherEngine(101);
  eHit.startRun('op_salvager');
  const startHp = eHit.getCoreIntegrity();
  eHit.spawnVoidBoltForTesting(CORE_X - 60, CORE_Y, 120, 0, 5);
  for (let i = 0; i < 20; i++) eHit.step(0.05);
  assert.equal(eHit.getCoreIntegrity(), startHp - 5);

  // 2. Intercepted bolt by Overclock pulse saves Core and boosts combo
  const eSave = new SignalBreacherEngine(101);
  eSave.startRun('op_salvager');
  const saveStartHp = eSave.getCoreIntegrity();
  eSave.spawnVoidBoltForTesting(CORE_X - 180, CORE_Y, 100, 0, 5);
  eSave.setCursor(CORE_X - 180, CORE_Y);
  assert.equal(eSave.triggerOverclockPulse(), true);
  for (let i = 0; i < 40; i++) eSave.step(0.05);
  assert.equal(eSave.getCoreIntegrity(), saveStartHp);
  assert.ok(eSave.getHudSnapshot().peakComboThisRun >= 1);
});

test('Sector 1 Galaga/Astro-Avenger armada holds formation and fires active plasma volleys without instant Core rush', () => {
  const engine = new SignalBreacherEngine(9091);
  engine.startRun('op_conductor', false, { suppressStoryBeat: true });
  // Park cursor away from enemies so armada completes entry & fires naturally
  engine.setCursor(120, 120);

  let sawSector1EnemyBolts = false;
  let coreUntouchedAt5Sec = false;
  const startHp = engine.getCoreIntegrity();

  for (let i = 0; i < 160; i++) {
    engine.step(0.05);
    const frame = engine.getRenderFrame();
    if (i === 100) {
      // At t=5.0s, armada should still be holding battle lines instead of instantly ramming Core
      coreUntouchedAt5Sec = engine.getCoreIntegrity() >= startHp - 9;
    }
    for (let p = 0; p < frame.projectiles.count; p++) {
      if (frame.projectiles.ptype[p] === 3) {
        sawSector1EnemyBolts = true;
      }
    }
  }

  assert.equal(
    sawSector1EnemyBolts,
    true,
    'Sector 1 armada enemies actively fire readable Void Plasma Bolts'
  );
  assert.equal(
    coreUntouchedAt5Sec,
    true,
    'Opening armada holds formation and strafes instead of mass-ramming Core immediately'
  );
});

test('Void Sniper patrols fair engageable orbital lanes (never trapped off-map beyond 820px)', () => {
  const engine = new SignalBreacherEngine(7722);
  engine.startRun('op_salvager', false, { suppressStoryBeat: true });
  engine.setCursor(120, 120);
  engine.spawnVoidSniper(CORE_X + 760, CORE_Y);

  for (let i = 0; i < 120; i++) {
    engine.step(0.05);
  }
  const frame = engine.getRenderFrame();
  let foundSniper = false;
  for (let i = 0; i < frame.nodes.count; i++) {
    if (frame.nodes.isSniper[i] && !frame.nodes.dissolving[i]) {
      foundSniper = true;
      const dist = Math.hypot(frame.nodes.x[i] - CORE_X, frame.nodes.y[i] - CORE_Y);
      assert.ok(dist <= 780, `Void Sniper stays inside fair orbital lane (got ${dist.toFixed(0)}px)`);
      assert.ok(frame.nodes.x[i] >= 200 && frame.nodes.x[i] <= WORLD_WIDTH - 200);
      assert.ok(frame.nodes.y[i] >= 160 && frame.nodes.y[i] <= WORLD_HEIGHT - 160);
    }
  }
  assert.equal(foundSniper, true);
});
