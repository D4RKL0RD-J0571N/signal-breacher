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
  OPERATOR_DEFINITIONS,
  OPERATOR_DEFINITION_MAP,
  PASSIVE_DEFINITIONS,
  PASSIVE_DEFINITION_MAP,
  PAYLOAD_RULES,
  applyModifierToAttack,
  applyPayloadToAttack,
  createAttackInstance,
  fuseAttackInstances,
  upgradeAttackInstance,
  xpForLevel,
  type AttackInstance,
  type EncounterStageDef,
  type ModifierId,
  type OperatorDefinition,
  type PassiveInstance,
  type StatusPayloadType,
} from '../domain/rogueliteContent';
import {
  ARENA_HEIGHT,
  ARENA_WIDTH,
  CORE_RADIUS,
  CORE_X,
  CORE_Y,
  type CorruptorTetherView,
  type DroneFxView,
  type EngineRenderFrame,
  type FloatingTextView,
  type LightningArcFxView,
  type ProjectileSoAView,
  type ShockwaveFxView,
  type SignalNodeSoAView,
  type SignalShardSoAView,
} from '../renderer/rendererTypes';
import { ShardPoolAndAudioThrottle, type ShardStepResult } from './shardPool';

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
  | { type: 'victory' }
  | { type: 'defeat' };

export type ChoiceOfferKind =
  | 'new_attack'
  | 'upgrade_attack'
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
  targetInstanceId?: string;
  payload?: StatusPayloadType;
  modifierId?: ModifierId;
  passiveId?: string;
  requiresReplacement?: boolean;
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
  activeAttacks: AttackInstance[];
  maxActiveSlots: number;
  passives: PassiveInstance[];
  maxPassiveSlots: number;
  minFusionLevel: number;
  pendingChoice: PendingLevelChoice | null;
  pendingReplacementOffer: RunChoiceOffer | null;
  lastRunSummary: RunSummarySnapshot | null;
  bestNodesCleared: number;
  bestShardsInRun: number;
  lifetimeNodesCleared: number;
  victories: number;
  unlockedNodes: number;
  unlockedCapstones: number;
  researchProfile: EffectiveResearchProfile;
  codex: CodexDiscoveryState;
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

interface NodeSlot {
  active: boolean;
  dissolving: boolean;
  dissolveAge: number;
  archetype: NodeArchetype;
  kindNum: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  rotation: number;
  rotSpeed: number;
  phase: number;
  hp: number;
  maxHp: number;
  armor: number;
  baseShards: number;
  xpYield: number;
  coreDamage: number;
  hitStopSec: number;
  flashTimer: number;
  scalePunch: number;
  corruptorContactSec: number;
  tetherChargeSec: number;
  ageSec: number;
  isElite: boolean;
  isBoss: boolean;
  // Status effects
  shockTimer: number;
  freezeTimer: number;
  fireTimer: number;
  fireStacks: number;
  fireTickAccum: number;
  corruptionTimer: number;
  corruptionStacks: number;
  corruptionTickAccum: number;
  // Boss state
  bossPhase: 1 | 2 | 3;
  bossShieldTimer: number;
  bossExposedTimer: number;
  bossChannelTimer: number;
  bossShockIcd: number;
  bossSpawnTimer: number;
  bossEnraged: boolean;
}

interface ProjectileSlot {
  active: boolean;
  ptype: 0 | 1 | 2; // 0 = dart, 1 = mine, 2 = fire zone
  x: number;
  y: number;
  vx: number;
  vy: number;
  rotation: number;
  radius: number;
  damage: number;
  payload: StatusPayloadType | 'kinetic';
  pierceLeft: number;
  ricochetLeft: number;
  detonateOnKill: boolean;
  ownerInstanceId: string;
  age: number;
  duration: number;
  tickAccum: number;
  r: number;
  g: number;
  b: number;
}

interface ShockwaveSlot {
  active: boolean;
  x: number;
  y: number;
  startRadius: number;
  endRadius: number;
  thickness: number;
  age: number;
  duration: number;
  r: number;
  g: number;
  b: number;
}

interface ArcSlot {
  active: boolean;
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  jitterX: number;
  jitterY: number;
  age: number;
  duration: number;
  r: number;
  g: number;
  b: number;
}

interface FloatingTextSlot {
  active: boolean;
  x: number;
  y: number;
  vy: number;
  age: number;
  duration: number;
  text: string;
  color: string;
}

interface DroneSlot {
  x: number;
  y: number;
  angle: number;
  tickAccum: number;
}

const MAX_NODES = 240;
const MAX_PROJECTILES = 128;
const MAX_SHOCKWAVES = 64;
const MAX_ARCS = 96;
const MAX_FLOATING_TEXTS = 64;
const MAX_DRONES = 12;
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
      return [34 / 255, 211 / 255, 238 / 255];
    case 'hex':
      return [14 / 255, 165 / 255, 233 / 255];
    case 'gold':
      return [245 / 255, 158 / 255, 11 / 255];
    case 'corruptor':
      return [244 / 255, 63 / 255, 94 / 255];
    case 'elite_aegis':
      return [129 / 255, 140 / 255, 248 / 255];
    case 'elite_vortex':
      return [192 / 255, 132 / 255, 252 / 255];
    case 'boss_nullifier':
      return [244 / 255, 63 / 255, 94 / 255];
  }
}

function hexToRgbTuple(hex: string): [number, number, number] {
  const clean = hex.replace('#', '');
  if (clean.length !== 6) return [34 / 255, 211 / 255, 238 / 255];
  const n = parseInt(clean, 16);
  return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
}

export class SignalBreacherEngine {
  readonly graph: UpgradeGraphRuntime;
  readonly shardPool: ShardPoolAndAudioThrottle;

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
  private pendingChoice: PendingLevelChoice | null = null;
  private pendingReplacementOffer: RunChoiceOffer | null = null;
  private offerSeq = 1;

  private cursorX = CORE_X;
  private cursorY = 140;
  private spawnTimer = 0;
  private overclockCooldownRemaining = 0;
  private hitStopTimer = 0;
  private cameraTrauma = 0;
  private shakeTime = 0;
  private reducedMotion = false;
  private screenShakePct = 100;

  private lastRunSummary: RunSummarySnapshot | null = null;

  private readonly nodes: NodeSlot[];
  private readonly projectiles: ProjectileSlot[];
  private readonly shockwaves: ShockwaveSlot[];
  private readonly arcs: ArcSlot[];
  private readonly floatingTexts: FloatingTextSlot[];
  private readonly drones: DroneSlot[];

  private projectileCursor = 0;
  private shockwaveCursor = 0;
  private arcCursor = 0;
  private floatingTextCursor = 0;

  private readonly shardStepResult: ShardStepResult = {
    collectedValue: 0,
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
    isElite: new Uint8Array(MAX_NODES),
    isBoss: new Uint8Array(MAX_NODES),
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

  private readonly shockwaveSoA: ShockwaveFxView = {
    count: 0,
    x: new Float32Array(MAX_SHOCKWAVES),
    y: new Float32Array(MAX_SHOCKWAVES),
    radius: new Float32Array(MAX_SHOCKWAVES),
    thickness: new Float32Array(MAX_SHOCKWAVES),
    r: new Float32Array(MAX_SHOCKWAVES),
    g: new Float32Array(MAX_SHOCKWAVES),
    b: new Float32Array(MAX_SHOCKWAVES),
    alpha: new Float32Array(MAX_SHOCKWAVES),
  };

  private readonly arcSoA: LightningArcFxView = {
    count: 0,
    x1: new Float32Array(MAX_ARCS),
    y1: new Float32Array(MAX_ARCS),
    x2: new Float32Array(MAX_ARCS),
    y2: new Float32Array(MAX_ARCS),
    jitterX: new Float32Array(MAX_ARCS),
    jitterY: new Float32Array(MAX_ARCS),
    r: new Float32Array(MAX_ARCS),
    g: new Float32Array(MAX_ARCS),
    b: new Float32Array(MAX_ARCS),
    alpha: new Float32Array(MAX_ARCS),
  };

  private readonly droneSoA: DroneFxView = {
    count: 0,
    x: new Float32Array(MAX_DRONES),
    y: new Float32Array(MAX_DRONES),
    radius: new Float32Array(MAX_DRONES),
    angle: new Float32Array(MAX_DRONES),
  };

  private readonly floatingTextSoA: FloatingTextView = {
    count: 0,
    x: new Float32Array(MAX_FLOATING_TEXTS),
    y: new Float32Array(MAX_FLOATING_TEXTS),
    alpha: new Float32Array(MAX_FLOATING_TEXTS),
    text: new Array<string>(MAX_FLOATING_TEXTS).fill(''),
    color: new Array<string>(MAX_FLOATING_TEXTS).fill('#F59E0B'),
  };

  private readonly tetherSoA: CorruptorTetherView = {
    count: 0,
    x: new Float32Array(MAX_NODES),
    y: new Float32Array(MAX_NODES),
    chargeRatio: new Float32Array(MAX_NODES),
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

    this.nodes = Array.from({ length: MAX_NODES }, () => ({
      active: false,
      dissolving: false,
      dissolveAge: 0,
      archetype: 'square' as NodeArchetype,
      kindNum: 0,
      x: 0,
      y: 0,
      vx: 0,
      vy: 0,
      radius: 14,
      rotation: 0,
      rotSpeed: 0,
      phase: 0,
      hp: 18,
      maxHp: 18,
      armor: 0,
      baseShards: 2,
      xpYield: 5,
      coreDamage: 8,
      hitStopSec: 0,
      flashTimer: 0,
      scalePunch: 1,
      corruptorContactSec: 0,
      tetherChargeSec: 0,
      ageSec: 0,
      isElite: false,
      isBoss: false,
      shockTimer: 0,
      freezeTimer: 0,
      fireTimer: 0,
      fireStacks: 0,
      fireTickAccum: 0,
      corruptionTimer: 0,
      corruptionStacks: 0,
      corruptionTickAccum: 0,
      bossPhase: 1,
      bossShieldTimer: 0,
      bossExposedTimer: 0,
      bossChannelTimer: 0,
      bossShockIcd: 0,
      bossSpawnTimer: 0,
      bossEnraged: false,
    }));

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
      pierceLeft: 0,
      ricochetLeft: 0,
      detonateOnKill: false,
      ownerInstanceId: '',
      age: 0,
      duration: 2,
      tickAccum: 0,
      r: 34 / 255,
      g: 211 / 255,
      b: 238 / 255,
    }));

    this.shockwaves = Array.from({ length: MAX_SHOCKWAVES }, () => ({
      active: false,
      x: 0,
      y: 0,
      startRadius: 10,
      endRadius: 80,
      thickness: 3,
      age: 0,
      duration: 0.25,
      r: 34 / 255,
      g: 211 / 255,
      b: 238 / 255,
    }));

    this.arcs = Array.from({ length: MAX_ARCS }, () => ({
      active: false,
      x1: 0,
      y1: 0,
      x2: 0,
      y2: 0,
      jitterX: 0,
      jitterY: 0,
      age: 0,
      duration: 0.16,
      r: 103 / 255,
      g: 232 / 255,
      b: 249 / 255,
    }));

    this.floatingTexts = Array.from({ length: MAX_FLOATING_TEXTS }, () => ({
      active: false,
      x: 0,
      y: 0,
      vy: -36,
      age: 0,
      duration: 0.65,
      text: '',
      color: '#F59E0B',
    }));

    this.drones = Array.from({ length: MAX_DRONES }, (_, idx) => ({
      x: CORE_X,
      y: CORE_Y,
      angle: (idx * Math.PI * 2) / MAX_DRONES,
      tickAccum: 0,
    }));

    this.renderFrame = {
      phase: this.phase,
      shakeX: 0,
      shakeY: 0,
      cursorX: this.cursorX,
      cursorY: this.cursorY,
      scannerRadius: 54,
      vacuumRadius: this.research.vacuumRadius,
      overclockReadyRatio: 1,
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
      shockwaves: this.shockwaveSoA,
      arcs: this.arcSoA,
      drones: this.droneSoA,
      floatingTexts: this.floatingTextSoA,
      corruptorTethers: this.tetherSoA,
    };

    this.seedAmbientTitleNodes();
  }

  private nextRng(): number {
    this.rngState = (Math.imul(1664525, this.rngState) + 1013904223) >>> 0;
    return this.rngState / 4294967296;
  }

  setVisualPreferences(reducedMotion: boolean, screenShakePct: number): void {
    this.reducedMotion = reducedMotion;
    this.screenShakePct = Math.max(0, Math.min(100, screenShakePct));
  }

  setCursor(x: number, y: number): void {
    this.cursorX = Math.max(0, Math.min(ARENA_WIDTH, x));
    this.cursorY = Math.max(0, Math.min(ARENA_HEIGHT, y));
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

  getPhase(): RunPhase {
    return this.phase;
  }

  getCursor(): { x: number; y: number } {
    return { x: this.cursorX, y: this.cursorY };
  }

  getCameraTrauma(): number {
    return this.cameraTrauma;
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
    const base = pulse ? pulse.radius : 54;
    return Math.round(
      base * this.currentOperator.scannerRadiusMult * this.research.scannerRadiusMult
    );
  }

  private getEffectiveVacuumRadius(): number {
    const salvagerPassive = this.passives.find((p) => p.id === 'pas_salvage_magnet');
    const mult = salvagerPassive ? 1 + 0.45 * salvagerPassive.level : 1;
    return Math.round(this.research.vacuumRadius * mult);
  }

  private getEffectiveOverclockCooldown(): number {
    const reactor = this.passives.find((p) => p.id === 'pas_overclock_reactor');
    const reactorMult = reactor ? Math.max(0.4, 1 - 0.22 * reactor.level) : 1;
    return Math.max(
      0.85,
      Number(
        (
          3.0 *
          this.currentOperator.overclockCdMult *
          this.research.overclockCooldownMult *
          reactorMult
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
    for (let i = 0; i < 8; i++) {
      const arch = archetypes[i % archetypes.length];
      this.spawnSpecificNode(
        arch,
        120 + this.nextRng() * (ARENA_WIDTH - 240),
        90 + this.nextRng() * (ARENA_HEIGHT - 180)
      );
    }
  }

  private clearArenaObjects(): void {
    for (let i = 0; i < MAX_NODES; i++) {
      this.nodes[i].active = false;
      this.nodes[i].dissolving = false;
    }
    for (let i = 0; i < MAX_PROJECTILES; i++) {
      this.projectiles[i].active = false;
    }
    for (let i = 0; i < MAX_SHOCKWAVES; i++) {
      this.shockwaves[i].active = false;
    }
    for (let i = 0; i < MAX_ARCS; i++) {
      this.arcs[i].active = false;
    }
    for (let i = 0; i < MAX_FLOATING_TEXTS; i++) {
      this.floatingTexts[i].active = false;
    }
    this.shardPool.reset(true);
    this.audioEvents.length = 0;
    this.destroyedSignals.length = 0;
    this.hitStopTimer = 0;
    this.cameraTrauma = 0;
  }

  startRun(operatorIdOverride?: string, overdriveOverride?: boolean): void {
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

    this.currentOperator =
      OPERATOR_DEFINITION_MAP.get(this.selectedOperatorId) ?? OPERATOR_DEFINITIONS[0];

    this.clearArenaObjects();
    this.runNumber += 1;
    this.phase = RunPhase.ActiveRun;
    this.newlyDiscoveredThisRun = [];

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
    this.pendingChoice = null;
    this.pendingReplacementOffer = null;

    this.activeAttacks = this.currentOperator.startingAttackIds.map((defId) => {
      const inst = createAttackInstance(defId, `atk_${this.nextInstanceSeq++}`);
      const def = ATTACK_DEFINITION_MAP.get(defId);
      if (def) this.recordCodexDiscovery('attacks', def.id, def.name);
      return inst;
    });
    this.passives = [];

    this.recordCodexDiscovery('operators', this.currentOperator.id, this.currentOperator.name);

    // Spawn 4 initial perimeter threats away from Core
    for (let i = 0; i < 4; i++) {
      const arch: NodeArchetype = i === 3 ? 'gold' : 'square';
      this.spawnPerimeterEnemy(arch);
    }
  }

  returnToTitle(): void {
    this.pendingChoice = null;
    this.pendingReplacementOffer = null;
    this.phase = RunPhase.Title;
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
    const edge = Math.floor(this.nextRng() * 4);
    let x = 40;
    let y = 40;
    if (edge === 0) {
      x = 40 + this.nextRng() * (ARENA_WIDTH - 80);
      y = 38;
    } else if (edge === 1) {
      x = ARENA_WIDTH - 38;
      y = 40 + this.nextRng() * (ARENA_HEIGHT - 80);
    } else if (edge === 2) {
      x = 40 + this.nextRng() * (ARENA_WIDTH - 80);
      y = ARENA_HEIGHT - 38;
    } else {
      x = 38;
      y = 40 + this.nextRng() * (ARENA_HEIGHT - 80);
    }
    return this.spawnSpecificNode(archetype, x, y);
  }

  private pickStageArchetype(stage: EncounterStageDef): NodeArchetype {
    const entries = Object.entries(stage.weights) as Array<[NodeArchetype, number]>;
    let sum = 0;
    for (const [, w] of entries) sum += w;
    let roll = this.nextRng() * Math.max(0.001, sum);
    for (const [arch, w] of entries) {
      roll -= w;
      if (roll <= 0) return arch;
    }
    return 'square';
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
      slot.x = Math.max(30, Math.min(ARENA_WIDTH - 30, x));
      slot.y = Math.max(30, Math.min(ARENA_HEIGHT - 30, y));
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
      slot.bossPhase = 1;
      slot.bossShieldTimer = 0;
      slot.bossExposedTimer = 0;
      slot.bossChannelTimer = 0;
      slot.bossShockIcd = 0;
      slot.bossSpawnTimer = 4.5;
      slot.bossEnraged = false;

      if (this.phase === RunPhase.ActiveRun) {
        this.recordCodexDiscovery('enemies', archetype, bp.label);
      }
      return i;
    }
    return -1;
  }

  private spawnBossNullifier(): number {
    const idx = this.spawnSpecificNode('boss_nullifier', CORE_X, 66);
    if (idx >= 0) {
      this.spawnFloatingText(CORE_X, 110, 'BOSS: NULLIFIER SOVEREIGN', '#F43F5E');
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
    this.cameraTrauma = Math.min(1, this.cameraTrauma + amount);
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
    const sw = this.shockwaves[this.shockwaveCursor];
    this.shockwaveCursor = (this.shockwaveCursor + 1) % MAX_SHOCKWAVES;
    sw.active = true;
    sw.x = x;
    sw.y = y;
    sw.startRadius = startRadius;
    sw.endRadius = endRadius;
    sw.thickness = thickness;
    sw.age = 0;
    sw.duration = duration;
    sw.r = r;
    sw.g = g;
    sw.b = b;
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
    const arc = this.arcs[this.arcCursor];
    this.arcCursor = (this.arcCursor + 1) % MAX_ARCS;
    const dx = x2 - x1;
    const dy = y2 - y1;
    const len = Math.hypot(dx, dy) || 1;
    const nx = -dy / len;
    const ny = dx / len;
    const offset = (this.nextRng() - 0.5) * Math.min(28, len * 0.25);

    arc.active = true;
    arc.x1 = x1;
    arc.y1 = y1;
    arc.x2 = x2;
    arc.y2 = y2;
    arc.jitterX = (x1 + x2) * 0.5 + nx * offset;
    arc.jitterY = (y1 + y2) * 0.5 + ny * offset;
    arc.age = 0;
    arc.duration = 0.16;
    arc.r = r;
    arc.g = g;
    arc.b = b;
  }

  private spawnFloatingText(x: number, y: number, text: string, color: string): void {
    const ft = this.floatingTexts[this.floatingTextCursor];
    this.floatingTextCursor = (this.floatingTextCursor + 1) % MAX_FLOATING_TEXTS;
    ft.active = true;
    ft.x = x;
    ft.y = y;
    ft.vy = -34;
    ft.age = 0;
    ft.duration = 0.7;
    ft.text = text;
    ft.color = color;
  }

  private spawnProjectile(
    ptype: 0 | 1 | 2,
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
    colorHex: string
  ): void {
    const slot = this.projectiles[this.projectileCursor];
    this.projectileCursor = (this.projectileCursor + 1) % MAX_PROJECTILES;
    const [r, g, b] = hexToRgbTuple(colorHex);
    slot.active = true;
    slot.ptype = ptype;
    slot.x = x;
    slot.y = y;
    slot.vx = vx;
    slot.vy = vy;
    slot.rotation = ptype === 0 ? Math.atan2(vy, vx) : 0;
    slot.radius = radius;
    slot.damage = damage;
    slot.payload = payload;
    slot.pierceLeft = pierceLeft;
    slot.ricochetLeft = ricochetLeft;
    slot.detonateOnKill = detonateOnKill;
    slot.ownerInstanceId = ownerInstanceId;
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
      this.spawnShockwave(CORE_X, CORE_Y, 28, 220, 4.5, 0.32, 34 / 255, 211 / 255, 238 / 255);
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
    const durMult = 1 + 0.3 * coolantLvl;

    switch (payload) {
      case 'shock':
        node.shockTimer = PAYLOAD_RULES.shock.durationSec * durMult;
        if (node.archetype === 'corruptor') {
          node.tetherChargeSec = Math.max(0, node.tetherChargeSec - 0.55);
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
        node.fireStacks = Math.min(PAYLOAD_RULES.fire.maxStacks, node.fireStacks + 1);
        break;
      case 'corruption':
        node.corruptionTimer = PAYLOAD_RULES.corruption.durationSec * durMult;
        node.corruptionStacks = Math.min(
          PAYLOAD_RULES.corruption.maxStacks,
          node.corruptionStacks + 1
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
      detonateOnKill?: boolean;
      ownerAttack?: AttackInstance;
      allowChainMod?: boolean;
    } = {}
  ): boolean {
    const node = this.nodes[index];
    if (!node.active || node.dissolving) return false;

    const payload = options.payload ?? 'kinetic';
    this.applyStatusFromPayload(index, payload);

    let dmg = rawDamage;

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
        node.corruptionTimer > 0)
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
        120 * this.currentOperator.chainRangeMult,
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

    const shardYield = node.baseShards;
    const overflow = this.shardPool.spawnBurst(node.x, node.y, shardYield, () => this.nextRng());
    if (overflow > 0) {
      this.atRiskShardsThisRun += overflow;
    }

    this.spawnFloatingText(node.x, node.y - 10, `+${shardYield}`, '#FDE68A');
    this.destroyedSignals.push({
      x: node.x,
      y: node.y,
      archetype: node.archetype,
      shardYield,
      xpYield: node.xpYield,
    });
    this.pushAudioEvent({ type: 'shatter', archetype: node.archetype });

    if (!this.reducedMotion && node.hitStopSec > 0) {
      this.hitStopTimer = Math.max(this.hitStopTimer, node.hitStopSec);
    }

    if (node.archetype === 'hex') this.addTrauma(0.12);
    if (node.archetype === 'gold') this.addTrauma(0.14);
    if (node.isElite) {
      this.addTrauma(0.32);
      this.elitesDefeatedThisRun += 1;
      this.extractionWindowSec = 14;
      this.spawnFloatingText(node.x, node.y - 26, 'EXTRACTION OPEN (14s)', '#34D399');
    }

    if (node.isBoss) {
      this.bossDefeatedThisRun = true;
      this.addTrauma(0.5);
      this.finishRun('VICTORY');
      return true;
    }

    this.awardXp(node.xpYield, node.isElite ? 'Elite Bounty' : 'Combat Telemetry');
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
    const visited = new Set<number>([sourceIdx]);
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
        if (visited.has(i)) continue;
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
      visited.add(bestIdx);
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

  triggerOverclockPulse(): boolean {
    if (this.phase !== RunPhase.ActiveRun) return false;
    if (this.pendingChoice !== null || this.pendingReplacementOffer !== null) return false;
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

    const radius = Math.round(this.getEffectiveScannerRadius() * 1.65);
    const basePulse = this.activeAttacks.find((a) => a.delivery === 'pulse')?.damage ?? 12;
    const damage = Math.round(
      basePulse * 2.35 * this.currentOperator.overclockDamageMult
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
      34 / 255,
      211 / 255,
      238 / 255
    );
    this.addTrauma(0.36);
    this.pushAudioEvent({ type: 'overclock' });

    let anyShattered = false;
    for (let i = 0; i < MAX_NODES; i++) {
      const node = this.nodes[i];
      if (!node.active || node.dissolving) continue;
      const dist = Math.hypot(node.x - this.cursorX, node.y - this.cursorY);
      if (dist <= radius + node.radius) {
        const shattered = this.applyDamageToNode(i, damage, {
          payload,
          isPulseOrChain: true,
          isShatterHit: true,
          detonateOnKill: true,
        });
        if (shattered) anyShattered = true;
      }
    }

    if (anyShattered && !this.reducedMotion) {
      this.hitStopTimer = Math.max(this.hitStopTimer, 0.025);
    }

    return true;
  }

  private stepAttacks(simDt: number): void {
    let totalDroneSlotOffset = 0;

    for (let aIdx = 0; aIdx < this.activeAttacks.length; aIdx++) {
      const atk = this.activeAttacks[aIdx];

      // Drone orbits update continuously
      if (atk.delivery === 'drone') {
        const orbitR = atk.fusionRecipeId === 'evo_tesla_escorts' ? 145 : 172;
        const speed = atk.fusionRecipeId === 'evo_tesla_escorts' ? 1.35 : 0.95;
        const count = Math.min(6, Math.max(1, atk.droneCount));
        for (let d = 0; d < count && totalDroneSlotOffset + d < MAX_DRONES; d++) {
          const slot = this.drones[totalDroneSlotOffset + d];
          slot.angle =
            (slot.angle + speed * simDt) % (Math.PI * 2);
          // Spread drones evenly when first spun up
          const phaseAngle = slot.angle + (d * Math.PI * 2) / count;
          slot.x = CORE_X + Math.cos(phaseAngle) * orbitR;
          slot.y = CORE_Y + Math.sin(phaseAngle) * (orbitR * 0.65);
        }

        atk.cooldownTimer -= simDt;
        if (atk.cooldownTimer <= 0) {
          atk.cooldownTimer += atk.cooldownSec;
          const scanR = atk.radius * this.currentOperator.droneAndMineRadiusMult;
          for (let d = 0; d < count && totalDroneSlotOffset + d < MAX_DRONES; d++) {
            const slot = this.drones[totalDroneSlotOffset + d];
            for (let i = 0; i < MAX_NODES; i++) {
              const node = this.nodes[i];
              if (!node.active || node.dissolving) continue;
              if (Math.hypot(node.x - slot.x, node.y - slot.y) <= scanR + node.radius) {
                this.applyDamageToNode(i, atk.damage, {
                  payload: atk.payload,
                  detonateOnKill: atk.modifiers.includes('mod_detonate'),
                  ownerAttack: atk,
                  allowChainMod: true,
                });
                if (atk.chainJumps > 0) {
                  this.triggerChainArcs(
                    i,
                    atk.chainJumps,
                    155 * this.currentOperator.chainRangeMult,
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

      atk.cooldownTimer -= simDt;
      if (atk.cooldownTimer > 0) continue;
      atk.cooldownTimer += atk.cooldownSec;

      const ignoreArmor = atk.modifiers.includes('mod_pierce');
      const detonateOnKill = atk.modifiers.includes('mod_detonate');
      const hasOrbit = atk.modifiers.includes('mod_orbit');

      if (atk.delivery === 'pulse') {
        const effR =
          atk.radius * this.currentOperator.scannerRadiusMult * this.research.scannerRadiusMult;
        const dmg = atk.damage * this.currentOperator.scannerDamageMult;
        let hitAny = false;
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
            if (Math.hypot(node.x - CORE_X, node.y - CORE_Y) <= effR * 1.1 + node.radius) {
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
        const range = atk.radius * this.currentOperator.chainRangeMult;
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
        const effR = atk.radius;
        const [r, g, b] = hexToRgbTuple(atk.colorHex);
        this.spawnShockwave(this.cursorX, this.cursorY, 12, effR, 3.6, 0.26, r, g, b);
        const isSingularity = atk.fusionRecipeId === 'evo_singularity_virus';
        for (let i = 0; i < MAX_NODES; i++) {
          const node = this.nodes[i];
          if (!node.active || node.dissolving) continue;
          const dx = node.x - this.cursorX;
          const dy = node.y - this.cursorY;
          const dist = Math.hypot(dx, dy) || 1;
          if (dist <= effR + node.radius) {
            if (!node.isBoss) {
              const push = isSingularity ? -18 : 26;
              node.x = Math.max(30, Math.min(ARENA_WIDTH - 30, node.x + (dx / dist) * push));
              node.y = Math.max(30, Math.min(ARENA_HEIGHT - 30, node.y + (dy / dist) * push));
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
        const count = Math.max(1, atk.projectileCount);
        const spread = count > 1 ? 0.22 : 0;
        const pierce = ignoreArmor ? 2 : 0;
        const rico = atk.modifiers.includes('mod_ricochet') ? 2 : 0;
        for (let p = 0; p < count; p++) {
          const offset = count === 1 ? 0 : (p - (count - 1) * 0.5) * spread;
          const ang = baseAngle + offset;
          this.spawnProjectile(
            0,
            CORE_X,
            CORE_Y,
            Math.cos(ang) * atk.projectileSpeed,
            Math.sin(ang) * atk.projectileSpeed,
            atk.radius,
            atk.damage,
            atk.payload,
            pierce,
            rico,
            detonateOnKill,
            atk.instanceId,
            2.4,
            atk.colorHex
          );
        }
      } else if (atk.delivery === 'mine') {
        const mineCount = atk.modifiers.includes('mod_split') ? 2 : 1;
        const effR = atk.radius * this.currentOperator.droneAndMineRadiusMult;
        for (let m = 0; m < mineCount; m++) {
          const ox = m === 0 ? 0 : (this.nextRng() - 0.5) * 34;
          const oy = m === 0 ? 0 : (this.nextRng() - 0.5) * 34;
          this.spawnProjectile(
            1,
            Math.max(40, Math.min(ARENA_WIDTH - 40, this.cursorX + ox)),
            Math.max(40, Math.min(ARENA_HEIGHT - 40, this.cursorY + oy)),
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
            atk.colorHex
          );
        }
      } else if (atk.delivery === 'aura') {
        const effR = atk.radius;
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

    this.droneSoA.count = Math.min(MAX_DRONES, totalDroneSlotOffset);
  }

  private stepProjectiles(simDt: number): void {
    for (let i = 0; i < MAX_PROJECTILES; i++) {
      const p = this.projectiles[i];
      if (!p.active) continue;
      p.age += simDt;
      if (p.age >= p.duration) {
        p.active = false;
        continue;
      }

      const owner = this.activeAttacks.find((a) => a.instanceId === p.ownerInstanceId);

      if (p.ptype === 0) {
        // Aimed Dart
        p.x += p.vx * simDt;
        p.y += p.vy * simDt;
        p.rotation = Math.atan2(p.vy, p.vx);

        if (p.x < 10 || p.x > ARENA_WIDTH - 10) {
          if (p.ricochetLeft > 0) {
            p.ricochetLeft--;
            p.vx = -p.vx;
            p.x = Math.max(10, Math.min(ARENA_WIDTH - 10, p.x));
          } else {
            p.active = false;
            continue;
          }
        }
        if (p.y < 10 || p.y > ARENA_HEIGHT - 10) {
          if (p.ricochetLeft > 0) {
            p.ricochetLeft--;
            p.vy = -p.vy;
            p.y = Math.max(10, Math.min(ARENA_HEIGHT - 10, p.y));
          } else {
            p.active = false;
            continue;
          }
        }

        for (let nIdx = 0; nIdx < MAX_NODES; nIdx++) {
          const node = this.nodes[nIdx];
          if (!node.active || node.dissolving) continue;
          if (Math.hypot(node.x - p.x, node.y - p.y) <= p.radius + node.radius) {
            this.applyDamageToNode(nIdx, p.damage, {
              payload: p.payload,
              ignoreArmor: owner?.modifiers.includes('mod_pierce'),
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
        for (let nIdx = 0; nIdx < MAX_NODES; nIdx++) {
          const node = this.nodes[nIdx];
          if (!node.active || node.dissolving) continue;
          if (Math.hypot(node.x - p.x, node.y - p.y) <= p.radius * 0.55 + node.radius) {
            triggered = true;
            break;
          }
        }
        if (triggered) {
          this.spawnShockwave(p.x, p.y, 10, p.radius, 3.5, 0.25, p.r, p.g, p.b);
          for (let nIdx = 0; nIdx < MAX_NODES; nIdx++) {
            const node = this.nodes[nIdx];
            if (!node.active || node.dissolving) continue;
            if (Math.hypot(node.x - p.x, node.y - p.y) <= p.radius + node.radius) {
              this.applyDamageToNode(nIdx, p.damage, {
                payload: p.payload,
                detonateOnKill: p.detonateOnKill,
                ownerAttack: owner,
              });
            }
          }
          p.active = false;
        }
      }
    }
  }

  // ---------------- XP, Choices & Fusion ----------------

  private awardXp(rawXp: number, sourceLabel: string): void {
    const salvageLvl = this.getPassiveLevel('pas_salvage_magnet');
    const xpMult = 1 + 0.25 * salvageLvl;
    this.runXp += Math.round(rawXp * xpMult);

    if (this.runXp >= this.xpToNext && this.pendingChoice === null) {
      this.runXp -= this.xpToNext;
      this.runLevel += 1;
      this.xpToNext = xpForLevel(this.runLevel);
      this.pendingChoice = {
        levelReached: this.runLevel,
        offers: this.generateChoiceOffers(),
        rerollsRemaining: this.rerollsRemaining,
        sourceLabel,
      };
      this.pushAudioEvent({ type: 'level_up' });
    }
  }

  private generateChoiceOffers(excludeTitles?: ReadonlySet<string>): RunChoiceOffer[] {
    const candidates: RunChoiceOffer[] = [];
    const ownedDefIds = new Set(this.activeAttacks.map((a) => a.definitionId));
    const hasFreeSlot = this.activeAttacks.length < this.currentOperator.maxActiveSlots;

    // 1. New unlocked attacks (not already owned)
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
          : `Loadout full (${this.activeAttacks.length}/${this.currentOperator.maxActiveSlots}): requires replacing or fusing a slot.`,
        accentHex: def.colorHex,
        attackDefId: def.id,
        requiresReplacement: !hasFreeSlot,
      });
    }

    // 2. Upgrade existing attacks
    for (const inst of this.activeAttacks) {
      candidates.push({
        offerId: `off_${this.offerSeq++}`,
        kind: 'upgrade_attack',
        title: `Upgrade ${inst.name} (Lv ${inst.level + 1})`,
        subtitle: `${inst.delivery.toUpperCase()} · +24% DMG · -7% CD`,
        pros: `Raises base damage (${inst.damage} → ${Math.round(inst.damage * 1.24 + 2)}) and reach.`,
        tradeOff: 'Improves existing slot instead of adding new coverage.',
        accentHex: inst.colorHex,
        targetInstanceId: inst.instanceId,
      });
    }

    // 3. Payload infusions onto kinetic or replaceable attacks
    const statuses: StatusPayloadType[] = ['shock', 'freeze', 'fire', 'corruption'];
    for (const inst of this.activeAttacks) {
      for (const st of statuses) {
        if (inst.payload === st) continue;
        const rule = PAYLOAD_RULES[st];
        candidates.push({
          offerId: `off_${this.offerSeq++}`,
          kind: 'apply_payload',
          title: `Infuse ${inst.name}: ${rule.name}`,
          subtitle: `PAYLOAD OVERRIDE → ${rule.name.toUpperCase()}`,
          pros: rule.summary,
          tradeOff:
            inst.payload !== 'kinetic'
              ? `Replaces current ${inst.payload} payload on ${inst.name}.`
              : `Uses your level-up choice on status utility instead of raw burst.`,
          accentHex: rule.colorHex,
          targetInstanceId: inst.instanceId,
          payload: st,
        });
      }
    }

    // 4. Behavior modifiers onto compatible owned attacks
    for (const inst of this.activeAttacks) {
      if (inst.modifiers.length >= 3) continue;
      for (const mod of MODIFIER_DEFINITIONS) {
        if (!this.research.unlockedModifierIds.has(mod.id)) continue;
        if (!mod.compatibleDeliveries.includes(inst.delivery)) continue;
        if (inst.modifiers.includes(mod.id)) continue;
        candidates.push({
          offerId: `off_${this.offerSeq++}`,
          kind: 'apply_modifier',
          title: `${mod.name} → ${inst.name}`,
          subtitle: `MODIFIER (${inst.modifiers.length}/3)`,
          pros: mod.description,
          tradeOff: mod.tradeOff,
          accentHex: '#38BDF8',
          targetInstanceId: inst.instanceId,
          modifierId: mod.id,
        });
      }
    }

    // 5. Passives respecting maxPassiveSlots
    const canAddPassive = this.passives.length < this.currentOperator.maxPassiveSlots;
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
          subtitle: `PASSIVE SLOT (${this.passives.length + 1}/${this.currentOperator.maxPassiveSlots})`,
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

    // Prefer diverse offer categories first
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

    // Fallback emergency utility if candidate pool ever shrinks below 3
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

    if (offer.kind === 'new_attack' && offer.attackDefId) {
      const def = ATTACK_DEFINITION_MAP.get(offer.attackDefId);
      if (!def) return { ok: false, error: 'Unknown attack definition.' };

      if (this.activeAttacks.length >= this.currentOperator.maxActiveSlots) {
        if (
          typeof replaceSlotIndex !== 'number' ||
          replaceSlotIndex < 0 ||
          replaceSlotIndex >= this.activeAttacks.length
        ) {
          this.pendingReplacementOffer = offer;
          return { ok: false, needsReplacement: true };
        }
        const newInst = createAttackInstance(def.id, `atk_${this.nextInstanceSeq++}`);
        this.activeAttacks[replaceSlotIndex] = newInst;
        this.recordCodexDiscovery('attacks', def.id, def.name);
      } else {
        const newInst = createAttackInstance(def.id, `atk_${this.nextInstanceSeq++}`);
        this.activeAttacks.push(newInst);
        this.recordCodexDiscovery('attacks', def.id, def.name);
      }
    } else if (offer.kind === 'upgrade_attack' && offer.targetInstanceId) {
      const target = this.activeAttacks.find((a) => a.instanceId === offer.targetInstanceId);
      if (!target) return { ok: false, error: 'Target attack slot missing.' };
      upgradeAttackInstance(target);
    } else if (offer.kind === 'apply_payload' && offer.targetInstanceId && offer.payload) {
      const target = this.activeAttacks.find((a) => a.instanceId === offer.targetInstanceId);
      if (!target) return { ok: false, error: 'Target attack slot missing.' };
      applyPayloadToAttack(target, offer.payload);
    } else if (offer.kind === 'apply_modifier' && offer.targetInstanceId && offer.modifierId) {
      const target = this.activeAttacks.find((a) => a.instanceId === offer.targetInstanceId);
      if (!target) return { ok: false, error: 'Target attack slot missing.' };
      applyModifierToAttack(target, offer.modifierId);
    } else if (offer.kind === 'passive' && offer.passiveId) {
      const pDef = PASSIVE_DEFINITION_MAP.get(offer.passiveId);
      if (!pDef) return { ok: false, error: 'Unknown passive.' };
      const existing = this.passives.find((p) => p.id === pDef.id);
      if (existing) {
        existing.level = Math.min(existing.maxLevel, existing.level + 1);
      } else if (this.passives.length < this.currentOperator.maxPassiveSlots) {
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
    const res = fuseAttackInstances(
      atkA,
      atkB,
      `atk_${this.nextInstanceSeq++}`,
      this.currentOperator.minFusionLevel,
      this.research.unlockedRecipeIds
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
      this.activeAttacks.length < this.currentOperator.maxActiveSlots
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
      this.victories += 1;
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
    this.bestNodesCleared = Math.max(this.bestNodesCleared, this.nodesClearedThisRun);
    this.bestShardsInRun = Math.max(this.bestShardsInRun, banked);

    this.lastRunSummary = {
      runNumber: this.runNumber,
      outcome,
      stageReached: ENCOUNTER_STAGES[this.stageIndex].stage,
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
    };

    this.pendingChoice = null;
    this.pendingReplacementOffer = null;
    this.phase = RunPhase.RunSummary;
  }

  // ---------------- Simulation Tick ----------------

  step(rawDt: number): void {
    const dt = Math.min(Math.max(rawDt, 0.001), 0.05);
    this.shakeTime += dt;

    // Real-dt visual recovery
    this.cameraTrauma = Math.max(0, this.cameraTrauma - 2.4 * dt);
    if (this.coreFlashTimer > 0) this.coreFlashTimer = Math.max(0, this.coreFlashTimer - dt);

    for (let i = 0; i < MAX_SHOCKWAVES; i++) {
      const sw = this.shockwaves[i];
      if (!sw.active) continue;
      sw.age += dt;
      if (sw.age >= sw.duration) sw.active = false;
    }

    for (let i = 0; i < MAX_ARCS; i++) {
      const arc = this.arcs[i];
      if (!arc.active) continue;
      arc.age += dt;
      if (arc.age >= arc.duration) arc.active = false;
    }

    for (let i = 0; i < MAX_FLOATING_TEXTS; i++) {
      const ft = this.floatingTexts[i];
      if (!ft.active) continue;
      ft.age += dt;
      ft.y += ft.vy * dt;
      if (ft.age >= ft.duration) ft.active = false;
    }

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

    // Freeze simulation cleanly when paused in choice/replacement prompt or hit-stop
    if (this.pendingChoice !== null || this.pendingReplacementOffer !== null) {
      return;
    }

    let simDt = dt;
    if (this.hitStopTimer > 0) {
      this.hitStopTimer = Math.max(0, this.hitStopTimer - dt);
      simDt = 0;
    }

    if (this.phase === RunPhase.Title) {
      this.stepAmbientTitleKinematics(simDt);
      return;
    }

    if (this.phase !== RunPhase.ActiveRun || simDt <= 0) return;

    this.overclockCooldownRemaining = Math.max(0, this.overclockCooldownRemaining - simDt);
    if (this.coreShieldTimer > 0) this.coreShieldTimer = Math.max(0, this.coreShieldTimer - simDt);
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

    // Encounter Director progression
    const currentStage = ENCOUNTER_STAGES[this.stageIndex];
    this.stageTimerSec = Math.max(0, this.stageTimerSec - simDt);

    if (!currentStage.isBossStage && this.stageTimerSec <= 0) {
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
          this.spawnPerimeterEnemy(nextStage.eliteArchetype);
          this.pushAudioEvent({ type: 'elite_spawn' });
        }
        if (nextStage.isBossStage) {
          this.spawnBossNullifier();
        }
      }
    }

    // Stage wave spawning
    const spawnInterval = this.overdriveEnabled
      ? currentStage.spawnIntervalSec * 0.85
      : currentStage.spawnIntervalSec;
    this.spawnTimer += simDt;
    while (this.spawnTimer >= spawnInterval) {
      this.spawnTimer -= spawnInterval;
      if (this.countLivingNodes() < currentStage.maxConcurrent) {
        const arch = this.pickStageArchetype(currentStage);
        this.spawnPerimeterEnemy(arch);
      }
    }

    // Step enemy AI, status DoTs, Core collisions, Corruptor tethers, and Boss phases
    this.stepActiveEnemies(simDt);
    if (this.phase !== RunPhase.ActiveRun) return;

    // Step modular attacks & projectiles
    this.stepAttacks(simDt);
    this.stepProjectiles(simDt);
    if (this.phase !== RunPhase.ActiveRun) return;

    // Shard Pool physics & vacuum
    this.shardPool.step(
      simDt,
      this.cursorX,
      this.cursorY,
      this.getEffectiveVacuumRadius(),
      this.shardStepResult
    );
    if (this.shardStepResult.collectedValue > 0) {
      this.atRiskShardsThisRun += this.shardStepResult.collectedValue;
      // Salvager operator shard-heal proc
      if (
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
    const margin = 34;
    for (let i = 0; i < MAX_NODES; i++) {
      const node = this.nodes[i];
      if (!node.active || node.dissolving) continue;
      node.phase += simDt;
      node.rotation += node.rotSpeed * simDt;
      node.x += node.vx * simDt;
      node.y += node.vy * simDt;
      if (node.x < margin || node.x > ARENA_WIDTH - margin) node.vx = -node.vx;
      if (node.y < margin || node.y > ARENA_HEIGHT - margin) node.vy = -node.vy;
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
      node.rotation += node.rotSpeed * simDt;

      // Update status timers & DoTs
      if (node.shockTimer > 0) node.shockTimer = Math.max(0, node.shockTimer - simDt);
      if (node.freezeTimer > 0) node.freezeTimer = Math.max(0, node.freezeTimer - simDt);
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

      const toCoreX = CORE_X - node.x;
      const toCoreY = CORE_Y - node.y;
      const distToCore = Math.hypot(toCoreX, toCoreY) || 1;
      const bp = BreachStatDomain.getNodeBlueprint(node.archetype);
      const baseSpd = bp.moveSpeed * (this.overdriveEnabled ? 1.15 : 1) * slowMult;

      if (node.archetype === 'square' || node.archetype === 'hex' || node.isElite) {
        // Advance toward Breach Core with gentle tactical weave
        const nx = toCoreX / distToCore;
        const ny = toCoreY / distToCore;
        const weave = node.archetype === 'square' ? Math.sin(node.phase * 2.2) * 14 : 0;
        node.vx = nx * baseSpd - ny * weave;
        node.vy = ny * baseSpd + nx * weave;
        if (vortexActive && !node.isElite) {
          node.vx += nx * 10;
          node.vy += ny * 10;
        }
        node.x += node.vx * simDt;
        node.y += node.vy * simDt;

        if (distToCore <= CORE_RADIUS + node.radius * 0.72) {
          const isSwarm = node.archetype === 'square';
          const label = node.isElite
            ? `${bp.label} breached the Core`
            : `${bp.label} collided with the Core`;
          node.active = false;
          this.applyCoreDamage(node.coreDamage, label, isSwarm);
          if (this.phase !== RunPhase.ActiveRun) return;
          continue;
        }
      } else if (node.archetype === 'gold') {
        // Flee cursor & siphon arena shards; warp out after 15s
        const dxC = node.x - this.cursorX;
        const dyC = node.y - this.cursorY;
        const distCursor = Math.hypot(dxC, dyC);
        if (distCursor < 135 && distCursor > 1e-4) {
          node.vx += (dxC / distCursor) * 190 * simDt;
          node.vy += (dyC / distCursor) * 190 * simDt;
        }
        const spd = Math.hypot(node.vx, node.vy);
        const cap = 92 * slowMult;
        if (spd > cap && spd > 0) {
          node.vx = (node.vx / spd) * cap;
          node.vy = (node.vy / spd) * cap;
        }
        node.x += node.vx * simDt;
        node.y += node.vy * simDt;

        if (node.x < 32 || node.x > ARENA_WIDTH - 32) node.vx = -node.vx;
        if (node.y < 32 || node.y > ARENA_HEIGHT - 32) node.vy = -node.vy;
        node.x = Math.max(32, Math.min(ARENA_WIDTH - 32, node.x));
        node.y = Math.max(32, Math.min(ARENA_HEIGHT - 32, node.y));

        const siphoned = this.shardPool.siphonNearestShard(node.x, node.y, 28);
        if (siphoned > 0) {
          node.baseShards += siphoned;
          node.hp = Math.min(node.maxHp, node.hp + 4);
          this.spawnFloatingText(node.x, node.y - 12, 'SIPHONED!', '#F59E0B');
        }
        if (node.ageSec >= 15) {
          node.active = false;
          continue;
        }
      } else if (node.archetype === 'corruptor') {
        // Orbit Core at ~195px and channel Corruption Tether
        const targetR = 195;
        const radialErr = distToCore - targetR;
        const nx = toCoreX / distToCore;
        const ny = toCoreY / distToCore;
        node.vx = -ny * baseSpd * 0.9 + nx * radialErr * 0.7;
        node.vy = nx * baseSpd * 0.9 + ny * radialErr * 0.7;
        node.x = Math.max(32, Math.min(ARENA_WIDTH - 32, node.x + node.vx * simDt));
        node.y = Math.max(32, Math.min(ARENA_HEIGHT - 32, node.y + node.vy * simDt));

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
      } else if (node.isBoss) {
        this.stepBossBehavior(i, node, simDt, slowMult);
        if (this.phase !== RunPhase.ActiveRun) return;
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
      this.spawnFloatingText(boss.x, boss.y - 36, `PHASE ${boss.bossPhase} · EXPOSED!`, '#67E8F9');
      this.pushAudioEvent({ type: 'boss_phase' });
      this.spawnPerimeterEnemy('corruptor');
    }

    // Orbit around Core
    const orbitR = boss.bossPhase === 3 ? 160 : 192;
    const orbitSpd = (boss.bossPhase === 3 ? 0.92 : 0.56) * slowMult;
    const ang = Math.atan2(boss.y - CORE_Y, boss.x - CORE_X) + orbitSpd * simDt;
    boss.x = CORE_X + Math.cos(ang) * orbitR;
    boss.y = CORE_Y + Math.sin(ang) * (orbitR * 0.72);

    // Shield vs Exposed cycle in Phase 2/3
    if (boss.bossExposedTimer > 0) {
      boss.bossExposedTimer = Math.max(0, boss.bossExposedTimer - simDt);
    } else if (boss.bossShieldTimer > 0) {
      boss.bossShieldTimer = Math.max(0, boss.bossShieldTimer - simDt);
      if (boss.bossShieldTimer <= 0) {
        boss.bossExposedTimer = 3.0;
        this.spawnFloatingText(boss.x, boss.y - 30, 'SHIELD DOWN · EXPOSED', '#67E8F9');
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
      // Periodic swarm summon
      boss.bossSpawnTimer -= simDt;
      if (boss.bossSpawnTimer <= 0) {
        boss.bossSpawnTimer = boss.bossPhase === 3 ? 5.0 : 7.0;
        this.spawnPerimeterEnemy('square');
      }
    }

    void bossIdx;
  }

  // ---------------- Render Frame & Snapshots ----------------

  getRenderFrame(): EngineRenderFrame {
    let nCount = 0;
    let tetherCount = 0;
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
        node.archetype === 'corruptor'
          ? Math.min(1, node.corruptorContactSec / 0.45)
          : 0;
      this.nodeSoA.dissolving[nCount] = node.dissolving ? 1 : 0;
      this.nodeSoA.shocked[nCount] = node.shockTimer > 0 ? 1 : 0;
      this.nodeSoA.frozen[nCount] = node.freezeTimer > 0 ? 1 : 0;
      this.nodeSoA.burning[nCount] = node.fireTimer > 0 ? 1 : 0;
      this.nodeSoA.corrupted[nCount] = node.corruptionTimer > 0 ? 1 : 0;
      this.nodeSoA.isElite[nCount] = node.isElite ? 1 : 0;
      this.nodeSoA.isBoss[nCount] = node.isBoss ? 1 : 0;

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

      if (!node.dissolving && node.archetype === 'corruptor' && node.tetherChargeSec > 0.05) {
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
      this.nodeSoA.rotation[nCount] = this.shakeTime * 0.6;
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
      this.nodeSoA.isElite[nCount] = 0;
      this.nodeSoA.isBoss[nCount] = 0;
      if (this.coreFlashTimer > 0) {
        this.nodeSoA.r[nCount] = 1;
        this.nodeSoA.g[nCount] = 80 / 255;
        this.nodeSoA.b[nCount] = 95 / 255;
      } else {
        this.nodeSoA.r[nCount] = 34 / 255;
        this.nodeSoA.g[nCount] = 211 / 255;
        this.nodeSoA.b[nCount] = 238 / 255;
      }
      nCount++;
    }

    this.nodeSoA.count = nCount;
    this.tetherSoA.count = tetherCount;

    this.shardPool.fillSoA(this.shardSoA);

    // Projectiles & Mines
    let pCount = 0;
    for (let i = 0; i < MAX_PROJECTILES; i++) {
      const p = this.projectiles[i];
      if (!p.active) continue;
      this.projectileSoA.x[pCount] = p.x;
      this.projectileSoA.y[pCount] = p.y;
      this.projectileSoA.rotation[pCount] = p.rotation;
      this.projectileSoA.radius[pCount] = p.ptype === 1 ? 11 : p.radius;
      this.projectileSoA.r[pCount] = p.r;
      this.projectileSoA.g[pCount] = p.g;
      this.projectileSoA.b[pCount] = p.b;
      this.projectileSoA.ptype[pCount] = p.ptype;
      pCount++;
    }
    this.projectileSoA.count = pCount;

    // Shockwaves
    let swCount = 0;
    for (let i = 0; i < MAX_SHOCKWAVES; i++) {
      const sw = this.shockwaves[i];
      if (!sw.active) continue;
      const t = Math.min(1, sw.age / sw.duration);
      const easeOut = 1 - Math.pow(1 - t, 3);
      this.shockwaveSoA.x[swCount] = sw.x;
      this.shockwaveSoA.y[swCount] = sw.y;
      this.shockwaveSoA.radius[swCount] = sw.startRadius + (sw.endRadius - sw.startRadius) * easeOut;
      this.shockwaveSoA.thickness[swCount] = sw.thickness * (1 - t * 0.45);
      this.shockwaveSoA.r[swCount] = sw.r;
      this.shockwaveSoA.g[swCount] = sw.g;
      this.shockwaveSoA.b[swCount] = sw.b;
      this.shockwaveSoA.alpha[swCount] = 1 - t;
      swCount++;
    }
    this.shockwaveSoA.count = swCount;

    // Arcs
    let arcCount = 0;
    for (let i = 0; i < MAX_ARCS; i++) {
      const arc = this.arcs[i];
      if (!arc.active) continue;
      const t = Math.min(1, arc.age / arc.duration);
      this.arcSoA.x1[arcCount] = arc.x1;
      this.arcSoA.y1[arcCount] = arc.y1;
      this.arcSoA.x2[arcCount] = arc.x2;
      this.arcSoA.y2[arcCount] = arc.y2;
      this.arcSoA.jitterX[arcCount] = arc.jitterX;
      this.arcSoA.jitterY[arcCount] = arc.jitterY;
      this.arcSoA.r[arcCount] = arc.r;
      this.arcSoA.g[arcCount] = arc.g;
      this.arcSoA.b[arcCount] = arc.b;
      this.arcSoA.alpha[arcCount] = 1 - t;
      arcCount++;
    }
    this.arcSoA.count = arcCount;

    // Drones SoA positions
    if (this.phase === RunPhase.ActiveRun) {
      let dWrite = 0;
      for (const atk of this.activeAttacks) {
        if (atk.delivery !== 'drone') continue;
        const count = Math.min(6, Math.max(1, atk.droneCount));
        for (let d = 0; d < count && dWrite < MAX_DRONES; d++) {
          const slot = this.drones[dWrite];
          this.droneSoA.x[dWrite] = slot.x;
          this.droneSoA.y[dWrite] = slot.y;
          this.droneSoA.radius[dWrite] = atk.radius * this.currentOperator.droneAndMineRadiusMult;
          this.droneSoA.angle[dWrite] = slot.angle;
          dWrite++;
        }
      }
      this.droneSoA.count = dWrite;
    } else {
      this.droneSoA.count = 0;
    }

    // Floating Texts
    let ftCount = 0;
    for (let i = 0; i < MAX_FLOATING_TEXTS; i++) {
      const ft = this.floatingTexts[i];
      if (!ft.active) continue;
      const t = Math.min(1, ft.age / ft.duration);
      this.floatingTextSoA.x[ftCount] = ft.x;
      this.floatingTextSoA.y[ftCount] = ft.y;
      this.floatingTextSoA.alpha[ftCount] = 1 - t * t;
      this.floatingTextSoA.text[ftCount] = ft.text;
      this.floatingTextSoA.color[ftCount] = ft.color;
      ftCount++;
    }
    this.floatingTextSoA.count = ftCount;

    const shakeStrength = this.reducedMotion
      ? 0
      : this.cameraTrauma * this.cameraTrauma * 12 * (this.screenShakePct / 100);
    this.renderFrame.phase = this.phase;
    this.renderFrame.shakeX = Math.sin(this.shakeTime * 57.3) * shakeStrength;
    this.renderFrame.shakeY = Math.cos(this.shakeTime * 71.1) * shakeStrength;
    this.renderFrame.cursorX = this.cursorX;
    this.renderFrame.cursorY = this.cursorY;
    this.renderFrame.scannerRadius = this.getEffectiveScannerRadius();
    this.renderFrame.vacuumRadius = this.getEffectiveVacuumRadius();

    const ocCd = this.getEffectiveOverclockCooldown();
    this.renderFrame.overclockReadyRatio =
      ocCd > 0 ? Math.max(0, 1 - this.overclockCooldownRemaining / ocCd) : 1;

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
      stageNumber: stage.stage,
      stageTitle: stage.title,
      stageSubtitle: stage.subtitle,
      stageTimeRemainingSec: this.stageTimerSec,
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
      activeAttacks: this.activeAttacks.map((a) => ({
        ...a,
        modifiers: [...a.modifiers],
      })),
      maxActiveSlots: this.currentOperator.maxActiveSlots,
      passives: this.passives.map((p) => ({ ...p })),
      maxPassiveSlots: this.currentOperator.maxPassiveSlots,
      minFusionLevel: this.currentOperator.minFusionLevel,
      pendingChoice: this.pendingChoice
        ? {
            ...this.pendingChoice,
            offers: this.pendingChoice.offers.map((o) => ({ ...o })),
          }
        : null,
      pendingReplacementOffer: this.pendingReplacementOffer
        ? { ...this.pendingReplacementOffer }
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
