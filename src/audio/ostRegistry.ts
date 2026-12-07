// Data-driven Music Flow OST, Stinger & SFX Asset Registry

export type OstTrackId =
  | 'ost_01_title_carbon'
  | 'ost_02_combat_pulse'
  | 'ost_03_critical_alarm'
  | 'ost_04_boss_sovereign'
  | 'ost_05_victory_theme'
  | 'ost_06_defeat_theme'
  | 'ost_07_extraction_horizon'
  | 'ost_08_fusion_ascendant'
  | 'ost_09_level_surge'
  | 'ost_10_sovereign_phase';

export interface OstTrackDef {
  id: OstTrackId;
  trackNumber: string;
  title: string;
  contextLabel: string;
  durationLabel: string;
  src: string;
}

export const OST_TRACKS: readonly OstTrackDef[] = [
  {
    id: 'ost_01_title_carbon',
    trackNumber: '01',
    title: 'AEGIS-9 Command Carbon',
    contextLabel: 'Title Shell',
    durationLabel: '2:51',
    src: './assets/audio/ost/ost_01_title_carbon.mp3',
  },
  {
    id: 'ost_02_combat_pulse',
    trackNumber: '02',
    title: 'Orbital Breach Pulse',
    contextLabel: 'Active Sectors',
    durationLabel: '2:48',
    src: './assets/audio/ost/ost_02_combat_pulse.mp3',
  },
  {
    id: 'ost_03_critical_alarm',
    trackNumber: '03',
    title: 'Reactor Meltdown Protocol',
    contextLabel: 'Core Critical',
    durationLabel: '2:49',
    src: './assets/audio/ost/ost_03_critical_alarm.mp3',
  },
  {
    id: 'ost_04_boss_sovereign',
    trackNumber: '04',
    title: 'Nullifier Sovereign',
    contextLabel: 'Sector 06 Boss',
    durationLabel: '2:53',
    src: './assets/audio/ost/ost_04_boss_sovereign.mp3',
  },
  {
    id: 'ost_05_victory_theme',
    trackNumber: '05',
    title: 'Horizon Cleared',
    contextLabel: 'Run Victory',
    durationLabel: '0:59',
    src: './assets/audio/ost/ost_05_victory_theme.mp3',
  },
  {
    id: 'ost_06_defeat_theme',
    trackNumber: '06',
    title: 'Core Compromised',
    contextLabel: 'Run Defeat',
    durationLabel: '0:55',
    src: './assets/audio/ost/ost_06_defeat_theme.mp3',
  },
  {
    id: 'ost_07_extraction_horizon',
    trackNumber: '07',
    title: 'Relay Extraction',
    contextLabel: 'Sector 03 Extract',
    durationLabel: '0:52',
    src: './assets/audio/ost/ost_07_extraction_horizon.mp3',
  },
  {
    id: 'ost_08_fusion_ascendant',
    trackNumber: '08',
    title: 'Singularity Synthesis',
    contextLabel: 'Fusion Lab',
    durationLabel: '1:04',
    src: './assets/audio/ost/ost_08_fusion_ascendant.mp3',
  },
  {
    id: 'ost_09_level_surge',
    trackNumber: '09',
    title: 'Telemetry Surge',
    contextLabel: 'Research / Draft',
    durationLabel: '0:58',
    src: './assets/audio/ost/ost_09_level_surge.mp3',
  },
  {
    id: 'ost_10_sovereign_phase',
    trackNumber: '10',
    title: 'Armored Overdrive',
    contextLabel: 'Credits / Bonus',
    durationLabel: '1:04',
    src: './assets/audio/ost/ost_10_sovereign_phase.mp3',
  },
];

export const AUDIO_STINGER_URLS: Readonly<Record<string, readonly string[]>> = {
  level_up: ['./assets/audio/stingers/level_up.mp3'],
  fusion: ['./assets/audio/stingers/fusion_evo.mp3'],
  boss_phase: ['./assets/audio/stingers/boss_phase.mp3'],
  extraction_open: ['./assets/audio/stingers/extraction_open.mp3'],
  victory: ['./assets/audio/stingers/victory.mp3'],
  defeat: ['./assets/audio/stingers/defeat.mp3'],
};

export const AUDIO_SFX_URLS: Readonly<Record<string, readonly string[]>> = {
  overclock: ['./assets/audio/sfx/overclock_blast.mp3'],
  arc_zap: ['./assets/audio/sfx/arc_zap.mp3'],
  cryo_shatter: ['./assets/audio/sfx/cryo_shatter.mp3'],
  null_mine_detonate: ['./assets/audio/sfx/null_mine_detonate.mp3'],
  rail_dart_shot: ['./assets/audio/sfx/rail_dart_shot.mp3'],
  comms_blip: ['./assets/audio/sfx/story_comms.mp3'],
  bolt_intercept: ['./assets/audio/sfx/void_bolt_intercept.mp3'],
  turret_shot: ['./assets/audio/sfx/turret_shot.mp3'],
  beam_hum: ['./assets/audio/sfx/beam_hum.mp3'],
  mortar_blast: ['./assets/audio/sfx/mortar_blast.mp3'],
  paint_lock: ['./assets/audio/sfx/paint_lock.mp3'],
  chaos_overclock: ['./assets/audio/sfx/chaos_overclock.mp3'],
  shatter: ['./assets/audio/sfx/shatter.mp3'],
  corruptor_drain: ['./assets/audio/sfx/corruptor_drain.mp3'],
  core_hit: ['./assets/audio/sfx/core_hit.mp3'],
  core_critical: ['./assets/audio/sfx/core_critical.mp3'],
  elite_spawn: ['./assets/audio/sfx/elite_spawn.mp3'],
  upgrade_purchase: ['./assets/audio/sfx/upgrade_purchase.mp3'],
};

/** Looks up an OST track definition cleanly by id, defaulting to Track 01. */
export function getOstTrackDef(id: OstTrackId | string | null | undefined): OstTrackDef {
  return OST_TRACKS.find((t) => t.id === id) ?? OST_TRACKS[0];
}

/** Resolves the matching Music Flow OST track for live run mood & optional outcome. */
export function resolveOstTrackForMood(
  mood: 'title' | 'combat' | 'boss' | 'critical' | 'summary' | 'credits',
  summaryOutcome?: 'VICTORY' | 'DEFEAT' | 'EXTRACTION' | null
): OstTrackDef {
  if (mood === 'boss') return getOstTrackDef('ost_04_boss_sovereign');
  if (mood === 'critical') return getOstTrackDef('ost_03_critical_alarm');
  if (mood === 'combat') return getOstTrackDef('ost_02_combat_pulse');
  if (mood === 'credits') return getOstTrackDef('ost_10_sovereign_phase');
  if (mood === 'summary') {
    if (summaryOutcome === 'VICTORY') return getOstTrackDef('ost_05_victory_theme');
    if (summaryOutcome === 'DEFEAT') return getOstTrackDef('ost_06_defeat_theme');
    return getOstTrackDef('ost_07_extraction_horizon');
  }
  return getOstTrackDef('ost_01_title_carbon');
}
