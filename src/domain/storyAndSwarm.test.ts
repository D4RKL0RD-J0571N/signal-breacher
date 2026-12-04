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
import { ARENA_HEIGHT, ARENA_WIDTH, CORE_X, CORE_Y } from '../renderer/rendererTypes';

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

test('Galaga squadron waves transition through entry -> hold -> dive within 1280x720 bounds', () => {
  const engine = new SignalBreacherEngine(8080);
  engine.startRun('op_architect'); // Uses drones around Core; keeps outer squadrons visible

  // Step through staggered entry + formation hold + dive telegraph + dive attack (~8 seconds)
  for (let i = 0; i < 180; i++) {
    engine.step(0.05);
  }

  const frame = engine.getRenderFrame();
  assert.equal(ARENA_WIDTH, 1280);
  assert.equal(ARENA_HEIGHT, 720);
  assert.ok(frame.nodes.count >= 2);
  for (let i = 0; i < frame.nodes.count; i++) {
    assert.ok(frame.nodes.x[i] >= 0 && frame.nodes.x[i] <= ARENA_WIDTH);
    assert.ok(frame.nodes.y[i] >= 0 && frame.nodes.y[i] <= ARENA_HEIGHT);
  }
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
