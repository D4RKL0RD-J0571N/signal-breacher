import {
  BreachStatDomain,
  RunPhase,
  UpgradeGraphRuntime,
  type EffectiveResearchProfile,
  type NodeArchetype,
  type NodeDestroyedSignal,
} from '../domain/breachDomain';
import {
  ATTACK_DEFINITIONS,
  ATTACK_DEFINITION_MAP,
  ENCOUNTER_STAGES,
  MODIFIER_DEFINITIONS,
  OPERATOR_COMPANIONS,
  OPERATOR_DEFINITIONS,
  OPERATOR_DEFINITION_MAP,
  PASSIVE_DEFINITIONS,
  PASSIVE_DEFINITION_MAP,
  PAYLOAD_RULES,
  STATUS_PAYLOAD_TYPES,
  applyModifierToAttack,
  applyPayloadToAttack,
  createAttackInstance,
  createCompanionInstance,
  createProceduralAttackInstance,
  fuseAttackInstances,
  upgradeAttackInstance,
  upgradeCompanionInstance,
  xpForLevel,
  type AttackInstance,
  type CompanionInstance,
  type ModifierId,
  type OperatorDefinition,
  type PassiveInstance,
  type StatusPayloadType,
} from '../domain/rogueliteContent';
import {
  generateProceduralWeaponRoll,
  type ProceduralWeaponRoll,
} from '../domain/proceduralWeapons';
import {
  createDefaultRunConfig,
  resolveCustomSeedNumber,
  sanitizeRunConfig,
  type GameModeId,
  type RunCustomizationConfig,
} from '../persistence/runConfigStore';
import {
  canUpgradeTacticalSkill,
  computeTacticalSkillBonuses,
  type TacticalSkillBonuses,
} from '../domain/skillTreeRegistry';
import {
  MAX_BEAMS,
  MAX_TURRETS,
  PAINT_DURATION_SEC,
  applyTelemetryPaintSweep,
  computeOrbitCoord,
  createEmptyBeamSlot,
  fillBeamsSoA,
  findBestAutonomousTarget,
  stepBeams,
  writeTurretSoAEntry,
  type ActiveBeamSlot,
} from './autonomousSystem';
import {
  adjustTargetZoom,
  createDefaultCameraState,
  panCameraByWorldDelta,
  recenterCameraOnCore,
  setCameraAnchor,
  setCameraPanInput,
  setTargetZoom,
  stepCamera,
  type CameraState,
} from './cameraController';
import {
  buildSectorStoryBeat,
  pickLevelUpComms,
  pickRunDebriefComms,
  type CommsSnippet,
  type StoryBeatState,
} from '../domain/storyContent';
import { pickSquadTemplateForStage } from '../domain/swarmPatterns';
import { EffectsManager } from '../effects/effectsManager';
import type { LocaleId } from '../i18n/types';
import {
  CORE_RADIUS,
  CORE_X,
  CORE_Y,
  WORLD_HEIGHT,
  WORLD_WIDTH,
  type BeamFxView,
  type CorruptorTetherView,
  type DiveTelegraphView,
  type DroneFxView,
  type EngineRenderFrame,
  type FlightTrailView,
  type ProjectileSoAView,
  type SignalNodeSoAView,
  type SignalShardSoAView,
  type SniperBeamView,
  type TurretSoAView,
} from '../renderer/rendererTypes';
import { hexToRgbTuple } from '../utils/color';
import { lerpAngle } from '../utils/math';
import {
  ShardPoolAndAudioThrottle,
  type ShardOverflowOut,
  type ShardStepResult,
} from './shardPool';
import {
  MAX_ARMADA_GROUPS,
  MAX_FLIGHT_TRAILS,
  MAX_NODES,
  MAX_PENDING_SPAWNS,
  SNIPER_CHARGE_DUR_SEC,
  allocateArmadaGroup,
  configurePatternNode,
  createEmptyArmadaGroupSlot,
  createEmptyNodeSlot,
  createEmptyPendingSpawnSlot,
  fillTelegraphAndTrailSoA,
  queueSquadronSpawns,
  resetNodeFlightState,
  stepArmadaGroups,
  stepPatternNodeMovement,
  stepPendingSquadSpawns,
  type ArmadaGroupSlot,
  type NodeSlot,
  type PatternStepOutcome,
  type PendingSquadSpawnSlot,
} from './swarmSimulation';

export type RunOutcome = 'VICTORY' | 'DEFEAT' | 'EXTRACTION';

export type SignalAudioEvent =
  | { type: 'pickup'; semitone: number }
  | { type: 'pulse_tick'; pitchStep: number }
  | { type: 'overclock' }
  | { type: 'shatter'; archetype: NodeArchetype }
  | { type: 'corruptor_drain' }
  | { type: 'core_hit' }
  | { type: 'core_critical' }
  | { type: 'level_up' }
  | { type: 'fusion' }
  | { type: 'elite_spawn' }
  | { type: 'boss_phase' }
  | { type: 'extraction_open' }
  | { type: 'rail_dart_shot' }
  | { type: 'cryo_shatter' }
  | { type: 'arc_zap' }
  | { type: 'null_mine_detonate' }
  | { type: 'victory' }
  | { type: 'defeat' }
  | { type: 'comms_blip' }
  | { type: 'bolt_intercept' }
  | { type: 'turret_shot' }
  | { type: 'beam_hum' }
  | { type: 'mortar_blast' }
  | { type: 'paint_lock' }
  | { type: 'chaos_overclock' };

export type ChoiceOfferKind =
  | 'new_attack'
  | 'upgrade_attack'
  | 'upgrade_companion'
  | 'apply_payload'
  | 'apply_modifier'
  | 'passive'
  | 'utility_heal';

export interface RunChoiceOffer {
  offerId: string;
  kind: ChoiceOfferKind;
  title: string;
  subtitle: string;
  pros: string;
  tradeOff: string;
  accentHex: string;
  attackDefId?: string;
  proceduralRoll?: ProceduralWeaponRoll;
  targetInstanceId?: string;
  payload?: StatusPayloadType;
  modifierId?: ModifierId;
  passiveId?: string;
  requiresReplacement?: boolean;
}

/** Zero-allocation mood telemetry struct queried per animation frame by UI audio bridges. */
export interface MoodTelemetry {
  phase: RunPhase;
  bossActive: boolean;
  coreRatio: number;
  lastOutcome: RunOutcome | null;
}

export interface PendingLevelChoice {
  levelReached: number;
  offers: RunChoiceOffer[];
  rerollsRemaining: number;
  sourceLabel: string;
}

export interface CodexDiscoveryState {
  attacks: string[];
  fusions: string[];
  operators: string[];
  enemies: string[];
}

export interface RunSummarySnapshot {
  runNumber: number;
  outcome: RunOutcome;
  stageReached: number;
  operatorId: string;
  operatorName: string;
  overdriveEnabled: boolean;
  levelReached: number;
  nodesCleared: number;
  elitesDefeated: number;
  bossDefeated: boolean;
  shardsBanked: number;
  shardsLost: number;
  totalShardsGained: number;
  peakCombo: number;
  walletShards: number;
  failureReason: string | null;
  finalAttacks: Array<{
    name: string;
    level: number;
    payload: string;
    isFused: boolean;
    damageDealt: number;
  }>;
  newlyDiscovered: string[];
  debriefComms: CommsSnippet;
}

export interface HudSnapshot {
  phase: RunPhase;
  runNumber: number;
  selectedOperatorId: string;
  overdriveEnabled: boolean;
  coreIntegrity: number;
  maxCoreIntegrity: number;
  coreShieldTimer: number;
  runLevel: number;
  runXp: number;
  xpToNext: number;
  stageIndex: number;
  stageNumber: number;
  stageTitle: string;
  stageSubtitle: string;
  stageTimeRemainingSec: number;
  bossActive: boolean;
  bossHp: number;
  bossMaxHp: number;
  bossPhase: number;
  bossExposed: boolean;
  bossShielded: boolean;
  bossEnraged: boolean;
  extractionWindowSec: number;
  bankedShardsThisRun: number;
  atRiskShardsThisRun: number;
  walletShards: number;
  nodesClearedThisRun: number;
  combo: number;
  peakComboThisRun: number;
  overclockCooldownRemaining: number;
  overclockCooldownSec: number;
  overclockReadyRatio: number;
  overclockHoldChargeRatio: number;
  overclockHoldActive: boolean;
  activeAttacks: AttackInstance[];
  maxActiveSlots: number;
  passives: PassiveInstance[];
  maxPassiveSlots: number;
  maxTurrets: number;
  maxEffectsPerWeapon: number;
  minFusionLevel: number;
  allowFusedReFusion: boolean;
  companion: CompanionInstance | null;
  gameMode: GameModeId;
  paintedKillsThisRun: number;
  pendingChoice: PendingLevelChoice | null;
  pendingReplacementOffer: RunChoiceOffer | null;
  pendingStoryBeat: StoryBeatState | null;
  levelUpComms: CommsSnippet | null;
  lastRunSummary: RunSummarySnapshot | null;
  bestNodesCleared: number;
  bestShardsInRun: number;
  lifetimeNodesCleared: number;
  victories: number;
  unlockedNodes: number;
  unlockedCapstones: number;
  researchProfile: EffectiveResearchProfile;
  codex: CodexDiscoveryState;
  unspentSkillPoints: number;
  tacticalSkillRanks: Record<string, number>;
  cameraZoom: number;
  cameraX: number;
  cameraY: number;
  cameraEdgePanEnabled: boolean;
}

export interface PersistedEngineState {
  walletShards: number;
  runNumber: number;
  bestNodesCleared: number;
  bestShardsInRun: number;
  lifetimeNodesCleared: number;
  victories: number;
  selectedOperatorId: string;
  researchLevels: Record<string, number>;
  codex: CodexDiscoveryState;
}

interface ProjectileSlot {
  active: boolean;
  ptype: 0 | 1 | 2 | 3 | 4; // 0 = dart, 1 = mine, 2 = fire zone, 3 = enemy void bolt, 4 = mortar shell
  x: number;
  y: number;
  vx: number;
  vy: number;
  rotation: number;
  radius: number;
  damage: number;
  payload: StatusPayloadType | 'kinetic';
  ignoreArmor: boolean;
  homingStrength: number;
  pierceLeft: number;
  ricochetLeft: number;
  detonateOnKill: boolean;
  ownerInstanceId: string;
  ownerAttackRef: AttackInstance | null;
  age: number;
  duration: number;
  tickAccum: number;
  r: number;
  g: number;
  b: number;
}

interface DroneSlot {
  x: number;
  y: number;
  angle: number;
  facing: number;
  tickAccum: number;
}

const MAX_PROJECTILES = 384;
const MAX_DRONES = 24;
const MAX_SPAWN_PROJECTILES_PER_TICK = 28;
const KO_DISSOLVE_SEC = 0.24;

function archetypeToKindNum(archetype: NodeArchetype): number {
  switch (archetype) {
    case 'square':
      return 0;
    case 'hex':
      return 1;
    case 'gold':
      return 2;
    case 'corruptor':
      return 3;
    case 'elite_aegis':
      return 1;
    case 'elite_vortex':
      return 3;
    case 'boss_nullifier':
      return 5;
  }
}

function archetypeRgb(archetype: NodeArchetype): [number, number, number] {
  switch (archetype) {
    case 'square':
      return [251 / 255, 113 / 255, 133 / 255]; // Crimson-Coral Swarmer (0% cyan collision)
    case 'hex':
      return [234 / 255, 88 / 255, 12 / 255]; // Molten Rust-Orange Bastion
    case 'gold':
      return [245 / 255, 158 / 255, 11 / 255];
    case 'corruptor':
      return [244 / 255, 63 / 255, 94 / 255];
    case 'elite_aegis':
      return [225 / 255, 29 / 255, 72 / 255]; // Imperial Rose-Crimson Warden
    case 'elite_vortex':
      return [217 / 255, 70 / 255, 239 / 255]; // Void Magenta Warden
    case 'boss_nullifier':
      return [244 / 255, 63 / 255, 94 / 255];
  }
}

export class SignalBreacherEngine {
  readonly graph: UpgradeGraphRuntime;
  readonly shardPool: ShardPoolAndAudioThrottle;
  readonly effects = new EffectsManager();

  private rngState: number;
  private phase: RunPhase = RunPhase.Title;
  private research: EffectiveResearchProfile;

  // Persistent profile fields
  private walletShards = 0;
  private runNumber = 0;
  private bestNodesCleared = 0;
  private bestShardsInRun = 0;
  private lifetimeNodesCleared = 0;
  private victories = 0;
  private selectedOperatorId = 'op_conductor';
  private overdriveEnabled = false;
  private readonly codexAttacks = new Set<string>();
  private readonly codexFusions = new Set<string>();
  private readonly codexOperators = new Set<string>();
  private readonly codexEnemies = new Set<string>();
  private newlyDiscoveredThisRun: string[] = [];

  // Run-local progression & survival state
  private currentOperator: OperatorDefinition = OPERATOR_DEFINITIONS[0];
  private coreIntegrity = 85;
  private maxCoreIntegrity = 85;
  private coreFlashTimer = 0;
  private coreShieldTimer = 0;
  private reactivePlatingCd = 0;
  private coreCriticalWarned = false;

  private runLevel = 1;
  private runXp = 0;
  private xpToNext = xpForLevel(1);
  private rerollsRemaining = 1;
  private nextInstanceSeq = 1;

  private stageIndex = 0;
  private stageTimerSec = ENCOUNTER_STAGES[0].durationSec;
  private extractionWindowSec = 0;
  private elitesDefeatedThisRun = 0;
  private bossDefeatedThisRun = false;

  private bankedShardsThisRun = 0;
  private atRiskShardsThisRun = 0;
  private nodesClearedThisRun = 0;
  private combo = 0;
  private peakComboThisRun = 0;
  private comboDecayTimer = 0;
  private lastCoreDamageSource = 'Overwhelmed by firewall threats';

  private activeAttacks: AttackInstance[] = [];
  private passives: PassiveInstance[] = [];
  private companion: CompanionInstance | null = null;
  private companionTimer = 0;
  private runConfig: RunCustomizationConfig = createDefaultRunConfig('standard');
  private endlessStageNumber = 6;
  private endlessCheckpointSec = 60;
  private leechKillCount = 0;
  private paintedKillsThisRun = 0;
  private proceduralRollSeq = 1;
  private projectilesSpawnedThisTick = 0;
  private orbitSpinAngle = 0;
  private readonly chainVisited = new Uint8Array(MAX_NODES);
  private chainVisitStamp = 1;
  private pendingChoice: PendingLevelChoice | null = null;
  private pendingReplacementOffer: RunChoiceOffer | null = null;
  private storyBeatsEnabled = false;
  private pendingStoryBeat: StoryBeatState | null = null;
  private locale: LocaleId = 'en';
  private offerSeq = 1;

  private cursorX = CORE_X;
  private cursorY = CORE_Y - 180;
  private readonly camera: CameraState = createDefaultCameraState();
  private pointerNormX = 0;
  private pointerNormY = 0;
  private hasUserPointerMoved = false;

  private unspentSkillPoints = 0;
  private tacticalSkillRanks: Record<string, number> = {};
  private tacticalBonuses: TacticalSkillBonuses = computeTacticalSkillBonuses({});
  private autoShieldTimerSec = 0;
  private naniteKillAccum = 0;

  private spawnTimer = 0;
  private overclockCooldownRemaining = 0;
  private overclockHoldActive = false;
  private overclockHoldSec = 0;

  private lastRunSummary: RunSummarySnapshot | null = null;

  private readonly nodes: NodeSlot[];
  private readonly pendingSpawns: PendingSquadSpawnSlot[];
  private readonly armadaGroups: ArmadaGroupSlot[];
  private readonly projectiles: ProjectileSlot[];
  private readonly drones: DroneSlot[];
  private readonly beams: ActiveBeamSlot[];
  private beamCursor = 0;
  private readonly turretRecoil = new Float32Array(MAX_TURRETS);
  private readonly turretFlash = new Float32Array(MAX_TURRETS);
  private readonly shardOverflowScratch: ShardOverflowOut = { value: 0, xp: 0 };
  private readonly patternOutcomeScratch: PatternStepOutcome = {
    hitCore: false,
    fireBoltCount: 0,
    fireSpread: 0,
    fireSniperLance: false,
  };

  private projectileCursor = 0;

  private readonly shardStepResult: ShardStepResult = {
    collectedValue: 0,
    collectedXp: 0,
    pickupsCount: 0,
    audioTriggered: false,
    audioSemitone: 0,
  };

  private readonly audioEvents: SignalAudioEvent[] = [];
  private readonly destroyedSignals: NodeDestroyedSignal[] = [];

  // Pre-allocated SoA views for zero-GC rendering
  private readonly nodeSoA: SignalNodeSoAView = {
    count: 0,
    x: new Float32Array(MAX_NODES),
    y: new Float32Array(MAX_NODES),
    rotation: new Float32Array(MAX_NODES),
    radius: new Float32Array(MAX_NODES),
    r: new Float32Array(MAX_NODES),
    g: new Float32Array(MAX_NODES),
    b: new Float32Array(MAX_NODES),
    kind: new Float32Array(MAX_NODES),
    alpha: new Float32Array(MAX_NODES),
    hpRatio: new Float32Array(MAX_NODES),
    corruptorCharge: new Float32Array(MAX_NODES),
    dissolving: new Uint8Array(MAX_NODES),
    shocked: new Uint8Array(MAX_NODES),
    frozen: new Uint8Array(MAX_NODES),
    burning: new Uint8Array(MAX_NODES),
    corrupted: new Uint8Array(MAX_NODES),
    leeched: new Uint8Array(MAX_NODES),
    painted: new Uint8Array(MAX_NODES),
    isElite: new Uint8Array(MAX_NODES),
    isBoss: new Uint8Array(MAX_NODES),
    isSniper: new Uint8Array(MAX_NODES),
    speed: new Float32Array(MAX_NODES),
  };

  private readonly shardSoA: SignalShardSoAView = {
    count: 0,
    x: new Float32Array(ShardPoolAndAudioThrottle.MaxCapacity),
    y: new Float32Array(ShardPoolAndAudioThrottle.MaxCapacity),
    rotation: new Float32Array(ShardPoolAndAudioThrottle.MaxCapacity),
    radius: new Float32Array(ShardPoolAndAudioThrottle.MaxCapacity),
    r: new Float32Array(ShardPoolAndAudioThrottle.MaxCapacity),
    g: new Float32Array(ShardPoolAndAudioThrottle.MaxCapacity),
    b: new Float32Array(ShardPoolAndAudioThrottle.MaxCapacity),
  };

  private readonly projectileSoA: ProjectileSoAView = {
    count: 0,
    x: new Float32Array(MAX_PROJECTILES),
    y: new Float32Array(MAX_PROJECTILES),
    rotation: new Float32Array(MAX_PROJECTILES),
    radius: new Float32Array(MAX_PROJECTILES),
    r: new Float32Array(MAX_PROJECTILES),
    g: new Float32Array(MAX_PROJECTILES),
    b: new Float32Array(MAX_PROJECTILES),
    ptype: new Uint8Array(MAX_PROJECTILES),
  };

  private readonly droneSoA: DroneFxView = {
    count: 0,
    x: new Float32Array(MAX_DRONES),
    y: new Float32Array(MAX_DRONES),
    radius: new Float32Array(MAX_DRONES),
    angle: new Float32Array(MAX_DRONES),
  };

  private readonly turretSoA: TurretSoAView = {
    count: 0,
    x: new Float32Array(MAX_TURRETS),
    y: new Float32Array(MAX_TURRETS),
    angle: new Float32Array(MAX_TURRETS),
    radius: new Float32Array(MAX_TURRETS),
    r: new Float32Array(MAX_TURRETS),
    g: new Float32Array(MAX_TURRETS),
    b: new Float32Array(MAX_TURRETS),
    kind: new Uint8Array(MAX_TURRETS),
    lockedPaint: new Uint8Array(MAX_TURRETS),
    recoil: new Float32Array(MAX_TURRETS),
    muzzleFlash: new Float32Array(MAX_TURRETS),
  };

  private readonly sniperBeamSoA: SniperBeamView = {
    count: 0,
    x1: new Float32Array(MAX_NODES),
    y1: new Float32Array(MAX_NODES),
    x2: new Float32Array(MAX_NODES),
    y2: new Float32Array(MAX_NODES),
    chargeRatio: new Float32Array(MAX_NODES),
  };

  private readonly beamSoA: BeamFxView = {
    count: 0,
    x1: new Float32Array(MAX_BEAMS),
    y1: new Float32Array(MAX_BEAMS),
    x2: new Float32Array(MAX_BEAMS),
    y2: new Float32Array(MAX_BEAMS),
    width: new Float32Array(MAX_BEAMS),
    r: new Float32Array(MAX_BEAMS),
    g: new Float32Array(MAX_BEAMS),
    b: new Float32Array(MAX_BEAMS),
    alpha: new Float32Array(MAX_BEAMS),
  };

  private readonly tetherSoA: CorruptorTetherView = {
    count: 0,
    x: new Float32Array(MAX_NODES),
    y: new Float32Array(MAX_NODES),
    chargeRatio: new Float32Array(MAX_NODES),
  };

  private readonly diveTelegraphSoA: DiveTelegraphView = {
    count: 0,
    x1: new Float32Array(MAX_NODES),
    y1: new Float32Array(MAX_NODES),
    x2: new Float32Array(MAX_NODES),
    y2: new Float32Array(MAX_NODES),
    ratio: new Float32Array(MAX_NODES),
  };

  private readonly flightTrailSoA: FlightTrailView = {
    count: 0,
    x1: new Float32Array(MAX_FLIGHT_TRAILS),
    y1: new Float32Array(MAX_FLIGHT_TRAILS),
    x2: new Float32Array(MAX_FLIGHT_TRAILS),
    y2: new Float32Array(MAX_FLIGHT_TRAILS),
    r: new Float32Array(MAX_FLIGHT_TRAILS),
    g: new Float32Array(MAX_FLIGHT_TRAILS),
    b: new Float32Array(MAX_FLIGHT_TRAILS),
    alpha: new Float32Array(MAX_FLIGHT_TRAILS),
  };

  private readonly renderFrame: EngineRenderFrame;

  constructor(seed = 1337, persisted?: Partial<PersistedEngineState>) {
    this.rngState = seed >>> 0 || 1337;
    this.graph = new UpgradeGraphRuntime(persisted?.researchLevels);
    this.shardPool = new ShardPoolAndAudioThrottle();
    this.research = BreachStatDomain.computeEffectiveResearch(this.graph.getLevelsMap());

    if (persisted) {
      this.walletShards = Math.max(0, Math.floor(persisted.walletShards ?? 0));
      this.runNumber = Math.max(0, Math.floor(persisted.runNumber ?? 0));
      this.bestNodesCleared = Math.max(0, Math.floor(persisted.bestNodesCleared ?? 0));
      this.bestShardsInRun = Math.max(0, Math.floor(persisted.bestShardsInRun ?? 0));
      this.lifetimeNodesCleared = Math.max(0, Math.floor(persisted.lifetimeNodesCleared ?? 0));
      this.victories = Math.max(0, Math.floor(persisted.victories ?? 0));
      if (persisted.selectedOperatorId && OPERATOR_DEFINITION_MAP.has(persisted.selectedOperatorId)) {
        this.selectedOperatorId = persisted.selectedOperatorId;
      }
      if (persisted.codex) {
        persisted.codex.attacks?.forEach((id) => this.codexAttacks.add(id));
        persisted.codex.fusions?.forEach((id) => this.codexFusions.add(id));
        persisted.codex.operators?.forEach((id) => this.codexOperators.add(id));
        persisted.codex.enemies?.forEach((id) => this.codexEnemies.add(id));
      }
    }

    this.nodes = Array.from({ length: MAX_NODES }, () => createEmptyNodeSlot());
    this.pendingSpawns = Array.from({ length: MAX_PENDING_SPAWNS }, () =>
      createEmptyPendingSpawnSlot()
    );
    this.armadaGroups = Array.from({ length: MAX_ARMADA_GROUPS }, () =>
      createEmptyArmadaGroupSlot()
    );

    this.projectiles = Array.from({ length: MAX_PROJECTILES }, () => ({
      active: false,
      ptype: 0,
      x: 0,
      y: 0,
      vx: 0,
      vy: 0,
      rotation: 0,
      radius: 10,
      damage: 10,
      payload: 'kinetic',
      ignoreArmor: false,
      homingStrength: 0,
      pierceLeft: 0,
      ricochetLeft: 0,
      detonateOnKill: false,
      ownerInstanceId: '',
      ownerAttackRef: null,
      age: 0,
      duration: 2,
      tickAccum: 0,
      r: 34 / 255,
      g: 211 / 255,
      b: 238 / 255,
    }));

    this.beams = Array.from({ length: MAX_BEAMS }, () => createEmptyBeamSlot());

    this.drones = Array.from({ length: MAX_DRONES }, (_, idx) => ({
      x: CORE_X,
      y: CORE_Y,
      angle: (idx * Math.PI * 2) / MAX_DRONES,
      facing: (idx * Math.PI * 2) / MAX_DRONES + Math.PI,
      tickAccum: 0,
    }));

    this.renderFrame = {
      phase: this.phase,
      shakeX: 0,
      shakeY: 0,
      cameraX: this.camera.x,
      cameraY: this.camera.y,
      cameraZoom: this.camera.zoom,
      cursorX: this.cursorX,
      cursorY: this.cursorY,
      scannerRadius: 60,
      vacuumRadius: this.research.vacuumRadius,
      overclockReadyRatio: 1,
      overclockHoldChargeRatio: 0,
      overclockHoldActive: false,
      coreX: CORE_X,
      coreY: CORE_Y,
      coreRadius: CORE_RADIUS,
      coreIntegrity: this.coreIntegrity,
      maxCoreIntegrity: this.maxCoreIntegrity,
      coreFlashTimer: 0,
      coreShieldTimer: 0,
      bossActive: false,
      bossX: CORE_X,
      bossY: CORE_Y,
      bossHpRatio: 1,
      bossPhase: 1,
      bossShielded: false,
      bossExposed: false,
      bossChannelRatio: 0,
      nodes: this.nodeSoA,
      shards: this.shardSoA,
      projectiles: this.projectileSoA,
      shockwaves: this.effects.shockwaveSoA,
      arcs: this.effects.arcSoA,
      particles: this.effects.particleSoA,
      drones: this.droneSoA,
      turrets: this.turretSoA,
      beams: this.beamSoA,
      floatingTexts: this.effects.floatingTextSoA,
      corruptorTethers: this.tetherSoA,
      sniperBeams: this.sniperBeamSoA,
      diveTelegraphs: this.diveTelegraphSoA,
      flightTrails: this.flightTrailSoA,
    };

    this.seedAmbientTitleNodes();
  }

  private nextRng(): number {
    this.rngState = (Math.imul(1664525, this.rngState) + 1013904223) >>> 0;
    return this.rngState / 4294967296;
  }

  setVisualPreferences(
    reducedMotion: boolean,
    screenShakePct: number,
    particleDensity = 1
  ): void {
    this.effects.setPreferences(reducedMotion, screenShakePct, particleDensity);
  }

  /** Sets the active UI/dialogue locale and refreshes any open Story Beat text. */
  setLocale(locale: LocaleId): void {
    this.locale = locale;
    if (this.pendingStoryBeat) {
      const stageNum = ENCOUNTER_STAGES[this.stageIndex].stage;
      const prevIdx = this.pendingStoryBeat.lineIndex;
      const refreshed = buildSectorStoryBeat(stageNum, this.currentOperator.id, locale);
      this.pendingStoryBeat = {
        ...refreshed,
        lineIndex: Math.min(prevIdx, refreshed.lines.length - 1),
      };
    }
  }

  getCameraTrauma(): number {
    return this.effects.getCameraTrauma();
  }

  setCursor(x: number, y: number): void {
    this.cursorX = Math.max(0, Math.min(WORLD_WIDTH, x));
    this.cursorY = Math.max(0, Math.min(WORLD_HEIGHT, y));
  }

  /** Sets clamped target camera zoom (0.40x - 2.0x). */
  setCameraZoom(nextZoom: number): number {
    return setTargetZoom(this.camera, nextZoom);
  }

  /** Adjusts target camera zoom by a delta step (e.g. mouse wheel or pinch). */
  adjustCameraZoom(deltaZoom: number): number {
    return adjustTargetZoom(this.camera, deltaZoom);
  }

  /** Pans camera anchor directly by viewport-pixel drag delta (Right/Middle-click drag). */
  panCameraByScreenDelta(dxScreen: number, dyScreen: number): void {
    const z = Math.max(this.camera.minZoom, this.camera.zoom);
    panCameraByWorldDelta(this.camera, -dxScreen / z, -dyScreen / z);
  }

  /** Moves camera anchor directly to a world position (Tactical Radar Minimap click/drag). */
  setCameraAnchor(worldX: number, worldY: number): void {
    setCameraAnchor(this.camera, worldX, worldY);
  }

  /** Smoothly snaps the camera anchor back to AEGIS-9 Base Core. */
  recenterCamera(): void {
    recenterCameraOnCore(this.camera);
  }

  /** Sets WASD / Arrow keyboard pan axes in [-1, 1]. */
  setCameraPanInput(dx: number, dy: number): void {
    setCameraPanInput(this.camera, dx, dy);
  }

  /** Enables or disables cursor border edge-scroll panning. */
  setCameraEdgePanEnabled(enabled: boolean): void {
    this.camera.edgePanEnabled = enabled;
  }

  /** Feeds normalized viewport pointer offset [-1, 1] for look-ahead & smooth edge pan. */
  setNormalizedPointerOffset(normX: number, normY: number): void {
    this.pointerNormX = normX;
    this.pointerNormY = normY;
    this.hasUserPointerMoved = true;
  }

  /** Returns live camera state for screen<->world coordinate projection. */
  getCameraState(): CameraState {
    return this.camera;
  }

  getUnspentSkillPoints(): number {
    return this.unspentSkillPoints;
  }

  getTacticalSkillRanks(): Record<string, number> {
    return { ...this.tacticalSkillRanks };
  }

  /** Spends 1 Tactical Skill Point on a mid-run skill tree node and applies immediate effects. */
  purchaseTacticalSkill(skillId: string): {
    ok: boolean;
    newRank: number;
    remainingSp: number;
  } {
    if (!canUpgradeTacticalSkill(skillId, this.tacticalSkillRanks, this.unspentSkillPoints)) {
      return {
        ok: false,
        newRank: this.tacticalSkillRanks[skillId] ?? 0,
        remainingSp: this.unspentSkillPoints,
      };
    }

    const nextRank = (this.tacticalSkillRanks[skillId] ?? 0) + 1;
    this.tacticalSkillRanks = { ...this.tacticalSkillRanks, [skillId]: nextRank };
    this.unspentSkillPoints -= 1;
    const prevMaxHpFlat = this.tacticalBonuses.coreMaxIntegrityFlat;
    this.tacticalBonuses = computeTacticalSkillBonuses(this.tacticalSkillRanks);

    const hpDelta = this.tacticalBonuses.coreMaxIntegrityFlat - prevMaxHpFlat;
    if (hpDelta > 0) {
      this.maxCoreIntegrity += hpDelta;
      this.coreIntegrity = Math.min(this.maxCoreIntegrity, this.coreIntegrity + hpDelta);
    }
    if (skillId === 'rec_reroll_cache') {
      this.rerollsRemaining += 1;
      if (this.pendingChoice) {
        this.pendingChoice = {
          ...this.pendingChoice,
          rerollsRemaining: this.rerollsRemaining,
        };
      }
    }

    return {
      ok: true,
      newRank: nextRank,
      remainingSp: this.unspentSkillPoints,
    };
  }

  /** Enables or releases continuous Press-and-Hold Overclock charging + magnet boost. */
  setOverclockHoldActive(active: boolean): void {
    this.overclockHoldActive = active;
    if (!active) {
      this.overclockHoldSec = 0;
    }
  }

  setSelectedOperator(operatorId: string): boolean {
    if (!OPERATOR_DEFINITION_MAP.has(operatorId)) return false;
    this.research = BreachStatDomain.computeEffectiveResearch(this.graph.getLevelsMap());
    if (!this.research.unlockedOperatorIds.has(operatorId)) return false;
    this.selectedOperatorId = operatorId;
    return true;
  }

  setOverdriveEnabled(enabled: boolean): void {
    this.research = BreachStatDomain.computeEffectiveResearch(this.graph.getLevelsMap());
    this.overdriveEnabled = enabled && this.research.overdriveUnlocked;
  }

  /** Sets custom Pre-Run / Free Roam sandbox configuration cleanly. */
  setRunCustomizationConfig(cfg: Partial<RunCustomizationConfig>): void {
    this.runConfig = sanitizeRunConfig(cfg);
  }

  /** Returns current sanitized RunCustomizationConfig. */
  getRunCustomizationConfig(): RunCustomizationConfig {
    return { ...this.runConfig };
  }

  /** Zero-allocation mood query for RAF music controller (never clones HUD snapshots). */
  peekMoodTelemetry(out: MoodTelemetry): void {
    let bossActive = false;
    for (let i = 0; i < MAX_NODES; i++) {
      const n = this.nodes[i];
      if (n.active && !n.dissolving && n.isBoss) {
        bossActive = true;
        break;
      }
    }
    out.phase = this.phase;
    out.bossActive = bossActive;
    out.coreRatio = this.coreIntegrity / Math.max(1, this.maxCoreIntegrity);
    out.lastOutcome = this.lastRunSummary?.outcome ?? null;
  }

  private getEffectiveMaxActiveSlots(): number {
    const skillSlot = this.tacticalBonuses.extraWeaponSlots;
    if (this.runConfig.mode === 'free_roam') return this.runConfig.maxActiveSlots + skillSlot;
    return this.currentOperator.maxActiveSlots + this.getPassiveLevel('pas_tactical_rig') + skillSlot;
  }

  private getEffectiveMaxPassiveSlots(): number {
    if (this.runConfig.mode === 'free_roam') return this.runConfig.maxPassiveSlots;
    return this.currentOperator.maxPassiveSlots;
  }

  private getEffectiveMaxTurrets(): number {
    const bonus =
      this.getPassiveLevel('pas_tactical_rig') + this.getPassiveLevel('pas_turret_array') * 2;
    if (this.runConfig.mode === 'free_roam') return this.runConfig.maxTurrets + bonus;
    return (this.currentOperator.id === 'op_architect' ? 8 : 6) + bonus;
  }

  private getEffectiveMaxEffectsPerWeapon(): number {
    const matrixBonus = this.getPassiveLevel('pas_effect_matrix') * 2;
    if (this.runConfig.mode === 'free_roam') {
      return Math.min(99, this.runConfig.maxEffectsPerWeapon + matrixBonus);
    }
    return (
      4 +
      this.currentOperator.bonusEffectStackCapacity +
      this.research.effectStackCapBonus +
      matrixBonus
    );
  }

  private getEffectiveMinFusionLevel(): 1 | 2 {
    return this.runConfig.mode === 'free_roam' ? this.runConfig.minFusionLevel : 1;
  }

  getPhase(): RunPhase {
    return this.phase;
  }

  getCursor(): { x: number; y: number } {
    return { x: this.cursorX, y: this.cursorY };
  }

  getCoreIntegrity(): number {
    return this.coreIntegrity;
  }

  getMaxCoreIntegrity(): number {
    return this.maxCoreIntegrity;
  }

  getWalletShards(): number {
    return this.walletShards;
  }

  getActiveAttacks(): readonly AttackInstance[] {
    return this.activeAttacks;
  }

  getActivePassives(): readonly PassiveInstance[] {
    return this.passives;
  }

  getPendingChoice(): PendingLevelChoice | null {
    return this.pendingChoice;
  }

  /** Enables or disables interactive Story Beat pauses on sector transitions. */
  setStoryBeatsEnabled(enabled: boolean): void {
    this.storyBeatsEnabled = enabled;
    if (!enabled) this.pendingStoryBeat = null;
  }

  /** Returns the currently active Story Beat comms state, if any. */
  getPendingStoryBeat(): StoryBeatState | null {
    return this.pendingStoryBeat;
  }

  /** Advances to the next Story Beat line or dismisses when finished. */
  advanceStoryBeat(): void {
    if (!this.pendingStoryBeat) return;
    if (this.pendingStoryBeat.lineIndex + 1 < this.pendingStoryBeat.lines.length) {
      this.pendingStoryBeat = {
        ...this.pendingStoryBeat,
        lineIndex: this.pendingStoryBeat.lineIndex + 1,
      };
      this.pushAudioEvent({ type: 'comms_blip' });
    } else {
      this.pendingStoryBeat = null;
    }
  }

  /** Immediately skips the active Story Beat transmission. */
  skipStoryBeat(): void {
    this.pendingStoryBeat = null;
  }

  getStageNumber(): number {
    return ENCOUNTER_STAGES[this.stageIndex].stage;
  }

  grantShardsForTesting(amount: number): void {
    this.walletShards = Math.max(0, this.walletShards + Math.floor(amount));
  }

  grantXpForTesting(amount: number): void {
    if (this.phase !== RunPhase.ActiveRun) return;
    this.awardXp(amount, 'Combat Telemetry');
  }

  damageCoreForTesting(amount: number, sourceLabel = 'Test Hazard'): void {
    if (this.phase !== RunPhase.ActiveRun) return;
    this.applyCoreDamage(amount, sourceLabel, false);
  }

  triggerBossStageForTesting(): number {
    if (this.phase !== RunPhase.ActiveRun) return -1;
    this.stageIndex = ENCOUNTER_STAGES.length - 1;
    this.stageTimerSec = ENCOUNTER_STAGES[this.stageIndex].durationSec;
    return this.spawnBossNullifier();
  }

  getNodeStatusForTesting(index: number) {
    const n = this.nodes[index];
    if (!n) return null;
    return {
      active: n.active,
      hp: n.hp,
      armor: n.armor,
      shockTimer: n.shockTimer,
      freezeTimer: n.freezeTimer,
      fireTimer: n.fireTimer,
      fireStacks: n.fireStacks,
      corruptionTimer: n.corruptionTimer,
      corruptionStacks: n.corruptionStacks,
      bossPhase: n.bossPhase,
    };
  }

  private recordCodexDiscovery(
    bucket: 'attacks' | 'fusions' | 'operators' | 'enemies',
    id: string,
    displayLabel: string
  ): void {
    const target =
      bucket === 'attacks'
        ? this.codexAttacks
        : bucket === 'fusions'
        ? this.codexFusions
        : bucket === 'operators'
        ? this.codexOperators
        : this.codexEnemies;
    if (!target.has(id)) {
      target.add(id);
      this.newlyDiscoveredThisRun.push(displayLabel);
    }
  }

  private getEffectiveScannerRadius(): number {
    const pulse = this.activeAttacks.find((a) => a.delivery === 'pulse');
    const base = pulse ? pulse.radius : 60;
    return Math.round(
      base *
        this.currentOperator.scannerRadiusMult *
        this.research.scannerRadiusMult *
        this.tacticalBonuses.scannerRadiusMult
    );
  }

  private getEffectiveVacuumRadius(): number {
    const salvagerPassive = this.passives.find((p) => p.id === 'pas_salvage_magnet');
    const mult = salvagerPassive ? 1 + 0.45 * salvagerPassive.level : 1;
    return Math.round(this.research.vacuumRadius * mult + this.tacticalBonuses.vacuumRadiusFlat);
  }

  private getEffectiveOverclockCooldown(): number {
    const reactor = this.passives.find((p) => p.id === 'pas_overclock_reactor');
    const reactorMult = reactor ? Math.max(0.4, 1 - 0.22 * reactor.level) : 1;
    return Math.max(
      0.85,
      Number(
        (
          (3.0 *
            this.currentOperator.overclockCdMult *
            this.research.overclockCooldownMult *
            reactorMult) /
          this.tacticalBonuses.overclockCooldownRateMult
        ).toFixed(2)
      )
    );
  }

  private getPassiveLevel(passiveId: string): number {
    return this.passives.find((p) => p.id === passiveId)?.level ?? 0;
  }

  private seedAmbientTitleNodes(): void {
    this.clearArenaObjects();
    const archetypes: NodeArchetype[] = ['square', 'hex', 'gold', 'corruptor'];
    for (let i = 0; i < 10; i++) {
      const arch = archetypes[i % archetypes.length];
      this.spawnSpecificNode(
        arch,
        CORE_X - 540 + this.nextRng() * 1080,
        CORE_Y - 300 + this.nextRng() * 600
      );
    }
  }

  private clearArenaObjects(): void {
    for (let i = 0; i < MAX_NODES; i++) {
      this.nodes[i].active = false;
      this.nodes[i].dissolving = false;
    }
    for (let i = 0; i < MAX_PENDING_SPAWNS; i++) {
      this.pendingSpawns[i].active = false;
    }
    for (let i = 0; i < MAX_ARMADA_GROUPS; i++) {
      this.armadaGroups[i].active = false;
      this.armadaGroups[i].memberCount = 0;
    }
    for (let i = 0; i < MAX_PROJECTILES; i++) {
      this.projectiles[i].active = false;
    }
    for (let i = 0; i < MAX_BEAMS; i++) {
      this.beams[i].active = false;
    }
    this.turretRecoil.fill(0);
    this.turretFlash.fill(0);
    this.turretSoA.count = 0;
    this.beamSoA.count = 0;
    this.sniperBeamSoA.count = 0;
    this.effects.reset();
    this.shardPool.reset(true);
    this.audioEvents.length = 0;
    this.destroyedSignals.length = 0;
  }

  startRun(
    operatorIdOverride?: string,
    overdriveOverride?: boolean,
    options?: { suppressStoryBeat?: boolean }
  ): void {
    this.research = BreachStatDomain.computeEffectiveResearch(this.graph.getLevelsMap());
    if (operatorIdOverride && this.research.unlockedOperatorIds.has(operatorIdOverride)) {
      this.selectedOperatorId = operatorIdOverride;
    } else if (!this.research.unlockedOperatorIds.has(this.selectedOperatorId)) {
      this.selectedOperatorId = 'op_conductor';
    }
    if (typeof overdriveOverride === 'boolean') {
      this.overdriveEnabled = overdriveOverride && this.research.overdriveUnlocked;
    } else if (!this.research.overdriveUnlocked) {
      this.overdriveEnabled = false;
    }

    if (this.runConfig.mode === 'free_roam') {
      const customSeed = resolveCustomSeedNumber(this.runConfig.seedOverride);
      if (customSeed !== undefined) this.rngState = customSeed;
    }

    this.currentOperator =
      OPERATOR_DEFINITION_MAP.get(this.selectedOperatorId) ?? OPERATOR_DEFINITIONS[0];

    this.clearArenaObjects();
    this.runNumber += 1;
    this.phase = RunPhase.ActiveRun;
    this.newlyDiscoveredThisRun = [];
    this.leechKillCount = 0;
    this.paintedKillsThisRun = 0;
    this.proceduralRollSeq = 1;
    this.endlessStageNumber = 1;
    this.endlessCheckpointSec = 60;
    this.orbitSpinAngle = 0;

    this.maxCoreIntegrity =
      this.currentOperator.maxCoreIntegrity + this.research.coreIntegrityBonus;
    this.coreIntegrity = this.maxCoreIntegrity;
    this.coreFlashTimer = 0;
    this.coreShieldTimer = 0;
    this.reactivePlatingCd = 0;
    this.coreCriticalWarned = false;

    this.runLevel = 1;
    this.runXp = 0;
    this.xpToNext = xpForLevel(1);
    this.unspentSkillPoints = 0;
    this.tacticalSkillRanks = {};
    this.tacticalBonuses = computeTacticalSkillBonuses({});
    this.autoShieldTimerSec = 0;
    this.naniteKillAccum = 0;
    this.rerollsRemaining = this.currentOperator.startingRerolls + this.research.bonusRerolls;
    this.nextInstanceSeq = 1;
    this.offerSeq = 1;

    this.stageIndex = 0;
    this.stageTimerSec = ENCOUNTER_STAGES[0].durationSec;
    this.extractionWindowSec = 0;
    this.elitesDefeatedThisRun = 0;
    this.bossDefeatedThisRun = false;

    this.bankedShardsThisRun = 0;
    this.atRiskShardsThisRun = 0;
    this.nodesClearedThisRun = 0;
    this.combo = 0;
    this.peakComboThisRun = 0;
    this.comboDecayTimer = 0;
    this.lastCoreDamageSource = 'Overwhelmed by firewall threats';
    this.spawnTimer = 0;
    this.overclockCooldownRemaining = 0;
    this.overclockHoldActive = false;
    this.overclockHoldSec = 0;
    this.pendingChoice = null;
    this.pendingReplacementOffer = null;
    this.pendingStoryBeat = null;

    this.activeAttacks = this.currentOperator.startingAttackIds.map((defId) => {
      const inst = createAttackInstance(defId, `atk_${this.nextInstanceSeq++}`);
      const def = ATTACK_DEFINITION_MAP.get(defId);
      if (def) this.recordCodexDiscovery('attacks', def.id, def.name);
      return inst;
    });
    this.passives = [];
    this.companion = createCompanionInstance(this.currentOperator.companionId);
    this.companionTimer = 0.25;

    this.recordCodexDiscovery('operators', this.currentOperator.id, this.currentOperator.name);
    recenterCameraOnCore(this.camera);
    this.hasUserPointerMoved = false;
    this.pointerNormX = 0;
    this.pointerNormY = 0;

    // Launch opening Galaga / Astro-Avenger vanguard armada + flanking harvester escort
    this.spawnSquadronWave(1);
    this.spawnPerimeterEnemy('gold');

    if (this.storyBeatsEnabled && !options?.suppressStoryBeat) {
      this.pendingStoryBeat = buildSectorStoryBeat(1, this.currentOperator.id, this.locale);
      this.pushAudioEvent({ type: 'comms_blip' });
    }
  }

  returnToTitle(): void {
    this.pendingChoice = null;
    this.pendingReplacementOffer = null;
    this.pendingStoryBeat = null;
    this.phase = RunPhase.Title;
    recenterCameraOnCore(this.camera);
    this.hasUserPointerMoved = false;
    this.seedAmbientTitleNodes();
  }

  openUpgradeTree(): void {
    this.phase = RunPhase.UpgradeTree;
  }

  purchaseUpgrade(upgradeId: string) {
    const res = this.graph.purchase(upgradeId, this.walletShards);
    if (res.ok) {
      this.walletShards = res.remainingWallet;
      this.research = BreachStatDomain.computeEffectiveResearch(this.graph.getLevelsMap());
    }
    return res;
  }

  resetSaveProgress(): void {
    this.graph.reset();
    this.research = BreachStatDomain.computeEffectiveResearch(this.graph.getLevelsMap());
    this.walletShards = 0;
    this.runNumber = 0;
    this.bestNodesCleared = 0;
    this.bestShardsInRun = 0;
    this.lifetimeNodesCleared = 0;
    this.victories = 0;
    this.selectedOperatorId = 'op_conductor';
    this.overdriveEnabled = false;
    this.codexAttacks.clear();
    this.codexFusions.clear();
    this.codexOperators.clear();
    this.codexEnemies.clear();
    this.lastRunSummary = null;
    this.returnToTitle();
  }

  private spawnPerimeterEnemy(archetype: NodeArchetype): number {
    const ang = this.nextRng() * Math.PI * 2;
    const x = Math.max(60, Math.min(WORLD_WIDTH - 60, CORE_X + Math.cos(ang) * 960));
    const y = Math.max(60, Math.min(WORLD_HEIGHT - 60, CORE_Y + Math.sin(ang) * 580));
    return this.spawnSpecificNode(archetype, x, y);
  }

  private spawnSquadronWave(stageNum: number): void {
    const template = pickSquadTemplateForStage(stageNum, this.nextRng());
    const edge = Math.floor(this.nextRng() * 4);
    const baseAngle = this.nextRng() * Math.PI * 2;
    const sweepSide = this.nextRng() < 0.5 ? -1 : 1;
    const groupId = allocateArmadaGroup(
      this.armadaGroups,
      baseAngle,
      template.formRadius,
      sweepSide,
      template.holdDurSec,
      this.nextRng() * Math.PI * 2
    );
    queueSquadronSpawns(
      this.pendingSpawns,
      template,
      edge,
      baseAngle,
      sweepSide,
      (item) => {
        this.spawnSquadronMember(item);
      },
      groupId
    );
  }

  private spawnSquadronMember(item: PendingSquadSpawnSlot): number {
    const idx = this.spawnSpecificNode(item.archetype, CORE_X, 60);
    if (idx < 0) return -1;
    const slot = this.nodes[idx];
    configurePatternNode(
      slot,
      item.patternId,
      item.edge,
      item.targetAngle,
      item.formRadius,
      item.sweepSide,
      item.entryDurSec,
      item.holdDurSec,
      item.armadaGroupId,
      item.slotAngleOffset,
      item.slotRadialOffset
    );
    const stageNum = this.getStageNumber();
    if (slot.archetype === 'square') {
      // Active Plasma Gunners right from Sector 1 (rhythmic Galaga / Astro-Avenger volleys!)
      const isGunner =
        stageNum <= 1
          ? item.memberIndex % 2 === 0 || this.nextRng() < 0.55
          : this.nextRng() < 0.78;
      if (isGunner) {
        slot.canShoot = true;
        slot.boltCooldown = 1.45 + item.memberIndex * 0.35 + this.nextRng() * 0.85;
      }
    } else if (slot.archetype === 'hex') {
      slot.canShoot = true;
      slot.boltCooldown = 1.8 + this.nextRng() * 0.9;
    } else if (
      slot.archetype === 'corruptor' &&
      stageNum >= 2 &&
      (item.formRadius >= 540 || this.nextRng() < 0.6)
    ) {
      slot.isSniper = true;
      slot.boltCooldown = 2.0 + this.nextRng() * 1.1;
    }
    return idx;
  }

  private spawnEliteWithEscort(archetype: 'elite_aegis' | 'elite_vortex'): void {
    const edge = Math.floor(this.nextRng() * 4);
    const baseAngle = this.nextRng() * Math.PI * 2;
    const sweepSide = this.nextRng() < 0.5 ? -1 : 1;
    const groupId = allocateArmadaGroup(
      this.armadaGroups,
      baseAngle,
      430,
      sweepSide,
      15,
      this.nextRng() * Math.PI * 2
    );
    queueSquadronSpawns(
      this.pendingSpawns,
      {
        patternId: 'warden_escort',
        formationShape: 'escort_arc',
        members: [archetype, 'square', 'square', 'square'],
        staggerSec: 0.22,
        entryDurSec: 2.35,
        holdDurSec: 15,
        formRadius: 430,
      },
      edge,
      baseAngle,
      sweepSide,
      (item) => {
        this.spawnSquadronMember(item);
      },
      groupId
    );
  }

  private spawnVoidBolts(
    srcX: number,
    srcY: number,
    count: number,
    spreadRad: number,
    speed: number,
    damage: number,
    radius = 9,
    duration = 9.5,
    colorHex = '#FB7185'
  ): void {
    const baseAng = Math.atan2(CORE_Y - srcY, CORE_X - srcX);
    for (let i = 0; i < count; i++) {
      const offset = count === 1 ? 0 : (i - (count - 1) * 0.5) * spreadRad;
      const ang = baseAng + offset;
      this.spawnProjectile(
        3,
        srcX,
        srcY,
        Math.cos(ang) * speed,
        Math.sin(ang) * speed,
        radius,
        damage,
        'kinetic',
        0,
        0,
        false,
        '',
        duration,
        colorHex
      );
    }
  }

  private interceptEnemyBoltsInCircle(cx: number, cy: number, radius: number): number {
    let cleared = 0;
    for (let i = 0; i < MAX_PROJECTILES; i++) {
      const p = this.projectiles[i];
      if (!p.active || p.ptype !== 3) continue;
      if (Math.hypot(p.x - cx, p.y - cy) <= radius + p.radius) {
        p.active = false;
        cleared++;
        this.combo += 1;
        this.comboDecayTimer = 2.6;
        if (this.combo > this.peakComboThisRun) this.peakComboThisRun = this.combo;
        this.spawnShockwave(p.x, p.y, 4, 24, 2, 0.18, 103 / 255, 232 / 255, 249 / 255);
        this.effects.spawnParticleBurst(
          p.x,
          p.y,
          6,
          45,
          125,
          244 / 255,
          114 / 255,
          182 / 255,
          () => this.nextRng(),
          2.4
        );
      }
    }
    if (cleared > 0) {
      if (this.tacticalBonuses.interceptShieldBonusSec > 0) {
        this.coreShieldTimer = Math.max(
          this.coreShieldTimer,
          this.tacticalBonuses.interceptShieldBonusSec
        );
      }
      this.pushAudioEvent({ type: 'bolt_intercept' });
    }
    return cleared;
  }

  spawnSpecificNode(archetype: NodeArchetype, x: number, y: number): number {
    for (let i = 0; i < MAX_NODES; i++) {
      const slot = this.nodes[i];
      if (slot.active) continue;
      const bp = BreachStatDomain.getNodeBlueprint(archetype);
      const hpMult =
        (1 + this.stageIndex * 0.1) * (this.overdriveEnabled ? 1.3 : 1);
      const spdMult = this.overdriveEnabled ? 1.15 : 1;
      const angle = this.nextRng() * Math.PI * 2;

      slot.active = true;
      slot.dissolving = false;
      slot.dissolveAge = 0;
      slot.archetype = archetype;
      slot.kindNum = archetypeToKindNum(archetype);
      slot.x = Math.max(40, Math.min(WORLD_WIDTH - 40, x));
      slot.y = Math.max(40, Math.min(WORLD_HEIGHT - 40, y));
      slot.vx = Math.cos(angle) * bp.moveSpeed * spdMult;
      slot.vy = Math.sin(angle) * bp.moveSpeed * spdMult;
      slot.radius = bp.radius;
      slot.rotation = this.nextRng() * Math.PI * 2;
      slot.rotSpeed = (this.nextRng() - 0.5) * 1.4;
      slot.phase = this.nextRng() * Math.PI * 2;
      slot.maxHp = Math.round(bp.maxHp * hpMult);
      slot.hp = slot.maxHp;
      slot.armor = bp.armor;
      slot.baseShards = bp.baseShards;
      slot.xpYield = bp.xpYield;
      slot.coreDamage = bp.coreDamage;
      slot.hitStopSec = bp.hitStopSec;
      slot.flashTimer = 0;
      slot.scalePunch = 1;
      slot.corruptorContactSec = 0;
      slot.tetherChargeSec = 0;
      slot.ageSec = 0;
      slot.isElite = bp.isElite;
      slot.isBoss = bp.isBoss;
      slot.shockTimer = 0;
      slot.freezeTimer = 0;
      slot.fireTimer = 0;
      slot.fireStacks = 0;
      slot.fireTickAccum = 0;
      slot.corruptionTimer = 0;
      slot.corruptionStacks = 0;
      slot.corruptionTickAccum = 0;
      slot.leechTimer = 0;
      slot.leechStacks = 0;
      slot.paintTimer = 0;
      slot.bossPhase = 1;
      slot.bossShieldTimer = 0;
      slot.bossExposedTimer = 0;
      slot.bossChannelTimer = 0;
      slot.bossShockIcd = 0;
      slot.bossSpawnTimer = 4.5;
      slot.bossEnraged = false;
      resetNodeFlightState(slot);
      if (archetype === 'hex') {
        slot.canShoot = true;
        slot.boltCooldown = 2.4;
      } else if (archetype === 'square' && this.nextRng() < 0.55) {
        slot.canShoot = true;
        slot.boltCooldown = 2.4;
      }

      if (this.phase === RunPhase.ActiveRun) {
        this.recordCodexDiscovery('enemies', archetype, bp.label);
      }
      return i;
    }
    return -1;
  }

  /** Spawns a Void Sniper on outer orbit (also used by tests & sandbox). */
  spawnVoidSniper(x: number, y: number): number {
    const idx = this.spawnSpecificNode('corruptor', x, y);
    if (idx < 0) return -1;
    const slot = this.nodes[idx];
    slot.isSniper = true;
    slot.flightPhase = 'orbit_patrol';
    slot.boltCooldown = 0.6;
    slot.aimChargeSec = 0;
    return idx;
  }

  private spawnBossNullifier(): number {
    const idx = this.spawnSpecificNode('boss_nullifier', CORE_X, CORE_Y - 290);
    if (idx >= 0) {
      this.spawnFloatingText(CORE_X, CORE_Y - 240, 'BOSS: NULLIFIER SOVEREIGN', '#F43F5E');
      this.pushAudioEvent({ type: 'boss_phase' });
    }
    return idx;
  }

  private countLivingNodes(): number {
    let n = 0;
    for (let i = 0; i < MAX_NODES; i++) {
      if (this.nodes[i].active && !this.nodes[i].dissolving) n++;
    }
    return n;
  }

  private addTrauma(amount: number): void {
    this.effects.addTrauma(amount);
  }

  private spawnShockwave(
    x: number,
    y: number,
    startRadius: number,
    endRadius: number,
    thickness: number,
    duration: number,
    r: number,
    g: number,
    b: number
  ): void {
    this.effects.spawnShockwave(x, y, startRadius, endRadius, thickness, duration, r, g, b);
  }

  private spawnArc(
    x1: number,
    y1: number,
    x2: number,
    y2: number,
    r = 103 / 255,
    g = 232 / 255,
    b = 249 / 255
  ): void {
    this.effects.spawnArc(x1, y1, x2, y2, () => this.nextRng(), r, g, b);
  }

  private spawnFloatingText(x: number, y: number, text: string, color: string): void {
    this.effects.spawnFloatingText(x, y, text, color);
  }

  /** Triggers a live VFX or squadron sandbox preview (used by In-Game Studio). */
  triggerSandboxEffect(kind: 'shockwave' | 'shatter' | 'wing' | 'bolts'): void {
    const cx = this.cursorX;
    const cy = this.cursorY;
    if (kind === 'shockwave') {
      this.spawnShockwave(cx, cy, 14, 130, 4, 0.32, 245 / 255, 158 / 255, 11 / 255);
      this.effects.spawnParticleBurst(cx, cy, 18, 60, 190, 245 / 255, 158 / 255, 11 / 255, () => this.nextRng(), 3.2);
      this.addTrauma(0.24);
      this.pushAudioEvent({ type: 'overclock' });
    } else if (kind === 'shatter') {
      this.effects.spawnParticleBurst(cx, cy, 24, 50, 210, 245 / 255, 158 / 255, 11 / 255, () => this.nextRng(), 3.5);
      this.spawnFloatingText(cx, cy - 14, 'SANDBOX BURST', '#FDE68A');
      this.pushAudioEvent({ type: 'shatter', archetype: 'gold' });
    } else if (kind === 'wing' && this.phase === RunPhase.ActiveRun) {
      this.spawnSquadronWave(Math.max(1, this.getStageNumber()));
    } else if (kind === 'bolts' && this.phase === RunPhase.ActiveRun) {
      this.spawnVoidBolts(CORE_X - 240, CORE_Y - 280, 3, 0.25, 195, 4);
    }
  }

  /** Returns active drone facing angle in radians for tests. */
  getDroneFacingForTesting(index: number): number {
    return this.drones[index]?.facing ?? 0;
  }

  private spawnBeamFx(
    x1: number,
    y1: number,
    x2: number,
    y2: number,
    width: number,
    duration: number,
    colorHex: string
  ): void {
    const slot = this.beams[this.beamCursor];
    this.beamCursor = (this.beamCursor + 1) % MAX_BEAMS;
    const [r, g, b] = hexToRgbTuple(colorHex);
    slot.active = true;
    slot.x1 = x1;
    slot.y1 = y1;
    slot.x2 = x2;
    slot.y2 = y2;
    slot.width = width;
    slot.age = 0;
    slot.duration = duration;
    slot.r = r;
    slot.g = g;
    slot.b = b;
  }

  private spawnProjectile(
    ptype: 0 | 1 | 2 | 3 | 4,
    x: number,
    y: number,
    vx: number,
    vy: number,
    radius: number,
    damage: number,
    payload: StatusPayloadType | 'kinetic',
    pierceLeft: number,
    ricochetLeft: number,
    detonateOnKill: boolean,
    ownerInstanceId: string,
    duration: number,
    colorHex: string,
    ignoreArmor = false,
    homingStrength = 0,
    ownerAttackRef: AttackInstance | null = null
  ): void {
    if (ptype !== 3 && this.projectilesSpawnedThisTick >= MAX_SPAWN_PROJECTILES_PER_TICK) {
      return;
    }
    if (ptype !== 3) this.projectilesSpawnedThisTick++;
    const slot = this.projectiles[this.projectileCursor];
    this.projectileCursor = (this.projectileCursor + 1) % MAX_PROJECTILES;
    const [r, g, b] = hexToRgbTuple(colorHex);
    slot.active = true;
    slot.ptype = ptype;
    slot.x = x;
    slot.y = y;
    slot.vx = vx;
    slot.vy = vy;
    slot.rotation = ptype === 0 || ptype === 3 || ptype === 4 ? Math.atan2(vy, vx) : 0;
    slot.radius = radius;
    slot.damage = damage;
    slot.payload = payload;
    slot.ignoreArmor = ignoreArmor;
    slot.homingStrength = homingStrength;
    slot.pierceLeft = pierceLeft;
    slot.ricochetLeft = ricochetLeft;
    slot.detonateOnKill = detonateOnKill;
    slot.ownerInstanceId = ownerInstanceId;
    slot.ownerAttackRef = ownerAttackRef;
    slot.age = 0;
    slot.duration = duration;
    slot.tickAccum = 0;
    slot.r = r;
    slot.g = g;
    slot.b = b;
  }

  private pushAudioEvent(evt: SignalAudioEvent): void {
    this.audioEvents.push(evt);
  }

  consumeAudioEvents(out: SignalAudioEvent[]): void {
    out.length = 0;
    for (let i = 0; i < this.audioEvents.length; i++) out.push(this.audioEvents[i]);
    this.audioEvents.length = 0;
  }

  consumeDestroyedSignals(out: NodeDestroyedSignal[]): void {
    out.length = 0;
    for (let i = 0; i < this.destroyedSignals.length; i++) out.push(this.destroyedSignals[i]);
    this.destroyedSignals.length = 0;
  }

  // ---------------- Core Damage & Status Mechanics ----------------

  private applyCoreDamage(rawAmount: number, sourceLabel: string, isSwarmImpact: boolean): void {
    if (this.phase !== RunPhase.ActiveRun) return;
    if (this.coreShieldTimer > 0) return;

    let amount = rawAmount;
    const aegisLvl = this.getPassiveLevel('pas_aegis_capacitor');
    if (isSwarmImpact && aegisLvl > 0) {
      amount *= Math.max(0.4, 1 - 0.25 * aegisLvl);
    }

    const dmg = Math.max(1, Math.round(amount));
    this.coreIntegrity = Math.max(0, this.coreIntegrity - dmg);
    this.coreFlashTimer = 0.22;
    this.lastCoreDamageSource = sourceLabel;
    this.addTrauma(0.32);
    this.effects.spawnParticleBurst(
      CORE_X,
      CORE_Y,
      10,
      55,
      155,
      244 / 255,
      63 / 255,
      94 / 255,
      () => this.nextRng(),
      3.0
    );
    this.spawnFloatingText(CORE_X, CORE_Y - 34, `-${dmg} CORE`, '#FB7185');
    this.pushAudioEvent({ type: 'core_hit' });

    if (
      !this.coreCriticalWarned &&
      this.coreIntegrity > 0 &&
      this.coreIntegrity <= this.maxCoreIntegrity * 0.3
    ) {
      this.coreCriticalWarned = true;
      this.pushAudioEvent({ type: 'core_critical' });
    }

    const platingLvl = this.getPassiveLevel('pas_reactive_plating');
    if (platingLvl > 0 && this.reactivePlatingCd <= 0 && this.coreIntegrity > 0) {
      this.reactivePlatingCd = 10;
      this.coreShieldTimer = 1.0 * platingLvl;
      this.spawnShockwave(CORE_X, CORE_Y, 28, 220, 4.5, 0.32, 245 / 255, 158 / 255, 11 / 255);
      for (let i = 0; i < MAX_NODES; i++) {
        const n = this.nodes[i];
        if (!n.active || n.dissolving || n.isBoss) continue;
        const dx = n.x - CORE_X;
        const dy = n.y - CORE_Y;
        const dist = Math.hypot(dx, dy) || 1;
        if (dist <= 220) {
          n.x += (dx / dist) * 58;
          n.y += (dy / dist) * 58;
        }
      }
    }

    if (this.coreIntegrity <= 0) {
      this.finishRun('DEFEAT');
    }
  }

  private applyStatusFromPayload(nodeIdx: number, payload: StatusPayloadType | 'kinetic'): void {
    if (payload === 'kinetic') return;
    const node = this.nodes[nodeIdx];
    if (!node.active || node.dissolving) return;

    const coolantLvl = this.getPassiveLevel('pas_cryo_coolant');
    const matrixLvl = this.getPassiveLevel('pas_effect_matrix');
    const durMult = 1 + 0.3 * coolantLvl + 0.15 * matrixLvl;

    const extraStacks = this.tacticalBonuses.extraStatusStackCap;
    switch (payload) {
      case 'shock':
        node.shockTimer = PAYLOAD_RULES.shock.durationSec * durMult;
        if (node.archetype === 'corruptor') {
          node.tetherChargeSec = Math.max(0, node.tetherChargeSec - 0.55);
          if (node.isSniper) node.aimChargeSec = 0;
        }
        if (node.isBoss && node.bossShockIcd <= 0 && node.bossChannelTimer > 0) {
          node.bossChannelTimer = Math.max(0, node.bossChannelTimer - 0.35);
          node.bossShockIcd = 0.8;
        }
        if (this.currentOperator.shockRefundSec > 0) {
          this.overclockCooldownRemaining = Math.max(
            0,
            this.overclockCooldownRemaining - this.currentOperator.shockRefundSec
          );
        }
        break;
      case 'freeze':
        node.freezeTimer = PAYLOAD_RULES.freeze.durationSec * durMult;
        break;
      case 'fire':
        node.fireTimer = PAYLOAD_RULES.fire.durationSec * durMult;
        node.fireStacks = Math.min(PAYLOAD_RULES.fire.maxStacks + extraStacks, node.fireStacks + 1);
        break;
      case 'corruption':
        node.corruptionTimer = PAYLOAD_RULES.corruption.durationSec * durMult;
        node.corruptionStacks = Math.min(
          PAYLOAD_RULES.corruption.maxStacks + extraStacks,
          node.corruptionStacks + 1
        );
        break;
      case 'void_leech':
        node.leechTimer = PAYLOAD_RULES.void_leech.durationSec * durMult;
        node.leechStacks = Math.min(
          PAYLOAD_RULES.void_leech.maxStacks + extraStacks,
          node.leechStacks + 1
        );
        break;
    }
  }

  private isNodeIsolated(targetIdx: number): boolean {
    const t = this.nodes[targetIdx];
    for (let i = 0; i < MAX_NODES; i++) {
      if (i === targetIdx) continue;
      const other = this.nodes[i];
      if (!other.active || other.dissolving) continue;
      if (Math.hypot(other.x - t.x, other.y - t.y) <= 105) return false;
    }
    return true;
  }

  private isAegisProtected(targetIdx: number): boolean {
    const t = this.nodes[targetIdx];
    if (t.isElite || t.isBoss) return false;
    for (let i = 0; i < MAX_NODES; i++) {
      if (i === targetIdx) continue;
      const e = this.nodes[i];
      if (!e.active || e.dissolving || e.archetype !== 'elite_aegis') continue;
      if (Math.hypot(e.x - t.x, e.y - t.y) <= 115) return true;
    }
    return false;
  }

  private applyDamageToNode(
    index: number,
    rawDamage: number,
    options: {
      payload?: StatusPayloadType | 'kinetic';
      ignoreArmor?: boolean;
      isPulseOrChain?: boolean;
      isShatterHit?: boolean;
      isAutonomousHit?: boolean;
      detonateOnKill?: boolean;
      ownerAttack?: AttackInstance;
      allowChainMod?: boolean;
    } = {}
  ): boolean {
    const node = this.nodes[index];
    if (!node.active || node.dissolving) return false;

    const payload = options.payload ?? 'kinetic';
    if (options.ownerAttack && options.ownerAttack.payloads.length > 0) {
      for (let pi = 0; pi < options.ownerAttack.payloads.length; pi++) {
        this.applyStatusFromPayload(index, options.ownerAttack.payloads[pi]);
      }
    } else {
      this.applyStatusFromPayload(index, payload);
    }

    let dmg = rawDamage * this.tacticalBonuses.weaponDamageMult;
    if (options.isAutonomousHit) {
      dmg *= this.tacticalBonuses.turretDamageMult;
    }

    // Tactical Rig power split compensation (-5% direct hit per rig rank)
    const rigLvl = this.getPassiveLevel('pas_tactical_rig');
    if (rigLvl > 0) {
      dmg *= Math.max(0.75, 1 - 0.05 * rigLvl);
    }

    // Autonomous Telemetry Paint synergy (+25% Focus Damage + Tactical Skill bonus & Crit vs Painted foes)
    if (node.paintTimer > 0 && this.tacticalBonuses.paintedDamageBonus > 0) {
      dmg *= 1 + this.tacticalBonuses.paintedDamageBonus;
    }
    if (options.isAutonomousHit && node.paintTimer > 0) {
      dmg *= 1.25;
      const critChance = 0.15 + this.tacticalBonuses.paintedCritChance;
      if (this.nextRng() < critChance || options.ownerAttack?.modifiers.includes('mod_overcharge')) {
        dmg *= 1.5;
      }
    } else if (node.paintTimer > 0) {
      if (options.ownerAttack?.modifiers.includes('mod_overcharge')) {
        dmg *= 1.15;
      }
      if (
        this.tacticalBonuses.paintedCritChance > 0 &&
        this.nextRng() < this.tacticalBonuses.paintedCritChance
      ) {
        dmg *= 1.5;
      }
    }

    // Operator isolated penalty (Conductor)
    if (this.currentOperator.isolatedDamageMult !== 1 && this.isNodeIsolated(index)) {
      dmg *= this.currentOperator.isolatedDamageMult;
    }

    // Salvage Magnet trade-off (-8% direct damage per level)
    const salvageLvl = this.getPassiveLevel('pas_salvage_magnet');
    if (salvageLvl > 0) {
      dmg *= Math.max(0.65, 1 - 0.08 * salvageLvl);
    }

    // Catalytic Coolant bonus vs status-afflicted foes
    const coolantLvl = this.getPassiveLevel('pas_cryo_coolant');
    if (
      coolantLvl > 0 &&
      (node.shockTimer > 0 ||
        node.freezeTimer > 0 ||
        node.fireTimer > 0 ||
        node.corruptionTimer > 0 ||
        node.leechTimer > 0)
    ) {
      dmg *= 1 + 0.18 * coolantLvl;
    }

    // Shock & Freeze vulnerability multipliers
    if (node.shockTimer > 0 && options.isPulseOrChain) dmg *= 1.15;
    if (node.freezeTimer > 0 && options.isShatterHit) dmg *= 1.25;

    // Aegis aura & Boss Shield / Exposed states
    if (this.isAegisProtected(index)) dmg *= 0.6;
    if (node.isBoss) {
      if (node.bossShieldTimer > 0) dmg *= 0.35;
      else if (node.bossExposedTimer > 0) dmg *= 1.6;
    }

    // Effective armor after Corruption shred
    const effectiveArmor = options.ignoreArmor
      ? 0
      : Math.max(0, node.armor - node.corruptionStacks);
    const finalDamage = Math.max(1, dmg - effectiveArmor);

    node.hp -= finalDamage;
    node.flashTimer = 0.065;
    node.scalePunch = 1.22;
    if (options.ownerAttack) {
      options.ownerAttack.totalDamageDealt += finalDamage;
    }

    // Secondary Chain Modifier
    if (
      options.allowChainMod &&
      options.ownerAttack &&
      options.ownerAttack.modifiers.includes('mod_chain') &&
      options.ownerAttack.delivery !== 'chain'
    ) {
      this.triggerChainArcs(
        index,
        1,
        120 * this.currentOperator.chainRangeMult * this.tacticalBonuses.chainRangeMult,
        finalDamage * 0.45,
        payload,
        options.ownerAttack,
        false
      );
    }

    if (node.hp > 0) {
      return false;
    }

    // Shatter enemy
    node.dissolving = true;
    node.dissolveAge = 0;
    this.nodesClearedThisRun += 1;
    this.lifetimeNodesCleared += 1;
    this.combo += 1;
    this.comboDecayTimer = 2.6;
    if (this.combo > this.peakComboThisRun) this.peakComboThisRun = this.combo;

    // Spread corruption on death
    if (node.corruptionStacks > 0) {
      const spreadCount = Math.ceil(node.corruptionStacks / 2);
      for (let i = 0; i < MAX_NODES; i++) {
        if (i === index) continue;
        const other = this.nodes[i];
        if (!other.active || other.dissolving) continue;
        if (Math.hypot(other.x - node.x, other.y - node.y) <= 85) {
          for (let s = 0; s < spreadCount; s++) {
            this.applyStatusFromPayload(i, 'corruption');
          }
        }
      }
    }

    // Volatile Shrapnel (mod_detonate)
    if (options.detonateOnKill) {
      const blastDmg = Math.max(6, rawDamage * 0.4);
      this.spawnShockwave(node.x, node.y, 8, 65, 3, 0.22, 251 / 255, 146 / 255, 60 / 255);
      for (let i = 0; i < MAX_NODES; i++) {
        if (i === index) continue;
        const other = this.nodes[i];
        if (!other.active || other.dissolving) continue;
        if (Math.hypot(other.x - node.x, other.y - node.y) <= 65 + other.radius) {
          this.applyDamageToNode(i, blastDmg, { payload, ownerAttack: options.ownerAttack });
        }
      }
    }

    // Void Leech siphon restore (threshold reduced by Void Siphon tactical skill)
    if (node.leechTimer > 0) {
      this.leechKillCount += 1;
      const leechNeed = Math.max(2, 4 - this.tacticalBonuses.leechThresholdReduction);
      if (this.leechKillCount >= leechNeed) {
        this.leechKillCount = 0;
        this.coreIntegrity = Math.min(this.maxCoreIntegrity, this.coreIntegrity + 1);
        this.coreShieldTimer = Math.max(this.coreShieldTimer, 0.6);
        this.spawnFloatingText(CORE_X, CORE_Y - 22, '+1 VOID LEECH', '#F472B6');
      }
    }

    // Citadel Repair Nanites skill proc
    if (this.tacticalBonuses.naniteKillThreshold > 0) {
      this.naniteKillAccum += 1;
      if (this.naniteKillAccum >= this.tacticalBonuses.naniteKillThreshold) {
        this.naniteKillAccum = 0;
        if (this.coreIntegrity < this.maxCoreIntegrity) {
          this.coreIntegrity = Math.min(this.maxCoreIntegrity, this.coreIntegrity + 1);
          this.spawnFloatingText(CORE_X, CORE_Y - 30, '+1 NANITE REPAIR', '#38BDF8');
        }
      }
    }

    // Telemetry Paint / Active Drag Bounty (+35% Shards & +25% XP stored on physical Shards)
    const sDx = node.x - this.cursorX;
    const sDy = node.y - this.cursorY;
    const scanR = this.getEffectiveScannerRadius() * 1.15;
    const isPaintedKill =
      node.paintTimer > 0 || sDx * sDx + sDy * sDy <= (scanR + node.radius) * (scanR + node.radius);
    if (isPaintedKill) {
      this.paintedKillsThisRun += 1;
    }

    const shardYield = isPaintedKill
      ? Math.max(node.baseShards + 1, Math.round(node.baseShards * 1.35))
      : node.baseShards;
    const effectiveXp = isPaintedKill ? Math.round(node.xpYield * 1.25) : node.xpYield;

    // Kills drop XP-bearing Shards instead of granting instant XP (player controls level-up timing!)
    this.shardPool.spawnBurst(
      node.x,
      node.y,
      shardYield,
      () => this.nextRng(),
      effectiveXp,
      this.shardOverflowScratch
    );
    if (this.shardOverflowScratch.value > 0 || this.shardOverflowScratch.xp > 0) {
      this.absorbShardsAndXp(
        this.shardOverflowScratch.value,
        this.shardOverflowScratch.xp,
        'Shard Overflow'
      );
    }

    this.spawnFloatingText(
      node.x,
      node.y - 10,
      isPaintedKill ? `+${shardYield} LOCK` : `+${shardYield}`,
      isPaintedKill ? '#FBBF24' : '#FDE68A'
    );
    const [pr, pg, pb] = archetypeRgb(node.archetype);
    this.effects.spawnParticleBurst(
      node.x,
      node.y,
      node.isBoss ? 28 : node.isElite ? 18 : 10,
      45,
      175,
      pr,
      pg,
      pb,
      () => this.nextRng(),
      node.isElite || node.isBoss ? 3.5 : 2.6
    );
    this.destroyedSignals.push({
      x: node.x,
      y: node.y,
      archetype: node.archetype,
      shardYield,
      xpYield: effectiveXp,
    });
    this.pushAudioEvent({ type: 'shatter', archetype: node.archetype });

    if (node.hitStopSec > 0) {
      this.effects.triggerHitStop(node.hitStopSec);
    }

    if (node.archetype === 'hex') this.addTrauma(0.12);
    if (node.archetype === 'gold') this.addTrauma(0.14);
    if (node.isElite) {
      this.addTrauma(0.32);
      this.elitesDefeatedThisRun += 1;
      this.extractionWindowSec = 14;
      this.pushAudioEvent({ type: 'extraction_open' });
      this.spawnFloatingText(node.x, node.y - 26, 'EXTRACTION OPEN (14s)', '#34D399');
    }

    if (node.isBoss) {
      this.bossDefeatedThisRun = true;
      this.addTrauma(0.5);
      if (this.runConfig.mode === 'standard') {
        this.finishRun('VICTORY');
        return true;
      }
      // Endless Free Roam Boss Bounty + automatic checkpoint bank!
      this.bankedShardsThisRun += this.atRiskShardsThisRun + 50;
      this.atRiskShardsThisRun = 0;
      this.spawnFloatingText(CORE_X, CORE_Y - 56, 'ENDLESS BOSS BOUNTY +50!', '#34D399');
    }

    return true;
  }

  private triggerChainArcs(
    sourceIdx: number,
    jumps: number,
    range: number,
    chainDmg: number,
    payload: StatusPayloadType | 'kinetic',
    ownerAttack?: AttackInstance,
    allowRicochetBounce = false
  ): void {
    let currentIdx = sourceIdx;
    this.chainVisitStamp = (this.chainVisitStamp % 250) + 1;
    if (this.chainVisitStamp === 1) this.chainVisited.fill(0);
    const stamp = this.chainVisitStamp;
    this.chainVisited[sourceIdx] = stamp;

    const [r, g, b] =
      payload === 'freeze'
        ? [147 / 255, 197 / 255, 253 / 255]
        : [167 / 255, 139 / 255, 250 / 255];

    let jumpedAny = false;
    for (let jump = 0; jump < jumps; jump++) {
      const src = this.nodes[currentIdx];
      let bestIdx = -1;
      let bestDistSq = range * range;

      for (let i = 0; i < MAX_NODES; i++) {
        if (this.chainVisited[i] === stamp) continue;
        const cand = this.nodes[i];
        if (!cand.active || cand.dissolving) continue;
        const dx = cand.x - src.x;
        const dy = cand.y - src.y;
        const d2 = dx * dx + dy * dy;
        if (d2 <= bestDistSq) {
          bestDistSq = d2;
          bestIdx = i;
        }
      }

      if (bestIdx === -1) break;
      jumpedAny = true;
      this.chainVisited[bestIdx] = stamp;
      const target = this.nodes[bestIdx];
      this.spawnArc(src.x, src.y, target.x, target.y, r, g, b);
      this.applyDamageToNode(bestIdx, chainDmg, {
        payload,
        isPulseOrChain: true,
        detonateOnKill: ownerAttack?.modifiers.includes('mod_detonate'),
        ownerAttack,
      });
      currentIdx = bestIdx;
    }

    // Vector Ricochet on isolated targets (rebound back to original target once)
    if (!jumpedAny && allowRicochetBounce) {
      const src = this.nodes[sourceIdx];
      if (src.active && !src.dissolving) {
        this.spawnArc(src.x, src.y, src.x + 26, src.y - 26, r, g, b);
        this.applyDamageToNode(sourceIdx, chainDmg * 0.6, {
          payload,
          isPulseOrChain: true,
          ownerAttack,
        });
      }
    }
  }

  // ---------------- Active Overclock & Modular Attacks ----------------

  /** Spawns an interceptable enemy Void Plasma Bolt toward a target vector (used by tests). */
  spawnVoidBoltForTesting(x: number, y: number, vx: number, vy: number, damage = 4): void {
    this.spawnProjectile(3, x, y, vx, vy, 8, damage, 'kinetic', 0, 0, false, '', 7.5, '#FB7185');
  }

  triggerOverclockPulse(): boolean {
    if (this.phase !== RunPhase.ActiveRun) return false;
    if (
      this.pendingChoice !== null ||
      this.pendingReplacementOffer !== null ||
      this.pendingStoryBeat !== null
    ) {
      return false;
    }
    if (this.overclockCooldownRemaining > 0) return false;

    this.overclockCooldownRemaining = this.getEffectiveOverclockCooldown();

    // Overclocker operator drawback: vents 3 Core Integrity when > 20
    if (this.currentOperator.overclockCoreCost > 0 && this.coreIntegrity > 20) {
      this.coreIntegrity = Math.max(1, this.coreIntegrity - this.currentOperator.overclockCoreCost);
      this.spawnFloatingText(
        CORE_X,
        CORE_Y - 24,
        `-${this.currentOperator.overclockCoreCost} OVERCLOCK VENT`,
        '#FB7185'
      );
    }

    const radius = Math.round(
      this.getEffectiveScannerRadius() * 1.65 * this.tacticalBonuses.overclockRadiusMult
    );
    const basePulse = this.activeAttacks.find((a) => a.delivery === 'pulse')?.damage ?? 12;
    const damage = Math.round(
      basePulse *
        2.35 *
        this.currentOperator.overclockDamageMult *
        this.tacticalBonuses.overclockDamageMult
    );
    const reactorLvl = this.getPassiveLevel('pas_overclock_reactor');
    const payload: StatusPayloadType | 'kinetic' = reactorLvl > 0 ? 'shock' : 'kinetic';

    this.spawnShockwave(
      this.cursorX,
      this.cursorY,
      16,
      radius,
      4.5,
      0.28,
      245 / 255,
      158 / 255,
      11 / 255
    );
    this.addTrauma(0.36);
    this.effects.spawnParticleBurst(
      this.cursorX,
      this.cursorY,
      14,
      65,
      205,
      251 / 255,
      191 / 255,
      36 / 255,
      () => this.nextRng(),
      3.1
    );
    this.pushAudioEvent({ type: 'overclock' });

    let anyShattered = false;
    let detonatedPaint = false;
    this.interceptEnemyBoltsInCircle(this.cursorX, this.cursorY, radius);
    const singularity = this.tacticalBonuses.singularityOverclock;
    const outerRadius = singularity ? Math.round(radius * 1.28) : radius;
    if (singularity) {
      this.spawnShockwave(
        this.cursorX,
        this.cursorY,
        24,
        outerRadius,
        3.2,
        0.38,
        244 / 255,
        63 / 255,
        94 / 255
      );
      this.interceptEnemyBoltsInCircle(this.cursorX, this.cursorY, outerRadius);
    }
    for (let i = 0; i < MAX_NODES; i++) {
      const node = this.nodes[i];
      if (!node.active || node.dissolving) continue;
      const dx = this.cursorX - node.x;
      const dy = this.cursorY - node.y;
      const dist = Math.hypot(dx, dy);
      if (dist <= outerRadius + node.radius) {
        if (singularity && !node.isBoss && dist > 20) {
          const pull = Math.min(44, dist * 0.35);
          node.x = Math.max(40, Math.min(WORLD_WIDTH - 40, node.x + (dx / dist) * pull));
          node.y = Math.max(40, Math.min(WORLD_HEIGHT - 40, node.y + (dy / dist) * pull));
        }
        const hadPaint = node.paintTimer > 0;
        const hitBase = dist <= radius + node.radius ? damage : Math.round(damage * 0.55);
        const hitDmg = hadPaint ? Math.round(hitBase * 1.3) : hitBase;
        if (hadPaint) {
          node.paintTimer = 0;
          detonatedPaint = true;
        }
        const shattered = this.applyDamageToNode(i, hitDmg, {
          payload,
          isPulseOrChain: true,
          isShatterHit: true,
          detonateOnKill: true,
        });
        if (shattered) anyShattered = true;
      }
    }
    if (detonatedPaint && this.activeAttacks.some((a) => a.fusionTier > 0)) {
      this.pushAudioEvent({ type: 'chaos_overclock' });
    }

    if (anyShattered) {
      this.effects.triggerHitStop(0.025);
    }

    return true;
  }

  private updateEscortDroneSlot(
    slot: DroneSlot,
    d: number,
    count: number,
    orbitR: number,
    speed: number,
    scanR: number,
    simDt: number
  ): void {
    slot.angle = (slot.angle + speed * simDt) % (Math.PI * 2);
    const phaseAngle = slot.angle + (d * Math.PI * 2) / count;
    const baseX = CORE_X + Math.cos(phaseAngle) * orbitR;
    const baseY = CORE_Y + Math.sin(phaseAngle) * (orbitR * 0.65);

    // Locate nearest threatening enemy or Void Bolt within guard range
    let bestDistSq = Math.pow(scanR * 2.8, 2);
    let targetX = CORE_X;
    let targetY = CORE_Y;
    let foundThreat = false;

    for (let i = 0; i < MAX_NODES; i++) {
      const n = this.nodes[i];
      if (!n.active || n.dissolving) continue;
      const d2 = (n.x - baseX) * (n.x - baseX) + (n.y - baseY) * (n.y - baseY);
      if (d2 < bestDistSq) {
        bestDistSq = d2;
        targetX = n.x;
        targetY = n.y;
        foundThreat = true;
      }
    }
    for (let i = 0; i < MAX_PROJECTILES; i++) {
      const p = this.projectiles[i];
      if (!p.active || p.ptype !== 3) continue;
      const d2 = (p.x - baseX) * (p.x - baseX) + (p.y - baseY) * (p.y - baseY);
      if (d2 < bestDistSq) {
        bestDistSq = d2;
        targetX = p.x;
        targetY = p.y;
        foundThreat = true;
      }
    }

    if (foundThreat) {
      const dx = targetX - baseX;
      const dy = targetY - baseY;
      const dist = Math.hypot(dx, dy) || 1;
      const pull = Math.min(34, dist * 0.3);
      slot.x = baseX + (dx / dist) * pull;
      slot.y = baseY + (dy / dist) * pull;
    } else {
      slot.x = baseX;
      slot.y = baseY;
    }

    const desiredFacing = Math.atan2(targetY - slot.y, targetX - slot.x);
    slot.facing = lerpAngle(slot.facing, desiredFacing, Math.min(1, simDt * 12));
  }

  private stepCompanionsAndTurrets(simDt: number): void {
    this.orbitSpinAngle = (this.orbitSpinAngle + simDt * 0.52) % (Math.PI * 2);
    this.projectilesSpawnedThisTick = 0;

    for (let i = 0; i < MAX_TURRETS; i++) {
      if (this.turretRecoil[i] > 0) {
        this.turretRecoil[i] = Math.max(0, this.turretRecoil[i] - simDt * 7.5);
      }
      if (this.turretFlash[i] > 0) {
        this.turretFlash[i] = Math.max(0, this.turretFlash[i] - simDt * 12.0);
      }
    }

    let turretWrite = 0;
    const maxTurrets = this.getEffectiveMaxTurrets();
    const turretArrayLvl = this.getPassiveLevel('pas_turret_array');
    const rateMult = (1 + 0.18 * turretArrayLvl) * this.tacticalBonuses.turretFireRateMult;
    const wpnCdMult = this.tacticalBonuses.weaponCooldownRateMult;
    const speedMult = this.tacticalBonuses.projectileSpeedMult;
    const areaMult = this.tacticalBonuses.areaRadiusMult;
    const chainMult = this.tacticalBonuses.chainRangeMult;
    const bonusPierce = this.tacticalBonuses.bonusPierce;
    const bonusSplit = this.tacticalBonuses.bonusSplitProjectiles;

    if (this.companion) {
      const comp = this.companion;
      const [cr, cg, cb] = hexToRgbTuple(comp.colorHex);
      const compCount = Math.min(maxTurrets, comp.count);
      const orbitR = comp.kindNum === 1 ? 180 : comp.kindNum === 3 ? 148 : 164;
      this.companionTimer -= simDt * rateMult;
      const shouldFire = this.companionTimer <= 0;
      if (shouldFire) {
        this.companionTimer = comp.cooldownSec;
      }

      for (let i = 0; i < compCount; i++) {
        const pos = computeOrbitCoord(i, compCount, orbitR, this.orbitSpinAngle * 0.4);
        const tIdx = findBestAutonomousTarget(this.nodes, pos.x, pos.y, 920, MAX_NODES);
        const target = tIdx >= 0 ? this.nodes[tIdx] : null;
        const aimAngle = target
          ? Math.atan2(target.y - pos.y, target.x - pos.x)
          : Math.atan2(pos.y - CORE_Y, pos.x - CORE_X);

        const slotIdx = turretWrite;
        if (shouldFire && target && tIdx >= 0 && slotIdx < MAX_TURRETS) {
          this.turretRecoil[slotIdx] = 1;
          this.turretFlash[slotIdx] = 1;
        }
        turretWrite = writeTurretSoAEntry(
          this.turretSoA,
          turretWrite,
          pos.x,
          pos.y,
          aimAngle,
          17,
          cr,
          cg,
          cb,
          comp.kindNum,
          Boolean(target && target.paintTimer > 0),
          slotIdx < MAX_TURRETS ? this.turretRecoil[slotIdx] : 0,
          slotIdx < MAX_TURRETS ? this.turretFlash[slotIdx] : 0
        );

        if (shouldFire && target && tIdx >= 0) {
          if (comp.kindNum === 1) {
            // VEX Arc Coil Pylon
            this.spawnArc(pos.x, pos.y, target.x, target.y, cr, cg, cb);
            this.applyDamageToNode(tIdx, comp.damage, {
              payload: 'shock',
              isPulseOrChain: true,
              isAutonomousHit: true,
            });
            this.triggerChainArcs(
              tIdx,
              2,
              185 * chainMult,
              comp.damage * 0.68,
              'shock',
              undefined,
              false
            );
            this.pushAudioEvent({ type: 'arc_zap' });
          } else if (comp.kindNum === 3) {
            // ZERO Thermal Beam Sentry
            this.spawnBeamFx(pos.x, pos.y, target.x, target.y, 4.5, 0.22, comp.colorHex);
            this.applyDamageToNode(tIdx, comp.damage, {
              payload: 'fire',
              ignoreArmor: true,
              isAutonomousHit: true,
            });
            this.pushAudioEvent({ type: 'beam_hum' });
          } else {
            // BASTION Turret / KARA Seeker
            const spd = (comp.kindNum === 2 ? 460 : 540) * speedMult;
            const pPayload = comp.payloads[0] ?? 'kinetic';
            this.spawnProjectile(
              0,
              pos.x,
              pos.y,
              Math.cos(aimAngle) * spd,
              Math.sin(aimAngle) * spd,
              11,
              comp.damage,
              pPayload,
              bonusPierce,
              0,
              false,
              '',
              3.2,
              comp.colorHex,
              false,
              comp.kindNum === 2 ? 0.55 : 0.18
            );
            this.pushAudioEvent({ type: 'turret_shot' });
          }
        }
      }

      // Harvester Seeker gently pulls outer shards toward Core and grants BOTH currency & XP
      if (comp.kindNum === 2) {
        const pullCenter = computeOrbitCoord(0, 1, 225, -this.orbitSpinAngle * 1.4);
        this.shardPool.step(simDt * 0.35, pullCenter.x, pullCenter.y, 175, this.shardStepResult);
        if (
          this.shardStepResult.collectedValue > 0 ||
          (this.shardStepResult.collectedXp ?? 0) > 0
        ) {
          this.absorbShardsAndXp(
            this.shardStepResult.collectedValue,
            this.shardStepResult.collectedXp ?? 0,
            'Harvester Telemetry'
          );
        }
      }
    }

    let totalDroneSlotOffset = 0;

    for (let aIdx = 0; aIdx < this.activeAttacks.length; aIdx++) {
      const atk = this.activeAttacks[aIdx];

      // Drone orbits update continuously with Core/threat facing AI
      if (atk.delivery === 'drone') {
        const orbitR = atk.fusionRecipeId === 'evo_tesla_escorts' ? 215 : 250;
        const speed = atk.fusionRecipeId === 'evo_tesla_escorts' ? 1.35 : 0.95;
        const scanR = atk.radius * this.currentOperator.droneAndMineRadiusMult * areaMult;
        const count = Math.min(8, Math.max(1, atk.droneCount));
        for (let d = 0; d < count && totalDroneSlotOffset + d < MAX_DRONES; d++) {
          this.updateEscortDroneSlot(
            this.drones[totalDroneSlotOffset + d],
            d,
            count,
            orbitR,
            speed,
            scanR,
            simDt
          );
        }

        atk.cooldownTimer -= simDt * wpnCdMult;
        if (atk.cooldownTimer <= 0) {
          atk.cooldownTimer += atk.cooldownSec;
          for (let d = 0; d < count && totalDroneSlotOffset + d < MAX_DRONES; d++) {
            const slot = this.drones[totalDroneSlotOffset + d];
            this.interceptEnemyBoltsInCircle(slot.x, slot.y, scanR);
            for (let i = 0; i < MAX_NODES; i++) {
              const node = this.nodes[i];
              if (!node.active || node.dissolving) continue;
              if (Math.hypot(node.x - slot.x, node.y - slot.y) <= scanR + node.radius) {
                this.applyDamageToNode(i, atk.damage, {
                  payload: atk.payload,
                  isAutonomousHit: true,
                  detonateOnKill: atk.modifiers.includes('mod_detonate'),
                  ownerAttack: atk,
                  allowChainMod: true,
                });
                if (atk.chainJumps > 0) {
                  this.triggerChainArcs(
                    i,
                    atk.chainJumps,
                    175 * this.currentOperator.chainRangeMult * chainMult,
                    atk.damage * 0.6,
                    atk.payload,
                    atk,
                    false
                  );
                }
                break;
              }
            }
          }
        }
        totalDroneSlotOffset += count;
        continue;
      }

      // Autonomous perimeter turret / orbital saw / beam visual rendering even between fire ticks
      const isTurretSlot =
        atk.delivery === 'turret_volley' ||
        atk.delivery === 'beam_sweep' ||
        atk.delivery === 'orbital_saw';
      const [tr, tg, tb] = hexToRgbTuple(atk.colorHex);
      const tCount = isTurretSlot
        ? Math.min(Math.max(1, atk.turretCount || 2), Math.max(0, maxTurrets - turretWrite))
        : 0;
      const tBaseWrite = turretWrite;
      if (isTurretSlot && tCount > 0) {
        const ringR = atk.delivery === 'orbital_saw' ? 210 : 255;
        const kindByte: 0 | 1 | 3 | 4 =
          atk.delivery === 'orbital_saw' ? 4 : atk.delivery === 'beam_sweep' ? 3 : 0;
        const spin =
          atk.delivery === 'orbital_saw'
            ? this.orbitSpinAngle * 2.6 + aIdx
            : -this.orbitSpinAngle * 0.35 + aIdx * 0.8;
        for (let k = 0; k < tCount; k++) {
          const p = computeOrbitCoord(k, tCount, ringR, spin);
          const lockedIdx = findBestAutonomousTarget(this.nodes, p.x, p.y, 960, MAX_NODES);
          const aim =
            atk.delivery === 'orbital_saw'
              ? this.orbitSpinAngle * 8 + k
              : lockedIdx >= 0
                ? Math.atan2(this.nodes[lockedIdx].y - p.y, this.nodes[lockedIdx].x - p.x)
                : spin;
          const slotIdx = turretWrite;
          turretWrite = writeTurretSoAEntry(
            this.turretSoA,
            turretWrite,
            p.x,
            p.y,
            aim,
            atk.delivery === 'orbital_saw' ? 21 : 17,
            tr,
            tg,
            tb,
            kindByte,
            lockedIdx >= 0 && this.nodes[lockedIdx].paintTimer > 0,
            slotIdx < MAX_TURRETS ? this.turretRecoil[slotIdx] : 0,
            slotIdx < MAX_TURRETS ? this.turretFlash[slotIdx] : 0
          );
        }
      }

      atk.cooldownTimer -= simDt * (isTurretSlot ? rateMult : 1) * wpnCdMult;
      if (atk.cooldownTimer > 0) continue;
      atk.cooldownTimer += atk.cooldownSec;

      const ignoreArmor = atk.modifiers.includes('mod_pierce');
      const detonateOnKill = atk.modifiers.includes('mod_detonate');
      const hasOrbit = atk.modifiers.includes('mod_orbit');
      const homing = atk.modifiers.includes('mod_homing') ? 0.65 : 0;
      const rico = atk.modifiers.includes('mod_ricochet') ? 2 : 0;
      const pierce = (ignoreArmor ? 2 : 0) + bonusPierce;

      if (atk.delivery === 'turret_volley') {
        const mountCount = Math.max(1, tCount);
        const bolts = Math.max(1, atk.projectileCount + bonusSplit);
        let firedAny = false;
        for (let m = 0; m < mountCount; m++) {
          const slotIdx = tBaseWrite + m;
          const tx = slotIdx < turretWrite ? this.turretSoA.x[slotIdx] : CORE_X;
          const ty = slotIdx < turretWrite ? this.turretSoA.y[slotIdx] : CORE_Y;
          const lockedIdx = findBestAutonomousTarget(this.nodes, tx, ty, 1040, MAX_NODES);
          if (lockedIdx < 0) continue;
          firedAny = true;
          if (slotIdx < MAX_TURRETS) {
            this.turretRecoil[slotIdx] = 1;
            this.turretFlash[slotIdx] = 1;
          }
          const target = this.nodes[lockedIdx];
          const baseAng = Math.atan2(target.y - ty, target.x - tx);
          for (let bIdx = 0; bIdx < bolts; bIdx++) {
            const off = bolts === 1 ? 0 : (bIdx - (bolts - 1) * 0.5) * 0.16;
            const ang = baseAng + off;
            const spd = (atk.projectileSpeed || 500) * speedMult;
            this.spawnProjectile(
              0,
              tx,
              ty,
              Math.cos(ang) * spd,
              Math.sin(ang) * spd,
              Math.max(11, atk.radius * 0.55),
              atk.damage,
              atk.payload,
              pierce,
              rico,
              detonateOnKill,
              atk.instanceId,
              3.2,
              atk.colorHex,
              ignoreArmor,
              homing,
              atk
            );
          }
        }
        if (firedAny) this.pushAudioEvent({ type: 'turret_shot' });
      } else if (atk.delivery === 'beam_sweep') {
        const mountCount = Math.max(1, tCount);
        let firedAny = false;
        for (let m = 0; m < mountCount; m++) {
          const slotIdx = tBaseWrite + m;
          const tx = slotIdx < turretWrite ? this.turretSoA.x[slotIdx] : CORE_X;
          const ty = slotIdx < turretWrite ? this.turretSoA.y[slotIdx] : CORE_Y;
          const targetIdx = findBestAutonomousTarget(
            this.nodes,
            tx,
            ty,
            Math.max(820, atk.radius + 540),
            MAX_NODES
          );
          if (targetIdx < 0) continue;
          firedAny = true;
          if (slotIdx < MAX_TURRETS) {
            this.turretRecoil[slotIdx] = 0.7;
            this.turretFlash[slotIdx] = 1;
          }
          const target = this.nodes[targetIdx];
          this.spawnBeamFx(tx, ty, target.x, target.y, 4.8, 0.24, atk.colorHex);
          this.applyDamageToNode(targetIdx, atk.damage, {
            payload: atk.payload,
            ignoreArmor: true,
            isAutonomousHit: true,
            detonateOnKill,
            ownerAttack: atk,
            allowChainMod: true,
          });
        }
        if (firedAny) this.pushAudioEvent({ type: 'beam_hum' });
      } else if (atk.delivery === 'orbital_saw') {
        const sawCount = Math.max(1, tCount);
        const sawR = Math.max(32, atk.radius * areaMult);
        for (let s = 0; s < sawCount; s++) {
          const sx = tBaseWrite + s < turretWrite ? this.turretSoA.x[tBaseWrite + s] : CORE_X;
          const sy = tBaseWrite + s < turretWrite ? this.turretSoA.y[tBaseWrite + s] : CORE_Y;
          this.interceptEnemyBoltsInCircle(sx, sy, sawR);
          for (let i = 0; i < MAX_NODES; i++) {
            const node = this.nodes[i];
            if (!node.active || node.dissolving) continue;
            if (Math.hypot(node.x - sx, node.y - sy) <= sawR + node.radius) {
              this.applyDamageToNode(i, atk.damage, {
                payload: atk.payload,
                ignoreArmor,
                isAutonomousHit: true,
                detonateOnKill,
                ownerAttack: atk,
              });
            }
          }
        }
      } else if (atk.delivery === 'mortar_strike') {
        const shellCount = Math.max(1, atk.projectileCount + bonusSplit);
        const targetIdx = findBestAutonomousTarget(this.nodes, this.cursorX, this.cursorY, 760, MAX_NODES);
        const aimX = targetIdx >= 0 ? this.nodes[targetIdx].x : this.cursorX;
        const aimY = targetIdx >= 0 ? this.nodes[targetIdx].y : this.cursorY;
        const baseAng = Math.atan2(aimY - CORE_Y, aimX - CORE_X);
        const spd = (atk.projectileSpeed || 360) * speedMult;
        for (let m = 0; m < shellCount; m++) {
          const off = shellCount === 1 ? 0 : (m - (shellCount - 1) * 0.5) * 0.25;
          const ang = baseAng + off;
          this.spawnProjectile(
            4,
            CORE_X,
            CORE_Y,
            Math.cos(ang) * spd,
            Math.sin(ang) * spd,
            atk.radius * areaMult,
            atk.damage,
            atk.payload,
            0,
            0,
            detonateOnKill,
            atk.instanceId,
            2.2,
            atk.colorHex,
            ignoreArmor,
            homing,
            atk
          );
        }
        this.pushAudioEvent({ type: 'mortar_blast' });
      } else if (atk.delivery === 'pulse') {
        const effR =
          atk.radius *
          this.currentOperator.scannerRadiusMult *
          this.research.scannerRadiusMult *
          this.tacticalBonuses.scannerRadiusMult;
        const dmg = atk.damage * this.currentOperator.scannerDamageMult;
        let hitAny = this.interceptEnemyBoltsInCircle(this.cursorX, this.cursorY, effR) > 0;
        for (let i = 0; i < MAX_NODES; i++) {
          const node = this.nodes[i];
          if (!node.active || node.dissolving) continue;
          if (Math.hypot(node.x - this.cursorX, node.y - this.cursorY) <= effR + node.radius) {
            this.applyDamageToNode(i, dmg, {
              payload: atk.payload,
              ignoreArmor,
              isPulseOrChain: true,
              detonateOnKill,
              ownerAttack: atk,
              allowChainMod: true,
            });
            hitAny = true;
          }
        }
        if (hasOrbit) {
          for (let i = 0; i < MAX_NODES; i++) {
            const node = this.nodes[i];
            if (!node.active || node.dissolving) continue;
            if (Math.hypot(node.x - CORE_X, node.y - CORE_Y) <= effR * 1.15 + node.radius) {
              this.applyDamageToNode(i, dmg * 0.85, {
                payload: atk.payload,
                ignoreArmor,
                isPulseOrChain: true,
                detonateOnKill,
                ownerAttack: atk,
              });
            }
          }
        }
        if (hitAny) {
          this.pushAudioEvent({ type: 'pulse_tick', pitchStep: this.combo });
        }
      } else if (atk.delivery === 'chain') {
        const range = atk.radius * this.currentOperator.chainRangeMult * chainMult;
        let seedIdx = -1;
        let bestDist = range;
        for (let i = 0; i < MAX_NODES; i++) {
          const node = this.nodes[i];
          if (!node.active || node.dissolving) continue;
          const d = Math.hypot(node.x - this.cursorX, node.y - this.cursorY);
          if (d <= bestDist) {
            bestDist = d;
            seedIdx = i;
          }
        }
        if (seedIdx >= 0) {
          const t = this.nodes[seedIdx];
          const [r, g, b] = hexToRgbTuple(atk.colorHex);
          this.spawnArc(this.cursorX, this.cursorY, t.x, t.y, r, g, b);
          this.pushAudioEvent({ type: atk.payload === 'freeze' ? 'cryo_shatter' : 'arc_zap' });
          this.applyDamageToNode(seedIdx, atk.damage, {
            payload: atk.payload,
            isPulseOrChain: true,
            detonateOnKill,
            ownerAttack: atk,
          });
          this.triggerChainArcs(
            seedIdx,
            atk.chainJumps + this.currentOperator.chainJumpsBonus,
            range,
            atk.damage * 0.82,
            atk.payload,
            atk,
            atk.modifiers.includes('mod_ricochet')
          );
        }
      } else if (atk.delivery === 'nova') {
        const effR = atk.radius * areaMult;
        const [r, g, b] = hexToRgbTuple(atk.colorHex);
        this.spawnShockwave(this.cursorX, this.cursorY, 12, effR, 3.6, 0.26, r, g, b);
        this.interceptEnemyBoltsInCircle(this.cursorX, this.cursorY, effR);
        const isSingularity = atk.fusionRecipeId === 'evo_singularity_virus';
        this.pushAudioEvent({ type: atk.payload === 'freeze' ? 'cryo_shatter' : 'pulse_tick', pitchStep: this.combo });
        for (let i = 0; i < MAX_NODES; i++) {
          const node = this.nodes[i];
          if (!node.active || node.dissolving) continue;
          const dx = node.x - this.cursorX;
          const dy = node.y - this.cursorY;
          const dist = Math.hypot(dx, dy) || 1;
          if (dist <= effR + node.radius) {
            if (!node.isBoss) {
              const push = isSingularity ? -18 : 26;
              node.x = Math.max(40, Math.min(WORLD_WIDTH - 40, node.x + (dx / dist) * push));
              node.y = Math.max(40, Math.min(WORLD_HEIGHT - 40, node.y + (dy / dist) * push));
            }
            this.applyDamageToNode(i, atk.damage, {
              payload: atk.payload,
              ignoreArmor,
              isShatterHit: true,
              detonateOnKill,
              ownerAttack: atk,
            });
          }
        }
        if (hasOrbit) {
          this.spawnShockwave(CORE_X, CORE_Y, 18, effR * 0.9, 3, 0.24, r, g, b);
          for (let i = 0; i < MAX_NODES; i++) {
            const node = this.nodes[i];
            if (!node.active || node.dissolving) continue;
            if (Math.hypot(node.x - CORE_X, node.y - CORE_Y) <= effR * 0.9 + node.radius) {
              this.applyDamageToNode(i, atk.damage * 0.8, {
                payload: atk.payload,
                ignoreArmor,
                isShatterHit: true,
                ownerAttack: atk,
              });
            }
          }
        }
      } else if (atk.delivery === 'projectile') {
        const baseAngle = Math.atan2(this.cursorY - CORE_Y, this.cursorX - CORE_X);
        const count = Math.max(1, atk.projectileCount + bonusSplit);
        const spread = count > 1 ? 0.22 : 0;
        const spd = atk.projectileSpeed * speedMult;
        this.pushAudioEvent({ type: atk.payload === 'freeze' ? 'cryo_shatter' : 'rail_dart_shot' });
        for (let p = 0; p < count; p++) {
          const offset = count === 1 ? 0 : (p - (count - 1) * 0.5) * spread;
          const ang = baseAngle + offset;
          this.spawnProjectile(
            0,
            CORE_X,
            CORE_Y,
            Math.cos(ang) * spd,
            Math.sin(ang) * spd,
            atk.radius,
            atk.damage,
            atk.payload,
            pierce,
            rico,
            detonateOnKill,
            atk.instanceId,
            3.2,
            atk.colorHex,
            ignoreArmor,
            homing,
            atk
          );
        }
      } else if (atk.delivery === 'mine') {
        const mineCount = atk.modifiers.includes('mod_split') ? 2 : 1;
        const effR = atk.radius * this.currentOperator.droneAndMineRadiusMult * areaMult;
        for (let m = 0; m < mineCount; m++) {
          const ox = m === 0 ? 0 : (this.nextRng() - 0.5) * 34;
          const oy = m === 0 ? 0 : (this.nextRng() - 0.5) * 34;
          this.spawnProjectile(
            1,
            Math.max(40, Math.min(WORLD_WIDTH - 40, this.cursorX + ox)),
            Math.max(40, Math.min(WORLD_HEIGHT - 40, this.cursorY + oy)),
            0,
            0,
            effR,
            atk.damage,
            atk.payload,
            0,
            0,
            detonateOnKill,
            atk.instanceId,
            10,
            atk.colorHex,
            ignoreArmor,
            0,
            atk
          );
        }
      } else if (atk.delivery === 'aura') {
        const effR = atk.radius * areaMult;
        this.interceptEnemyBoltsInCircle(this.cursorX, this.cursorY, effR);
        if (hasOrbit) this.interceptEnemyBoltsInCircle(CORE_X, CORE_Y, effR);
        for (let i = 0; i < MAX_NODES; i++) {
          const node = this.nodes[i];
          if (!node.active || node.dissolving) continue;
          const hitCursor = Math.hypot(node.x - this.cursorX, node.y - this.cursorY) <= effR + node.radius;
          const hitCore = hasOrbit && Math.hypot(node.x - CORE_X, node.y - CORE_Y) <= effR + node.radius;
          if (hitCursor || hitCore) {
            this.applyDamageToNode(i, atk.damage, {
              payload: atk.payload,
              ignoreArmor,
              detonateOnKill,
              ownerAttack: atk,
            });
          }
        }
      }
    }

    // Citadel Escort Wing Tactical Skill: dedicated extra autonomous orbital escorts
    const extraWings = this.tacticalBonuses.extraEscortDrones;
    if (extraWings > 0) {
      const scanR = 54 * areaMult;
      for (let w = 0; w < extraWings && totalDroneSlotOffset + w < MAX_DRONES; w++) {
        const slot = this.drones[totalDroneSlotOffset + w];
        this.updateEscortDroneSlot(slot, w, extraWings, 175, 1.15, scanR, simDt);
        slot.tickAccum += simDt * rateMult;
        if (slot.tickAccum >= 0.65) {
          slot.tickAccum = 0;
          this.interceptEnemyBoltsInCircle(slot.x, slot.y, scanR);
          for (let i = 0; i < MAX_NODES; i++) {
            const node = this.nodes[i];
            if (!node.active || node.dissolving) continue;
            if (Math.hypot(node.x - slot.x, node.y - slot.y) <= scanR + node.radius) {
              this.applyDamageToNode(i, 12, {
                payload: 'kinetic',
                isAutonomousHit: true,
              });
              break;
            }
          }
        }
      }
      totalDroneSlotOffset += extraWings;
    }

    this.turretSoA.count = Math.min(MAX_TURRETS, turretWrite);
    this.droneSoA.count = Math.min(MAX_DRONES, totalDroneSlotOffset);
  }

  private stepProjectiles(simDt: number): void {
    for (let i = 0; i < MAX_PROJECTILES; i++) {
      const p = this.projectiles[i];
      if (!p.active) continue;
      p.age += simDt;
      if (p.age >= p.duration) {
        if (p.ptype === 4) {
          this.detonateMortarShell(p);
        }
        p.active = false;
        continue;
      }

      const owner = p.ownerAttackRef ?? undefined;

      if (p.ptype === 0 || p.ptype === 4) {
        if (p.homingStrength > 0) {
          const tIdx = findBestAutonomousTarget(this.nodes, p.x, p.y, 320, MAX_NODES);
          if (tIdx >= 0) {
            const spd = Math.hypot(p.vx, p.vy) || 350;
            const desiredAng = Math.atan2(this.nodes[tIdx].y - p.y, this.nodes[tIdx].x - p.x);
            const currAng = Math.atan2(p.vy, p.vx);
            const blended = lerpAngle(currAng, desiredAng, Math.min(1, simDt * 5.2 * p.homingStrength));
            p.vx = Math.cos(blended) * spd;
            p.vy = Math.sin(blended) * spd;
          }
        }
        p.x += p.vx * simDt;
        p.y += p.vy * simDt;
        p.rotation = Math.atan2(p.vy, p.vx);

        if (p.x < 16 || p.x > WORLD_WIDTH - 16) {
          if (p.ricochetLeft > 0) {
            p.ricochetLeft--;
            p.vx = -p.vx;
            p.x = Math.max(16, Math.min(WORLD_WIDTH - 16, p.x));
          } else {
            p.active = false;
            continue;
          }
        }
        if (p.y < 16 || p.y > WORLD_HEIGHT - 16) {
          if (p.ricochetLeft > 0) {
            p.ricochetLeft--;
            p.vy = -p.vy;
            p.y = Math.max(16, Math.min(WORLD_HEIGHT - 16, p.y));
          } else {
            p.active = false;
            continue;
          }
        }

        const hitRadius = p.ptype === 4 ? 14 : p.radius;
        if (this.interceptEnemyBoltsInCircle(p.x, p.y, hitRadius + 6) > 0) {
          if (p.ptype === 4) {
            this.detonateMortarShell(p);
            p.active = false;
            continue;
          }
          if (p.pierceLeft > 0) p.pierceLeft--;
          else {
            p.active = false;
            continue;
          }
        }

        for (let nIdx = 0; nIdx < MAX_NODES; nIdx++) {
          const node = this.nodes[nIdx];
          if (!node.active || node.dissolving) continue;
          const dx = node.x - p.x;
          const dy = node.y - p.y;
          const touchR = hitRadius + node.radius;
          if (dx * dx + dy * dy <= touchR * touchR) {
            if (p.ptype === 4) {
              this.detonateMortarShell(p);
              p.active = false;
              break;
            }
            this.applyDamageToNode(nIdx, p.damage, {
              payload: p.payload,
              ignoreArmor: p.ignoreArmor,
              detonateOnKill: p.detonateOnKill,
              ownerAttack: owner,
              allowChainMod: true,
            });
            if (p.pierceLeft > 0) {
              p.pierceLeft--;
            } else {
              p.active = false;
            }
            break;
          }
        }
      } else if (p.ptype === 1) {
        // Armed Proximity Mine (arms after 0.25s)
        if (p.age < 0.25) continue;
        let triggered = false;
        const trigR = p.radius * 0.55;
        for (let nIdx = 0; nIdx < MAX_NODES; nIdx++) {
          const node = this.nodes[nIdx];
          if (!node.active || node.dissolving) continue;
          const dx = node.x - p.x;
          const dy = node.y - p.y;
          const rSum = trigR + node.radius;
          if (dx * dx + dy * dy <= rSum * rSum) {
            triggered = true;
            break;
          }
        }
        if (triggered) {
          this.pushAudioEvent({ type: 'null_mine_detonate' });
          this.spawnShockwave(p.x, p.y, 10, p.radius, 3.5, 0.25, p.r, p.g, p.b);
          this.interceptEnemyBoltsInCircle(p.x, p.y, p.radius);
          for (let nIdx = 0; nIdx < MAX_NODES; nIdx++) {
            const node = this.nodes[nIdx];
            if (!node.active || node.dissolving) continue;
            const dx = node.x - p.x;
            const dy = node.y - p.y;
            const rSum = p.radius + node.radius;
            if (dx * dx + dy * dy <= rSum * rSum) {
              this.applyDamageToNode(nIdx, p.damage, {
                payload: p.payload,
                ignoreArmor: p.ignoreArmor,
                detonateOnKill: p.detonateOnKill,
                ownerAttack: owner,
              });
            }
          }
          p.active = false;
        }
      } else if (p.ptype === 3) {
        // Interceptable Enemy Void Plasma Bolt
        p.x += p.vx * simDt;
        p.y += p.vy * simDt;
        p.rotation = Math.atan2(p.vy, p.vx);

        if (p.x < 12 || p.x > WORLD_WIDTH - 12 || p.y < 12 || p.y > WORLD_HEIGHT - 12) {
          p.active = false;
          continue;
        }
        const dx = p.x - CORE_X;
        const dy = p.y - CORE_Y;
        const cSum = CORE_RADIUS + p.radius * 0.7;
        if (dx * dx + dy * dy <= cSum * cSum) {
          p.active = false;
          this.applyCoreDamage(p.damage, 'Void Plasma Bolt struck AEGIS-9 Core', false);
          if (this.phase !== RunPhase.ActiveRun) return;
        }
      }
    }
  }

  private detonateMortarShell(p: ProjectileSlot): void {
    const owner = p.ownerAttackRef ?? undefined;
    this.spawnShockwave(p.x, p.y, 12, p.radius, 4, 0.28, p.r, p.g, p.b);
    this.interceptEnemyBoltsInCircle(p.x, p.y, p.radius);
    for (let i = 0; i < MAX_NODES; i++) {
      const node = this.nodes[i];
      if (!node.active || node.dissolving) continue;
      const dx = node.x - p.x;
      const dy = node.y - p.y;
      const rSum = p.radius + node.radius;
      if (dx * dx + dy * dy <= rSum * rSum) {
        this.applyDamageToNode(i, p.damage, {
          payload: p.payload,
          ignoreArmor: p.ignoreArmor,
          isShatterHit: true,
          isAutonomousHit: true,
          detonateOnKill: p.detonateOnKill,
          ownerAttack: owner,
        });
      }
    }
  }

  // ---------------- XP, Choices & Fusion ----------------

  private absorbShardsAndXp(rawValue: number, rawXp: number, sourceLabel: string): void {
    if (rawValue > 0) {
      const val =
        this.tacticalBonuses.shardYieldMult > 1
          ? Math.max(rawValue, Math.round(rawValue * this.tacticalBonuses.shardYieldMult))
          : rawValue;
      this.atRiskShardsThisRun += val;
    }
    if (rawXp > 0 && this.phase === RunPhase.ActiveRun) {
      this.awardXp(rawXp, sourceLabel);
    }
  }

  private tryOpenPendingLevelUp(sourceLabel: string): void {
    if (
      this.phase === RunPhase.ActiveRun &&
      this.runXp >= this.xpToNext &&
      this.pendingChoice === null
    ) {
      this.runXp -= this.xpToNext;
      this.runLevel += 1;
      this.xpToNext = xpForLevel(this.runLevel);
      this.unspentSkillPoints += 1;

      const cacheRank = this.tacticalBonuses.rerollCacheRank;
      if (cacheRank >= 2 || (cacheRank === 1 && this.runLevel % 2 === 0)) {
        this.rerollsRemaining += 1;
      }

      this.pendingChoice = {
        levelReached: this.runLevel,
        offers: this.generateChoiceOffers(),
        rerollsRemaining: this.rerollsRemaining,
        sourceLabel,
      };
      this.pushAudioEvent({ type: 'level_up' });
    }
  }

  private awardXp(rawXp: number, sourceLabel: string): void {
    const salvageLvl = this.getPassiveLevel('pas_salvage_magnet');
    const modeXpMult = this.runConfig.mode === 'free_roam' ? this.runConfig.xpGainMult : 1;
    const xpMult = (1 + 0.25 * salvageLvl) * modeXpMult * this.tacticalBonuses.xpGainMult;
    this.runXp += Math.max(1, Math.round(rawXp * xpMult));
    this.tryOpenPendingLevelUp(sourceLabel);
  }

  private generateChoiceOffers(excludeTitles?: ReadonlySet<string>): RunChoiceOffer[] {
    const candidates: RunChoiceOffer[] = [];
    const ownedDefIds = new Set(this.activeAttacks.map((a) => a.definitionId));
    const maxSlots = this.getEffectiveMaxActiveSlots();
    const maxPassives = this.getEffectiveMaxPassiveSlots();
    const maxTurrets = this.getEffectiveMaxTurrets();
    const maxEffects = this.getEffectiveMaxEffectsPerWeapon();
    const hasFreeSlot = this.activeAttacks.length < maxSlots;

    // 1. Dynamic Procedural Blueprint Rolls (unique Chassis x Delivery x Payload x Mutation)
    const allowedMods = MODIFIER_DEFINITIONS.filter((m) =>
      this.research.unlockedModifierIds.has(m.id)
    ).map((m) => m.id);
    for (let r = 0; r < 2; r++) {
      const roll = generateProceduralWeaponRoll(
        () => this.nextRng(),
        this.proceduralRollSeq++,
        STATUS_PAYLOAD_TYPES,
        allowedMods
      );
      candidates.push({
        offerId: `off_${this.offerSeq++}`,
        kind: 'new_attack',
        title: `Synthesize ${roll.name}`,
        subtitle: `PROCEDURAL · ${roll.delivery.toUpperCase()}`,
        pros: roll.description,
        tradeOff: hasFreeSlot
          ? roll.weakness
          : `Loadout full (${this.activeAttacks.length}/${maxSlots}): replace or fuse a slot.`,
        accentHex: roll.colorHex,
        proceduralRoll: roll,
        requiresReplacement: !hasFreeSlot,
      });
    }

    // 2. Classic curated attacks not yet owned
    for (const def of ATTACK_DEFINITIONS) {
      if (!this.research.unlockedAttackIds.has(def.id)) continue;
      if (ownedDefIds.has(def.id)) continue;
      candidates.push({
        offerId: `off_${this.offerSeq++}`,
        kind: 'new_attack',
        title: `Acquire ${def.name}`,
        subtitle: `${def.delivery.toUpperCase()} · ${def.payload.toUpperCase()}`,
        pros: def.strength,
        tradeOff: hasFreeSlot
          ? def.weakness
          : `Loadout full (${this.activeAttacks.length}/${maxSlots}): requires replacing or fusing a slot.`,
        accentHex: def.colorHex,
        attackDefId: def.id,
        requiresReplacement: !hasFreeSlot,
      });
    }

    // 3. Upgrade Companion Auto-Turrets & Pylons
    if (this.companion) {
      const comp = this.companion;
      const nextCount =
        comp.level % 2 === 1
          ? Math.min(Math.max(maxTurrets, OPERATOR_COMPANIONS[comp.id].maxCount), comp.count + 1)
          : comp.count;
      candidates.push({
        offerId: `off_${this.offerSeq++}`,
        kind: 'upgrade_companion',
        title: `Upgrade ${comp.name} (Lv ${comp.level + 1})`,
        subtitle: `AUTO-CITADEL · ${nextCount} ACTIVE UNITS`,
        pros: `${comp.description} (+24% DMG, -8% CD${nextCount > comp.count ? ', +1 Autonomous Unit' : ''}).`,
        tradeOff: 'Improves idle/autonomous output without upgrading cursor burst directly.',
        accentHex: comp.colorHex,
      });
    }

    // 4. Upgrade existing attacks
    for (const inst of this.activeAttacks) {
      candidates.push({
        offerId: `off_${this.offerSeq++}`,
        kind: 'upgrade_attack',
        title: `Upgrade ${inst.name} (Lv ${inst.level + 1})`,
        subtitle: `${inst.delivery.toUpperCase()} · +24% DMG · -7% CD`,
        pros: `Raises base damage (${inst.damage} → ${Math.round(inst.damage * 1.24 + 2)}) and boosts Lv2+ Fusion inheritance.`,
        tradeOff: 'Improves existing slot instead of adding new coverage.',
        accentHex: inst.colorHex,
        targetInstanceId: inst.instanceId,
      });
    }

    // 5. Stackable Payload Infusions (stacks alongside existing effects up to maxEffects)
    for (const inst of this.activeAttacks) {
      if (inst.payloads.length + inst.modifiers.length >= maxEffects) continue;
      for (const st of STATUS_PAYLOAD_TYPES) {
        if (inst.payloads.includes(st)) continue;
        const rule = PAYLOAD_RULES[st];
        candidates.push({
          offerId: `off_${this.offerSeq++}`,
          kind: 'apply_payload',
          title: `Stack ${rule.name} → ${inst.name}`,
          subtitle: `PAYLOAD STACK (${inst.payloads.length + inst.modifiers.length + 1}/${
            maxEffects >= 99 ? '∞' : maxEffects
          })`,
          pros: rule.summary,
          tradeOff:
            inst.payloads.length > 0
              ? `Stacks cleanly alongside ${inst.payloads.join(' + ')} on hit.`
              : `Uses your draft pick for elemental status synthesis.`,
          accentHex: rule.colorHex,
          targetInstanceId: inst.instanceId,
          payload: st,
        });
      }
    }

    // 6. Stackable Behavior Mutations onto compatible owned attacks
    for (const inst of this.activeAttacks) {
      if (inst.payloads.length + inst.modifiers.length >= maxEffects) continue;
      for (const mod of MODIFIER_DEFINITIONS) {
        if (!this.research.unlockedModifierIds.has(mod.id)) continue;
        if (!mod.compatibleDeliveries.includes(inst.delivery)) continue;
        if (inst.modifiers.includes(mod.id)) continue;
        candidates.push({
          offerId: `off_${this.offerSeq++}`,
          kind: 'apply_modifier',
          title: `${mod.name} → ${inst.name}`,
          subtitle: `EFFECT STACK (${inst.payloads.length + inst.modifiers.length + 1}/${
            maxEffects >= 99 ? '∞' : maxEffects
          })`,
          pros: mod.description,
          tradeOff: mod.tradeOff,
          accentHex: '#38BDF8',
          targetInstanceId: inst.instanceId,
          modifierId: mod.id,
        });
      }
    }

    // 7. Passives respecting effective maxPassiveSlots
    const canAddPassive = this.passives.length < maxPassives;
    for (const pDef of PASSIVE_DEFINITIONS) {
      const existing = this.passives.find((p) => p.id === pDef.id);
      if (existing) {
        if (existing.level < existing.maxLevel) {
          candidates.push({
            offerId: `off_${this.offerSeq++}`,
            kind: 'passive',
            title: `${pDef.name} (Lv ${existing.level + 1})`,
            subtitle: `PASSIVE SUPPORT`,
            pros: pDef.description,
            tradeOff: pDef.tradeOff,
            accentHex: '#10B981',
            passiveId: pDef.id,
          });
        }
      } else if (canAddPassive) {
        candidates.push({
          offerId: `off_${this.offerSeq++}`,
          kind: 'passive',
          title: `Equip ${pDef.name}`,
          subtitle: `PASSIVE SLOT (${this.passives.length + 1}/${maxPassives})`,
          pros: pDef.description,
          tradeOff: pDef.tradeOff,
          accentHex: '#10B981',
          passiveId: pDef.id,
        });
      }
    }

    // Deterministic Fisher-Yates shuffle
    for (let i = candidates.length - 1; i > 0; i--) {
      const j = Math.floor(this.nextRng() * (i + 1));
      const tmp = candidates[i];
      candidates[i] = candidates[j];
      candidates[j] = tmp;
    }

    const picked: RunChoiceOffer[] = [];
    const usedTitles = new Set<string>(excludeTitles);
    const usedKinds = new Set<string>();

    for (const c of candidates) {
      if (picked.length >= 3) break;
      if (usedTitles.has(c.title)) continue;
      if (!usedKinds.has(c.kind) || candidates.length <= 6) {
        picked.push(c);
        usedTitles.add(c.title);
        usedKinds.add(c.kind);
      }
    }
    for (const c of candidates) {
      if (picked.length >= 3) break;
      if (usedTitles.has(c.title)) continue;
      picked.push(c);
      usedTitles.add(c.title);
    }

    while (picked.length < 3) {
      picked.push({
        offerId: `off_${this.offerSeq++}`,
        kind: 'utility_heal',
        title: 'Emergency Core Patch',
        subtitle: 'UTILITY REPAIR',
        pros: 'Restores +18 Breach Core Integrity and grants +1 Reroll.',
        tradeOff: 'Grants no combat scaling.',
        accentHex: '#34D399',
      });
    }

    return picked;
  }

  selectChoiceOffer(
    offerId: string,
    replaceSlotIndex?: number
  ): { ok: boolean; needsReplacement?: boolean; error?: string } {
    if (!this.pendingChoice) return { ok: false, error: 'No pending level-up choice.' };
    const offer = this.pendingChoice.offers.find((o) => o.offerId === offerId);
    if (!offer) return { ok: false, error: 'Invalid offerId.' };
    const maxSlots = this.getEffectiveMaxActiveSlots();
    const maxEffects = this.getEffectiveMaxEffectsPerWeapon();

    if (offer.kind === 'new_attack' && (offer.attackDefId || offer.proceduralRoll)) {
      const createInst = (): AttackInstance | null => {
        if (offer.proceduralRoll) {
          const inst = createProceduralAttackInstance(
            offer.proceduralRoll,
            `atk_${this.nextInstanceSeq++}`
          );
          this.recordCodexDiscovery('attacks', inst.definitionId, inst.name);
          return inst;
        }
        const def = offer.attackDefId ? ATTACK_DEFINITION_MAP.get(offer.attackDefId) : undefined;
        if (!def) return null;
        const inst = createAttackInstance(def.id, `atk_${this.nextInstanceSeq++}`);
        this.recordCodexDiscovery('attacks', def.id, def.name);
        return inst;
      };

      if (this.activeAttacks.length >= maxSlots) {
        if (
          typeof replaceSlotIndex !== 'number' ||
          replaceSlotIndex < 0 ||
          replaceSlotIndex >= this.activeAttacks.length
        ) {
          this.pendingReplacementOffer = offer;
          return { ok: false, needsReplacement: true };
        }
        const built = createInst();
        if (!built) return { ok: false, error: 'Unknown attack definition.' };
        this.activeAttacks[replaceSlotIndex] = built;
      } else {
        const built = createInst();
        if (!built) return { ok: false, error: 'Unknown attack definition.' };
        this.activeAttacks.push(built);
      }
    } else if (offer.kind === 'upgrade_companion' && this.companion) {
      upgradeCompanionInstance(this.companion, this.getEffectiveMaxTurrets());
    } else if (offer.kind === 'upgrade_attack' && offer.targetInstanceId) {
      const target = this.activeAttacks.find((a) => a.instanceId === offer.targetInstanceId);
      if (!target) return { ok: false, error: 'Target attack slot missing.' };
      upgradeAttackInstance(target);
    } else if (offer.kind === 'apply_payload' && offer.targetInstanceId && offer.payload) {
      const target = this.activeAttacks.find((a) => a.instanceId === offer.targetInstanceId);
      if (!target) return { ok: false, error: 'Target attack slot missing.' };
      applyPayloadToAttack(target, offer.payload, maxEffects);
    } else if (offer.kind === 'apply_modifier' && offer.targetInstanceId && offer.modifierId) {
      const target = this.activeAttacks.find((a) => a.instanceId === offer.targetInstanceId);
      if (!target) return { ok: false, error: 'Target attack slot missing.' };
      applyModifierToAttack(target, offer.modifierId, maxEffects);
    } else if (offer.kind === 'passive' && offer.passiveId) {
      const pDef = PASSIVE_DEFINITION_MAP.get(offer.passiveId);
      if (!pDef) return { ok: false, error: 'Unknown passive.' };
      const existing = this.passives.find((p) => p.id === pDef.id);
      if (existing) {
        existing.level = Math.min(existing.maxLevel, existing.level + 1);
      } else if (this.passives.length < this.getEffectiveMaxPassiveSlots()) {
        this.passives.push({
          id: pDef.id,
          name: pDef.name,
          level: 1,
          maxLevel: pDef.maxLevel,
          description: pDef.description,
          tradeOff: pDef.tradeOff,
        });
      }
    } else if (offer.kind === 'utility_heal') {
      this.coreIntegrity = Math.min(this.maxCoreIntegrity, this.coreIntegrity + 18);
      this.rerollsRemaining += 1;
    }

    this.pendingReplacementOffer = null;
    this.pendingChoice = null;
    this.tryOpenPendingLevelUp('Shard Surge');
    return { ok: true };
  }

  cancelReplacementPrompt(): void {
    this.pendingReplacementOffer = null;
  }

  rerollChoiceOffers(): boolean {
    if (!this.pendingChoice || this.rerollsRemaining <= 0) return false;
    this.rerollsRemaining -= 1;
    const prevTitles = new Set(this.pendingChoice.offers.map((o) => o.title));
    this.pendingChoice = {
      ...this.pendingChoice,
      offers: this.generateChoiceOffers(prevTitles),
      rerollsRemaining: this.rerollsRemaining,
    };
    this.pendingReplacementOffer = null;
    return true;
  }

  salvageChoiceOffers(): boolean {
    if (!this.pendingChoice) return false;
    this.coreIntegrity = Math.min(this.maxCoreIntegrity, this.coreIntegrity + 10);
    this.bankedShardsThisRun += 8;
    this.pendingReplacementOffer = null;
    this.pendingChoice = null;
    this.tryOpenPendingLevelUp('Shard Surge');
    return true;
  }

  performFusion(
    instanceIdA: string,
    instanceIdB: string
  ): { ok: boolean; fused?: AttackInstance; reason?: string } {
    if (this.phase !== RunPhase.ActiveRun) {
      return { ok: false, reason: 'Fusion is only available during an active run.' };
    }
    const idxA = this.activeAttacks.findIndex((a) => a.instanceId === instanceIdA);
    const idxB = this.activeAttacks.findIndex((a) => a.instanceId === instanceIdB);
    if (idxA === -1 || idxB === -1) {
      return { ok: false, reason: 'Invalid source attack instance.' };
    }

    const atkA = this.activeAttacks[idxA];
    const atkB = this.activeAttacks[idxB];
    const allowReFusion =
      this.runConfig.mode === 'free_roam' && this.runConfig.allowFusedReFusion;
    const res = fuseAttackInstances(
      atkA,
      atkB,
      `atk_${this.nextInstanceSeq++}`,
      this.getEffectiveMinFusionLevel(),
      this.research.unlockedRecipeIds,
      this.getEffectiveMaxEffectsPerWeapon(),
      this.currentOperator.fusedDamageMult,
      allowReFusion
    );
    if (!res.ok) {
      return { ok: false, reason: res.reason };
    }

    // Remove higher index first, replace lower index with fused instance
    const low = Math.min(idxA, idxB);
    const high = Math.max(idxA, idxB);
    this.activeAttacks.splice(high, 1);
    this.activeAttacks[low] = res.result;

    if (res.recipeUsed) {
      this.recordCodexDiscovery('fusions', res.recipeUsed.id, res.recipeUsed.name);
    } else {
      this.recordCodexDiscovery('fusions', res.result.definitionId, res.result.name);
    }

    if (this.research.fusionHealAmount > 0) {
      this.coreIntegrity = Math.min(
        this.maxCoreIntegrity,
        this.coreIntegrity + this.research.fusionHealAmount
      );
      this.spawnFloatingText(CORE_X, CORE_Y - 38, `+${this.research.fusionHealAmount} FUSION REPAIR`, '#34D399');
    }

    this.spawnFloatingText(CORE_X, CORE_Y - 56, `FUSED: ${res.result.name}`, '#FDE68A');
    this.pushAudioEvent({ type: 'fusion' });

    // If a pending replacement offer existed, refresh its replacement flag
    if (
      this.pendingReplacementOffer &&
      this.activeAttacks.length < this.getEffectiveMaxActiveSlots()
    ) {
      const offerId = this.pendingReplacementOffer.offerId;
      this.pendingReplacementOffer = null;
      this.selectChoiceOffer(offerId);
    }

    return { ok: true, fused: res.result };
  }

  // ---------------- Run Resolution (Victory / Defeat / Extraction) ----------------

  extractRunNow(): boolean {
    if (this.phase !== RunPhase.ActiveRun) return false;
    if (this.extractionWindowSec <= 0) return false;
    this.finishRun('EXTRACTION');
    return true;
  }

  finishRun(outcome: RunOutcome): void {
    if (this.phase !== RunPhase.ActiveRun) return;

    const vacuumed = this.shardPool.vacuumAllImmediate();
    if (vacuumed > 0) {
      this.atRiskShardsThisRun += vacuumed;
    }

    let banked = this.bankedShardsThisRun;
    let lost = 0;

    if (outcome === 'VICTORY') {
      const bossBounty = this.overdriveEnabled ? 90 : 60;
      banked += this.atRiskShardsThisRun + bossBounty;
      if (this.runConfig.mode === 'standard') {
        this.victories += 1;
      }
      this.pushAudioEvent({ type: 'victory' });
    } else if (outcome === 'EXTRACTION') {
      const bonus = this.research.extractionBonusUnlocked
        ? Math.round(this.atRiskShardsThisRun * 0.25)
        : 0;
      banked += this.atRiskShardsThisRun + bonus;
      this.pushAudioEvent({ type: 'victory' });
    } else {
      // Defeat: salvage 50% of unbanked at-risk shards, retain 100% milestone-banked shards
      const salvaged = Math.floor(this.atRiskShardsThisRun * 0.5);
      lost = this.atRiskShardsThisRun - salvaged;
      banked += salvaged;
      this.pushAudioEvent({ type: 'defeat' });
    }

    this.walletShards += banked;
    if (this.runConfig.mode === 'standard') {
      this.bestNodesCleared = Math.max(this.bestNodesCleared, this.nodesClearedThisRun);
      this.bestShardsInRun = Math.max(this.bestShardsInRun, banked);
    }

    const reachedStage =
      this.runConfig.mode === 'free_roam'
        ? this.endlessStageNumber
        : ENCOUNTER_STAGES[this.stageIndex].stage;

    this.lastRunSummary = {
      runNumber: this.runNumber,
      outcome,
      stageReached: reachedStage,
      operatorId: this.currentOperator.id,
      operatorName: this.currentOperator.name,
      overdriveEnabled: this.overdriveEnabled,
      levelReached: this.runLevel,
      nodesCleared: this.nodesClearedThisRun,
      elitesDefeated: this.elitesDefeatedThisRun,
      bossDefeated: this.bossDefeatedThisRun,
      shardsBanked: banked,
      shardsLost: lost,
      totalShardsGained: banked + lost,
      peakCombo: this.peakComboThisRun,
      walletShards: this.walletShards,
      failureReason: outcome === 'DEFEAT' ? this.lastCoreDamageSource : null,
      finalAttacks: this.activeAttacks.map((a) => ({
        name: a.name,
        level: a.level,
        payload: a.payload,
        isFused: a.isFused,
        damageDealt: Math.round(a.totalDamageDealt),
      })),
      newlyDiscovered: [...this.newlyDiscoveredThisRun],
      debriefComms: pickRunDebriefComms({
        operatorId: this.currentOperator.id,
        outcome,
        stageReached: Math.min(6, reachedStage),
        locale: this.locale,
      }),
    };

    this.pendingChoice = null;
    this.pendingReplacementOffer = null;
    this.pendingStoryBeat = null;
    this.overclockHoldActive = false;
    this.overclockHoldSec = 0;
    this.phase = RunPhase.RunSummary;
  }

  // ---------------- Simulation Tick ----------------

  step(rawDt: number): void {
    const dt = Math.min(Math.max(rawDt, 0.001), 0.05);
    stepCamera(
      this.camera,
      this.pointerNormX,
      this.pointerNormY,
      dt,
      this.hasUserPointerMoved
    );
    if (this.coreFlashTimer > 0) this.coreFlashTimer = Math.max(0, this.coreFlashTimer - dt);

    for (let i = 0; i < MAX_NODES; i++) {
      const node = this.nodes[i];
      if (!node.active) continue;
      if (node.flashTimer > 0) node.flashTimer = Math.max(0, node.flashTimer - dt);
      if (node.scalePunch > 1) node.scalePunch = Math.max(1, node.scalePunch - 2.6 * dt);
      if (node.dissolving) {
        node.dissolveAge += dt;
        if (node.dissolveAge >= KO_DISSOLVE_SEC) {
          node.active = false;
          node.dissolving = false;
        }
      }
    }

    const freezePaused =
      this.pendingChoice !== null ||
      this.pendingReplacementOffer !== null ||
      this.pendingStoryBeat !== null;
    const simDt = this.effects.step(dt, freezePaused);
    if (simDt <= 0) return;

    if (this.phase === RunPhase.Title) {
      this.stepAmbientTitleKinematics(simDt);
      return;
    }

    if (this.phase !== RunPhase.ActiveRun) return;

    stepBeams(this.beams, simDt);
    this.overclockCooldownRemaining = Math.max(0, this.overclockCooldownRemaining - simDt);
    const holdThreshold = 0.28 / this.tacticalBonuses.overclockHoldSpeedMult;
    if (this.overclockHoldActive) {
      if (this.overclockCooldownRemaining <= 0) {
        this.overclockHoldSec += simDt;
        if (this.overclockHoldSec >= holdThreshold) {
          this.triggerOverclockPulse();
          this.overclockHoldSec = 0;
        }
      } else {
        this.overclockHoldSec = 0;
      }
    } else if (this.overclockHoldSec > 0) {
      this.overclockHoldSec = Math.max(0, this.overclockHoldSec - simDt * 3.5);
    }
    if (this.coreShieldTimer > 0) this.coreShieldTimer = Math.max(0, this.coreShieldTimer - simDt);
    if (this.tacticalBonuses.autoShieldIntervalSec > 0) {
      this.autoShieldTimerSec += simDt;
      if (this.autoShieldTimerSec >= this.tacticalBonuses.autoShieldIntervalSec) {
        this.autoShieldTimerSec = 0;
        this.coreShieldTimer = Math.max(this.coreShieldTimer, 2.2);
        this.spawnShockwave(CORE_X, CORE_Y, 44, 150, 3, 0.3, 56 / 255, 189 / 255, 248 / 255);
      }
    }
    if (this.reactivePlatingCd > 0) this.reactivePlatingCd = Math.max(0, this.reactivePlatingCd - simDt);
    if (this.extractionWindowSec > 0) {
      this.extractionWindowSec = Math.max(0, this.extractionWindowSec - simDt);
    }

    // Aegis Capacitor Core regen
    const aegisLvl = this.getPassiveLevel('pas_aegis_capacitor');
    if (aegisLvl > 0 && this.coreIntegrity < this.maxCoreIntegrity) {
      this.coreIntegrity = Math.min(
        this.maxCoreIntegrity,
        this.coreIntegrity + 0.6 * aegisLvl * simDt
      );
    }

    if (this.combo > 0) {
      this.comboDecayTimer -= simDt;
      if (this.comboDecayTimer <= 0) {
        this.combo = 0;
        this.shardPool.resetComboSemitone();
      }
    }

    // Encounter Director progression (supports both Standard 1..6 and Endless Free Roam 7+)
    const currentStage = ENCOUNTER_STAGES[this.stageIndex];
    this.stageTimerSec = Math.max(0, this.stageTimerSec - simDt);

    if (this.runConfig.mode === 'free_roam') {
      this.endlessCheckpointSec -= simDt;
      if (this.endlessCheckpointSec <= 0) {
        this.endlessCheckpointSec = 60;
        this.endlessStageNumber += 1;
        this.stageIndex = Math.min(ENCOUNTER_STAGES.length - 1, this.stageIndex + 1);
        this.stageTimerSec = 60;
        this.extractionWindowSec = 16;
        if (this.atRiskShardsThisRun > 0) {
          this.bankedShardsThisRun += this.atRiskShardsThisRun;
          this.atRiskShardsThisRun = 0;
        }
        this.spawnFloatingText(
          CORE_X,
          CORE_Y - 48,
          `ENDLESS SECTOR ${this.endlessStageNumber} · SHARDS BANKED`,
          '#34D399'
        );
        if (this.endlessStageNumber % 3 === 0) {
          this.spawnBossNullifier();
        } else if (this.endlessStageNumber % 2 === 0) {
          this.spawnEliteWithEscort('elite_vortex');
        }
      }
    } else if (!currentStage.isBossStage && this.stageTimerSec <= 0) {
      if (this.stageIndex < ENCOUNTER_STAGES.length - 1) {
        this.stageIndex += 1;
        const nextStage = ENCOUNTER_STAGES[this.stageIndex];
        this.stageTimerSec = nextStage.durationSec;

        // Checkpoint shard banking on stage completion
        if (nextStage.bankingCheckpoint && this.atRiskShardsThisRun > 0) {
          this.bankedShardsThisRun += this.atRiskShardsThisRun;
          this.atRiskShardsThisRun = 0;
          this.spawnFloatingText(CORE_X, CORE_Y - 48, 'CHECKPOINT SHARDS BANKED', '#34D399');
        }

        if (nextStage.eliteArchetype) {
          this.spawnEliteWithEscort(nextStage.eliteArchetype);
          this.pushAudioEvent({ type: 'elite_spawn' });
        }
        if (nextStage.isBossStage) {
          this.spawnBossNullifier();
        }
        if (this.storyBeatsEnabled) {
          this.pendingStoryBeat = buildSectorStoryBeat(
            nextStage.stage,
            this.currentOperator.id,
            this.locale
          );
          this.pushAudioEvent({ type: 'comms_blip' });
        }
      }
    }

    // Staggered squadron wave arrivals & spaced squadron director
    const spawnDensityMult =
      this.runConfig.mode === 'free_roam' ? this.runConfig.enemySpawnMult : 1;
    const capLimit = Math.min(
      MAX_NODES - 4,
      Math.round(currentStage.maxConcurrent * spawnDensityMult)
    );
    stepPendingSquadSpawns(
      this.pendingSpawns,
      simDt,
      () => this.countLivingNodes() < capLimit + 4,
      (item) => {
        this.spawnSquadronMember(item);
      }
    );

    const spawnInterval = Math.max(
      1.1,
      (this.overdriveEnabled ? currentStage.spawnIntervalSec * 0.85 : currentStage.spawnIntervalSec) /
        spawnDensityMult
    );
    this.spawnTimer += simDt;
    while (this.spawnTimer >= spawnInterval) {
      this.spawnTimer -= spawnInterval;
      if (this.countLivingNodes() < capLimit) {
        this.spawnSquadronWave(currentStage.stage);
      }
    }

    // Telemetry Paint sweep on cursor presence (extended by Sticky Telemetry tactical skill)
    const newlyPainted = applyTelemetryPaintSweep(
      this.nodes,
      this.cursorX,
      this.cursorY,
      this.getEffectiveScannerRadius(),
      MAX_NODES,
      PAINT_DURATION_SEC + this.tacticalBonuses.paintDurationBonusSec
    );
    if (newlyPainted > 0) {
      this.pushAudioEvent({ type: 'paint_lock' });
    }

    // Step coordinated Galaga / Astro-Avenger Armada groups & Fleet Attack Director
    stepArmadaGroups(
      this.armadaGroups,
      this.nodes,
      this.pendingSpawns,
      simDt,
      this.getStageNumber()
    );

    // Step enemy AI, status DoTs, Core collisions, Corruptor tethers, and Boss phases
    this.stepActiveEnemies(simDt);
    if (this.phase !== RunPhase.ActiveRun) return;

    // Step companions, turrets, modular attacks & projectiles
    this.stepCompanionsAndTurrets(simDt);
    this.stepProjectiles(simDt);
    if (this.phase !== RunPhase.ActiveRun) return;

    // Shard Pool physics & vacuum (+28% magnet focus while holding Overclock; absorbing Shards grants XP!)
    const vacuumMult = this.overclockHoldActive ? 1.28 : 1.0;
    this.shardPool.step(
      simDt,
      this.cursorX,
      this.cursorY,
      this.getEffectiveVacuumRadius() * vacuumMult,
      this.shardStepResult
    );
    if (
      this.shardStepResult.collectedValue > 0 ||
      (this.shardStepResult.collectedXp ?? 0) > 0
    ) {
      this.absorbShardsAndXp(
        this.shardStepResult.collectedValue,
        this.shardStepResult.collectedXp ?? 0,
        'Shard Telemetry'
      );
      // Salvager operator shard-heal proc
      if (
        this.shardStepResult.collectedValue > 0 &&
        this.currentOperator.shardHealChance > 0 &&
        this.coreIntegrity < this.maxCoreIntegrity &&
        this.nextRng() < this.currentOperator.shardHealChance
      ) {
        this.coreIntegrity = Math.min(this.maxCoreIntegrity, this.coreIntegrity + 1);
      }
    }
    if (this.shardStepResult.audioTriggered) {
      this.pushAudioEvent({ type: 'pickup', semitone: this.shardStepResult.audioSemitone });
    }
  }

  private stepAmbientTitleKinematics(simDt: number): void {
    const minX = CORE_X - 720;
    const maxX = CORE_X + 720;
    const minY = CORE_Y - 400;
    const maxY = CORE_Y + 400;
    for (let i = 0; i < MAX_NODES; i++) {
      const node = this.nodes[i];
      if (!node.active || node.dissolving) continue;
      node.phase += simDt;
      node.rotation += node.rotSpeed * simDt;
      node.x += node.vx * simDt;
      node.y += node.vy * simDt;
      if (node.x < minX || node.x > maxX) node.vx = -node.vx;
      if (node.y < minY || node.y > maxY) node.vy = -node.vy;
    }
  }

  private stepActiveEnemies(simDt: number): void {
    // Locate Vortex Elite if present for inward surge pressure
    let vortexActive = false;
    for (let i = 0; i < MAX_NODES; i++) {
      const n = this.nodes[i];
      if (n.active && !n.dissolving && n.archetype === 'elite_vortex') {
        vortexActive = true;
        break;
      }
    }

    for (let i = 0; i < MAX_NODES; i++) {
      const node = this.nodes[i];
      if (!node.active || node.dissolving) continue;

      node.ageSec += simDt;
      node.phase += simDt;
      if (node.isBoss) {
        node.rotation += node.rotSpeed * simDt;
      }

      // Update status & Telemetry Paint timers
      if (node.paintTimer > 0) node.paintTimer = Math.max(0, node.paintTimer - simDt);
      if (node.shockTimer > 0) node.shockTimer = Math.max(0, node.shockTimer - simDt);
      if (node.freezeTimer > 0) node.freezeTimer = Math.max(0, node.freezeTimer - simDt);
      if (node.leechTimer > 0) {
        node.leechTimer = Math.max(0, node.leechTimer - simDt);
        if (node.leechTimer <= 0) node.leechStacks = 0;
      }
      if (node.bossShockIcd > 0) node.bossShockIcd = Math.max(0, node.bossShockIcd - simDt);

      if (node.fireTimer > 0) {
        node.fireTimer = Math.max(0, node.fireTimer - simDt);
        node.fireTickAccum += simDt;
        if (node.fireTickAccum >= 0.25) {
          node.fireTickAccum -= 0.25;
          const fireDmg = 5 * node.fireStacks * 0.25;
          if (this.applyDamageToNode(i, fireDmg, { ignoreArmor: true })) continue;
        }
        if (node.fireTimer <= 0) node.fireStacks = 0;
      }

      if (node.corruptionTimer > 0) {
        node.corruptionTimer = Math.max(0, node.corruptionTimer - simDt);
        node.corruptionTickAccum += simDt;
        if (node.corruptionTickAccum >= 0.25) {
          node.corruptionTickAccum -= 0.25;
          const corrDmg = 3 * node.corruptionStacks * 0.25;
          if (this.applyDamageToNode(i, corrDmg, { ignoreArmor: true })) continue;
        }
        if (node.corruptionTimer <= 0) node.corruptionStacks = 0;
      }

      const slowMult =
        node.freezeTimer > 0 ? (node.isElite || node.isBoss ? 0.72 : 0.45) : 1.0;

      const bp = BreachStatDomain.getNodeBlueprint(node.archetype);
      const baseSpd = bp.moveSpeed * (this.overdriveEnabled ? 1.15 : 1) * slowMult;

      if (node.isBoss) {
        this.stepBossBehavior(i, node, simDt, slowMult);
        if (this.phase !== RunPhase.ActiveRun) return;
        continue;
      }

      const outcome = stepPatternNodeMovement(
        node,
        this.armadaGroups,
        simDt,
        baseSpd,
        slowMult,
        vortexActive,
        this.cursorX,
        this.cursorY,
        this.patternOutcomeScratch
      );

      if (outcome.hitCore) {
        const isSwarm = node.archetype === 'square';
        const label = node.isElite
          ? `${bp.label} breached the Core`
          : `${bp.label} collided with the Core`;
        node.active = false;
        this.applyCoreDamage(node.coreDamage, label, isSwarm);
        if (this.phase !== RunPhase.ActiveRun) return;
        continue;
      }

      if (outcome.fireSniperLance) {
        this.spawnVoidBolts(node.x, node.y, 1, 0, 490, 8, 10, 4.8, '#F43F5E');
        this.pushAudioEvent({ type: 'beam_hum' });
      } else if (outcome.fireBoltCount > 0) {
        const boltSpd = node.isElite ? 225 : node.archetype === 'hex' ? 205 : 215;
        const boltDmg = node.isElite ? 5 : node.archetype === 'hex' ? 4 : 3;
        this.spawnVoidBolts(
          node.x,
          node.y,
          outcome.fireBoltCount,
          outcome.fireSpread,
          boltSpd,
          boltDmg
        );
      }

      if (node.archetype === 'gold') {
        this.shardPool.siphonNearestShard(node.x, node.y, 34, this.shardOverflowScratch);
        if (this.shardOverflowScratch.value > 0 || this.shardOverflowScratch.xp > 0) {
          node.baseShards += this.shardOverflowScratch.value;
          node.xpYield += this.shardOverflowScratch.xp;
          node.hp = Math.min(node.maxHp, node.hp + 4);
          this.spawnFloatingText(node.x, node.y - 12, 'SIPHONED!', '#F59E0B');
        }
        if (node.ageSec >= 18) {
          node.active = false;
          continue;
        }
      } else if (node.archetype === 'corruptor' && !node.isSniper) {
        // Non-sniper Corruptor Spires orbit Core at ~340px and channel Corruption Tether
        if (node.flightPhase === 'direct') {
          const toCoreX = CORE_X - node.x;
          const toCoreY = CORE_Y - node.y;
          const distToCore = Math.hypot(toCoreX, toCoreY) || 1;
          const radialErr = distToCore - 340;
          const nx = toCoreX / distToCore;
          const ny = toCoreY / distToCore;
          node.vx = -ny * baseSpd * 0.9 + nx * radialErr * 0.7;
          node.vy = nx * baseSpd * 0.9 + ny * radialErr * 0.7;
          node.x = Math.max(40, Math.min(WORLD_WIDTH - 40, node.x + node.vx * simDt));
          node.y = Math.max(40, Math.min(WORLD_HEIGHT - 40, node.y + node.vy * simDt));
        }

        // Tether channel toward Core (3.2s base)
        const chargeRate =
          this.currentOperator.corruptorChargeMult * (node.freezeTimer > 0 ? 0.5 : 1);
        node.tetherChargeSec += simDt * chargeRate;
        if (node.tetherChargeSec >= 3.2) {
          node.tetherChargeSec = 0;
          this.applyCoreDamage(node.coreDamage, 'Corruptor Spire Tether drained the Core', false);
          this.pushAudioEvent({ type: 'corruptor_drain' });
          if (this.phase !== RunPhase.ActiveRun) return;
        }

        // Cursor proximity hazard
        const distCursor = Math.hypot(node.x - this.cursorX, node.y - this.cursorY);
        if (distCursor < node.radius + 14) {
          node.corruptorContactSec += simDt * this.currentOperator.corruptorChargeMult;
          if (node.corruptorContactSec >= 0.45) {
            node.corruptorContactSec = 0;
            this.applyCoreDamage(3, 'Corruptor feedback pulse damaged the Core', false);
            this.pushAudioEvent({ type: 'corruptor_drain' });
            if (this.phase !== RunPhase.ActiveRun) return;
          }
        } else {
          node.corruptorContactSec = Math.max(0, node.corruptorContactSec - simDt * 2);
        }
      }
    }
  }

  private stepBossBehavior(
    bossIdx: number,
    boss: NodeSlot,
    simDt: number,
    slowMult: number
  ): void {
    const hpRatio = boss.hp / boss.maxHp;
    const prevPhase = boss.bossPhase;
    if (hpRatio <= 0.3) boss.bossPhase = 3;
    else if (hpRatio <= 0.65) boss.bossPhase = 2;
    else boss.bossPhase = 1;

    if (boss.bossPhase !== prevPhase) {
      boss.bossExposedTimer = 3.2;
      boss.bossShieldTimer = 0;
      this.spawnShockwave(boss.x, boss.y, 24, 160, 4, 0.3, 244 / 255, 63 / 255, 94 / 255);
      this.spawnFloatingText(boss.x, boss.y - 36, `PHASE ${boss.bossPhase} · EXPOSED!`, '#FBBF24');
      this.pushAudioEvent({ type: 'boss_phase' });
      this.spawnPerimeterEnemy('corruptor');
    }

    // Orbit around Core
    const orbitR = boss.bossPhase === 3 ? 290 : 350;
    const orbitSpd = (boss.bossPhase === 3 ? 0.82 : 0.52) * slowMult;
    const ang = Math.atan2(boss.y - CORE_Y, boss.x - CORE_X) + orbitSpd * simDt;
    boss.x = CORE_X + Math.cos(ang) * orbitR;
    boss.y = CORE_Y + Math.sin(ang) * (orbitR * 0.72);

    // Radial Void Plasma Bolt salvo
    boss.boltCooldown -= simDt * slowMult;
    if (boss.boltCooldown <= 0) {
      boss.boltCooldown = boss.bossPhase === 3 ? 3.0 : 3.6;
      this.spawnVoidBolts(boss.x, boss.y, boss.bossPhase + 2, 0.22, 235, 5);
    }

    // Shield vs Exposed cycle in Phase 2/3
    if (boss.bossExposedTimer > 0) {
      boss.bossExposedTimer = Math.max(0, boss.bossExposedTimer - simDt);
    } else if (boss.bossShieldTimer > 0) {
      boss.bossShieldTimer = Math.max(0, boss.bossShieldTimer - simDt);
      if (boss.bossShieldTimer <= 0) {
        boss.bossExposedTimer = 3.0;
        this.spawnFloatingText(boss.x, boss.y - 30, 'SHIELD DOWN · EXPOSED', '#FBBF24');
      }
    } else if (boss.bossPhase >= 2) {
      boss.bossShieldTimer = 4.5;
    }

    // Crimson Lance channel (2.2s telegraph, Shock interrupts)
    boss.bossChannelTimer += simDt * (boss.bossPhase === 3 ? 1.25 : 1.0);
    if (boss.bossChannelTimer >= 2.6) {
      boss.bossChannelTimer = 0;
      this.spawnArc(boss.x, boss.y, CORE_X, CORE_Y, 244 / 255, 63 / 255, 94 / 255);
      this.applyCoreDamage(boss.coreDamage, 'Nullifier Sovereign Crimson Lance', false);
      if (this.phase !== RunPhase.ActiveRun) return;
    }

    // Stage 6 Enrage timer drain
    if (this.stageTimerSec <= 0) {
      if (!boss.bossEnraged) {
        boss.bossEnraged = true;
        this.spawnFloatingText(CORE_X, CORE_Y - 56, 'BOSS ENRAGED!', '#F43F5E');
      }
      // Enrage drains 4 Core Integrity/sec via continuous 0.5s ticks
      boss.bossSpawnTimer -= simDt;
      if (boss.bossSpawnTimer <= 0) {
        boss.bossSpawnTimer = 0.5;
        this.applyCoreDamage(2, 'Nullifier Sovereign Overdrive Enrage', false);
      }
    } else {
      // Periodic Galaga escort wing summon
      boss.bossSpawnTimer -= simDt;
      if (boss.bossSpawnTimer <= 0) {
        boss.bossSpawnTimer = boss.bossPhase === 3 ? 6.5 : 8.5;
        this.spawnSquadronWave(6);
      }
    }

    void bossIdx;
  }

  // ---------------- Render Frame & Snapshots ----------------

  getRenderFrame(): EngineRenderFrame {
    let nCount = 0;
    let tetherCount = 0;
    let sniperCount = 0;
    let bossActive = false;
    let bossX = CORE_X;
    let bossY = CORE_Y;
    let bossHpRatio = 1;
    let bossPhase = 1;
    let bossShielded = false;
    let bossExposed = false;
    let bossChannelRatio = 0;

    for (let i = 0; i < MAX_NODES; i++) {
      const node = this.nodes[i];
      if (!node.active) continue;

      const dissolveT = node.dissolving ? Math.min(1, node.dissolveAge / KO_DISSOLVE_SEC) : 0;
      const scaleMult = node.dissolving ? 1 + dissolveT * 0.55 : node.scalePunch;
      const alpha = node.dissolving ? 1 - dissolveT : 1;

      this.nodeSoA.x[nCount] = node.x;
      this.nodeSoA.y[nCount] = node.y;
      this.nodeSoA.rotation[nCount] = node.rotation;
      this.nodeSoA.radius[nCount] = node.radius * scaleMult;
      this.nodeSoA.kind[nCount] = node.kindNum;
      this.nodeSoA.alpha[nCount] = alpha;
      this.nodeSoA.hpRatio[nCount] = Math.max(0, node.hp / node.maxHp);
      this.nodeSoA.corruptorCharge[nCount] =
        node.archetype === 'corruptor' && !node.isSniper
          ? Math.min(1, node.corruptorContactSec / 0.45)
          : 0;
      this.nodeSoA.dissolving[nCount] = node.dissolving ? 1 : 0;
      this.nodeSoA.shocked[nCount] = node.shockTimer > 0 ? 1 : 0;
      this.nodeSoA.frozen[nCount] = node.freezeTimer > 0 ? 1 : 0;
      this.nodeSoA.burning[nCount] = node.fireTimer > 0 ? 1 : 0;
      this.nodeSoA.corrupted[nCount] = node.corruptionTimer > 0 ? 1 : 0;
      this.nodeSoA.leeched[nCount] = node.leechTimer > 0 ? 1 : 0;
      this.nodeSoA.painted[nCount] = node.paintTimer > 0 ? 1 : 0;
      this.nodeSoA.isElite[nCount] = node.isElite ? 1 : 0;
      this.nodeSoA.isBoss[nCount] = node.isBoss ? 1 : 0;
      this.nodeSoA.isSniper[nCount] = node.isSniper ? 1 : 0;
      this.nodeSoA.speed[nCount] = Math.hypot(node.vx, node.vy);

      if (node.flashTimer > 0) {
        this.nodeSoA.r[nCount] = 1;
        this.nodeSoA.g[nCount] = 1;
        this.nodeSoA.b[nCount] = 1;
      } else if (node.freezeTimer > 0) {
        this.nodeSoA.r[nCount] = 147 / 255;
        this.nodeSoA.g[nCount] = 197 / 255;
        this.nodeSoA.b[nCount] = 253 / 255;
      } else {
        const [r, g, b] = archetypeRgb(node.archetype);
        this.nodeSoA.r[nCount] = r;
        this.nodeSoA.g[nCount] = g;
        this.nodeSoA.b[nCount] = b;
      }
      nCount++;

      if (!node.dissolving && node.isSniper && node.aimChargeSec > 0.01) {
        this.sniperBeamSoA.x1[sniperCount] = node.x;
        this.sniperBeamSoA.y1[sniperCount] = node.y;
        this.sniperBeamSoA.x2[sniperCount] = CORE_X;
        this.sniperBeamSoA.y2[sniperCount] = CORE_Y;
        this.sniperBeamSoA.chargeRatio[sniperCount] = Math.min(
          1,
          node.aimChargeSec / SNIPER_CHARGE_DUR_SEC
        );
        sniperCount++;
      } else if (
        !node.dissolving &&
        node.archetype === 'corruptor' &&
        !node.isSniper &&
        node.tetherChargeSec > 0.05
      ) {
        this.tetherSoA.x[tetherCount] = node.x;
        this.tetherSoA.y[tetherCount] = node.y;
        this.tetherSoA.chargeRatio[tetherCount] = Math.min(1, node.tetherChargeSec / 3.2);
        tetherCount++;
      }

      if (!node.dissolving && node.isBoss) {
        bossActive = true;
        bossX = node.x;
        bossY = node.y;
        bossHpRatio = Math.max(0, node.hp / node.maxHp);
        bossPhase = node.bossPhase;
        bossShielded = node.bossShieldTimer > 0;
        bossExposed = node.bossExposedTimer > 0;
        bossChannelRatio = Math.min(1, node.bossChannelTimer / 2.6);
      }
    }

    // Add Breach Core itself as instance kind 5 when ActiveRun
    if (this.phase === RunPhase.ActiveRun && nCount < MAX_NODES) {
      this.nodeSoA.x[nCount] = CORE_X;
      this.nodeSoA.y[nCount] = CORE_Y;
      this.nodeSoA.rotation[nCount] = this.effects.getShakeTime() * 0.6;
      this.nodeSoA.radius[nCount] = CORE_RADIUS;
      this.nodeSoA.kind[nCount] = 5;
      this.nodeSoA.alpha[nCount] = 1;
      this.nodeSoA.hpRatio[nCount] = this.coreIntegrity / Math.max(1, this.maxCoreIntegrity);
      this.nodeSoA.corruptorCharge[nCount] = 0;
      this.nodeSoA.dissolving[nCount] = 1; // suppress enemy HP ring over Core
      this.nodeSoA.shocked[nCount] = 0;
      this.nodeSoA.frozen[nCount] = 0;
      this.nodeSoA.burning[nCount] = 0;
      this.nodeSoA.corrupted[nCount] = 0;
      this.nodeSoA.leeched[nCount] = 0;
      this.nodeSoA.painted[nCount] = 0;
      this.nodeSoA.isElite[nCount] = 0;
      this.nodeSoA.isBoss[nCount] = 0;
      this.nodeSoA.isSniper[nCount] = 0;
      this.nodeSoA.speed[nCount] = 0;
      if (this.coreFlashTimer > 0) {
        this.nodeSoA.r[nCount] = 1;
        this.nodeSoA.g[nCount] = 80 / 255;
        this.nodeSoA.b[nCount] = 95 / 255;
      } else {
        this.nodeSoA.r[nCount] = 245 / 255;
        this.nodeSoA.g[nCount] = 158 / 255;
        this.nodeSoA.b[nCount] = 11 / 255;
      }
      nCount++;
    }

    this.nodeSoA.count = nCount;
    this.tetherSoA.count = tetherCount;
    this.sniperBeamSoA.count = sniperCount;
    fillTelegraphAndTrailSoA(
      this.nodes,
      this.diveTelegraphSoA,
      this.flightTrailSoA,
      archetypeRgb
    );

    this.shardPool.fillSoA(this.shardSoA);

    // Projectiles & Mines
    let pCount = 0;
    for (let i = 0; i < MAX_PROJECTILES; i++) {
      const p = this.projectiles[i];
      if (!p.active) continue;
      this.projectileSoA.x[pCount] = p.x;
      this.projectileSoA.y[pCount] = p.y;
      this.projectileSoA.rotation[pCount] = p.rotation;
      this.projectileSoA.radius[pCount] = p.ptype === 1 ? 12 : p.radius;
      this.projectileSoA.r[pCount] = p.r;
      this.projectileSoA.g[pCount] = p.g;
      this.projectileSoA.b[pCount] = p.b;
      this.projectileSoA.ptype[pCount] = p.ptype;
      pCount++;
    }
    this.projectileSoA.count = pCount;
    this.effects.fillRenderViews();
    fillBeamsSoA(this.beams, this.beamSoA);

    // Drones SoA positions & facing angles (including Citadel Escort Wing skill drones)
    if (this.phase === RunPhase.ActiveRun) {
      let dWrite = 0;
      const areaMult = this.tacticalBonuses.areaRadiusMult;
      for (const atk of this.activeAttacks) {
        if (atk.delivery !== 'drone') continue;
        const count = Math.min(8, Math.max(1, atk.droneCount));
        for (let d = 0; d < count && dWrite < MAX_DRONES; d++) {
          const slot = this.drones[dWrite];
          this.droneSoA.x[dWrite] = slot.x;
          this.droneSoA.y[dWrite] = slot.y;
          this.droneSoA.radius[dWrite] =
            atk.radius * this.currentOperator.droneAndMineRadiusMult * areaMult;
          this.droneSoA.angle[dWrite] = slot.facing;
          dWrite++;
        }
      }
      for (let w = 0; w < this.tacticalBonuses.extraEscortDrones && dWrite < MAX_DRONES; w++) {
        const slot = this.drones[dWrite];
        this.droneSoA.x[dWrite] = slot.x;
        this.droneSoA.y[dWrite] = slot.y;
        this.droneSoA.radius[dWrite] = 54 * areaMult;
        this.droneSoA.angle[dWrite] = slot.facing;
        dWrite++;
      }
      this.droneSoA.count = dWrite;
    } else {
      this.droneSoA.count = 0;
    }

    const shake = this.effects.getShakeOffset();
    this.renderFrame.phase = this.phase;
    this.renderFrame.shakeX = shake.x;
    this.renderFrame.shakeY = shake.y;
    this.renderFrame.cameraX = this.camera.x;
    this.renderFrame.cameraY = this.camera.y;
    this.renderFrame.cameraZoom = this.camera.zoom;
    this.renderFrame.cursorX = this.cursorX;
    this.renderFrame.cursorY = this.cursorY;
    this.renderFrame.scannerRadius = this.getEffectiveScannerRadius();
    this.renderFrame.vacuumRadius = this.getEffectiveVacuumRadius();

    const ocCd = this.getEffectiveOverclockCooldown();
    const holdThreshold = 0.28 / this.tacticalBonuses.overclockHoldSpeedMult;
    this.renderFrame.overclockReadyRatio =
      ocCd > 0 ? Math.max(0, 1 - this.overclockCooldownRemaining / ocCd) : 1;
    this.renderFrame.overclockHoldChargeRatio = Math.min(1, this.overclockHoldSec / holdThreshold);
    this.renderFrame.overclockHoldActive = this.overclockHoldActive;

    this.renderFrame.coreIntegrity = this.coreIntegrity;
    this.renderFrame.maxCoreIntegrity = this.maxCoreIntegrity;
    this.renderFrame.coreFlashTimer = this.coreFlashTimer;
    this.renderFrame.coreShieldTimer = this.coreShieldTimer;
    this.renderFrame.bossActive = bossActive;
    this.renderFrame.bossX = bossX;
    this.renderFrame.bossY = bossY;
    this.renderFrame.bossHpRatio = bossHpRatio;
    this.renderFrame.bossPhase = bossPhase;
    this.renderFrame.bossShielded = bossShielded;
    this.renderFrame.bossExposed = bossExposed;
    this.renderFrame.bossChannelRatio = bossChannelRatio;

    return this.renderFrame;
  }

  getHudSnapshot(): HudSnapshot {
    const stage = ENCOUNTER_STAGES[this.stageIndex];
    const ocCd = this.getEffectiveOverclockCooldown();

    let bossActive = false;
    let bossHp = 0;
    let bossMaxHp = 1;
    let bossPhase = 1;
    let bossExposed = false;
    let bossShielded = false;
    let bossEnraged = false;

    for (let i = 0; i < MAX_NODES; i++) {
      const n = this.nodes[i];
      if (n.active && !n.dissolving && n.isBoss) {
        bossActive = true;
        bossHp = Math.max(0, Math.round(n.hp));
        bossMaxHp = n.maxHp;
        bossPhase = n.bossPhase;
        bossExposed = n.bossExposedTimer > 0;
        bossShielded = n.bossShieldTimer > 0;
        bossEnraged = n.bossEnraged;
        break;
      }
    }

    return {
      phase: this.phase,
      runNumber: this.runNumber,
      selectedOperatorId: this.selectedOperatorId,
      overdriveEnabled: this.overdriveEnabled,
      coreIntegrity: Math.ceil(this.coreIntegrity),
      maxCoreIntegrity: this.maxCoreIntegrity,
      coreShieldTimer: this.coreShieldTimer,
      runLevel: this.runLevel,
      runXp: this.runXp,
      xpToNext: this.xpToNext,
      stageIndex: this.stageIndex,
      stageNumber:
        this.runConfig.mode === 'free_roam' ? this.endlessStageNumber : stage.stage,
      stageTitle:
        this.runConfig.mode === 'free_roam'
          ? `Sector ${String(this.endlessStageNumber).padStart(2, '0')} · Endless Roam`
          : stage.title,
      stageSubtitle: stage.subtitle,
      stageTimeRemainingSec:
        this.runConfig.mode === 'free_roam' ? this.endlessCheckpointSec : this.stageTimerSec,
      bossActive,
      bossHp,
      bossMaxHp,
      bossPhase,
      bossExposed,
      bossShielded,
      bossEnraged,
      extractionWindowSec: this.extractionWindowSec,
      bankedShardsThisRun: this.bankedShardsThisRun,
      atRiskShardsThisRun: this.atRiskShardsThisRun,
      walletShards: this.walletShards,
      nodesClearedThisRun: this.nodesClearedThisRun,
      combo: this.combo,
      peakComboThisRun: this.peakComboThisRun,
      overclockCooldownRemaining: this.overclockCooldownRemaining,
      overclockCooldownSec: ocCd,
      overclockReadyRatio:
        ocCd > 0 ? Math.max(0, 1 - this.overclockCooldownRemaining / ocCd) : 1,
      overclockHoldChargeRatio: Math.min(
        1,
        this.overclockHoldSec / (0.28 / this.tacticalBonuses.overclockHoldSpeedMult)
      ),
      overclockHoldActive: this.overclockHoldActive,
      activeAttacks: this.activeAttacks.map((a) => ({
        ...a,
        payloads: [...a.payloads],
        modifiers: [...a.modifiers],
      })),
      maxActiveSlots: this.getEffectiveMaxActiveSlots(),
      passives: this.passives.map((p) => ({ ...p })),
      maxPassiveSlots: this.getEffectiveMaxPassiveSlots(),
      maxTurrets: this.getEffectiveMaxTurrets(),
      maxEffectsPerWeapon: this.getEffectiveMaxEffectsPerWeapon(),
      minFusionLevel: this.getEffectiveMinFusionLevel(),
      allowFusedReFusion:
        this.runConfig.mode === 'free_roam' && this.runConfig.allowFusedReFusion,
      companion: this.companion ? { ...this.companion, payloads: [...this.companion.payloads] } : null,
      gameMode: this.runConfig.mode,
      paintedKillsThisRun: this.paintedKillsThisRun,
      pendingChoice: this.pendingChoice
        ? {
            ...this.pendingChoice,
            offers: this.pendingChoice.offers.map((o) => ({ ...o })),
          }
        : null,
      pendingReplacementOffer: this.pendingReplacementOffer
        ? { ...this.pendingReplacementOffer }
        : null,
      pendingStoryBeat: this.pendingStoryBeat
        ? {
            ...this.pendingStoryBeat,
            lines: [...this.pendingStoryBeat.lines],
          }
        : null,
      levelUpComms: this.pendingChoice
        ? pickLevelUpComms({
            operatorId: this.currentOperator.id,
            levelReached: this.pendingChoice.levelReached,
            stageNumber: stage.stage,
            coreHpRatio: this.coreIntegrity / Math.max(1, this.maxCoreIntegrity),
            bossActive,
            fusionReady:
              this.activeAttacks.filter(
                (a) =>
                  (this.runConfig.mode === 'free_roam' && this.runConfig.allowFusedReFusion
                    ? true
                    : !a.isFused) && a.level >= this.getEffectiveMinFusionLevel()
              ).length >= 2,
            locale: this.locale,
          })
        : null,
      lastRunSummary: this.lastRunSummary,
      bestNodesCleared: this.bestNodesCleared,
      bestShardsInRun: this.bestShardsInRun,
      lifetimeNodesCleared: this.lifetimeNodesCleared,
      victories: this.victories,
      unlockedNodes: this.graph.getUnlockedNodeCount(),
      unlockedCapstones: this.graph.getUnlockedCapstoneCount(),
      researchProfile: this.research,
      codex: {
        attacks: Array.from(this.codexAttacks).sort(),
        fusions: Array.from(this.codexFusions).sort(),
        operators: Array.from(this.codexOperators).sort(),
        enemies: Array.from(this.codexEnemies).sort(),
      },
      unspentSkillPoints: this.unspentSkillPoints,
      tacticalSkillRanks: { ...this.tacticalSkillRanks },
      cameraZoom: this.camera.zoom,
      cameraX: this.camera.x,
      cameraY: this.camera.y,
      cameraEdgePanEnabled: this.camera.edgePanEnabled,
    };
  }

  exportPersistedState(): PersistedEngineState {
    return {
      walletShards: this.walletShards,
      runNumber: this.runNumber,
      bestNodesCleared: this.bestNodesCleared,
      bestShardsInRun: this.bestShardsInRun,
      lifetimeNodesCleared: this.lifetimeNodesCleared,
      victories: this.victories,
      selectedOperatorId: this.selectedOperatorId,
      researchLevels: this.graph.toRecord(),
      codex: {
        attacks: Array.from(this.codexAttacks).sort(),
        fusions: Array.from(this.codexFusions).sort(),
        operators: Array.from(this.codexOperators).sort(),
        enemies: Array.from(this.codexEnemies).sort(),
      },
    };
  }

  hydratePersistedState(state: PersistedEngineState): void {
    this.walletShards = Math.max(0, Math.floor(state.walletShards));
    this.runNumber = Math.max(0, Math.floor(state.runNumber));
    this.bestNodesCleared = Math.max(0, Math.floor(state.bestNodesCleared));
    this.bestShardsInRun = Math.max(0, Math.floor(state.bestShardsInRun));
    this.lifetimeNodesCleared = Math.max(0, Math.floor(state.lifetimeNodesCleared));
    this.victories = Math.max(0, Math.floor(state.victories ?? 0));
    this.graph.hydrate(state.researchLevels);
    this.research = BreachStatDomain.computeEffectiveResearch(this.graph.getLevelsMap());
    this.selectedOperatorId = this.research.unlockedOperatorIds.has(state.selectedOperatorId)
      ? state.selectedOperatorId
      : 'op_conductor';

    this.codexAttacks.clear();
    this.codexFusions.clear();
    this.codexOperators.clear();
    this.codexEnemies.clear();
    state.codex?.attacks?.forEach((id) => this.codexAttacks.add(id));
    state.codex?.fusions?.forEach((id) => this.codexFusions.add(id));
    state.codex?.operators?.forEach((id) => this.codexOperators.add(id));
    state.codex?.enemies?.forEach((id) => this.codexEnemies.add(id));

    this.lastRunSummary = null;
    this.returnToTitle();
  }
}
