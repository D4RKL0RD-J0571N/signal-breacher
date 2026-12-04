// Hybrid Music Flow OST Streamer + Procedural 3-Style Web Audio Sequencer
import type { RunOutcome } from '../engine/signalBreacherEngine';
import { clamp } from '../utils/math';
import {
  getOstTrackDef,
  OST_TRACKS,
  resolveOstTrackForMood,
  type OstTrackDef,
  type OstTrackId,
} from './ostRegistry';

export type MusicStyleId = 'music_flow_ost' | 'cyber_synthwave' | 'retro_arcade' | 'deep_ambient';
export type MusicMood = 'title' | 'combat' | 'boss' | 'critical' | 'summary' | 'credits';

const SYNTHWAVE_BASS_HZ = [55, 55, 65.41, 73.42, 55, 55, 82.41, 73.42]; // A1-C2-D2-E2
const SYNTHWAVE_ARP_HZ = [220, 261.63, 329.63, 392, 440, 392, 329.63, 293.66];
const ARCADE_LEAD_HZ = [440, 523.25, 659.25, 523.25, 587.33, 659.25, 783.99, 659.25];
const AMBIENT_CHORD_HZ = [110, 164.81, 220, 261.63, 329.63];

/** Normalizes arbitrary input into a supported MusicStyleId. */
export function sanitizeMusicStyle(raw: unknown): MusicStyleId {
  if (
    raw === 'music_flow_ost' ||
    raw === 'retro_arcade' ||
    raw === 'deep_ambient' ||
    raw === 'cyber_synthwave'
  ) {
    return raw;
  }
  return 'music_flow_ost';
}

/**
 * Multi-style adaptive soundtrack controller combining full Music Flow OST MP3 streaming,
 * manual Credits/Studio OST jukebox playback, and deterministic Web Audio procedural synthesis.
 */
export class MusicEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private filterNode: BiquadFilterNode | null = null;
  private timerId: number | null = null;

  private audioEl: HTMLAudioElement | null = null;
  private activeOstSrc: string | null = null;
  private ostUnlocked = false;
  private manualOstTrackId: OstTrackId | null = null;
  private manualOstPaused = false;
  private onOstTrackEndedCb: ((nextTrackId: OstTrackId) => void) | null = null;

  private style: MusicStyleId = 'music_flow_ost';
  private mood: MusicMood = 'title';
  private summaryOutcome: RunOutcome | null = null;
  private masterVolume = 0.75;
  private musicVolume = 0.55;
  private muted = false;
  private paused = false;
  private stepIdx = 0;
  private nextStepTime = 0;

  setStyle(style: MusicStyleId): void {
    this.style = style;
    this.syncOutputs();
  }

  setMood(mood: MusicMood, summaryOutcome: RunOutcome | null = this.summaryOutcome): void {
    this.mood = mood;
    this.summaryOutcome = summaryOutcome;
    this.syncOutputs();
  }

  setPaused(paused: boolean): void {
    this.paused = paused;
    this.syncOutputs();
  }

  setLevels(masterVolume: number, musicVolume: number, muted: boolean): void {
    this.masterVolume = clamp(masterVolume, 0, 1);
    this.musicVolume = clamp(musicVolume, 0, 1);
    this.muted = muted;
    this.syncOutputs();
  }

  /** Selects or clears manual Jukebox OST playback (used in Credits & Studio). */
  setManualOstTrack(trackId: OstTrackId | null, paused = false): void {
    this.manualOstTrackId = trackId;
    this.manualOstPaused = paused;
    this.syncOutputs();
  }

  setOnOstTrackEnded(cb: ((nextTrackId: OstTrackId) => void) | null): void {
    this.onOstTrackEndedCb = cb;
  }

  /** Returns the currently playing or target OST track definition for UI readouts. */
  getActiveOstTrack(): OstTrackDef {
    if (this.manualOstTrackId) return getOstTrackDef(this.manualOstTrackId);
    return resolveOstTrackForMood(this.mood, this.summaryOutcome);
  }

  isManualOstActive(): boolean {
    return this.manualOstTrackId !== null;
  }

  /** Lazily initializes Web Audio sequencer & unlocks HTMLAudio OST streaming after user gesture. */
  unlock(): void {
    if (typeof window === 'undefined') return;
    this.ostUnlocked = true;
    this.ensureAudioElement();
    this.ensureSynthContext();
    this.syncOutputs();
    this.startLoop();
  }

  private ensureAudioElement(): void {
    if (this.audioEl || typeof Audio === 'undefined') return;
    const el = new Audio();
    el.preload = 'metadata';
    el.loop = true;
    el.onended = () => {
      if (!this.manualOstTrackId) return;
      const idx = OST_TRACKS.findIndex((t) => t.id === this.manualOstTrackId);
      const next = OST_TRACKS[(idx + 1) % OST_TRACKS.length];
      this.manualOstTrackId = next.id;
      this.onOstTrackEndedCb?.(next.id);
      this.syncOutputs();
    };
    this.audioEl = el;
  }

  private ensureSynthContext(): void {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') {
        void this.ctx.resume().catch(() => {});
      }
      return;
    }
    const Ctor =
      window.AudioContext ??
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!Ctor) return;
    try {
      const ctx = new Ctor();
      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = 1800;
      const gain = ctx.createGain();
      gain.gain.value = 0;
      filter.connect(gain);
      gain.connect(ctx.destination);
      this.ctx = ctx;
      this.filterNode = filter;
      this.masterGain = gain;
      this.nextStepTime = ctx.currentTime + 0.05;
    } catch {
      this.ctx = null;
    }
  }

  private shouldUseOstStream(): boolean {
    return this.manualOstTrackId !== null || this.style === 'music_flow_ost';
  }

  private getTargetOstVolume(): number {
    if (this.muted) return 0;
    const base = this.masterVolume * this.musicVolume * 0.78;
    const moodMult =
      this.mood === 'boss' || this.mood === 'critical'
        ? 1.0
        : this.mood === 'title' || this.mood === 'summary'
          ? 0.72
          : 0.9;
    const pauseMult = this.paused && this.manualOstTrackId === null && this.mood !== 'credits' ? 0.35 : 1.0;
    return clamp(base * moodMult * pauseMult, 0, 1);
  }

  private getTargetSynthGain(): number {
    if (this.muted || this.shouldUseOstStream()) return 0;
    const base = this.masterVolume * this.musicVolume * 0.24;
    const moodMult =
      this.mood === 'boss' || this.mood === 'critical'
        ? 1.15
        : this.mood === 'title' || this.mood === 'summary'
          ? 0.72
          : 1.0;
    const pauseMult = this.paused ? 0.42 : 1.0;
    return base * moodMult * pauseMult;
  }

  private syncOutputs(): void {
    this.syncSynthGain();
    this.syncOstElement();
  }

  private syncOstElement(): void {
    const el = this.audioEl;
    if (!el) return;
    const wantOst = this.ostUnlocked && this.shouldUseOstStream();
    if (!wantOst || (this.manualOstTrackId !== null && this.manualOstPaused)) {
      if (!el.paused) el.pause();
      return;
    }

    const track = this.getActiveOstTrack();
    el.loop = this.manualOstTrackId === null;
    el.volume = this.getTargetOstVolume();

    if (this.activeOstSrc !== track.src) {
      this.activeOstSrc = track.src;
      el.src = track.src;
      el.currentTime = 0;
    }

    if (el.volume > 0.001 && el.paused) {
      void el.play().catch(() => {});
    } else if (el.volume <= 0.001 && !el.paused) {
      el.pause();
    }
  }

  private syncSynthGain(): void {
    if (!this.ctx || !this.masterGain || !this.filterNode) return;
    const now = this.ctx.currentTime;
    this.masterGain.gain.setTargetAtTime(this.getTargetSynthGain(), now, 0.08);
    const cutoff =
      this.style === 'deep_ambient'
        ? 850
        : this.mood === 'boss' || this.mood === 'critical'
          ? 2800
          : this.mood === 'title' || this.mood === 'credits'
            ? 1250
            : 2100;
    this.filterNode.frequency.setTargetAtTime(cutoff, now, 0.12);
  }

  private startLoop(): void {
    if (this.timerId !== null || typeof window === 'undefined') return;
    this.timerId = window.setInterval(() => this.scheduleAhead(), 35);
  }

  private getStepDurationSec(): number {
    const intensityBoost = this.mood === 'boss' || this.mood === 'critical' ? 12 : 0;
    const titleSlow = this.mood === 'title' || this.mood === 'summary' || this.mood === 'credits' ? -10 : 0;
    const baseBpm =
      this.style === 'retro_arcade' ? 132 : this.style === 'deep_ambient' ? 76 : 112;
    const bpm = Math.max(60, baseBpm + intensityBoost + titleSlow);
    return 60 / bpm / 4;
  }

  private scheduleAhead(): void {
    if (!this.ctx || !this.filterNode || this.ctx.state !== 'running') return;
    if (this.getTargetSynthGain() <= 0.001) {
      this.nextStepTime = this.ctx.currentTime + 0.05;
      return;
    }

    const stepDur = this.getStepDurationSec();
    while (this.nextStepTime < this.ctx.currentTime + 0.12) {
      this.triggerStep(this.stepIdx, this.nextStepTime, stepDur);
      this.nextStepTime += stepDur;
      this.stepIdx = (this.stepIdx + 1) % 32;
    }
  }

  private triggerStep(step: number, when: number, stepDur: number): void {
    if (this.style === 'cyber_synthwave') {
      this.scheduleSynthwaveStep(step, when, stepDur);
    } else if (this.style === 'retro_arcade') {
      this.scheduleArcadeStep(step, when, stepDur);
    } else if (this.style === 'deep_ambient') {
      this.scheduleAmbientStep(step, when, stepDur);
    }
  }

  private scheduleSynthwaveStep(step: number, when: number, stepDur: number): void {
    const barIdx = Math.floor(step / 4) % SYNTHWAVE_BASS_HZ.length;
    if (step % 2 === 0) {
      this.playTone(SYNTHWAVE_BASS_HZ[barIdx], 'sawtooth', when, stepDur * 1.5, 0.34);
    }
    if (this.mood !== 'title' && (step % 2 === 1 || this.mood === 'boss' || this.mood === 'critical')) {
      const arpHz = SYNTHWAVE_ARP_HZ[(step + (this.mood === 'boss' ? 2 : 0)) % SYNTHWAVE_ARP_HZ.length];
      this.playTone(arpHz, 'triangle', when, stepDur * 0.9, 0.16);
    }
    if (step % 8 === 0) {
      this.playTone(SYNTHWAVE_BASS_HZ[barIdx] * 4, 'sine', when, stepDur * 6, 0.12);
    }
  }

  private scheduleArcadeStep(step: number, when: number, stepDur: number): void {
    const bassHz = SYNTHWAVE_BASS_HZ[Math.floor(step / 4) % SYNTHWAVE_BASS_HZ.length];
    if (step % 2 === 0) {
      this.playTone(bassHz * (step % 4 === 2 ? 2 : 1), 'triangle', when, stepDur * 1.1, 0.32);
    }
    if (this.mood !== 'title' || step % 4 === 0) {
      const leadHz = ARCADE_LEAD_HZ[step % ARCADE_LEAD_HZ.length];
      const mult = this.mood === 'boss' || this.mood === 'critical' ? 1.25 : 1;
      this.playTone(leadHz * mult, 'square', when, stepDur * 0.72, 0.11);
    }
  }

  private scheduleAmbientStep(step: number, when: number, stepDur: number): void {
    if (step % 8 === 0) {
      const root = AMBIENT_CHORD_HZ[Math.floor(step / 8) % AMBIENT_CHORD_HZ.length];
      this.playTone(root, 'sine', when, stepDur * 7.5, 0.24);
      this.playTone(root * 1.5, 'triangle', when, stepDur * 6.5, 0.12);
    }
    if ((this.mood === 'boss' || this.mood === 'critical') && step % 4 === 0) {
      this.playTone(73.42, 'sine', when, stepDur * 2.2, 0.26);
    }
  }

  private playTone(
    freq: number,
    type: OscillatorType,
    when: number,
    durSec: number,
    peakGain: number
  ): void {
    if (!this.ctx || !this.filterNode) return;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, when);
    gain.gain.setValueAtTime(0.0001, when);
    gain.gain.linearRampToValueAtTime(peakGain, when + 0.014);
    gain.gain.exponentialRampToValueAtTime(0.0001, when + Math.max(0.04, durSec));
    osc.connect(gain);
    gain.connect(this.filterNode);
    osc.start(when);
    osc.stop(when + Math.max(0.05, durSec + 0.02));
  }

  /** Stops the sequencer loop, pauses any active OST stream, and closes AudioContext cleanly. */
  destroy(): void {
    if (this.timerId !== null && typeof window !== 'undefined') {
      window.clearInterval(this.timerId);
      this.timerId = null;
    }
    if (this.audioEl) {
      this.audioEl.pause();
      this.audioEl.src = '';
      this.audioEl = null;
    }
    if (this.ctx) {
      void this.ctx.close().catch(() => {});
      this.ctx = null;
      this.masterGain = null;
      this.filterNode = null;
    }
  }
}
