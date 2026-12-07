import test from 'node:test';
import assert from 'node:assert/strict';
import { createEmptyAssetOverrides } from '../assets/assetPackRegistry';
import {
  createDefaultDecorations,
  sanitizeDecorations,
} from '../decorations/decorationRegistry';
import { buildSectorStoryBeat } from '../domain/storyContent';
import { exportModPackJson, importModPackJson } from '../editor/modPackCodec';
import { EffectsManager, MAX_PARTICLES } from '../effects/effectsManager';
import { SignalBreacherEngine } from '../engine/signalBreacherEngine';
import { LOCALES, sanitizeLocale, translate } from '../i18n/i18n';
import type { TranslationDictionary } from '../i18n/types';
import {
  CAMERA_MAX_ZOOM,
  CAMERA_MIN_ZOOM,
  createDefaultCameraState,
  isWorldPointInView,
  panCameraByWorldDelta,
  recenterCameraOnCore,
  screenToWorld,
  setCameraAnchor,
  setCameraPanInput,
  setTargetZoom,
  stepCamera,
  worldToScreen,
} from '../engine/cameraController';
import {
  TACTICAL_SKILL_BRANCHES,
  TACTICAL_SKILL_NODES,
  canUpgradeTacticalSkill,
  computeTacticalSkillBonuses,
} from '../domain/skillTreeRegistry';
import { SKILL_TREE_LOCALES } from '../i18n/skillTreeLocales';
import { CORE_X, CORE_Y, WORLD_HEIGHT, WORLD_WIDTH } from '../renderer/rendererTypes';
import {
  SHADER_PRESETS,
  createDefaultShaderConfig,
  sanitizeShaderConfig,
} from '../shaders/shaderConfig';
import { sanitizeThemeId, THEME_DEFINITIONS, THEME_OPTIONS, getThemeDefinition } from '../themes/themeRegistry';
import { sanitizeMusicStyle } from '../audio/musicEngine';
import { TouchControlController } from '../input/touchControlController';
import {
  AUDIO_SFX_URLS,
  AUDIO_STINGER_URLS,
  OST_TRACKS,
  resolveOstTrackForMood,
} from '../audio/ostRegistry';
import { hexToRgbTuple, rgbToRgbaCss } from './color';
import { clamp, fitAspect16By9, lerp, lerpAngle, normalizeAngle } from './math';
import { LcgPrng, stepLcg } from './prng';

test('utils math/color/prng helpers compute deterministic, wrapped results', () => {
  assert.equal(clamp(15, 0, 10), 10);
  assert.equal(clamp(Number.NaN, 2, 8), 2);
  assert.equal(lerp(10, 20, 0.25), 12.5);
  assert.ok(Math.abs(normalizeAngle(Math.PI * 2 + 0.5) - 0.5) < 1e-6);

  // Shortest-arc wraparound across -PI / +PI boundary
  const wrapped = lerpAngle(Math.PI * 0.95, -Math.PI * 0.95, 0.5);
  assert.ok(Math.abs(Math.abs(wrapped) - Math.PI) < 1e-4);

  const fit = fitAspect16By9(1600, 1000);
  assert.equal(fit.width, 1600);
  assert.equal(fit.height, 900);

  const rgb = hexToRgbTuple('#22D3EE');
  assert.ok(Math.abs(rgb[0] - 34 / 255) < 1e-6);
  assert.equal(rgbToRgbaCss(1, 0, 0, 0.5), 'rgba(255, 0, 0, 0.5)');

  const a = new LcgPrng(777);
  const b = new LcgPrng(777);
  assert.equal(stepLcg(777), stepLcg(777));
  assert.equal(a.next(), b.next());
  assert.equal(a.int(10), b.int(10));
});

test('i18n dictionary key parity across EN/ES/FR/DE and localized story beats', () => {
  const enKeys = Object.keys(LOCALES.en) as Array<keyof TranslationDictionary>;
  for (const localeId of ['en', 'es', 'fr', 'de'] as const) {
    const dict = LOCALES[localeId];
    for (const k of enKeys) {
      assert.ok(typeof dict[k] === 'string' && dict[k].trim().length > 0, `${localeId}.${k}`);
    }
  }
  assert.equal(sanitizeLocale('es'), 'es');
  assert.equal(sanitizeLocale('unknown'), 'en');
  assert.notEqual(translate('es', 'titleEnterBreach'), translate('en', 'titleEnterBreach'));

  const enBeat = buildSectorStoryBeat(1, 'op_conductor', 'en');
  const esBeat = buildSectorStoryBeat(1, 'op_conductor', 'es');
  assert.ok(enBeat && esBeat);
  assert.notEqual(esBeat.title, enBeat.title);
  assert.notEqual(esBeat.lines[0].text, enBeat.lines[0].text);
});

test('EffectsManager 256-slot zero-GC particle pool and reducedMotion trauma handling', () => {
  const fx = new EffectsManager();
  const prng = new LcgPrng(42);
  const rng = () => prng.next();

  for (let i = 0; i < 20; i++) {
    fx.spawnParticleBurst(640, 360, 24, 40, 120, 0.2, 0.8, 0.9, rng, 3.0);
  }
  fx.spawnShockwave(640, 360, 12, 100, 3, 0.3, 0.2, 0.8, 0.9);
  fx.addTrauma(0.6);
  fx.fillRenderViews();

  assert.equal(fx.particleSoA.count, MAX_PARTICLES);
  assert.equal(fx.shockwaveSoA.count, 1);
  assert.ok(fx.getCameraTrauma() > 0);
  fx.step(0.05, false);
  const shakeOffset = fx.getShakeOffset();
  assert.ok(Math.abs(shakeOffset.x) > 0 || Math.abs(shakeOffset.y) > 0);

  fx.setPreferences(true, 100, 1.0);
  assert.deepEqual(fx.getShakeOffset(), { x: 0, y: 0 });
});

test('ShaderConfig presets, Decorations sanitization, and ModPack v2/v1 codec', () => {
  assert.ok(SHADER_PRESETS.neon_overdrive.glowBoost > SHADER_PRESETS.obsidian_default.glowBoost);
  const clamped = sanitizeShaderConfig({
    presetId: 'custom',
    gridOpacity: 99,
    scanlineIntensity: -5,
    glowBoost: 0.1,
  });
  assert.equal(clamped.gridOpacity, 2);
  assert.equal(clamped.scanlineIntensity, 0);
  assert.equal(clamped.glowBoost, 0.4);

  const defaults = createDefaultDecorations();
  assert.ok(defaults.length >= 4);
  const sanitized = sanitizeDecorations([
    { kind: 'relay_pylon', x: -50, y: 9999, scale: 9, alpha: -1 },
    { kind: 'invalid_prop' },
  ]);
  assert.equal(sanitized.length, 1);
  assert.equal(sanitized[0].x, 40);
  assert.equal(sanitized[0].y, WORLD_HEIGHT - 40);
  assert.equal(sanitized[0].scale, 3.0);

  const jsonV2 = exportModPackJson({
    version: 2,
    themeId: 'crimson_breach',
    assets: createEmptyAssetOverrides(),
    decorations: defaults,
    shaderConfig: createDefaultShaderConfig(),
    musicStyle: 'retro_arcade',
  });
  const importedV2 = importModPackJson(jsonV2);
  assert.equal(importedV2.ok, true);
  if (importedV2.ok) {
    assert.equal(importedV2.kind, 'v2');
    assert.equal(importedV2.pack.musicStyle, 'retro_arcade');
    assert.equal(importedV2.pack.themeId, 'crimson_breach');
  }

  const importedV1 = importModPackJson(
    JSON.stringify({ version: 1, customUrls: { breach_core: './custom.png' }, disabledSlots: ['arena_backdrop'] })
  );
  assert.equal(importedV1.ok, true);
  if (importedV1.ok) {
    assert.equal(importedV1.kind, 'v1_assets');
    assert.equal(importedV1.pack.assets?.customUrls.breach_core, './custom.png');
  }
});

test('Escort Drones orient toward AEGIS-9 Core when clear and track nearby enemies smoothly', () => {
  const engine = new SignalBreacherEngine(303, {
    researchLevels: { res_op_architect: 1 },
  });
  engine.startRun('op_architect', false, { suppressStoryBeat: true });

  // Step drones while arena is clear -> drones face Core center smoothly
  for (let i = 0; i < 20; i++) {
    engine.step(0.025);
  }
  const frameIdle = engine.getRenderFrame();
  assert.ok(frameIdle.drones.count >= 2);
  const dx = frameIdle.drones.x[0];
  const dy = frameIdle.drones.y[0];
  const expectedCoreAngle = Math.atan2(CORE_Y - dy, CORE_X - dx);
  const facingIdle = engine.getDroneFacingForTesting(0);
  assert.ok(Math.abs(normalizeAngle(facingIdle - expectedCoreAngle)) < 0.35);

  // Spawn an enemy directly right of Drone 0 within guard radius and verify drone turns toward it
  const spawnX = dx + 95;
  const spawnY = dy;
  const threatIdx = engine.spawnSpecificNode('hex', spawnX, spawnY);
  assert.ok(threatIdx >= 0);
  for (let i = 0; i < 10; i++) {
    engine.step(0.03);
  }
  const facingThreat = engine.getDroneFacingForTesting(0);
  const frameAfter = engine.getRenderFrame();
  const threat = engine.getNodeStatusForTesting(threatIdx);
  if (threat?.active && frameAfter.nodes.count > 0) {
    const dx2 = frameAfter.drones.x[0];
    const dy2 = frameAfter.drones.y[0];
    let nearestX = spawnX;
    let nearestY = spawnY;
    let bestD2 = Infinity;
    for (let i = 0; i < frameAfter.nodes.count; i++) {
      const nx = frameAfter.nodes.x[i];
      const ny = frameAfter.nodes.y[i];
      const d2 = (nx - dx2) * (nx - dx2) + (ny - dy2) * (ny - dy2);
      if (d2 < bestD2) {
        bestD2 = d2;
        nearestX = nx;
        nearestY = ny;
      }
    }
    const targetAng = Math.atan2(nearestY - dy2, nearestX - dx2);
    assert.ok(Math.abs(normalizeAngle(facingThreat - targetAng)) < 0.75);
  }
});

test('CV ThemeRegistry prevents blue-slate surface bias and separates enemy colors from Core', () => {
  assert.equal(THEME_OPTIONS.length, 4);
  assert.equal(sanitizeThemeId('bogus_theme'), 'carbon_amber');
  assert.equal(sanitizeThemeId('crt_phosphor'), 'crt_phosphor');

  const carbon = getThemeDefinition('carbon_amber');
  const bgRgb = hexToRgbTuple(carbon.ui.bgVoid).map((c) => Math.round(c * 255));
  assert.ok(Math.abs(bgRgb[2] - bgRgb[0]) <= 4, 'Default UI void background must be neutral carbon');

  const shaderBg = THEME_DEFINITIONS.carbon_amber.shader.bgBaseRgb.map((c) => Math.round(c * 255));
  assert.ok(Math.abs(shaderBg[2] - shaderBg[0]) <= 4, 'Shader backdrop base must not have blue bias');

  const engine = new SignalBreacherEngine(505);
  engine.startRun('op_conductor', false, { suppressStoryBeat: true });
  const sqIdx = engine.spawnSpecificNode('square', 220, 220);
  const hxIdx = engine.spawnSpecificNode('hex', 1050, 500);
  assert.ok(sqIdx >= 0 && hxIdx >= 0);

  const frame = engine.getRenderFrame();
  assert.ok(frame.nodes.r[sqIdx] > frame.nodes.b[sqIdx], 'Swarm square shifts warm crimson off cyan');
  assert.ok(frame.nodes.r[hxIdx] > frame.nodes.b[hxIdx], 'Armored hex shifts molten rust off indigo');
});

test('Music Flow OST registry, mood routing, and sliced SFX/stinger mapping work cleanly', () => {
  assert.equal(OST_TRACKS.length, 10);
  for (const track of OST_TRACKS) {
    assert.ok(track.src.startsWith('./assets/audio/ost/'));
  }

  assert.equal(sanitizeMusicStyle('music_flow_ost'), 'music_flow_ost');
  assert.equal(sanitizeMusicStyle('retro_arcade'), 'retro_arcade');
  assert.equal(sanitizeMusicStyle('invalid_style'), 'music_flow_ost');

  assert.equal(resolveOstTrackForMood('title').id, 'ost_01_title_carbon');
  assert.equal(resolveOstTrackForMood('combat').id, 'ost_02_combat_pulse');
  assert.equal(resolveOstTrackForMood('critical').id, 'ost_03_critical_alarm');
  assert.equal(resolveOstTrackForMood('boss').id, 'ost_04_boss_sovereign');
  assert.equal(resolveOstTrackForMood('credits').id, 'ost_10_sovereign_phase');
  assert.equal(resolveOstTrackForMood('summary', 'VICTORY').id, 'ost_05_victory_theme');
  assert.equal(resolveOstTrackForMood('summary', 'DEFEAT').id, 'ost_06_defeat_theme');
  assert.equal(resolveOstTrackForMood('summary', 'EXTRACTION').id, 'ost_07_extraction_horizon');

  assert.ok(AUDIO_STINGER_URLS.extraction_open.length >= 1);
  assert.ok(AUDIO_SFX_URLS.rail_dart_shot.length >= 1);
  assert.ok(AUDIO_SFX_URLS.cryo_shatter.length >= 1);
  assert.ok(AUDIO_SFX_URLS.arc_zap.length >= 1);
  assert.ok(AUDIO_SFX_URLS.null_mine_detonate.length >= 1);
  assert.ok(AUDIO_SFX_URLS.turret_shot.length >= 1);
  assert.ok(AUDIO_SFX_URLS.shatter.length >= 1);
  assert.ok(AUDIO_SFX_URLS.core_hit.length >= 1);
  assert.ok(AUDIO_SFX_URLS.upgrade_purchase.length >= 1);
});

test('Android TouchControlController drag-to-aim and Hold-to-Overclock charge cleanly', () => {
  const ctrl = new TouchControlController();
  const stageAction = ctrl.handleStagePointerDown(1, 'touch', 0, true);
  assert.equal(stageAction.trackAim, true);
  assert.equal(stageAction.triggerImmediatePulse, false);
  assert.equal(ctrl.isOverclockHeld(), true);
  assert.equal(ctrl.shouldTrackMove(2, 'touch'), false);
  assert.equal(ctrl.shouldTrackMove(1, 'touch'), true);

  ctrl.setPadHoldActive(true);
  ctrl.handleStagePointerEnd(1, 'touch');
  assert.equal(ctrl.isOverclockHeld(), true, 'Secondary pad keeps Overclock held across aim thumb lift');
  ctrl.setPadHoldActive(false);
  assert.equal(ctrl.isOverclockHeld(), false);

  const engine = new SignalBreacherEngine(909);
  engine.startRun('op_conductor', false, { suppressStoryBeat: true });
  engine.setOverclockHoldActive(true);
  for (let i = 0; i < 4; i++) engine.step(0.04); // 0.16s < 0.28s threshold
  const midSnap = engine.getHudSnapshot();
  assert.ok(midSnap.overclockHoldChargeRatio > 0.4 && midSnap.overclockHoldActive);

  // Pushing past 0.28s threshold triggers Overclock pulse automatically without extra tap
  for (let i = 0; i < 4; i++) engine.step(0.04); // 0.32s total
  const firedSnap = engine.getHudSnapshot();
  assert.ok(firedSnap.overclockCooldownRemaining > 0, 'Overclock fired automatically on sustained hold');

  // 2-Finger Pinch-to-Zoom cancels Hold-to-Overclock cleanly without tracking secondary finger as aim
  const pinchCtrl = new TouchControlController();
  pinchCtrl.handleStagePointerDown(1, 'touch', 0, true, 200, 300);
  assert.equal(pinchCtrl.isOverclockHeld(), true);
  const secondDown = pinchCtrl.handleStagePointerDown(2, 'touch', 0, true, 300, 300);
  assert.equal(secondDown.cancelOverclockHold, true);
  assert.equal(pinchCtrl.isPinching(), true);
  assert.equal(pinchCtrl.isOverclockHeld(), false);
  assert.equal(pinchCtrl.shouldTrackMove(2, 'touch'), false);

  const spreadMove = pinchCtrl.handleStagePointerMove(2, 'touch', 380, 300);
  assert.ok(spreadMove.pinchZoomDelta > 0, 'Spreading two fingers emits positive pinchZoomDelta');
  pinchCtrl.handleStagePointerEnd(2, 'touch');
  assert.equal(pinchCtrl.isPinching(), false);
});

test('Deep Void CameraController zoom clamps, screen<->world round-trip & frustum checks', () => {
  const cam = createDefaultCameraState();
  assert.equal(cam.x, CORE_X);
  assert.equal(cam.y, CORE_Y);
  assert.equal(setTargetZoom(cam, 99), CAMERA_MAX_ZOOM);
  assert.equal(setTargetZoom(cam, 0.05), CAMERA_MIN_ZOOM);
  setTargetZoom(cam, 1.5);
  for (let i = 0; i < 60; i++) stepCamera(cam, 0.8, -0.5, 0.05);
  assert.ok(Math.abs(cam.zoom - 1.5) < 0.02);
  assert.ok(cam.x > CORE_X && cam.y < CORE_Y, 'Look-ahead pan shifts smoothly toward pointer');
  assert.ok(cam.x <= WORLD_WIDTH && cam.y >= 0);

  const worldPt = screenToWorld(cam, 920, 210);
  const backScreen = worldToScreen(cam, worldPt.x, worldPt.y);
  assert.ok(Math.abs(backScreen.x - 920) < 1e-3);
  assert.ok(Math.abs(backScreen.y - 210) < 1e-3);
  assert.equal(isWorldPointInView(cam, cam.x, cam.y, 0), true);
  assert.equal(isWorldPointInView(cam, 0, 0, 0), false);

  // Free Deep Void panning past AEGIS-9 Base (WASD + Right-Drag + Radar Click + Recenter)
  setTargetZoom(cam, 1.0);
  setCameraPanInput(cam, 1, 0);
  for (let i = 0; i < 40; i++) stepCamera(cam, 0, 0, 0.05, false);
  assert.ok(cam.x > CORE_X + 600, 'WASD pan explores far east of AEGIS-9 past old 320px lock');
  setCameraPanInput(cam, 0, 0);

  panCameraByWorldDelta(cam, -1200, 420);
  for (let i = 0; i < 40; i++) stepCamera(cam, 0, 0, 0.05, false);
  assert.ok(cam.y > CORE_Y + 250, 'Right-click drag pan reaches southern sectors');

  setCameraAnchor(cam, 120, 120);
  for (let i = 0; i < 40; i++) stepCamera(cam, 0, 0, 0.05, false);
  assert.ok(cam.x < CORE_X - 500 && cam.y < CORE_Y - 250, 'Radar click navigates to outer northwest');

  recenterCameraOnCore(cam);
  for (let i = 0; i < 50; i++) stepCamera(cam, 0, 0, 0.05, false);
  assert.ok(Math.abs(cam.x - CORE_X) < 12 && Math.abs(cam.y - CORE_Y) < 12, 'C/Home recenters cleanly on Core');
});

test('28-Node Tactical Skill Tree DAG, bonuses, and 4-language EN/ES/FR/DE parity', () => {
  assert.equal(TACTICAL_SKILL_BRANCHES.length, 4);
  assert.equal(TACTICAL_SKILL_NODES.length, 28);
  for (const branch of TACTICAL_SKILL_BRANCHES) {
    const count = TACTICAL_SKILL_NODES.filter((n) => n.branch === branch.id).length;
    assert.equal(count, 7, `Branch ${branch.id} has 7 nodes`);
  }
  assert.equal(canUpgradeTacticalSkill('cit_hull_plating', {}, 1), true);
  assert.equal(canUpgradeTacticalSkill('cit_turret_cadence', {}, 1), false);
  assert.equal(canUpgradeTacticalSkill('cit_turret_cadence', { cit_hull_plating: 1 }, 1), true);
  assert.equal(
    canUpgradeTacticalSkill('cit_bastion_capstone', { cit_hull_plating: 1, cit_turret_cadence: 1, cit_shield_capacitor: 1 }, 1),
    false,
    'Capstone requires 4 total branch points'
  );
  assert.equal(
    canUpgradeTacticalSkill('cit_bastion_capstone', { cit_hull_plating: 2, cit_turret_cadence: 1, cit_shield_capacitor: 1 }, 1),
    true
  );

  const bonuses = computeTacticalSkillBonuses({
    cit_hull_plating: 2,
    ars_weapon_power: 3,
    rec_tractor_field: 2,
    rec_void_mastery_capstone: 1,
  });
  assert.equal(bonuses.coreMaxIntegrityFlat, 24);
  assert.ok(bonuses.weaponDamageMult > 1.25);
  assert.equal(bonuses.vacuumRadiusFlat, 56);
  assert.equal(bonuses.extraWeaponSlots, 1);

  for (const localeId of ['en', 'es', 'fr', 'de'] as const) {
    for (const node of TACTICAL_SKILL_NODES) {
      const entry = SKILL_TREE_LOCALES[localeId][node.id];
      assert.ok(entry && entry.title.trim().length > 0 && entry.desc.trim().length > 0, `${localeId}.${node.id}`);
    }
  }
});
