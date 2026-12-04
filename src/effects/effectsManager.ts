// Zero-GC Visual Effects Manager: Particles, Shockwaves, Arcs, Floating Texts, Hit-Stop & Trauma
import { clamp } from '../utils/math';
import type {
  FloatingTextView,
  LightningArcFxView,
  ParticleFxView,
  ShockwaveFxView,
} from './effectsTypes';

export const MAX_SHOCKWAVES = 64;
export const MAX_ARCS = 96;
export const MAX_FLOATING_TEXTS = 64;
export const MAX_PARTICLES = 256;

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

interface ParticleSlot {
  active: boolean;
  x: number;
  y: number;
  vx: number;
  vy: number;
  drag: number;
  radius: number;
  age: number;
  duration: number;
  r: number;
  g: number;
  b: number;
}

/**
 * Manages all pooled transient VFX, camera shake trauma, and hit-stop without per-frame allocations.
 */
export class EffectsManager {
  readonly shockwaveSoA: ShockwaveFxView = {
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

  readonly arcSoA: LightningArcFxView = {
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

  readonly floatingTextSoA: FloatingTextView = {
    count: 0,
    x: new Float32Array(MAX_FLOATING_TEXTS),
    y: new Float32Array(MAX_FLOATING_TEXTS),
    alpha: new Float32Array(MAX_FLOATING_TEXTS),
    text: new Array<string>(MAX_FLOATING_TEXTS).fill(''),
    color: new Array<string>(MAX_FLOATING_TEXTS).fill('#F59E0B'),
  };

  readonly particleSoA: ParticleFxView = {
    count: 0,
    x: new Float32Array(MAX_PARTICLES),
    y: new Float32Array(MAX_PARTICLES),
    radius: new Float32Array(MAX_PARTICLES),
    r: new Float32Array(MAX_PARTICLES),
    g: new Float32Array(MAX_PARTICLES),
    b: new Float32Array(MAX_PARTICLES),
    alpha: new Float32Array(MAX_PARTICLES),
  };

  private readonly shockwaves: ShockwaveSlot[];
  private readonly arcs: ArcSlot[];
  private readonly floatingTexts: FloatingTextSlot[];
  private readonly particles: ParticleSlot[];

  private shockwaveCursor = 0;
  private arcCursor = 0;
  private floatingTextCursor = 0;
  private particleCursor = 0;

  private hitStopTimer = 0;
  private cameraTrauma = 0;
  private shakeTime = 0;
  private reducedMotion = false;
  private screenShakePct = 100;
  private particleDensity = 1.0;

  constructor() {
    this.shockwaves = Array.from({ length: MAX_SHOCKWAVES }, () => ({
      active: false, x: 0, y: 0, startRadius: 10, endRadius: 80,
      thickness: 3, age: 0, duration: 0.25, r: 0.13, g: 0.83, b: 0.93,
    }));
    this.arcs = Array.from({ length: MAX_ARCS }, () => ({
      active: false, x1: 0, y1: 0, x2: 0, y2: 0, jitterX: 0, jitterY: 0,
      age: 0, duration: 0.16, r: 0.4, g: 0.91, b: 0.98,
    }));
    this.floatingTexts = Array.from({ length: MAX_FLOATING_TEXTS }, () => ({
      active: false, x: 0, y: 0, vy: -34, age: 0, duration: 0.7,
      text: '', color: '#F59E0B',
    }));
    this.particles = Array.from({ length: MAX_PARTICLES }, () => ({
      active: false, x: 0, y: 0, vx: 0, vy: 0, drag: 3.5,
      radius: 2.8, age: 0, duration: 0.42, r: 0.13, g: 0.83, b: 0.93,
    }));
  }

  /** Clears all active effects, hit-stop, and trauma counters. */
  reset(): void {
    for (let i = 0; i < MAX_SHOCKWAVES; i++) this.shockwaves[i].active = false;
    for (let i = 0; i < MAX_ARCS; i++) this.arcs[i].active = false;
    for (let i = 0; i < MAX_FLOATING_TEXTS; i++) this.floatingTexts[i].active = false;
    for (let i = 0; i < MAX_PARTICLES; i++) this.particles[i].active = false;
    this.hitStopTimer = 0;
    this.cameraTrauma = 0;
  }

  /** Updates motion accessibility, shake intensity, and particle density preferences. */
  setPreferences(reducedMotion: boolean, screenShakePct: number, particleDensity = 1): void {
    this.reducedMotion = reducedMotion;
    this.screenShakePct = clamp(screenShakePct, 0, 100);
    this.particleDensity = clamp(particleDensity, 0, 1.5);
  }

  isReducedMotion(): boolean {
    return this.reducedMotion;
  }

  getCameraTrauma(): number {
    return this.cameraTrauma;
  }

  getShakeTime(): number {
    return this.shakeTime;
  }

  /** Computes current camera shake offset (0,0 when reducedMotion is enabled). */
  getShakeOffset(): { x: number; y: number } {
    if (this.reducedMotion) return { x: 0, y: 0 };
    const strength =
      this.cameraTrauma * this.cameraTrauma * 12 * (this.screenShakePct / 100);
    return {
      x: Math.sin(this.shakeTime * 57.3) * strength,
      y: Math.cos(this.shakeTime * 71.1) * strength,
    };
  }

  /** Adds trauma clamped to [0, 1]. */
  addTrauma(amount: number): void {
    this.cameraTrauma = Math.min(1, this.cameraTrauma + Math.max(0, amount));
  }

  /** Triggers crisp hit-stop freeze if reducedMotion is disabled. */
  triggerHitStop(sec: number): void {
    if (!this.reducedMotion && sec > 0) {
      this.hitStopTimer = Math.max(this.hitStopTimer, sec);
    }
  }

  /** Spawns an expanding radial shockwave ring. */
  spawnShockwave(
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

  /** Spawns a jagged 2-segment lightning arc between two points. */
  spawnArc(
    x1: number,
    y1: number,
    x2: number,
    y2: number,
    rng: () => number,
    r = 103 / 255,
    g = 232 / 255,
    b = 249 / 255
  ): void {
    const arc = this.arcs[this.arcCursor];
    this.arcCursor = (this.arcCursor + 1) % MAX_ARCS;
    const dx = x2 - x1;
    const dy = y2 - y1;
    const len = Math.hypot(dx, dy) || 1;
    const offset = (rng() - 0.5) * Math.min(28, len * 0.25);

    arc.active = true;
    arc.x1 = x1;
    arc.y1 = y1;
    arc.x2 = x2;
    arc.y2 = y2;
    arc.jitterX = (x1 + x2) * 0.5 + (-dy / len) * offset;
    arc.jitterY = (y1 + y2) * 0.5 + (dx / len) * offset;
    arc.age = 0;
    arc.duration = 0.16;
    arc.r = r;
    arc.g = g;
    arc.b = b;
  }

  /** Spawns a rising floating combat/shard label. */
  spawnFloatingText(x: number, y: number, text: string, color: string): void {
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

  /** Spawns a deterministic radial particle spark burst scaled by particleDensity. */
  spawnParticleBurst(
    x: number,
    y: number,
    baseCount: number,
    speedMin: number,
    speedMax: number,
    r: number,
    g: number,
    b: number,
    rng: () => number,
    radius = 2.8
  ): void {
    if (this.reducedMotion || this.particleDensity <= 0.01) return;
    const count = Math.max(1, Math.round(baseCount * this.particleDensity));
    for (let i = 0; i < count; i++) {
      const slot = this.particles[this.particleCursor];
      this.particleCursor = (this.particleCursor + 1) % MAX_PARTICLES;
      const ang = rng() * Math.PI * 2;
      const spd = speedMin + rng() * (speedMax - speedMin);
      slot.active = true;
      slot.x = x;
      slot.y = y;
      slot.vx = Math.cos(ang) * spd;
      slot.vy = Math.sin(ang) * spd;
      slot.drag = 3.2;
      slot.radius = radius * (0.75 + rng() * 0.6);
      slot.age = 0;
      slot.duration = 0.32 + rng() * 0.24;
      slot.r = r;
      slot.g = g;
      slot.b = b;
    }
  }

  /** Advances all transient VFX, trauma decay, and hit-stop; returns effective simDt. */
  step(dt: number, freezePaused: boolean): number {
    this.shakeTime += dt;
    this.cameraTrauma = Math.max(0, this.cameraTrauma - 2.4 * dt);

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
    for (let i = 0; i < MAX_PARTICLES; i++) {
      const pt = this.particles[i];
      if (!pt.active) continue;
      pt.age += dt;
      if (pt.age >= pt.duration) {
        pt.active = false;
        continue;
      }
      const damp = Math.max(0, 1 - pt.drag * dt);
      pt.vx *= damp;
      pt.vy *= damp;
      pt.x += pt.vx * dt;
      pt.y += pt.vy * dt;
    }

    if (freezePaused) return 0;
    if (this.hitStopTimer > 0) {
      this.hitStopTimer = Math.max(0, this.hitStopTimer - dt);
      return 0;
    }
    return dt;
  }

  /** Populates pre-allocated SoA views for zero-GC rendering. */
  fillRenderViews(): void {
    this.fillShockwaveSoA();
    this.fillArcSoA();
    this.fillFloatingTextSoA();
    this.fillParticleSoA();
  }

  private fillShockwaveSoA(): void {
    let count = 0;
    for (let i = 0; i < MAX_SHOCKWAVES; i++) {
      const sw = this.shockwaves[i];
      if (!sw.active) continue;
      const t = Math.min(1, sw.age / sw.duration);
      const easeOut = 1 - Math.pow(1 - t, 3);
      this.shockwaveSoA.x[count] = sw.x;
      this.shockwaveSoA.y[count] = sw.y;
      this.shockwaveSoA.radius[count] = sw.startRadius + (sw.endRadius - sw.startRadius) * easeOut;
      this.shockwaveSoA.thickness[count] = sw.thickness * (1 - t * 0.45);
      this.shockwaveSoA.r[count] = sw.r;
      this.shockwaveSoA.g[count] = sw.g;
      this.shockwaveSoA.b[count] = sw.b;
      this.shockwaveSoA.alpha[count] = 1 - t;
      count++;
    }
    this.shockwaveSoA.count = count;
  }

  private fillArcSoA(): void {
    let count = 0;
    for (let i = 0; i < MAX_ARCS; i++) {
      const arc = this.arcs[i];
      if (!arc.active) continue;
      const t = Math.min(1, arc.age / arc.duration);
      this.arcSoA.x1[count] = arc.x1;
      this.arcSoA.y1[count] = arc.y1;
      this.arcSoA.x2[count] = arc.x2;
      this.arcSoA.y2[count] = arc.y2;
      this.arcSoA.jitterX[count] = arc.jitterX;
      this.arcSoA.jitterY[count] = arc.jitterY;
      this.arcSoA.r[count] = arc.r;
      this.arcSoA.g[count] = arc.g;
      this.arcSoA.b[count] = arc.b;
      this.arcSoA.alpha[count] = 1 - t;
      count++;
    }
    this.arcSoA.count = count;
  }

  private fillFloatingTextSoA(): void {
    let count = 0;
    for (let i = 0; i < MAX_FLOATING_TEXTS; i++) {
      const ft = this.floatingTexts[i];
      if (!ft.active) continue;
      const t = Math.min(1, ft.age / ft.duration);
      this.floatingTextSoA.x[count] = ft.x;
      this.floatingTextSoA.y[count] = ft.y;
      this.floatingTextSoA.alpha[count] = 1 - t * t;
      this.floatingTextSoA.text[count] = ft.text;
      this.floatingTextSoA.color[count] = ft.color;
      count++;
    }
    this.floatingTextSoA.count = count;
  }

  private fillParticleSoA(): void {
    let count = 0;
    for (let i = 0; i < MAX_PARTICLES; i++) {
      const pt = this.particles[i];
      if (!pt.active) continue;
      const t = Math.min(1, pt.age / pt.duration);
      this.particleSoA.x[count] = pt.x;
      this.particleSoA.y[count] = pt.y;
      this.particleSoA.radius[count] = pt.radius * (1 - t * 0.45);
      this.particleSoA.r[count] = pt.r;
      this.particleSoA.g[count] = pt.g;
      this.particleSoA.b[count] = pt.b;
      this.particleSoA.alpha[count] = 1 - t;
      count++;
    }
    this.particleSoA.count = count;
  }

  /** Returns active particle count (useful for zero-GC pool tests). */
  getActiveParticleCount(): number {
    let n = 0;
    for (let i = 0; i < MAX_PARTICLES; i++) if (this.particles[i].active) n++;
    return n;
  }
}
