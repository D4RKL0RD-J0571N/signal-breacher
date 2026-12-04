import type { NodeArchetype } from '../domain/breachDomain';
import type { SignalAudioEvent } from '../engine/signalBreacherEngine';

export class SynthAudio {
  private ctx: AudioContext | null = null;
  private masterVolume = 0.75;
  private sfxVolume = 0.85;
  private muted = false;

  private lastPickupMs = -Infinity;
  private lastTickMs = -Infinity;

  setLevels(masterVolume: number, sfxVolume: number, muted: boolean): void {
    this.masterVolume = Math.max(0, Math.min(1, masterVolume));
    this.sfxVolume = Math.max(0, Math.min(1, sfxVolume));
    this.muted = muted;
  }

  private getEffectiveGain(): number {
    if (this.muted) return 0;
    return this.masterVolume * this.sfxVolume;
  }

  unlock(): void {
    if (typeof window === 'undefined') return;
    if (!this.ctx) {
      const Ctor =
        window.AudioContext ??
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!Ctor) return;
      try {
        this.ctx = new Ctor();
      } catch {
        this.ctx = null;
        return;
      }
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume().catch(() => {});
    }
  }

  processEvents(events: readonly SignalAudioEvent[]): void {
    if (events.length === 0) return;
    const gainScale = this.getEffectiveGain();
    if (gainScale <= 0.001) return;

    for (let i = 0; i < events.length; i++) {
      const evt = events[i];
      switch (evt.type) {
        case 'pickup':
          this.playPickup(evt.semitone, gainScale);
          break;
        case 'pulse_tick':
          this.playPulseTick(evt.pitchStep, gainScale);
          break;
        case 'overclock':
          this.playHeavySweep(220, 42, 0.18, 0.18 * gainScale);
          break;
        case 'shatter':
          this.playShatter(evt.archetype, gainScale);
          break;
        case 'corruptor_drain':
          this.playHeavySweep(140, 38, 0.18, 0.22 * gainScale);
          break;
        case 'core_hit':
          this.playHeavySweep(120, 36, 0.22, 0.25 * gainScale);
          break;
        case 'core_critical':
          this.playChimeSequence([311.13, 277.18], 0.09, gainScale);
          break;
        case 'level_up':
          this.playChimeSequence([440, 554.37, 659.25], 0.05, gainScale);
          break;
        case 'fusion':
          this.playChimeSequence([523.25, 659.25, 783.99, 1046.5], 0.055, gainScale);
          break;
        case 'elite_spawn':
          this.playHeavySweep(95, 210, 0.26, 0.16 * gainScale);
          break;
        case 'boss_phase':
          this.playHeavySweep(165, 42, 0.34, 0.22 * gainScale);
          break;
        case 'victory':
          this.playChimeSequence([523.25, 659.25, 783.99, 1046.5], 0.065, gainScale);
          break;
        case 'defeat':
          this.playChimeSequence([392, 329.63, 261.63], 0.09, gainScale);
          break;
        case 'comms_blip':
          this.playCommsBlip(gainScale);
          break;
        case 'bolt_intercept':
          this.playHeavySweep(620, 240, 0.07, 0.085 * gainScale);
          break;
      }
    }
  }

  /** Plays a crisp two-tone radio transmission blip for Story Beats. */
  private playCommsBlip(gainScale: number): void {
    if (!this.ctx || gainScale <= 0.001) return;
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(780, t);
    osc.frequency.setValueAtTime(1040, t + 0.03);
    gain.gain.setValueAtTime(0.075 * gainScale, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.085);
    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(t);
    osc.stop(t + 0.09);
  }

  playPickup(semitoneStep: number, gainScale = this.getEffectiveGain()): void {
    if (!this.ctx || gainScale <= 0.001) return;
    const nowMs = performance.now();
    if (nowMs - this.lastPickupMs < 35) return;
    this.lastPickupMs = nowMs;

    const t = this.ctx.currentTime;
    const freq = 523.25 * Math.pow(2, Math.min(12, Math.max(0, semitoneStep)) / 12);

    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, t);
    osc.frequency.exponentialRampToValueAtTime(freq * 1.25, t + 0.075);

    gain.gain.setValueAtTime(Math.max(0.001, 0.1 * gainScale), t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.09);

    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(t);
    osc.stop(t + 0.095);
  }

  playPulseTick(pitchStep: number, gainScale = this.getEffectiveGain()): void {
    if (!this.ctx || gainScale <= 0.001) return;
    const nowMs = performance.now();
    if (nowMs - this.lastTickMs < 45) return;
    this.lastTickMs = nowMs;

    const t = this.ctx.currentTime;
    const freq = 360 * Math.pow(1.045, Math.min(14, Math.max(0, pitchStep)));

    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(freq, t);
    osc.frequency.exponentialRampToValueAtTime(freq * 1.15, t + 0.045);

    gain.gain.setValueAtTime(Math.max(0.001, 0.055 * gainScale), t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.055);

    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(t);
    osc.stop(t + 0.06);
  }

  playUpgradePurchase(): void {
    this.unlock();
    const gainScale = this.getEffectiveGain();
    if (!this.ctx || gainScale <= 0.001) return;
    const t = this.ctx.currentTime;

    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(440, t);
    osc.frequency.exponentialRampToValueAtTime(880, t + 0.09);
    gain.gain.setValueAtTime(0.11 * gainScale, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.11);

    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(t);
    osc.stop(t + 0.12);
  }

  private playShatter(archetype: NodeArchetype, gainScale: number): void {
    if (archetype === 'hex') {
      this.playHeavySweep(175, 40, 0.16, 0.14 * gainScale);
    } else if (archetype === 'gold') {
      this.playHeavySweep(260, 72, 0.13, 0.12 * gainScale);
    } else {
      this.playHeavySweep(150, 46, 0.11, 0.09 * gainScale);
    }
  }

  private playHeavySweep(startHz: number, endHz: number, durSec: number, peakGain: number): void {
    if (!this.ctx || peakGain <= 0.001) return;
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(startHz, t);
    osc.frequency.exponentialRampToValueAtTime(Math.max(24, endHz), t + durSec);

    gain.gain.setValueAtTime(Math.max(0.001, peakGain), t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + durSec);

    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(t);
    osc.stop(t + durSec + 0.01);
  }

  private playChimeSequence(notes: number[], spacingSec: number, gainScale: number): void {
    if (!this.ctx || gainScale <= 0.001) return;
    const t = this.ctx.currentTime;
    for (let i = 0; i < notes.length; i++) {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      const start = t + i * spacingSec;
      osc.type = 'sine';
      osc.frequency.setValueAtTime(notes[i], start);
      gain.gain.setValueAtTime(0.095 * gainScale, start);
      gain.gain.exponentialRampToValueAtTime(0.001, start + 0.22);
      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(start);
      osc.stop(start + 0.23);
    }
  }

  destroy(): void {
    if (this.ctx) {
      void this.ctx.close().catch(() => {});
      this.ctx = null;
    }
  }
}
