import React, { useCallback, useEffect, useRef, useState } from 'react';
import { App as CapacitorApp } from '@capacitor/app';
import { Capacitor } from '@capacitor/core';
import {
  attackIdToAssetSlot,
  loadAssetOverrides,
  persistAssetOverrides,
  type AssetPackOverrides,
  type AssetSlotId,
} from '../assets/assetPackRegistry';
import { sharedWeaponComposer } from '../assets/layeredWeaponComposer';
import { SpriteAtlasLoader } from '../assets/spriteAtlasLoader';
import { MusicEngine, type MusicMood } from '../audio/musicEngine';
import {
  getOstTrackDef,
  OST_TRACKS,
  resolveOstTrackForMood,
  type OstTrackId,
} from '../audio/ostRegistry';
import { SynthAudio } from '../audio/synthAudio';
import {
  DECORATION_KIND_META,
  type DecorationKind,
  type DecorationProp,
} from '../decorations/decorationRegistry';
import { RunPhase } from '../domain/breachDomain';
import { ATTACK_DEFINITIONS, FUSION_RECIPES } from '../domain/rogueliteContent';
import { InGameEditorOverlay } from '../editor/InGameEditorOverlay';
import { loadDecorations, persistDecorations } from '../editor/modPackCodec';
import {
  CAMERA_DEFAULT_ZOOM,
  screenToWorld,
} from '../engine/cameraController';
import {
  SignalBreacherEngine,
  type HudSnapshot,
  type MoodTelemetry,
  type SignalAudioEvent,
} from '../engine/signalBreacherEngine';
import { I18nProvider, translate } from '../i18n/i18n';
import type { TranslationDictionary } from '../i18n/types';
import { TouchControlController } from '../input/touchControlController';
import {
  evaluateAchievements,
  type AchievementDef,
} from '../persistence/cloudSaveBridge';
import {
  createDefaultRunConfig,
  loadRunCustomizationConfig,
  persistRunCustomizationConfig,
  sanitizeRunConfig,
  type RunCustomizationConfig,
} from '../persistence/runConfigStore';
import {
  clearSaveProfile,
  fitAspect16By9,
  loadSaveProfile,
  persistSaveProfile,
  resolveTargetRenderDpr,
  type GameSettings,
  type KeyBindings,
  type SaveProfile,
} from '../persistence/settingsStore';
import { CanvasOverlayRenderer } from '../renderer/canvasOverlayRenderer';
import {
  ARENA_HEIGHT,
  ARENA_WIDTH,
  WORLD_HEIGHT,
  WORLD_WIDTH,
} from '../renderer/rendererTypes';
import { WebGL2InstancedSignalRenderer } from '../renderer/webgl2SignalRenderer';
import { FreeRoamCustomizerModal } from './FreeRoamCustomizerModal';
import { GameMenusOverlay } from './GameMenusOverlay';
import { applyThemeToDocument, getThemeDefinition } from '../themes/themeRegistry';
import { RadialUpgradeTreePanel } from './RadialUpgradeTreePanel';
import { FusionLabModal, LevelChoiceModal } from './RunChoiceAndFusionOverlays';
import { StoryBeatOverlay } from './StoryBeatOverlay';
import {
  IconCrosshair,
  IconDrawer,
  IconExtract,
  IconFullscreen,
  IconFusion,
  IconOverclock,
  IconPause,
  IconRadar,
  IconShard,
  IconShieldCore,
  IconSkillTree,
  IconStudio,
  IconTheater,
  IconVolumeOff,
  IconVolumeOn,
} from './TacticalIcons';
import { UI_CHROME_PATHS } from './TacticalControls';
import { TacticalRadarMinimap } from './TacticalRadarMinimap';
import { TacticalSkillTreeModal } from './TacticalSkillTreeModal';
import { TouchHudControls } from './TouchHudControls';
import { TutorialOverlay } from './TutorialOverlay';
import {
  PauseOverlay,
  RunSummaryOverlay,
  TitleOverlay,
  type ShellMenuKind,
} from './TitleAndSummaryOverlays';

export const SignalBreacherApp: React.FC = () => {
  const initialProfileRef = useRef<SaveProfile>(loadSaveProfile());

  const engineRef = useRef<SignalBreacherEngine>(
    new SignalBreacherEngine(1337, {
      walletShards: initialProfileRef.current.walletShards,
      runNumber: initialProfileRef.current.runNumber,
      bestNodesCleared: initialProfileRef.current.bestNodesCleared,
      bestShardsInRun: initialProfileRef.current.bestShardsInRun,
      lifetimeNodesCleared: initialProfileRef.current.lifetimeNodesCleared,
      victories: initialProfileRef.current.victories,
      selectedOperatorId: initialProfileRef.current.selectedOperatorId,
      researchLevels: initialProfileRef.current.researchLevels,
      codex: initialProfileRef.current.codex,
    })
  );
  const audioRef = useRef<SynthAudio | null>(null);
  const musicRef = useRef<MusicEngine | null>(null);
  const musicMoodPreviewRef = useRef<MusicMood | null>(null);

  const wrapperRef = useRef<HTMLDivElement | null>(null);
  const stageRef = useRef<HTMLDivElement | null>(null);
  const glCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const overlayCanvasRef = useRef<HTMLCanvasElement | null>(null);

  const [hud, setHud] = useState<HudSnapshot>(() => engineRef.current.getHudSnapshot());
  const [settings, setSettings] = useState<GameSettings>(() => initialProfileRef.current.settings);
  const [keyBindings, setKeyBindings] = useState<KeyBindings>(
    () => initialProfileRef.current.keyBindings
  );
  const [unlockedAchievements, setUnlockedAchievements] = useState<string[]>(
    () => initialProfileRef.current.unlockedAchievements
  );
  const [runConfig, setRunConfig] = useState<RunCustomizationConfig>(() =>
    loadRunCustomizationConfig()
  );
  const [customizerOpen, setCustomizerOpen] = useState(false);
  const [isPaused, setIsPaused] = useState(false);
  const [fusionLabOpen, setFusionLabOpen] = useState(false);
  const [skillTreeOpen, setSkillTreeOpen] = useState(false);
  const [tutorialOpen, setTutorialOpen] = useState(false);
  const [activeMenu, setActiveMenu] = useState<ShellMenuKind | null>(null);
  const [studioOpen, setStudioOpen] = useState(false);
  const [toolsDrawerOpen, setToolsDrawerOpen] = useState(false);
  const [radarVisibleOnCompact, setRadarVisibleOnCompact] = useState(false);
  const [manualOstTrackId, setManualOstTrackId] = useState<OstTrackId | null>(null);
  const [manualOstPaused, setManualOstPaused] = useState(false);
  const [hasTouchDevice, setHasTouchDevice] = useState(false);
  const touchCtrlRef = useRef<TouchControlController>(new TouchControlController());
  const panKeysRef = useRef<Set<string>>(new Set());
  const dragPanRef = useRef<{ active: boolean; pointerId: number; lastX: number; lastY: number }>({
    active: false,
    pointerId: -1,
    lastX: 0,
    lastY: 0,
  });
  const [placingDecorationKind, setPlacingDecorationKind] = useState<DecorationKind | null>(null);
  const [decorations, setDecorations] = useState<DecorationProp[]>(() => loadDecorations());
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [fpsDisplay, setFpsDisplay] = useState(0);
  const [rendererMode, setRendererMode] = useState<'webgl2' | '2d-fallback'>('webgl2');
  const [stageSize, setStageSize] = useState<{ width: number; height: number }>(() =>
    fitAspect16By9(ARENA_WIDTH, ARENA_HEIGHT)
  );
  const [toastAchievement, setToastAchievement] = useState<AchievementDef | null>(null);
  const [migrationBanner, setMigrationBanner] = useState<boolean>(
    Boolean(initialProfileRef.current.migratedFromV1)
  );
  const [assetOverrides, setAssetOverrides] = useState<AssetPackOverrides>(() =>
    loadAssetOverrides()
  );
  const [, setAssetRevision] = useState(0);
  const spriteAtlasRef = useRef<SpriteAtlasLoader | null>(null);
  if (!spriteAtlasRef.current) {
    spriteAtlasRef.current = new SpriteAtlasLoader(assetOverrides);
  }

  useEffect(() => {
    sharedWeaponComposer.preloadAllChassis();
    const unsubWeapons = sharedWeaponComposer.subscribe(() => setAssetRevision((v) => v + 1));
    const atlas = spriteAtlasRef.current;
    const unsubAtlas = atlas ? atlas.subscribe(() => setAssetRevision((v) => v + 1)) : () => {};
    return () => {
      unsubWeapons();
      unsubAtlas();
    };
  }, []);

  useEffect(() => {
    persistAssetOverrides(assetOverrides);
    spriteAtlasRef.current?.syncOverrides(assetOverrides);
    setAssetRevision((v) => v + 1);
  }, [assetOverrides]);

  const getSlotSrc = useCallback(
    (slotId: AssetSlotId): string | null =>
      spriteAtlasRef.current?.getDisplaySrc(slotId) ?? null,
    []
  );

  const toggleArtMode = useCallback(() => {
    setSettings((s) => ({
      ...s,
      artMode: s.artMode === 'nanobanana_sprites' ? 'procedural_sdf' : 'nanobanana_sprites',
    }));
  }, []);

  // Refs for hot-loop reads without re-mounting RAF
  const settingsRef = useRef(settings);
  settingsRef.current = settings;
  const keyBindingsRef = useRef(keyBindings);
  keyBindingsRef.current = keyBindings;
  const isPausedRef = useRef(isPaused);
  isPausedRef.current = isPaused;
  const fusionOpenRef = useRef(fusionLabOpen);
  fusionOpenRef.current = fusionLabOpen;
  const skillTreeOpenRef = useRef(skillTreeOpen);
  skillTreeOpenRef.current = skillTreeOpen;
  const tutorialOpenRef = useRef(tutorialOpen);
  tutorialOpenRef.current = tutorialOpen;
  const activeMenuRef = useRef(activeMenu);
  activeMenuRef.current = activeMenu;
  const lastScreenPointerRef = useRef<{ x: number; y: number } | null>(null);
  const worldPtScratchRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });
  const studioOpenRef = useRef(studioOpen);
  studioOpenRef.current = studioOpen;
  const placingDecorationKindRef = useRef(placingDecorationKind);
  placingDecorationKindRef.current = placingDecorationKind;
  const decorationsRef = useRef(decorations);
  decorationsRef.current = decorations;
  const unlockedRef = useRef(unlockedAchievements);
  unlockedRef.current = unlockedAchievements;
  const customizerOpenRef = useRef(customizerOpen);
  customizerOpenRef.current = customizerOpen;
  const runConfigRef = useRef(runConfig);
  runConfigRef.current = runConfig;
  const webglRef = useRef<WebGL2InstancedSignalRenderer | null>(null);
  const overlayRendererRef = useRef<CanvasOverlayRenderer | null>(null);

  const updateRunConfig = useCallback((patch: Partial<RunCustomizationConfig>) => {
    setRunConfig((prev) => sanitizeRunConfig({ ...prev, ...patch }));
  }, []);

  useEffect(() => {
    engineRef.current.setRunCustomizationConfig(runConfig);
    persistRunCustomizationConfig(runConfig);
    setHud(engineRef.current.getHudSnapshot());
  }, [runConfig]);

  useEffect(() => {
    musicRef.current?.setManualOstTrack(manualOstTrackId, manualOstPaused);
  }, [manualOstTrackId, manualOstPaused]);

  useEffect(() => {
    persistDecorations(decorations);
  }, [decorations]);

  const buildCurrentProfile = useCallback(
    (achievementsOverride?: string[]): SaveProfile => {
      const persisted = engineRef.current.exportPersistedState();
      return {
        version: 2,
        walletShards: persisted.walletShards,
        runNumber: persisted.runNumber,
        bestNodesCleared: persisted.bestNodesCleared,
        bestShardsInRun: persisted.bestShardsInRun,
        lifetimeNodesCleared: persisted.lifetimeNodesCleared,
        victories: persisted.victories,
        selectedOperatorId: persisted.selectedOperatorId,
        researchLevels: persisted.researchLevels,
        codex: persisted.codex,
        unlockedAchievements: achievementsOverride ?? unlockedRef.current,
        settings: settingsRef.current,
        keyBindings: keyBindingsRef.current,
      };
    },
    []
  );

  const syncAchievementsAndSave = useCallback(() => {
    const snap = engineRef.current.getHudSnapshot();
    const persisted = engineRef.current.exportPersistedState();
    const evalRes = evaluateAchievements({
      runNumber: persisted.runNumber,
      nodesClearedThisRun: snap.lastRunSummary?.nodesCleared ?? snap.nodesClearedThisRun,
      shardsEarnedThisRun: snap.lastRunSummary?.shardsBanked ?? snap.bankedShardsThisRun,
      lifetimeNodesCleared: persisted.lifetimeNodesCleared,
      victories: persisted.victories,
      overdriveVictory:
        snap.lastRunSummary?.outcome === 'VICTORY' && snap.lastRunSummary.overdriveEnabled,
      discoveredFusionsCount: persisted.codex.fusions.length,
      researchLevels: persisted.researchLevels,
      previouslyUnlocked: unlockedRef.current,
    });

    if (evalRes.newlyUnlocked.length > 0) {
      unlockedRef.current = evalRes.unlocked;
      setUnlockedAchievements(evalRes.unlocked);
      setToastAchievement(evalRes.newlyUnlocked[evalRes.newlyUnlocked.length - 1]);
    }
    persistSaveProfile(buildCurrentProfile(evalRes.unlocked));
  }, [buildCurrentProfile]);

  useEffect(() => {
    if (!toastAchievement) return;
    const t = window.setTimeout(() => setToastAchievement(null), 3600);
    return () => window.clearTimeout(t);
  }, [toastAchievement]);

  useEffect(() => {
    if (!migrationBanner) return;
    const t = window.setTimeout(() => setMigrationBanner(false), 6000);
    return () => window.clearTimeout(t);
  }, [migrationBanner]);

  useEffect(() => {
    engineRef.current.setVisualPreferences(
      settings.reducedMotion,
      settings.screenShakePct,
      settings.shaderConfig.particleDensity
    );
    engineRef.current.setStoryBeatsEnabled(!settings.skipStoryBeats);
    engineRef.current.setLocale(settings.locale);
    const compactOrTouch =
      window.innerWidth < 920 ||
      window.innerHeight < 520 ||
      (typeof window.matchMedia === 'function' && window.matchMedia('(pointer: coarse)').matches) ||
      (typeof navigator !== 'undefined' && navigator.maxTouchPoints > 0);
    const nextDpr = resolveTargetRenderDpr(
      settings.renderQuality,
      webglRef.current?.isSoftwareRenderer ?? false,
      compactOrTouch,
      window.devicePixelRatio || 1,
      stageSize.width / ARENA_WIDTH
    );
    webglRef.current?.setDpr(nextDpr);
    overlayRendererRef.current?.setDpr(nextDpr);
    setHud(engineRef.current.getHudSnapshot());
    audioRef.current?.setLevels(settings.masterVolume, settings.sfxVolume, settings.muted);
    musicRef.current?.setLevels(settings.masterVolume, settings.musicVolume, settings.muted);
    musicRef.current?.setStyle(settings.musicStyle);
    applyThemeToDocument(getThemeDefinition(settings.themeId));
    persistSaveProfile(buildCurrentProfile());
  }, [settings, keyBindings, buildCurrentProfile, stageSize.width]);

  // Strict 16:9 aspect-lock container sizing + coarse touch detection
  useEffect(() => {
    const checkTouch = () => {
      const coarse =
        typeof window.matchMedia === 'function' &&
        window.matchMedia('(pointer: coarse)').matches;
      const points = typeof navigator !== 'undefined' ? navigator.maxTouchPoints > 0 : false;
      setHasTouchDevice(coarse || points);
    };
    const updateSize = () => {
      checkTouch();
      const el = wrapperRef.current;
      const smallScreen = window.innerWidth < 920 || window.innerHeight < 520;
      const padW = smallScreen ? 2 : settingsRef.current.viewMode === 'theater' || document.fullscreenElement ? 12 : 40;
      const padH = smallScreen ? 2 : settingsRef.current.viewMode === 'theater' || document.fullscreenElement ? 12 : 48;
      const availW = el ? Math.max(300, el.clientWidth - padW) : window.innerWidth - padW;
      const availH = el ? Math.max(180, el.clientHeight - padH) : window.innerHeight - padH;
      setStageSize(fitAspect16By9(availW, availH));
    };

    updateSize();
    const ro = new ResizeObserver(updateSize);
    if (wrapperRef.current) ro.observe(wrapperRef.current);
    window.addEventListener('resize', updateSize);
    return () => {
      ro.disconnect();
      window.removeEventListener('resize', updateSize);
    };
  }, [settings.viewMode, isFullscreen]);

  useEffect(() => {
    const onFs = () => setIsFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener('fullscreenchange', onFs);
    return () => document.removeEventListener('fullscreenchange', onFs);
  }, []);

  useEffect(() => {
    if (!Capacitor.isNativePlatform()) return;
    let disposed = false;
    let handlePromise: ReturnType<typeof CapacitorApp.addListener> | null = null;
    try {
      handlePromise = CapacitorApp.addListener('backButton', () => {
        if (disposed) return;
        if (tutorialOpenRef.current) {
          setTutorialOpen(false);
          setSettings((s) => ({ ...s, tutorialCompleted: true }));
          return;
        }
        if (skillTreeOpenRef.current) {
          setSkillTreeOpen(false);
          return;
        }
        if (customizerOpenRef.current) {
          setCustomizerOpen(false);
          return;
        }
        if (studioOpenRef.current) {
          setStudioOpen(false);
          return;
        }
        if (activeMenuRef.current !== null) {
          setActiveMenu(null);
          return;
        }
        if (fusionOpenRef.current) {
          setFusionLabOpen(false);
          return;
        }
        if (engineRef.current.getPhase() === RunPhase.ActiveRun) {
          if (engineRef.current.getPendingStoryBeat()) {
            engineRef.current.skipStoryBeat();
            setHud(engineRef.current.getHudSnapshot());
            return;
          }
          setIsPaused((p) => !p);
          return;
        }
        if (engineRef.current.getPhase() !== RunPhase.Title) {
          engineRef.current.returnToTitle();
          setHud(engineRef.current.getHudSnapshot());
          return;
        }
        void CapacitorApp.exitApp();
      });
    } catch {
      // Non-native fallback
    }
    return () => {
      disposed = true;
      void handlePromise?.then((h) => h.remove()).catch(() => {});
    };
  }, []);

  useEffect(() => {
    const onBlur = () => {
      panKeysRef.current.clear();
      dragPanRef.current.active = false;
      engineRef.current.setCameraPanInput(0, 0);
      if (
        settingsRef.current.autoPauseOnBlur &&
        engineRef.current.getPhase() === RunPhase.ActiveRun
      ) {
        setIsPaused(true);
      }
    };
    window.addEventListener('blur', onBlur);
    return () => window.removeEventListener('blur', onBlur);
  }, []);

  // Single-mount RAF loop + WebGL2 Instanced Renderer + 2D Diegetic Overlay
  useEffect(() => {
    const glCanvas = glCanvasRef.current;
    const overlayCanvas = overlayCanvasRef.current;
    if (!glCanvas || !overlayCanvas) return;

    const engine = engineRef.current;
    engine.setVisualPreferences(
      settingsRef.current.reducedMotion,
      settingsRef.current.screenShakePct,
      settingsRef.current.shaderConfig.particleDensity
    );
    engine.setStoryBeatsEnabled(!settingsRef.current.skipStoryBeats);
    engine.setLocale(settingsRef.current.locale);
    applyThemeToDocument(getThemeDefinition(settingsRef.current.themeId));

    const webgl = WebGL2InstancedSignalRenderer.tryCreate(glCanvas);
    webglRef.current = webgl;
    setRendererMode(webgl ? 'webgl2' : '2d-fallback');

    const compactOrTouch =
      window.innerWidth < 920 ||
      window.innerHeight < 520 ||
      (typeof window.matchMedia === 'function' && window.matchMedia('(pointer: coarse)').matches) ||
      (typeof navigator !== 'undefined' && navigator.maxTouchPoints > 0);
    const targetDpr = resolveTargetRenderDpr(
      settingsRef.current.renderQuality,
      webgl?.isSoftwareRenderer ?? false,
      compactOrTouch,
      window.devicePixelRatio || 1,
      (stageRef.current?.clientWidth || ARENA_WIDTH) / ARENA_WIDTH
    );
    webgl?.setDpr(targetDpr);
    if (webgl) webgl.syncCanvasBackingSize(glCanvas);
    const overlayRenderer = new CanvasOverlayRenderer(targetDpr);
    overlayRendererRef.current = overlayRenderer;
    overlayRenderer.syncCanvasBackingSize(overlayCanvas);
    const overlayCtx = overlayCanvas.getContext('2d');

    const audio = new SynthAudio();
    audio.setLevels(
      settingsRef.current.masterVolume,
      settingsRef.current.sfxVolume,
      settingsRef.current.muted
    );
    audioRef.current = audio;

    const music = new MusicEngine();
    music.setLevels(
      settingsRef.current.masterVolume,
      settingsRef.current.musicVolume,
      settingsRef.current.muted
    );
    music.setStyle(settingsRef.current.musicStyle);
    music.setOnOstTrackEnded((nextId) => setManualOstTrackId(nextId));
    musicRef.current = music;

    // Support ?autostart=1 for automated testing (suppresses story beat & tutorial unless explicitly requested)
    const params = new URLSearchParams(window.location.search);
    if (params.get('autostart') === '1' && engine.getPhase() === RunPhase.Title) {
      engine.startRun(undefined, undefined, { suppressStoryBeat: params.get('story') !== '1' });
      setHud(engine.getHudSnapshot());
      if (params.get('tutorial') === '1') {
        setTutorialOpen(true);
      }
    }

    const audioEventsBuf: SignalAudioEvent[] = [];
    const moodBuf: MoodTelemetry = {
      phase: engine.getPhase(),
      bossActive: false,
      coreRatio: 1,
      lastOutcome: null,
    };
    let rafId = 0;
    let lastTs = performance.now();
    let lastHudPushTs = lastTs;
    let lastPhase: RunPhase = engine.getPhase();
    let lastStoryBeatActive = Boolean(engine.getPendingStoryBeat());
    let fpsAccumSec = 0;
    let fpsFrames = 0;

    const tick = (now: number) => {
      const rawDt = (now - lastTs) / 1000;
      lastTs = now;
      const dt = Math.min(Math.max(rawDt, 0.001), 0.05);

      const pausedOrModal =
        isPausedRef.current ||
        activeMenuRef.current !== null ||
        fusionOpenRef.current ||
        skillTreeOpenRef.current ||
        tutorialOpenRef.current ||
        studioOpenRef.current ||
        customizerOpenRef.current ||
        placingDecorationKindRef.current !== null;
      const phaseBefore = engine.getPhase();

      // Re-project stationary screen pointer continuously so camera pan/zoom never desyncs cursor
      const lastPt = lastScreenPointerRef.current;
      if (lastPt) {
        const wPt = screenToWorld(engine.getCameraState(), lastPt.x, lastPt.y, worldPtScratchRef.current);
        engine.setCursor(wPt.x, wPt.y);
      }

      if (!pausedOrModal || phaseBefore === RunPhase.Title) {
        engine.step(dt);
      } else if (studioOpenRef.current) {
        engine.effects.step(dt, true);
      }

      engine.consumeAudioEvents(audioEventsBuf);
      audio.processEvents(audioEventsBuf);
      if (
        audioEventsBuf.some(
          (ev) => ev.type === 'overclock' || ev.type === 'fusion' || ev.type === 'level_up'
        )
      ) {
        try {
          if (touchCtrlRef.current.isOverclockHeld()) {
            navigator.vibrate?.(14);
          }
        } catch {
          // Ignore unsupported haptic engines
        }
      }

      const phaseAfter = engine.getPhase();
      const storyActiveAfter = Boolean(engine.getPendingStoryBeat());
      engine.peekMoodTelemetry(moodBuf);
      const autoMood: MusicMood =
        activeMenuRef.current === 'credits'
          ? 'credits'
          : phaseAfter === RunPhase.Title
            ? 'title'
            : phaseAfter === RunPhase.RunSummary || phaseAfter === RunPhase.UpgradeTree
              ? 'summary'
              : moodBuf.bossActive
                ? 'boss'
                : moodBuf.coreRatio <= 0.3
                  ? 'critical'
                  : 'combat';
      music.setMood(musicMoodPreviewRef.current ?? autoMood, moodBuf.lastOutcome);
      music.setPaused(pausedOrModal && !studioOpenRef.current && activeMenuRef.current !== 'credits');

      if (phaseAfter !== lastPhase || storyActiveAfter !== lastStoryBeatActive) {
        lastPhase = phaseAfter;
        lastStoryBeatActive = storyActiveAfter;
        setFusionLabOpen(false);
        setHud(engine.getHudSnapshot());
        lastHudPushTs = now;
        if (phaseAfter === RunPhase.RunSummary) {
          syncAchievementsAndSave();
        }
      } else if (now - lastHudPushTs >= 100) {
        setHud(engine.getHudSnapshot());
        lastHudPushTs = now;
      }

      fpsFrames++;
      fpsAccumSec += rawDt;
      if (fpsAccumSec >= 0.5) {
        setFpsDisplay(Math.round(fpsFrames / fpsAccumSec));
        fpsFrames = 0;
        fpsAccumSec = 0;
      }

      const frame = engine.getRenderFrame();
      const visualOpts = {
        highContrastGrid: settingsRef.current.highContrastGrid,
        screenShakePct: settingsRef.current.screenShakePct,
        reducedMotion: settingsRef.current.reducedMotion,
        showFloatingTexts: settingsRef.current.showFloatingTexts,
        showShortsSafeGuide: settingsRef.current.showShortsSafeGuide,
        artMode: settingsRef.current.artMode,
        themeId: settingsRef.current.themeId,
        shaderConfig: settingsRef.current.shaderConfig,
        decorations: decorationsRef.current,
        showDecorations: settingsRef.current.showDecorations,
      };
      const atlas = spriteAtlasRef.current ?? undefined;

      if (webgl) {
        webgl.syncCanvasBackingSize(glCanvas);
        webgl.render(frame, visualOpts, dt, atlas);
      }
      if (overlayCtx) {
        overlayRenderer.syncCanvasBackingSize(overlayCanvas);
        overlayRenderer.renderOverlay(overlayCtx, frame, visualOpts, !webgl, atlas, dt);
      }

      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
    return () => {
      window.cancelAnimationFrame(rafId);
      webglRef.current = null;
      overlayRendererRef.current = null;
      webgl?.destroy();
      audio.destroy();
      music.destroy();
      audioRef.current = null;
      musicRef.current = null;
    };
  }, [syncAchievementsAndSave]);

  const startNewRun = useCallback(() => {
    audioRef.current?.unlock();
    musicRef.current?.unlock();
    musicMoodPreviewRef.current = null;
    setManualOstTrackId(null);
    setManualOstPaused(false);
    setIsPaused(false);
    setFusionLabOpen(false);
    setSkillTreeOpen(false);
    setActiveMenu(null);
    setStudioOpen(false);
    setToolsDrawerOpen(false);
    setCustomizerOpen(false);
    setPlacingDecorationKind(null);
    engineRef.current.setStoryBeatsEnabled(!settingsRef.current.skipStoryBeats);
    engineRef.current.setLocale(settingsRef.current.locale);
    engineRef.current.setRunCustomizationConfig(runConfigRef.current);
    engineRef.current.startRun();
    setHud(engineRef.current.getHudSnapshot());
    const urlParams = new URLSearchParams(window.location.search);
    const shouldAutoTutorial =
      !settingsRef.current.tutorialCompleted &&
      (urlParams.get('autostart') !== '1' || urlParams.get('tutorial') === '1');
    if (shouldAutoTutorial) {
      setTutorialOpen(true);
    }
    syncAchievementsAndSave();
  }, [syncAchievementsAndSave]);

  const completeTutorial = useCallback(() => {
    setTutorialOpen(false);
    setSettings((s) => (s.tutorialCompleted ? s : { ...s, tutorialCompleted: true }));
  }, []);

  const handleUpgradeTacticalSkill = useCallback((skillId: string) => {
    const res = engineRef.current.purchaseTacticalSkill(skillId);
    if (res.ok) {
      audioRef.current?.playUpgradePurchase();
      setHud(engineRef.current.getHudSnapshot());
    }
  }, []);

  const openUpgradeTree = useCallback(() => {
    audioRef.current?.unlock();
    musicRef.current?.unlock();
    musicMoodPreviewRef.current = null;
    setManualOstTrackId(null);
    setManualOstPaused(false);
    setIsPaused(false);
    setFusionLabOpen(false);
    setSkillTreeOpen(false);
    setTutorialOpen(false);
    setActiveMenu(null);
    setStudioOpen(false);
    setPlacingDecorationKind(null);
    engineRef.current.openUpgradeTree();
    setHud(engineRef.current.getHudSnapshot());
  }, []);

  const returnToTitle = useCallback(() => {
    musicMoodPreviewRef.current = null;
    setIsPaused(false);
    setFusionLabOpen(false);
    setSkillTreeOpen(false);
    setTutorialOpen(false);
    setActiveMenu(null);
    setStudioOpen(false);
    setPlacingDecorationKind(null);
    engineRef.current.returnToTitle();
    setHud(engineRef.current.getHudSnapshot());
    syncAchievementsAndSave();
  }, [syncAchievementsAndSave]);

  const purchaseUpgrade = useCallback(
    (upgradeId: string) => {
      const res = engineRef.current.purchaseUpgrade(upgradeId);
      if (res.ok) {
        audioRef.current?.playUpgradePurchase();
        setHud(engineRef.current.getHudSnapshot());
        syncAchievementsAndSave();
      }
    },
    [syncAchievementsAndSave]
  );

  const handleSelectChoiceOffer = useCallback(
    (offerId: string, replaceSlotIndex?: number) => {
      const res = engineRef.current.selectChoiceOffer(offerId, replaceSlotIndex);
      if (res.ok) {
        audioRef.current?.playUpgradePurchase();
        syncAchievementsAndSave();
      }
      setHud(engineRef.current.getHudSnapshot());
    },
    [syncAchievementsAndSave]
  );

  // Keyboard shortcuts + WASD/Arrow Free Deep Void Camera Pan + C/Home Recenter
  useEffect(() => {
    const syncPanAxes = () => {
      const held = panKeysRef.current;
      const dx =
        (held.has('KeyD') || held.has('ArrowRight') ? 1 : 0) -
        (held.has('KeyA') || held.has('ArrowLeft') ? 1 : 0);
      const dy =
        (held.has('KeyS') || held.has('ArrowDown') ? 1 : 0) -
        (held.has('KeyW') || held.has('ArrowUp') ? 1 : 0);
      engineRef.current.setCameraPanInput(dx, dy);
    };

    const isPanCode = (code: string) =>
      code === 'KeyW' ||
      code === 'KeyA' ||
      code === 'KeyS' ||
      code === 'KeyD' ||
      code === 'ArrowUp' ||
      code === 'ArrowDown' ||
      code === 'ArrowLeft' ||
      code === 'ArrowRight';

    const onKeyDown = (e: KeyboardEvent) => {
      if (tutorialOpenRef.current) {
        if (e.code === 'Escape') {
          completeTutorial();
        }
        return;
      }

      if (skillTreeOpenRef.current) {
        if (e.code === 'Escape' || e.code === 'KeyK') {
          e.preventDefault();
          setSkillTreeOpen(false);
        }
        return;
      }

      if (placingDecorationKindRef.current !== null) {
        if (e.code === 'Escape') {
          setPlacingDecorationKind(null);
          setStudioOpen(true);
        }
        return;
      }

      if (studioOpenRef.current) {
        if (e.code === 'Escape') {
          musicMoodPreviewRef.current = null;
          setStudioOpen(false);
        }
        return;
      }

      if (activeMenuRef.current !== null) {
        if (e.code === 'Escape') setActiveMenu(null);
        return;
      }

      if (fusionOpenRef.current) {
        if (e.code === 'Escape') setFusionLabOpen(false);
        return;
      }

      const phase = engineRef.current.getPhase();
      const keys = keyBindingsRef.current;

      if (phase === RunPhase.Title) {
        if (e.code === 'Enter' || e.code === 'Space') {
          e.preventDefault();
          startNewRun();
        }
        return;
      }

      if (phase === RunPhase.ActiveRun) {
        const storyBeat = engineRef.current.getPendingStoryBeat();
        if (storyBeat && !isPausedRef.current) {
          if (e.code === 'Space' || e.code === 'Enter') {
            e.preventDefault();
            engineRef.current.advanceStoryBeat();
            setHud(engineRef.current.getHudSnapshot());
            return;
          }
          if (e.code === 'Escape') {
            e.preventDefault();
            engineRef.current.skipStoryBeat();
            setHud(engineRef.current.getHudSnapshot());
            return;
          }
          return;
        }

        const pending = engineRef.current.getPendingChoice();
        if (pending) {
          if (e.code === 'Digit1' && pending.offers[0]) {
            e.preventDefault();
            handleSelectChoiceOffer(pending.offers[0].offerId);
            return;
          }
          if (e.code === 'Digit2' && pending.offers[1]) {
            e.preventDefault();
            handleSelectChoiceOffer(pending.offers[1].offerId);
            return;
          }
          if (e.code === 'Digit3' && pending.offers[2]) {
            e.preventDefault();
            handleSelectChoiceOffer(pending.offers[2].offerId);
            return;
          }
          if (e.code === 'KeyF') {
            e.preventDefault();
            setFusionLabOpen(true);
            return;
          }
        }

        if (!isPausedRef.current && !pending && isPanCode(e.code)) {
          e.preventDefault();
          panKeysRef.current.add(e.code);
          syncPanAxes();
          return;
        }
        if (!isPausedRef.current && !pending && (e.code === 'KeyC' || e.code === 'Home')) {
          e.preventDefault();
          engineRef.current.recenterCamera();
          return;
        }

        if (e.code === 'KeyK' && !isPausedRef.current && !pending) {
          e.preventDefault();
          setToolsDrawerOpen(false);
          setSkillTreeOpen(true);
          return;
        }
        if (e.code === keys.pause || e.code === 'Escape') {
          e.preventDefault();
          setToolsDrawerOpen(false);
          setIsPaused((p) => !p);
          return;
        }
        if (e.code === keys.mute) {
          e.preventDefault();
          setSettings((s) => ({ ...s, muted: !s.muted }));
          return;
        }
        if (e.code === keys.restart) {
          e.preventDefault();
          startNewRun();
          return;
        }
        if (e.code === keys.overclock && !isPausedRef.current && !pending) {
          e.preventDefault();
          audioRef.current?.unlock();
          musicRef.current?.unlock();
          engineRef.current.triggerOverclockPulse();
          engineRef.current.setOverclockHoldActive(true);
        }
      }
    };

    const onKeyUp = (e: KeyboardEvent) => {
      if (panKeysRef.current.delete(e.code)) {
        syncPanAxes();
      }
      if (e.code === keyBindingsRef.current.overclock) {
        engineRef.current.setOverclockHoldActive(touchCtrlRef.current.isOverclockHeld());
      }
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    };
  }, [startNewRun, handleSelectChoiceOffer, completeTutorial]);

  // Non-passive mouse-wheel camera zoom on the Deep Void stage (0.45x - 2.0x)
  useEffect(() => {
    const stage = stageRef.current;
    if (!stage) return;
    const onWheel = (e: WheelEvent) => {
      const phase = engineRef.current.getPhase();
      if (phase !== RunPhase.ActiveRun && phase !== RunPhase.Title) return;
      if (
        activeMenuRef.current !== null ||
        fusionOpenRef.current ||
        skillTreeOpenRef.current ||
        tutorialOpenRef.current ||
        studioOpenRef.current ||
        customizerOpenRef.current ||
        engineRef.current.getPendingChoice() !== null
      ) {
        return;
      }
      e.preventDefault();
      engineRef.current.adjustCameraZoom(e.deltaY < 0 ? 0.12 : -0.12);
    };
    stage.addEventListener('wheel', onWheel, { passive: false });
    return () => stage.removeEventListener('wheel', onWheel);
  }, []);

  const syncWorldPointer = (clientX: number, clientY: number) => {
    const stage = stageRef.current;
    if (!stage) return null;
    const screenPt = TouchControlController.clientToArena(
      clientX,
      clientY,
      stage.getBoundingClientRect()
    );
    lastScreenPointerRef.current = screenPt;
    engineRef.current.setNormalizedPointerOffset(
      (screenPt.x - ARENA_WIDTH * 0.5) / (ARENA_WIDTH * 0.5),
      (screenPt.y - ARENA_HEIGHT * 0.5) / (ARENA_HEIGHT * 0.5)
    );
    const wPt = screenToWorld(
      engineRef.current.getCameraState(),
      screenPt.x,
      screenPt.y,
      worldPtScratchRef.current
    );
    engineRef.current.setCursor(wPt.x, wPt.y);
    return wPt;
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (dragPanRef.current.active && dragPanRef.current.pointerId === e.pointerId) {
      const stage = stageRef.current;
      if (stage) {
        const rect = stage.getBoundingClientRect();
        const scaleX = ARENA_WIDTH / Math.max(1, rect.width);
        const scaleY = ARENA_HEIGHT / Math.max(1, rect.height);
        const dxArena = (e.clientX - dragPanRef.current.lastX) * scaleX;
        const dyArena = (e.clientY - dragPanRef.current.lastY) * scaleY;
        dragPanRef.current.lastX = e.clientX;
        dragPanRef.current.lastY = e.clientY;
        engineRef.current.panCameraByScreenDelta(dxArena, dyArena);
      }
      return;
    }

    const moveRes = touchCtrlRef.current.handleStagePointerMove(
      e.pointerId,
      e.pointerType,
      e.clientX,
      e.clientY
    );
    if (moveRes.pinchZoomDelta !== 0) {
      engineRef.current.adjustCameraZoom(moveRes.pinchZoomDelta);
      return;
    }
    if (!touchCtrlRef.current.shouldTrackMove(e.pointerId, e.pointerType)) return;
    syncWorldPointer(e.clientX, e.clientY);
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    audioRef.current?.unlock();
    musicRef.current?.unlock();
    if ((e.target as HTMLElement | null)?.closest('button, a, input, select, textarea, label, [data-hud-interactive="true"]')) {
      return;
    }
    if (toolsDrawerOpen) setToolsDrawerOpen(false);

    // Right-click or Middle-click drag pans the Deep Void camera freely
    if (
      e.pointerType === 'mouse' &&
      (e.button === 1 || e.button === 2) &&
      engineRef.current.getPhase() === RunPhase.ActiveRun &&
      !isPaused
    ) {
      e.preventDefault();
      dragPanRef.current = {
        active: true,
        pointerId: e.pointerId,
        lastX: e.clientX,
        lastY: e.clientY,
      };
      try {
        e.currentTarget.setPointerCapture?.(e.pointerId);
      } catch {
        // Ignore capture unsupported
      }
      return;
    }

    const wPt = syncWorldPointer(e.clientX, e.clientY);

    if (placingDecorationKindRef.current !== null) {
      if (wPt) {
        const meta = DECORATION_KIND_META[placingDecorationKindRef.current];
        const nextProp: DecorationProp = {
          id: `deco_${Date.now().toString(36)}`,
          kind: placingDecorationKindRef.current,
          label: `${meta.label} #${decorationsRef.current.length + 1}`,
          x: Math.round(Math.max(40, Math.min(WORLD_WIDTH - 40, wPt.x))),
          y: Math.round(Math.max(40, Math.min(WORLD_HEIGHT - 40, wPt.y))),
          scale: meta.defaultScale,
          rotation: 0,
          rotSpeed: meta.defaultRotSpeed,
          alpha: meta.defaultAlpha,
          layer: meta.defaultLayer,
          enabled: true,
        };
        setDecorations((prev) => [...prev, nextProp]);
      }
      setPlacingDecorationKind(null);
      setStudioOpen(true);
      return;
    }

    const canControlArena =
      engineRef.current.getPhase() === RunPhase.ActiveRun &&
      !isPaused &&
      activeMenu === null &&
      !fusionLabOpen &&
      !skillTreeOpen &&
      !tutorialOpen &&
      !studioOpen &&
      hud.pendingChoice === null &&
      hud.pendingReplacementOffer === null &&
      hud.pendingStoryBeat === null;

    const action = touchCtrlRef.current.handleStagePointerDown(
      e.pointerId,
      e.pointerType,
      e.button,
      canControlArena,
      e.clientX,
      e.clientY
    );
    if (action.cancelOverclockHold) {
      engineRef.current.setOverclockHoldActive(false);
    }
    if ((action.trackAim || action.cancelOverclockHold) && e.pointerType !== 'mouse') {
      try {
        e.currentTarget.setPointerCapture?.(e.pointerId);
      } catch {
        // Ignore capture unsupported
      }
    }
    if (action.triggerImmediatePulse) {
      engineRef.current.triggerOverclockPulse();
    }
    engineRef.current.setOverclockHoldActive(touchCtrlRef.current.isOverclockHeld());
  };

  const handlePointerUpOrCancel = (e: React.PointerEvent<HTMLDivElement>) => {
    if (dragPanRef.current.active && dragPanRef.current.pointerId === e.pointerId) {
      dragPanRef.current.active = false;
      try {
        e.currentTarget.releasePointerCapture?.(e.pointerId);
      } catch {
        // Ignore
      }
      return;
    }
    touchCtrlRef.current.handleStagePointerEnd(e.pointerId, e.pointerType);
    if (e.pointerType !== 'mouse') {
      try {
        e.currentTarget.releasePointerCapture?.(e.pointerId);
      } catch {
        // Ignore capture release errors
      }
    }
    engineRef.current.setOverclockHoldActive(touchCtrlRef.current.isOverclockHeld());
  };

  const toggleFullscreen = () => {
    const el = wrapperRef.current;
    if (!el) return;
    if (!document.fullscreenElement) {
      void el.requestFullscreen?.().catch(() => {});
    } else {
      void document.exitFullscreen?.().catch(() => {});
    }
  };

  const handleResetSave = () => {
    clearSaveProfile();
    engineRef.current.resetSaveProgress();
    setUnlockedAchievements([]);
    unlockedRef.current = [];
    setHud(engineRef.current.getHudSnapshot());
    setActiveMenu(null);
  };

  const handleImportProfile = (profile: SaveProfile) => {
    engineRef.current.hydratePersistedState({
      walletShards: profile.walletShards,
      runNumber: profile.runNumber,
      bestNodesCleared: profile.bestNodesCleared,
      bestShardsInRun: profile.bestShardsInRun,
      lifetimeNodesCleared: profile.lifetimeNodesCleared,
      victories: profile.victories,
      selectedOperatorId: profile.selectedOperatorId,
      researchLevels: profile.researchLevels,
      codex: profile.codex,
    });
    setSettings(profile.settings);
    setKeyBindings(profile.keyBindings);
    setUnlockedAchievements(profile.unlockedAchievements);
    unlockedRef.current = profile.unlockedAchievements;
    persistSaveProfile(profile);
    setHud(engineRef.current.getHudSnapshot());
  };

  const tr = (key: keyof TranslationDictionary, vars?: Record<string, string | number>) =>
    translate(settings.locale, key, vars);

  const coreCritical =
    hud.phase === RunPhase.ActiveRun && hud.coreIntegrity <= hud.maxCoreIntegrity * 0.3;
  const canOpenFusion =
    hud.phase === RunPhase.ActiveRun &&
    hud.activeAttacks.filter(
      (a) => (hud.allowFusedReFusion || !a.isFused) && a.level >= hud.minFusionLevel
    ).length >= 2;

  const computedAutoMood: MusicMood =
    activeMenu === 'credits'
      ? 'credits'
      : hud.phase === RunPhase.Title
        ? 'title'
        : hud.phase === RunPhase.RunSummary || hud.phase === RunPhase.UpgradeTree
          ? 'summary'
          : hud.bossActive
            ? 'boss'
            : hud.coreIntegrity <= hud.maxCoreIntegrity * 0.3
              ? 'critical'
              : 'combat';
  const activeOstTrack = manualOstTrackId
    ? getOstTrackDef(manualOstTrackId)
    : resolveOstTrackForMood(computedAutoMood, hud.lastRunSummary?.outcome ?? null);

  const handleSelectOstTrack = (trackId: OstTrackId) => {
    audioRef.current?.unlock();
    musicRef.current?.unlock();
    setManualOstTrackId(trackId);
    setManualOstPaused(false);
  };

  const handleToggleOstPlayPause = () => {
    audioRef.current?.unlock();
    musicRef.current?.unlock();
    if (!manualOstTrackId) {
      setManualOstTrackId(activeOstTrack.id);
      setManualOstPaused(true);
    } else {
      setManualOstPaused((p) => !p);
    }
  };

  const handleStepOstTrack = (delta: -1 | 1) => {
    audioRef.current?.unlock();
    musicRef.current?.unlock();
    const idx = OST_TRACKS.findIndex((t) => t.id === activeOstTrack.id);
    const next = OST_TRACKS[(idx + delta + OST_TRACKS.length) % OST_TRACKS.length];
    setManualOstTrackId(next.id);
    setManualOstPaused(false);
  };

  const handleResumeAutoMood = () => {
    audioRef.current?.unlock();
    musicRef.current?.unlock();
    setManualOstTrackId(null);
    setManualOstPaused(false);
  };

  const showTouchPad =
    settings.touchControls === 'always' || (settings.touchControls === 'auto' && hasTouchDevice);
  const compactHud = stageSize.width < 920 || showTouchPad;
  const arenaInteractive =
    hud.phase === RunPhase.ActiveRun &&
    !isPaused &&
    activeMenu === null &&
    !fusionLabOpen &&
    !skillTreeOpen &&
    !tutorialOpen &&
    !studioOpen &&
    !customizerOpen &&
    hud.pendingChoice === null &&
    hud.pendingReplacementOffer === null &&
    hud.pendingStoryBeat === null;

  useEffect(() => {
    if (!arenaInteractive) {
      panKeysRef.current.clear();
      dragPanRef.current.active = false;
      engineRef.current.setCameraPanInput(0, 0);
      touchCtrlRef.current.reset();
      engineRef.current.setOverclockHoldActive(false);
    }
  }, [arenaInteractive]);

  return (
    <I18nProvider locale={settings.locale}>
    <div
      ref={wrapperRef}
      className="w-full h-[100dvh] bg-[var(--sb-bg)] flex items-center justify-center overflow-hidden select-none"
    >
      {/* 16:9 Aspect-Locked Dual-Canvas Stage */}
      <div
        ref={stageRef}
        data-testid="breach-stage"
        data-renderer={rendererMode}
        style={{ width: `${stageSize.width}px`, height: `${stageSize.height}px` }}
        onPointerMove={handlePointerMove}
        onPointerDown={handlePointerDown}
        onPointerUp={handlePointerUpOrCancel}
        onPointerCancel={handlePointerUpOrCancel}
        onContextMenu={(e) => e.preventDefault()}
        className="relative sb-stage-touch overflow-hidden rounded-lg border border-[var(--sb-border)] bg-[var(--sb-surface)] shadow-2xl select-none"
      >
        <canvas
          ref={glCanvasRef}
          data-layer="webgl2"
          className="absolute inset-0 w-full h-full block pointer-events-none"
        />

        <canvas
          ref={overlayCanvasRef}
          data-layer="overlay"
          className="absolute inset-0 w-full h-full block pointer-events-none"
        />

        {/* Hard-Sci-Fi Orbital Command HUD (ActiveRun) */}
        {hud.phase === RunPhase.ActiveRun && (
          <>
            <div className="absolute inset-x-0 top-0 z-20 pointer-events-none px-2.5 sm:px-3.5 pt-2">
              <div className="grid grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-start gap-2">
                {/* Top-Left Telemetry Wing: Google Flow Winged Sector & XP Badge */}
                <div className="min-w-0 flex items-start gap-2">
                  <div
                    className={`relative shrink-0 drop-shadow-[0_6px_16px_rgba(0,0,0,0.75)] ${
                      compactHud ? 'w-[178px] h-[85px]' : 'w-[228px] h-[108px]'
                    }`}
                  >
                    <img
                      src={UI_CHROME_PATHS.sectorBadge}
                      alt=""
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-0 w-full h-full object-fill select-none"
                    />
                    <div className="absolute left-[26%] right-[19.5%] top-[24%] bottom-[22%] flex flex-col justify-center gap-1 px-1">
                      <div
                        data-testid="hud-stage-badge"
                        className="font-display text-[10px] sm:text-[11px] font-extrabold tracking-[0.1em] text-slate-100 uppercase tabular-nums flex items-center justify-between gap-1 leading-none"
                      >
                        <span className="text-amber-400">
                          S{String(hud.stageNumber).padStart(2, '0')}
                          {hud.gameMode === 'free_roam' ? '∞' : '/06'}
                        </span>
                        <span>LVL {hud.runLevel}</span>
                      </div>
                      <div className="flex items-center justify-between gap-1 leading-none">
                        <span className="font-telemetry text-[8.5px] sm:text-[9px] text-slate-300 tabular-nums truncate">
                          {hud.companion && !compactHud ? (
                            <span data-testid="hud-companion-badge" className="text-sky-300">
                              MK.{hud.companion.level}
                            </span>
                          ) : (
                            'AEGIS-9'
                          )}
                          {' · XP '}
                          {Math.min(100, Math.round((hud.runXp / Math.max(1, hud.xpToNext)) * 100))}%
                        </span>
                        {hud.combo > 1 && (
                          <span className="px-1 bg-purple-500/28 border border-purple-400/60 text-purple-200 font-display text-[8.5px] sm:text-[9px] font-bold tracking-wider tabular-nums shrink-0">
                            {hud.combo}×
                          </span>
                        )}
                      </div>
                    </div>

                    {/* Recessed Bottom Slot XP Conduit */}
                    <div className="absolute left-[30.2%] right-[29.2%] top-[79.2%] h-[4.6%] bg-slate-950/95 overflow-hidden">
                      <div
                        className="h-full bg-gradient-to-r from-amber-500 via-amber-400 to-yellow-200 shadow-[0_0_8px_rgba(245,158,11,0.85)] transition-all duration-150"
                        style={{
                          width: `${Math.min(100, Math.round((hud.runXp / Math.max(1, hud.xpToNext)) * 100))}%`,
                        }}
                      />
                    </div>
                  </div>

                  {settings.showFpsCounter && !compactHud && (
                    <div className="sb-plate sb-chamfer-sm px-2 py-1 text-[10px] font-telemetry text-emerald-300 tabular-nums">
                      {fpsDisplay} FPS
                    </div>
                  )}
                </div>

                {/* Top-Center Hero Bridge: AEGIS-9 Citadel Core Hull Integrity + Sector Clock (Google Flow Metallic HUD Plate) */}
                <div className="flex flex-col items-center">
                  <div
                    data-testid="breach-timer"
                    className={`relative px-6 sm:px-8 py-2.5 sm:py-3 flex items-center gap-3 sm:gap-4 drop-shadow-[0_8px_20px_rgba(0,0,0,0.72)] ${
                      coreCritical ? 'brightness-110' : ''
                    }`}
                  >
                    <img
                      src="./assets/ui/ui_hud_plate.png"
                      alt=""
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-0 w-full h-full object-fill select-none"
                    />
                    {coreCritical && (
                      <div className="pointer-events-none absolute inset-1 border border-rose-500/80 bg-rose-950/35 animate-pulse" />
                    )}
                    <div className="relative z-10 flex items-center gap-2">
                      <IconShieldCore
                        size={17}
                        className={coreCritical ? 'text-rose-400 animate-pulse' : 'text-amber-400'}
                      />
                      <div className="flex flex-col">
                        <div className="flex items-baseline justify-between gap-2 leading-none mb-1">
                          <span className="font-display text-[9px] font-bold tracking-[0.16em] text-slate-300 uppercase">
                            {tr('hudCore')}
                          </span>
                          <span
                            className={`font-telemetry text-xs font-bold tabular-nums ${
                              coreCritical ? 'text-rose-300' : 'text-slate-100'
                            }`}
                          >
                            {hud.coreIntegrity}
                            <span className="text-slate-400 font-normal">/{hud.maxCoreIntegrity}</span>
                          </span>
                        </div>
                        {/* 10-Segment Aerospace Hull Integrity Gauge */}
                        <div className="flex items-center gap-[2px]">
                          {Array.from({ length: 10 }).map((_, segIdx) => {
                            const ratio = hud.coreIntegrity / Math.max(1, hud.maxCoreIntegrity);
                            const lit = ratio >= (segIdx + 0.35) / 10;
                            return (
                              <span
                                key={segIdx}
                                className={`h-1.5 w-2.5 sm:w-3 transition-colors duration-150 ${
                                  lit
                                    ? coreCritical
                                      ? 'bg-rose-500 shadow-[0_0_6px_rgba(244,63,94,0.8)]'
                                      : 'bg-gradient-to-t from-amber-500 to-amber-300'
                                    : 'bg-slate-800/85'
                                }`}
                              />
                            );
                          })}
                        </div>
                      </div>
                    </div>

                    <div className="relative z-10 h-6 w-px bg-slate-600/70" />

                    <div className="relative z-10 flex flex-col items-end leading-none">
                      <span className="font-display text-[9px] tracking-[0.16em] text-slate-400 uppercase mb-0.5">
                        {hud.bossActive ? tr('hudBoss') : 'TIMER'}
                      </span>
                      <span
                        className={`font-display text-sm sm:text-base font-extrabold tracking-wider tabular-nums ${
                          hud.bossActive ? 'text-rose-400' : 'text-sky-300'
                        }`}
                      >
                        {hud.bossActive
                          ? `${hud.bossHp}`
                          : `${String(Math.floor(hud.stageTimeRemainingSec / 60)).padStart(2, '0')}:${String(
                              Math.max(0, Math.floor(hud.stageTimeRemainingSec % 60))
                            ).padStart(2, '0')}`}
                      </span>
                    </div>
                  </div>

                  {/* Winged Google Flow Sovereign Boss Integrity Crown */}
                  {hud.bossActive && (
                    <div
                      data-testid="hud-boss-bar"
                      className="relative mt-0.5 w-[280px] sm:w-[376px] h-[62px] sm:h-[82px] drop-shadow-[0_10px_24px_rgba(0,0,0,0.8)]"
                    >
                      <img
                        src="./assets/ui/ui_boss_bar_frame.png"
                        alt=""
                        aria-hidden="true"
                        className="pointer-events-none absolute inset-0 w-full h-full object-contain select-none"
                      />
                      <div className="absolute left-[26%] right-[26%] top-[38%] bottom-[38%] bg-slate-950/85 overflow-hidden border border-rose-500/40">
                        <div
                          className="h-full bg-gradient-to-r from-rose-600 via-rose-500 to-amber-400 shadow-[0_0_12px_rgba(244,63,94,0.85)] transition-all duration-150"
                          style={{
                            width: `${Math.min(100, Math.round((hud.bossHp / Math.max(1, hud.bossMaxHp)) * 100))}%`,
                          }}
                        />
                        <div className="absolute inset-0 flex items-center justify-center font-display text-[9px] sm:text-[10px] font-extrabold tracking-[0.18em] text-white drop-shadow-[0_1px_2px_rgba(0,0,0,0.95)] uppercase tabular-nums">
                          SOVEREIGN · {hud.bossHp}
                        </div>
                      </div>
                    </div>
                  )}
                </div>

                {/* Top-Right Command Wing: Shards, Skills, Overclock Reactor & Sleek Icon Tools */}
                <div
                  data-hud-interactive="true"
                  className="min-w-0 flex items-center justify-end gap-1.5 pointer-events-auto relative"
                >
                  {/* Data Shards Telemetry */}
                  <div
                    title={`Banked: ${hud.bankedShardsThisRun} | At Risk: +${hud.atRiskShardsThisRun}`}
                    className="sb-plate sb-chamfer-sm px-2.5 py-1.5 flex items-center gap-1.5 font-telemetry text-xs pointer-events-none"
                  >
                    <IconShard size={13} className="text-amber-400 shrink-0" />
                    <span className="text-amber-300 font-bold tabular-nums">
                      {hud.bankedShardsThisRun}
                    </span>
                    {hud.atRiskShardsThisRun > 0 && (
                      <span className="text-[10px] text-amber-200/75 tabular-nums">
                        +{hud.atRiskShardsThisRun}
                      </span>
                    )}
                  </div>

                  {/* Tactical Skills Trigger */}
                  {(hud.unspentSkillPoints > 0 || !compactHud) && (
                    <button
                      type="button"
                      tabIndex={-1}
                      data-testid="hud-skills-btn"
                      onClick={(e) => {
                        e.stopPropagation();
                        e.currentTarget.blur();
                        setToolsDrawerOpen(false);
                        setSkillTreeOpen(true);
                      }}
                      onPointerDown={(e) => e.stopPropagation()}
                      className={`sb-chamfer-sm px-2.5 py-1.5 inline-flex items-center gap-1.5 font-display text-[11px] font-bold tracking-[0.1em] uppercase cursor-pointer tabular-nums transition ${
                        hud.unspentSkillPoints > 0
                          ? 'sb-btn-primary sb-pulse-alert'
                          : 'sb-btn-tactical'
                      }`}
                    >
                      <IconSkillTree size={14} />
                      <span>{tr('hudSkills')}</span>
                      {hud.unspentSkillPoints > 0 && (
                        <span className="px-1 bg-slate-950/85 text-amber-300 font-telemetry text-[10px]">
                          +{hud.unspentSkillPoints}
                        </span>
                      )}
                    </button>
                  )}

                  {/* Conditional High-Priority Extract & Fusion Alerts */}
                  {hud.extractionWindowSec > 0 && (
                    <button
                      type="button"
                      tabIndex={-1}
                      data-testid="hud-extract-btn"
                      onClick={(e) => {
                        e.stopPropagation();
                        e.currentTarget.blur();
                        engineRef.current.extractRunNow();
                        setHud(engineRef.current.getHudSnapshot());
                        syncAchievementsAndSave();
                      }}
                      onPointerDown={(e) => e.stopPropagation()}
                      className="sb-chamfer-sm px-2.5 py-1.5 inline-flex items-center gap-1 border border-emerald-400/75 bg-emerald-500/22 hover:bg-emerald-500/35 text-emerald-200 font-display text-[11px] font-bold tracking-wider uppercase cursor-pointer tabular-nums"
                    >
                      <IconExtract size={13} />
                      <span>
                        {tr('hudExtract')} {hud.extractionWindowSec.toFixed(0)}s
                      </span>
                    </button>
                  )}

                  {canOpenFusion && (
                    <button
                      type="button"
                      tabIndex={-1}
                      data-testid="hud-fusion-btn"
                      onClick={(e) => {
                        e.stopPropagation();
                        e.currentTarget.blur();
                        setToolsDrawerOpen(false);
                        setFusionLabOpen(true);
                      }}
                      onPointerDown={(e) => e.stopPropagation()}
                      className="sb-chamfer-sm px-2.5 py-1.5 inline-flex items-center gap-1 border border-purple-400/70 bg-purple-500/20 hover:bg-purple-500/35 text-purple-200 font-display text-[11px] font-bold tracking-wider uppercase cursor-pointer"
                    >
                      <IconFusion size={13} />
                      <span>{tr('hudFuse')}</span>
                    </button>
                  )}

                  {/* Overclock Reactor Gauge (Desktop) */}
                  {!showTouchPad && !compactHud && (
                    <div
                      className={`sb-plate sb-chamfer-sm px-2.5 py-1 flex flex-col justify-center min-w-[92px] pointer-events-none ${
                        hud.overclockReadyRatio >= 0.999 ? 'sb-plate-accent' : ''
                      }`}
                    >
                      <div className="flex items-center justify-between gap-1 text-[10px] font-display font-bold tracking-[0.1em] uppercase">
                        <span
                          className={`inline-flex items-center gap-1 ${
                            hud.overclockReadyRatio >= 0.999 ? 'text-amber-300' : 'text-slate-400'
                          }`}
                        >
                          <IconOverclock size={11} />
                          {hud.overclockReadyRatio >= 0.999
                            ? 'OC READY'
                            : `${hud.overclockCooldownRemaining.toFixed(1)}s`}
                        </span>
                      </div>
                      <div className="w-full h-1 mt-1 bg-slate-950/90 overflow-hidden">
                        <div
                          className={`h-full transition-all duration-100 ${
                            hud.overclockReadyRatio >= 0.999
                              ? 'bg-gradient-to-r from-amber-400 to-yellow-200'
                              : 'bg-sky-400/75'
                          }`}
                          style={{ width: `${Math.round(hud.overclockReadyRatio * 100)}%` }}
                        />
                      </div>
                    </div>
                  )}

                  {/* Clean Aerospace Icon Controls (Mute, Command Drawer, Pause) */}
                  <button
                    type="button"
                    tabIndex={-1}
                    title={settings.muted ? 'Unmute Audio' : 'Mute Audio'}
                    onClick={(e) => {
                      e.stopPropagation();
                      e.currentTarget.blur();
                      setSettings((s) => ({ ...s, muted: !s.muted }));
                    }}
                    onPointerDown={(e) => e.stopPropagation()}
                    className="sb-icon-btn sb-chamfer-sm w-8 h-8 cursor-pointer"
                  >
                    {settings.muted ? <IconVolumeOff size={15} /> : <IconVolumeOn size={15} />}
                  </button>

                  {!compactHud && (
                    <button
                      type="button"
                      tabIndex={-1}
                      data-testid="hud-tools-drawer-btn"
                      title="Tactical Systems & View Tools"
                      onClick={(e) => {
                        e.stopPropagation();
                        e.currentTarget.blur();
                        setToolsDrawerOpen((v) => !v);
                      }}
                      onPointerDown={(e) => e.stopPropagation()}
                      className={`sb-icon-btn sb-chamfer-sm w-8 h-8 cursor-pointer ${
                        toolsDrawerOpen ? 'border-amber-400/70 text-amber-300' : ''
                      }`}
                    >
                      <IconDrawer size={15} />
                    </button>
                  )}

                  {compactHud && (
                    <button
                      type="button"
                      tabIndex={-1}
                      title="Toggle Sector Radar"
                      onClick={(e) => {
                        e.stopPropagation();
                        e.currentTarget.blur();
                        setRadarVisibleOnCompact((v) => !v);
                      }}
                      onPointerDown={(e) => e.stopPropagation()}
                      className={`sb-icon-btn sb-chamfer-sm w-8 h-8 cursor-pointer ${
                        radarVisibleOnCompact ? 'border-sky-400/70 text-sky-300' : ''
                      }`}
                    >
                      <IconRadar size={15} />
                    </button>
                  )}

                  <button
                    type="button"
                    tabIndex={-1}
                    data-testid="hud-pause-btn"
                    title="Pause (Esc)"
                    onClick={(e) => {
                      e.stopPropagation();
                      e.currentTarget.blur();
                      setToolsDrawerOpen(false);
                      setIsPaused((p) => !p);
                    }}
                    onPointerDown={(e) => e.stopPropagation()}
                    className="sb-icon-btn sb-chamfer-sm w-8 h-8 border-amber-400/45 text-amber-300 cursor-pointer"
                  >
                    <IconPause size={15} />
                  </button>

                  {/* Collapsible Tactical Command Drawer (Replaces old STUDIO/SPR/THTR/FS pill clutter!) */}
                  {toolsDrawerOpen && !compactHud && (
                    <div
                      data-testid="hud-tools-drawer"
                      onPointerDown={(e) => e.stopPropagation()}
                      className="absolute right-0 top-10 z-30 w-60 sb-plate sb-plate-accent sb-chamfer p-2.5 flex flex-col gap-1 text-xs"
                    >
                      <div className="px-1.5 pb-1 mb-0.5 border-b border-slate-700/60 font-display text-[10px] tracking-[0.16em] text-amber-400 uppercase">
                        Command Utilities
                      </div>

                      <button
                        type="button"
                        tabIndex={-1}
                        data-testid="hud-studio-btn"
                        onClick={(e) => {
                          e.stopPropagation();
                          e.currentTarget.blur();
                          setToolsDrawerOpen(false);
                          setStudioOpen(true);
                        }}
                        className="w-full px-2 py-1.5 flex items-center justify-between gap-3 whitespace-nowrap text-left hover:bg-purple-500/15 text-purple-200 transition cursor-pointer"
                      >
                        <span className="inline-flex items-center gap-2 font-ui font-semibold">
                          <IconStudio size={14} /> {tr('hudStudio')}
                        </span>
                        <span className="font-telemetry text-[10px] text-purple-300/80">MODS</span>
                      </button>

                      <button
                        type="button"
                        tabIndex={-1}
                        data-testid="hud-art-toggle"
                        onClick={(e) => {
                          e.stopPropagation();
                          e.currentTarget.blur();
                          toggleArtMode();
                        }}
                        className="w-full px-2 py-1.5 flex items-center justify-between gap-3 whitespace-nowrap text-left hover:bg-amber-500/15 text-slate-200 transition cursor-pointer"
                      >
                        <span className="font-ui font-semibold">Art Pipeline</span>
                        <span className="font-telemetry text-[10px] font-bold text-amber-300">
                          {settings.artMode === 'nanobanana_sprites' ? 'SPRITES' : 'VECTOR'}
                        </span>
                      </button>

                      <button
                        type="button"
                        tabIndex={-1}
                        data-testid="hud-ssaa-toggle"
                        onClick={(e) => {
                          e.stopPropagation();
                          e.currentTarget.blur();
                          setSettings((s) => ({
                            ...s,
                            renderQuality:
                              s.renderQuality === 'auto'
                                ? 'crisp'
                                : s.renderQuality === 'crisp'
                                  ? 'performance'
                                  : 'auto',
                          }));
                        }}
                        className="w-full px-2 py-1.5 flex items-center justify-between gap-3 whitespace-nowrap text-left hover:bg-emerald-500/15 text-slate-200 transition cursor-pointer"
                      >
                        <span className="font-ui font-semibold">Supersampling</span>
                        <span className="font-telemetry text-[10px] font-bold text-emerald-300">
                          {settings.renderQuality === 'crisp'
                            ? 'ULTRA 2×+'
                            : settings.renderQuality === 'performance'
                              ? 'PERF 0.85×'
                              : 'AUTO 1.5×+'}
                        </span>
                      </button>

                      <button
                        type="button"
                        tabIndex={-1}
                        data-testid="hud-edge-pan-toggle"
                        onClick={(e) => {
                          e.stopPropagation();
                          e.currentTarget.blur();
                          engineRef.current.setCameraEdgePanEnabled(!hud.cameraEdgePanEnabled);
                          setHud(engineRef.current.getHudSnapshot());
                        }}
                        className="w-full px-2 py-1.5 flex items-center justify-between gap-3 whitespace-nowrap text-left hover:bg-sky-500/15 text-slate-200 transition cursor-pointer"
                      >
                        <span className="inline-flex items-center gap-2 font-ui font-semibold">
                          <IconCrosshair size={13} /> Edge-Scroll Pan
                        </span>
                        <span
                          className={`font-telemetry text-[10px] font-bold ${
                            hud.cameraEdgePanEnabled ? 'text-sky-300' : 'text-slate-500'
                          }`}
                        >
                          {hud.cameraEdgePanEnabled ? 'ON' : 'OFF'}
                        </span>
                      </button>

                      <button
                        type="button"
                        tabIndex={-1}
                        onClick={(e) => {
                          e.stopPropagation();
                          e.currentTarget.blur();
                          setSettings((s) => ({
                            ...s,
                            viewMode: s.viewMode === 'theater' ? 'standard' : 'theater',
                          }));
                        }}
                        className="w-full px-2 py-1.5 flex items-center justify-between gap-3 whitespace-nowrap text-left hover:bg-slate-700/40 text-slate-200 transition cursor-pointer"
                      >
                        <span className="inline-flex items-center gap-2 font-ui font-semibold">
                          <IconTheater size={13} /> Viewport
                        </span>
                        <span className="font-telemetry text-[10px] text-slate-400">
                          {settings.viewMode === 'theater' ? 'THEATER' : 'STANDARD'}
                        </span>
                      </button>

                      <button
                        type="button"
                        tabIndex={-1}
                        onClick={(e) => {
                          e.stopPropagation();
                          e.currentTarget.blur();
                          toggleFullscreen();
                        }}
                        className="w-full px-2 py-1.5 flex items-center justify-between gap-3 whitespace-nowrap text-left hover:bg-slate-700/40 text-slate-200 transition cursor-pointer"
                      >
                        <span className="inline-flex items-center gap-2 font-ui font-semibold">
                          <IconFullscreen size={13} /> Fullscreen
                        </span>
                        <span className="font-telemetry text-[10px] text-slate-400">
                          {isFullscreen ? 'EXIT' : 'ENTER'}
                        </span>
                      </button>

                      <div className="mt-0.5 pt-1 border-t border-slate-800 px-1.5 text-[10px] font-telemetry text-slate-400 leading-tight">
                        PAN: WASD · RMB Drag · Radar · C=Core
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* Bottom-Left Modular Arsenal Hardpoints & Passive Bays */}
            <div
              className={`absolute left-2.5 sm:left-3.5 bottom-2.5 z-10 pointer-events-none flex flex-col items-start gap-1.5 max-w-[calc(100%-220px)] ${
                showTouchPad ? 'max-w-[calc(100%-110px)]' : ''
              }`}
            >
              <div className="flex flex-wrap items-center gap-1.5" data-testid="hud-active-slots">
                {(() => {
                  const maxInline = compactHud ? 4 : 6;
                  const visibleAttacks = hud.activeAttacks.slice(0, maxInline);
                  const emptyCap = compactHud ? 0 : Math.min(4, hud.maxActiveSlots);
                  const emptyCount = Math.max(0, emptyCap - visibleAttacks.length);
                  const hiddenCount = Math.max(0, hud.activeAttacks.length - visibleAttacks.length);
                  return (
                    <>
                      {visibleAttacks.map((atk, idx) => {
                        const isCuratedKnown =
                          ATTACK_DEFINITIONS.some((d) => d.id === atk.definitionId) ||
                          FUSION_RECIPES.some((r) => r.id === atk.definitionId);
                        const iconSrc =
                          settings.artMode === 'nanobanana_sprites' && isCuratedKnown
                            ? getSlotSrc(attackIdToAssetSlot(atk.definitionId)) ??
                              sharedWeaponComposer.getAttackIconUrl(atk)
                            : sharedWeaponComposer.getAttackIconUrl(atk);
                        return (
                          <div
                            key={atk.instanceId}
                            className={`relative shrink-0 drop-shadow-[0_6px_14px_rgba(0,0,0,0.65)] ${
                              compactHud ? 'w-[148px] h-[48px]' : 'w-[186px] h-[60px]'
                            }`}
                          >
                            <img
                              src="./assets/ui/ui_weapon_socket.png"
                              alt=""
                              aria-hidden="true"
                              className="pointer-events-none absolute inset-0 w-full h-full object-fill select-none"
                            />
                            {/* Left Recessed Square Icon Dock */}
                            <div
                              className="absolute left-[10%] top-[20%] w-[21.5%] h-[60%] flex items-center justify-center p-0.5"
                              style={{ boxShadow: `inset 0 0 8px ${atk.colorHex}45` }}
                            >
                              {iconSrc && (
                                <img
                                  src={iconSrc}
                                  alt={atk.name}
                                  className="w-full h-full object-contain"
                                />
                              )}
                            </div>
                            {/* Right Telemetry Screen Chamber */}
                            <div className="absolute left-[38%] right-[11%] top-[22%] bottom-[22%] flex flex-col justify-center leading-tight min-w-0">
                              <div className="flex items-center justify-between gap-1">
                                <span
                                  style={{ color: atk.colorHex }}
                                  className="font-display text-[10px] sm:text-[11px] font-bold tracking-wide truncate"
                                >
                                  {atk.name}
                                </span>
                                <span className="font-telemetry text-[8.5px] px-1 bg-slate-950/90 border border-slate-700/70 text-slate-200 shrink-0">
                                  MK.{atk.level}
                                </span>
                              </div>
                              {!compactHud && (
                                <span className="font-telemetry text-[8.5px] text-slate-300/85 uppercase tracking-wider truncate mt-0.5">
                                  BAY 0{idx + 1} · {atk.payload}
                                </span>
                              )}
                            </div>
                          </div>
                        );
                      })}
                      {Array.from({ length: emptyCount }).map((_, i) => (
                        <div
                          key={`empty-a-${i}`}
                          className="sb-weapon-socket-empty sb-chamfer-sm px-2.5 py-2 flex items-center gap-1.5 font-telemetry text-[10px] text-slate-500/80 uppercase tracking-wider"
                        >
                          <span className="w-1.5 h-1.5 bg-slate-700/80" />
                          <span>BAY 0{visibleAttacks.length + i + 1}</span>
                        </div>
                      ))}
                      {hiddenCount > 0 && (
                        <div className="sb-plate sb-chamfer-sm px-2 py-1.5 border-purple-400/60 text-purple-200 font-telemetry text-[11px] font-bold">
                          +{hiddenCount}
                        </div>
                      )}
                    </>
                  );
                })()}
              </div>

              {!compactHud && (
                <div className="flex items-center gap-1.5" data-testid="hud-passive-slots">
                  {Array.from({ length: hud.maxPassiveSlots }).map((_, i) => {
                    const p = hud.passives[i];
                    return (
                      <div
                        key={`pas-${i}`}
                        className={`sb-chamfer-sm px-2 py-0.5 text-[10px] font-telemetry tracking-wide uppercase ${
                          p
                            ? 'sb-plate border-emerald-400/50 text-emerald-300'
                            : 'sb-weapon-socket-empty text-slate-500/75'
                        }`}
                      >
                        {p ? `${p.name} MK.${p.level}` : `AUX 0${i + 1}`}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Bottom-Right Interactive Tactical Radar Minimap (Full 3200x1800 Deep Void View) */}
            {(!compactHud || radarVisibleOnCompact) && (
              <div
                data-hud-interactive="true"
                className={`absolute z-20 pointer-events-none ${
                  showTouchPad ? 'right-2.5 bottom-24' : 'right-3.5 bottom-2.5'
                }`}
              >
                <TacticalRadarMinimap
                  engineRef={engineRef}
                  cameraZoom={hud.cameraZoom}
                  compact={compactHud}
                  onNavigateWorld={(wx, wy) => {
                    engineRef.current.setCameraAnchor(wx, wy);
                    setHud(engineRef.current.getHudSnapshot());
                  }}
                  onRecenter={() => {
                    engineRef.current.recenterCamera();
                    setHud(engineRef.current.getHudSnapshot());
                  }}
                  onAdjustZoom={(delta) => {
                    engineRef.current.adjustCameraZoom(delta);
                    setHud(engineRef.current.getHudSnapshot());
                  }}
                  onResetZoom={() => {
                    engineRef.current.setCameraZoom(CAMERA_DEFAULT_ZOOM);
                    setHud(engineRef.current.getHudSnapshot());
                  }}
                />
              </div>
            )}

            {showTouchPad && arenaInteractive && (
              <TouchHudControls
                readyRatio={hud.overclockReadyRatio}
                cooldownRemaining={hud.overclockCooldownRemaining}
                holdChargeRatio={hud.overclockHoldChargeRatio}
                isHolding={hud.overclockHoldActive}
                onHoldStart={(e) => {
                  e.stopPropagation();
                  audioRef.current?.unlock();
                  musicRef.current?.unlock();
                  try {
                    e.currentTarget.setPointerCapture?.(e.pointerId);
                  } catch {
                    // Ignore
                  }
                  touchCtrlRef.current.setPadHoldActive(true);
                  engineRef.current.setOverclockHoldActive(touchCtrlRef.current.isOverclockHeld());
                }}
                onHoldEnd={(e) => {
                  e.stopPropagation();
                  try {
                    e.currentTarget.releasePointerCapture?.(e.pointerId);
                  } catch {
                    // Ignore
                  }
                  touchCtrlRef.current.setPadHoldActive(false);
                  engineRef.current.setOverclockHoldActive(touchCtrlRef.current.isOverclockHeld());
                }}
              />
            )}
          </>
        )}

        {/* Phase Overlays */}
        {hud.phase === RunPhase.Title && (
          <TitleOverlay
            hud={hud}
            artMode={settings.artMode}
            runConfig={runConfig}
            getSlotSrc={getSlotSrc}
            onToggleArtMode={toggleArtMode}
            onSelectOperator={(opId) => {
              engineRef.current.setSelectedOperator(opId);
              setHud(engineRef.current.getHudSnapshot());
              syncAchievementsAndSave();
            }}
            onToggleOverdrive={(enabled) => {
              engineRef.current.setOverdriveEnabled(enabled);
              setHud(engineRef.current.getHudSnapshot());
            }}
            onChangeRunConfig={updateRunConfig}
            onOpenCustomizations={() => {
              audioRef.current?.unlock();
              musicRef.current?.unlock();
              setCustomizerOpen(true);
            }}
            onStartRun={startNewRun}
            onOpenUpgradeTree={openUpgradeTree}
            onOpenMenu={(m) => {
              audioRef.current?.unlock();
              musicRef.current?.unlock();
              setActiveMenu(m);
            }}
            onOpenStudio={() => {
              audioRef.current?.unlock();
              musicRef.current?.unlock();
              setActiveMenu(null);
              setStudioOpen(true);
            }}
          />
        )}

        {hud.phase === RunPhase.Title && customizerOpen && (
          <FreeRoamCustomizerModal
            config={runConfig}
            onUpdateConfig={updateRunConfig}
            onResetDefaults={() => setRunConfig(createDefaultRunConfig('free_roam'))}
            onClose={() => setCustomizerOpen(false)}
          />
        )}

        {hud.phase === RunPhase.ActiveRun &&
          hud.pendingStoryBeat !== null &&
          !isPaused &&
          !skillTreeOpen &&
          !tutorialOpen &&
          activeMenu === null &&
          !studioOpen &&
          placingDecorationKind === null &&
          !fusionLabOpen && (
            <StoryBeatOverlay
              storyBeat={hud.pendingStoryBeat}
              artMode={settings.artMode}
              showKeyboardHints={!compactHud}
              getSlotSrc={getSlotSrc}
              onAdvance={() => {
                audioRef.current?.unlock();
                musicRef.current?.unlock();
                engineRef.current.advanceStoryBeat();
                setHud(engineRef.current.getHudSnapshot());
              }}
              onSkip={() => {
                audioRef.current?.unlock();
                musicRef.current?.unlock();
                engineRef.current.skipStoryBeat();
                setHud(engineRef.current.getHudSnapshot());
              }}
            />
          )}

        {hud.phase === RunPhase.ActiveRun &&
          (hud.pendingChoice !== null || hud.pendingReplacementOffer !== null) &&
          !fusionLabOpen &&
          !skillTreeOpen &&
          !tutorialOpen &&
          !isPaused &&
          activeMenu === null &&
          !studioOpen && (
            <LevelChoiceModal
              hud={hud}
              artMode={settings.artMode}
              showKeyboardHints={!compactHud}
              getSlotSrc={getSlotSrc}
              onSelectOffer={handleSelectChoiceOffer}
              onReroll={() => {
                engineRef.current.rerollChoiceOffers();
                setHud(engineRef.current.getHudSnapshot());
              }}
              onSalvage={() => {
                engineRef.current.salvageChoiceOffers();
                setHud(engineRef.current.getHudSnapshot());
              }}
              onOpenFusionLab={() => setFusionLabOpen(true)}
              onCancelReplacement={() => {
                engineRef.current.cancelReplacementPrompt();
                setHud(engineRef.current.getHudSnapshot());
              }}
            />
          )}

        {hud.phase === RunPhase.ActiveRun && fusionLabOpen && (
          <FusionLabModal
            hud={hud}
            artMode={settings.artMode}
            getSlotSrc={getSlotSrc}
            onConfirmFusion={(a, b) => {
              const res = engineRef.current.performFusion(a, b);
              if (res.ok) {
                audioRef.current?.playUpgradePurchase();
                setHud(engineRef.current.getHudSnapshot());
                syncAchievementsAndSave();
              }
              return res;
            }}
            onClose={() => setFusionLabOpen(false)}
          />
        )}

        {skillTreeOpen && (
          <TacticalSkillTreeModal
            unspentSkillPoints={hud.unspentSkillPoints}
            ranks={hud.tacticalSkillRanks}
            isActiveRun={hud.phase === RunPhase.ActiveRun}
            onUpgradeSkill={handleUpgradeTacticalSkill}
            onClose={() => setSkillTreeOpen(false)}
          />
        )}

        {tutorialOpen && <TutorialOverlay onComplete={completeTutorial} />}

        {hud.phase === RunPhase.ActiveRun &&
          isPaused &&
          !skillTreeOpen &&
          !tutorialOpen &&
          activeMenu === null &&
          !studioOpen && (
          <PauseOverlay
            unspentSkillPoints={hud.unspentSkillPoints}
            onOpenSkillTree={() => {
              setIsPaused(false);
              setSkillTreeOpen(true);
            }}
            onResume={() => setIsPaused(false)}
            onRestart={startNewRun}
            onOpenMenu={(m) => {
              audioRef.current?.unlock();
              musicRef.current?.unlock();
              setActiveMenu(m);
            }}
            onOpenStudio={() => {
              audioRef.current?.unlock();
              musicRef.current?.unlock();
              setActiveMenu(null);
              setStudioOpen(true);
            }}
            onReturnToTitle={returnToTitle}
          />
        )}

        {hud.phase === RunPhase.RunSummary && (
          <RunSummaryOverlay
            hud={hud}
            artMode={settings.artMode}
            getSlotSrc={getSlotSrc}
            onOpenUpgradeTree={openUpgradeTree}
            onLaunchNextRun={startNewRun}
            onReturnToTitle={returnToTitle}
          />
        )}

        {hud.phase === RunPhase.UpgradeTree && (
          <RadialUpgradeTreePanel
            hud={hud}
            graph={engineRef.current.graph}
            onPurchaseUpgrade={purchaseUpgrade}
            onLaunchNextRun={startNewRun}
            onReturnToTitle={returnToTitle}
          />
        )}

        {activeMenu !== null && (
          <GameMenusOverlay
            menu={activeMenu}
            settings={settings}
            keyBindings={keyBindings}
            profileSnapshot={buildCurrentProfile()}
            activeOstTrack={activeOstTrack}
            isManualOst={manualOstTrackId !== null}
            ostPaused={manualOstPaused}
            getSlotSrc={getSlotSrc}
            onClose={() => setActiveMenu(null)}
            onUpdateSettings={(patch) => setSettings((s) => ({ ...s, ...patch }))}
            onUpdateKeyBindings={(next) => setKeyBindings(next)}
            onSelectOstTrack={handleSelectOstTrack}
            onToggleOstPlayPause={handleToggleOstPlayPause}
            onStepOstTrack={handleStepOstTrack}
            onResumeAutoMood={handleResumeAutoMood}
            onResetSave={handleResetSave}
            onImportProfile={handleImportProfile}
            onReplayTutorial={() => {
              setActiveMenu(null);
              setTutorialOpen(true);
            }}
          />
        )}

        {studioOpen && (
          <InGameEditorOverlay
            artMode={settings.artMode}
            themeId={settings.themeId}
            assetOverrides={assetOverrides}
            decorations={decorations}
            showDecorations={settings.showDecorations}
            shaderConfig={settings.shaderConfig}
            musicStyle={settings.musicStyle}
            musicVolume={settings.musicVolume}
            isActiveRun={hud.phase === RunPhase.ActiveRun}
            activeOstTrack={activeOstTrack}
            isManualOst={manualOstTrackId !== null}
            ostPaused={manualOstPaused}
            getSlotSrc={getSlotSrc}
            onChangeArtMode={(mode) => setSettings((s) => ({ ...s, artMode: mode }))}
            onChangeThemeId={(themeId) => setSettings((s) => ({ ...s, themeId }))}
            onUpdateAssetOverrides={setAssetOverrides}
            onUpdateDecorations={setDecorations}
            onToggleShowDecorations={(show) =>
              setSettings((s) => ({ ...s, showDecorations: show }))
            }
            onStartPlaceOnStage={(kind) => {
              setStudioOpen(false);
              setPlacingDecorationKind(kind);
            }}
            onChangeShaderConfig={(shaderConfig) =>
              setSettings((s) => ({ ...s, shaderConfig }))
            }
            onChangeMusicStyle={(musicStyle) =>
              setSettings((s) => ({ ...s, musicStyle }))
            }
            onChangeMusicVolume={(musicVolume) =>
              setSettings((s) => ({ ...s, musicVolume }))
            }
            onPreviewMood={(mood) => {
              audioRef.current?.unlock();
              musicRef.current?.unlock();
              setManualOstTrackId(null);
              setManualOstPaused(false);
              musicMoodPreviewRef.current = mood;
            }}
            onSelectOstTrack={handleSelectOstTrack}
            onToggleOstPlayPause={handleToggleOstPlayPause}
            onStepOstTrack={handleStepOstTrack}
            onResumeAutoMood={handleResumeAutoMood}
            onTriggerSandbox={(kind) => {
              audioRef.current?.unlock();
              engineRef.current.triggerSandboxEffect(kind);
              setHud(engineRef.current.getHudSnapshot());
            }}
            onApplyImportedPack={(pack) => {
              if (pack.assets) setAssetOverrides(pack.assets);
              if (pack.decorations) setDecorations(pack.decorations);
              setSettings((s) => ({
                ...s,
                themeId: pack.themeId ?? s.themeId,
                shaderConfig: pack.shaderConfig ?? s.shaderConfig,
                musicStyle: pack.musicStyle ?? s.musicStyle,
              }));
            }}
            onClose={() => {
              musicMoodPreviewRef.current = null;
              setStudioOpen(false);
            }}
          />
        )}

        {placingDecorationKind !== null && (
          <div
            data-testid="placing-decoration-banner"
            className="absolute top-14 left-1/2 -translate-x-1/2 z-50 px-4 py-2 rounded-lg border border-[var(--sb-accent)]/60 bg-[var(--sb-surface)]/95 shadow-2xl flex items-center gap-3 text-xs font-mono text-[var(--sb-accent)]"
          >
            <span>
              {tr('studioClickStageHint')} ({DECORATION_KIND_META[placingDecorationKind].label})
            </span>
            <button
              type="button"
              tabIndex={-1}
              onClick={(e) => {
                e.stopPropagation();
                setPlacingDecorationKind(null);
                setStudioOpen(true);
              }}
              className="px-2 py-0.5 rounded border border-[var(--sb-border)] bg-[var(--sb-surface-alt)] text-[var(--sb-text)] cursor-pointer"
            >
              {tr('studioDonePlacing')}
            </button>
          </div>
        )}

        {migrationBanner && (
          <div className="absolute top-14 left-1/2 -translate-x-1/2 z-50 px-4 py-2 rounded-lg border border-[var(--sb-accent)]/50 bg-[var(--sb-surface)]/95 text-xs font-mono text-[var(--sb-accent)] shadow-xl pointer-events-none">
            Legacy v1 save migrated to v2: 100% of spent Shards refunded to your wallet!
          </div>
        )}

        {toastAchievement && (
          <div className="absolute bottom-11 right-4 z-50 px-4 py-2.5 rounded-lg border border-[var(--sb-accent)]/60 bg-[var(--sb-surface)]/95 shadow-xl pointer-events-none">
            <div className="text-[10px] font-mono uppercase tracking-widest text-[var(--sb-accent)]">
              Achievement Unlocked · {toastAchievement.tier}
            </div>
            <div className="text-sm font-bold text-[var(--sb-text)]">{toastAchievement.title}</div>
          </div>
        )}
      </div>
    </div>
    </I18nProvider>
  );
};
