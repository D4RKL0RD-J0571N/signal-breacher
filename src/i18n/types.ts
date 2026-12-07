// Type-safe Localization Types for Signal Breacher (EN / ES / FR / DE)

export type LocaleId = 'en' | 'es' | 'fr' | 'de';

export interface TranslationDictionary {
  // Title Shell
  titleBadge: string;
  titleTagline: string;
  titleEnterBreach: string;
  titleResearchLattice: string;
  titleStudioEditor: string;
  titleCodex: string;
  titleSettings: string;
  titleControls: string;
  titleCloudSave: string;
  titleCredits: string;
  titleOverdriveEnable: string;
  titleOverdriveActive: string;
  titleOverdriveLocked: string;
  titleLocked: string;

  // HUD & Controls
  hudCore: string;
  hudBoss: string;
  hudOcReady: string;
  hudExtract: string;
  hudFuse: string;
  hudSkills: string;
  hudStudio: string;
  hudSlotEmpty: string;
  hudPassive: string;

  // Tactical Skill Tree (28 Nodes)
  skillsTitle: string;
  skillsSubtitle: string;
  skillsUnspent: string;
  skillsUpgradeBtn: string;
  skillsMaxed: string;
  skillsLocked: string;
  skillsNoSp: string;
  skillsRequires: string;
  skillsBranchMin: string;
  skillsPreviewHint: string;
  branchCitadel: string;
  branchCitadelSub: string;
  branchArsenal: string;
  branchArsenalSub: string;
  branchReactor: string;
  branchReactorSub: string;
  branchRecon: string;
  branchReconSub: string;

  // 4-Step Interactive Tutorial
  tutorialBadge: string;
  tutorialSkip: string;
  tutorialNext: string;
  tutorialDone: string;
  tutorialReplayBtn: string;
  tutorialStep1Title: string;
  tutorialStep1Desc: string;
  tutorialStep2Title: string;
  tutorialStep2Desc: string;
  tutorialStep3Title: string;
  tutorialStep3Desc: string;
  tutorialStep4Title: string;
  tutorialStep4Desc: string;

  // Research Lattice Panel Chrome
  treeTitle: string;
  treeShards: string;
  treeAll: string;
  treeGridView: string;
  treeRadialView: string;
  treeEnterRun: string;
  treeOperators: string;
  treeUnlocked: string;
  treeCost: string;
  treeRank: string;
  treeRequires: string;
  treeComplete: string;
  treePrereqLocked: string;
  treeResearchBtn: string;
  treeActiveProfile: string;

  // Pause & Modals
  pauseTag: string;
  pauseTitle: string;
  pauseResume: string;
  pauseRestart: string;
  pauseAbandon: string;
  storySkip: string;
  storyNext: string;
  storyEngage: string;

  // Level Choice & Fusion
  levelSuspended: string;
  levelSelectTitle: string;
  levelFusionLab: string;
  levelReroll: string;
  levelSalvage: string;
  fusionTitle: string;
  fusionSubtitle: string;
  fusionExecute: string;
  fusionClose: string;

  // Run Summary
  summaryOutcomeVictory: string;
  summaryOutcomeExtraction: string;
  summaryOutcomeDefeat: string;
  summaryCoreCompromised: string;
  summaryCleared: string;
  summaryBanked: string;
  summaryPeakCombo: string;
  summaryWallet: string;
  summaryNextRun: string;
  summaryReturnTitle: string;

  // Settings & Menus
  menuClose: string;
  settingsLanguage: string;
  settingsTheme: string;
  settingsMasterVolume: string;
  settingsSfxVolume: string;
  settingsMusicVolume: string;
  settingsMusicStyle: string;
  settingsScreenShake: string;
  settingsMuteAll: string;
  settingsFloatingTexts: string;
  settingsHighContrast: string;
  settingsReducedMotion: string;
  settingsFpsCounter: string;
  settingsShortsGuide: string;
  settingsAutoPause: string;
  settingsSkipStory: string;
  settingsShowDecorations: string;
  settingsTouchControls: string;
  touchAuto: string;
  touchAlways: string;
  touchOff: string;
  settingsRenderQuality: string;
  qualityAuto: string;
  qualityPerf: string;
  qualityCrisp: string;
  modeStandard: string;
  modeFreeRoam: string;
  customTabTitle: string;
  customMaxWeapons: string;
  customMaxPassives: string;
  customMaxTurrets: string;
  customMaxEffects: string;
  customChainFusion: string;
  customSpawnRate: string;
  customXpRate: string;
  customMinFusion: string;
  customSeed: string;
  customResetDefaults: string;
  settingsResetSave: string;
  settingsConfirmWipe: string;
  settingsCancel: string;

  // Codex Tabs
  codexThreats: string;
  codexArsenal: string;
  codexEvolutions: string;
  codexOperators: string;

  // In-Game Studio Editor
  studioTitle: string;
  studioSubtitle: string;
  studioTabAssets: string;
  studioTabDecorations: string;
  studioTabShaders: string;
  studioTabSandbox: string;
  studioModExport: string;
  studioModImport: string;
  studioPlaceOnStage: string;
  studioClickStageHint: string;
  studioDonePlacing: string;

  // Music Style Names
  musicFlowOst: string;
  musicCyberSynthwave: string;
  musicRetroArcade: string;
  musicDeepAmbient: string;
}
