import type { NodeArchetype } from '../domain/breachDomain';
import type { SignalAudioEvent } from '../engine/signalBreacherEngine';
import { AudioAssetBank } from './audioAssetBank';

export class SynthAudio {
  private ctx: AudioContext | null = null;
  private readonly bank = new AudioAssetBank();
  private masterVolume = 0.75;
  private sfxVolume = 0.85;
  private muted = false;

  private lastPickupMs = -Infinity;
  private lastTickMs = -Infinity;
  private readonly lastWeaponSfxMs = new Map<string, number>();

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
    this.bank.preload(this.ctx);
  }

  private tryPlayBankWithThrottle(key: string, peakGain: number, minGapMs = 0, jitter = 0.04): boolean {
    if (!this.ctx || peakGain <= 0.001) return false;
    if (minGapMs > 0) {
      const now = performance.now();
      const prev = this.lastWeaponSfxMs.get(key) ?? -Infinity;
      if (now - prev < minGapMs) return true; // Intentionally throttled without harsh double trigger
      this.lastWeaponSfxMs.set(key, now);
    }
    return this.bank.playSample(this.ctx, key, peakGain, jitter);
  }

  processEvents(events: readonly SignalAudioEvent[]): void {
    if (events.length === 0) return;
    const gainScale = this.getEffectiveGain();
    if (gainScale <= 0.001) return;

    for (let i = 0; i < events.length; i++) {
      this.dispatchEvent(events[i], gainScale);
    }
  }

  private dispatchEvent(evt: SignalAudioEvent, gainScale: number): void {
    switch (evt.type) {
      case 'pickup':
        this.playPickup(evt.semitone, gainScale);
        break;
      case 'pulse_tick':
        this.playPulseTick(evt.pitchStep, gainScale);
        break;
      case 'overclock':
        if (!this.tryPlayBankWithThrottle('overclock', 0.48 * gainScale, 60, 0.03)) {
          this.playHeavySweep(220, 42, 0.18, 0.18 * gainScale);
        }
        break;
      case 'rail_dart_shot':
        if (!this.tryPlayBankWithThrottle('rail_dart_shot', 0.24 * gainScale, 65, 0.05)) {
          this.playHeavySweep(520, 140, 0.06, 0.055 * gainScale);
        }
        break;
      case 'cryo_shatter':
        if (!this.tryPlayBankWithThrottle('cryo_shatter', 0.34 * gainScale, 75, 0.05)) {
          this.playChimeSequence([1174.66, 880], 0.03, 0.55 * gainScale);
        }
        break;
      case 'arc_zap':
        if (!this.tryPlayBankWithThrottle('arc_zap', 0.28 * gainScale, 70, 0.06)) {
          this.playHeavySweep(760, 210, 0.065, 0.075 * gainScale);
        }
        break;
      case 'null_mine_detonate':
        if (!this.tryPlayBankWithThrottle('null_mine_detonate', 0.42 * gainScale, 80, 0.04)) {
          this.playHeavySweep(155, 36, 0.2, 0.2 * gainScale);
        }
        break;
      case 'turret_shot':
        if (!this.tryPlayBankWithThrottle('turret_shot', 0.22 * gainScale, 80, 0.06)) {
          this.playHeavySweep(420, 165, 0.045, 0.045 * gainScale);
        }
        break;
      case 'beam_hum':
        if (!this.tryPlayBankWithThrottle('beam_hum', 0.25 * gainScale, 110, 0.04)) {
          this.playHeavySweep(310, 290, 0.1, 0.05 * gainScale);
        }
        break;
      case 'mortar_blast':
        if (!this.tryPlayBankWithThrottle('mortar_blast', 0.36 * gainScale, 90, 0.04)) {
          this.playHeavySweep(135, 32, 0.2, 0.16 * gainScale);
        }
        break;
      case 'paint_lock':
        if (!this.tryPlayBankWithThrottle('paint_lock', 0.22 * gainScale, 140, 0.03)) {
          this.playChimeSequence([1320], 0.025, 0.18 * gainScale);
        }
        break;
      case 'chaos_overclock':
        if (!this.tryPlayBankWithThrottle('chaos_overclock', 0.5 * gainScale, 75, 0.03)) {
          this.playHeavySweep(260, 38, 0.24, 0.22 * gainScale);
        }
        break;
      case 'shatter':
        if (!this.tryPlayBankWithThrottle('shatter', 0.28 * gainScale, 45, 0.08)) {
          this.playShatter(evt.archetype, gainScale);
        }
        break;
      case 'corruptor_drain':
        if (!this.tryPlayBankWithThrottle('corruptor_drain', 0.32 * gainScale, 110, 0.04)) {
          this.playHeavySweep(140, 38, 0.18, 0.22 * gainScale);
        }
        break;
      case 'core_hit':
        if (!this.tryPlayBankWithThrottle('core_hit', 0.42 * gainScale, 90, 0.04)) {
          this.playHeavySweep(120, 36, 0.22, 0.25 * gainScale);
        }
        break;
      case 'core_critical':
        if (!this.tryPlayBankWithThrottle('core_critical', 0.38 * gainScale, 450, 0)) {
          this.playChimeSequence([311.13, 277.18], 0.09, gainScale);
        }
        break;
      case 'level_up':
        if (!this.tryPlayBankWithThrottle('level_up', 0.45 * gainScale, 250, 0)) {
          this.playChimeSequence([440, 554.37, 659.25], 0.05, gainScale);
        }
        break;
      case 'fusion':
        if (!this.tryPlayBankWithThrottle('fusion', 0.5 * gainScale, 250, 0)) {
          this.playChimeSequence([523.25, 659.25, 783.99, 1046.5], 0.055, gainScale);
        }
        break;
      case 'extraction_open':
        if (!this.tryPlayBankWithThrottle('extraction_open', 0.45 * gainScale, 400, 0)) {
          this.playChimeSequence([440, 659.25, 880], 0.06, gainScale);
        }
        break;
      case 'elite_spawn':
        if (!this.tryPlayBankWithThrottle('elite_spawn', 0.44 * gainScale, 400, 0)) {
          this.playHeavySweep(95, 210, 0.26, 0.16 * gainScale);
        }
        break;
      case 'boss_phase':
        if (!this.tryPlayBankWithThrottle('boss_phase', 0.5 * gainScale, 300, 0)) {
          this.playHeavySweep(165, 42, 0.34, 0.22 * gainScale);
        }
        break;
      case 'victory':
        if (!this.tryPlayBankWithThrottle('victory', 0.46 * gainScale, 400, 0)) {
          this.playChimeSequence([523.25, 659.25, 783.99, 1046.5], 0.065, gainScale);
        }
        break;
      case 'defeat':
        if (!this.tryPlayBankWithThrottle('defeat', 0.46 * gainScale, 400, 0)) {
          this.playChimeSequence([392, 329.63, 261.63], 0.09, gainScale);
        }
        break;
      case 'comms_blip':
        if (!this.tryPlayBankWithThrottle('comms_blip', 0.36 * gainScale, 120, 0.02)) {
          this.playCommsBlip(gainScale);
        }
        break;
      case 'bolt_intercept':
        if (!this.tryPlayBankWithThrottle('bolt_intercept', 0.24 * gainScale, 55, 0.05)) {
          this.playHeavySweep(620, 240, 0.07, 0.085 * gainScale);
        }
        break;
    }
  }

  /** Plays a crisp two-tone radio transmission blip fallback for Story Beats. */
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
    if (this.bank.playSample(this.ctx, 'upgrade_purchase', 0.36 * gainScale, 0.02)) return;
    if (this.bank.playSample(this.ctx, 'comms_blip', 0.34 * gainScale, 0.03)) return;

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
