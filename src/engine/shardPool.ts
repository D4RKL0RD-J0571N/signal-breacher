import { ARENA_HEIGHT, ARENA_WIDTH, type SignalShardSoAView } from '../renderer/rendererTypes';

export interface ShardSlot {
  active: boolean;
  x: number;
  y: number;
  vx: number;
  vy: number;
  value: number;
  rotation: number;
  magnetized: boolean;
  ageSec: number;
}

export interface ShardStepResult {
  collectedValue: number;
  pickupsCount: number;
  audioTriggered: boolean;
  audioSemitone: number;
}

export class ShardPoolAndAudioThrottle {
  static readonly MaxCapacity = 240;
  static readonly AudioCooldownSec = 0.035;

  readonly slots: ShardSlot[];
  private writeCursor = 0;
  private audioCooldownRemaining = 0;
  private comboSemitone = 0;

  constructor() {
    this.slots = new Array<ShardSlot>(ShardPoolAndAudioThrottle.MaxCapacity);
    for (let i = 0; i < ShardPoolAndAudioThrottle.MaxCapacity; i++) {
      this.slots[i] = {
        active: false,
        x: 0,
        y: 0,
        vx: 0,
        vy: 0,
        value: 0,
        rotation: 0,
        magnetized: false,
        ageSec: 0,
      };
    }
  }

  reset(resetAudio = true): void {
    for (let i = 0; i < ShardPoolAndAudioThrottle.MaxCapacity; i++) {
      this.slots[i].active = false;
    }
    this.writeCursor = 0;
    if (resetAudio) {
      this.audioCooldownRemaining = 0;
      this.comboSemitone = 0;
    }
  }

  resetComboSemitone(): void {
    this.comboSemitone = 0;
  }

  getActiveCount(): number {
    let n = 0;
    for (let i = 0; i < ShardPoolAndAudioThrottle.MaxCapacity; i++) {
      if (this.slots[i].active) n++;
    }
    return n;
  }

  /**
   * Spawns a burst of up to 12 physical shard slots summing to `totalValue`.
   * Returns any overflow value immediately auto-collected if all 240 slots were active.
   */
  spawnBurst(x: number, y: number, totalValue: number, rng: () => number): number {
    const rounded = Math.max(0, Math.round(totalValue));
    if (rounded === 0) return 0;

    const pieces = Math.min(12, rounded);
    const basePiece = Math.floor(rounded / pieces);
    const remainder = rounded % pieces;
    let overflowValue = 0;

    for (let i = 0; i < pieces; i++) {
      const slot = this.slots[this.writeCursor];
      this.writeCursor = (this.writeCursor + 1) % ShardPoolAndAudioThrottle.MaxCapacity;

      if (slot.active) {
        overflowValue += slot.value;
      }

      const angle = rng() * Math.PI * 2;
      const speed = 65 + rng() * 115;
      slot.active = true;
      slot.x = Math.min(ARENA_WIDTH - 16, Math.max(16, x));
      slot.y = Math.min(ARENA_HEIGHT - 16, Math.max(16, y));
      slot.vx = Math.cos(angle) * speed;
      slot.vy = Math.sin(angle) * speed;
      slot.value = basePiece + (i < remainder ? 1 : 0);
      slot.rotation = rng() * Math.PI * 2;
      slot.magnetized = false;
      slot.ageSec = 0;
    }

    return overflowValue;
  }

  step(
    dt: number,
    cursorX: number,
    cursorY: number,
    vacuumRadius: number,
    outResult: ShardStepResult
  ): void {
    outResult.collectedValue = 0;
    outResult.pickupsCount = 0;
    outResult.audioTriggered = false;
    outResult.audioSemitone = this.comboSemitone;

    this.audioCooldownRemaining = Math.max(0, this.audioCooldownRemaining - dt);
    const damp = Math.pow(0.06, dt);
    const snapDistSq = 20 * 20;
    const vacRadiusSq = vacuumRadius * vacuumRadius;

    for (let i = 0; i < ShardPoolAndAudioThrottle.MaxCapacity; i++) {
      const slot = this.slots[i];
      if (!slot.active) continue;

      slot.ageSec += dt;
      slot.rotation += dt * (slot.magnetized ? 6.5 : 2.5);
      slot.vx *= damp;
      slot.vy *= damp;

      const dx = cursorX - slot.x;
      const dy = cursorY - slot.y;
      const distSq = dx * dx + dy * dy;

      if (distSq <= snapDistSq) {
        outResult.collectedValue += slot.value;
        outResult.pickupsCount++;
        slot.active = false;

        if (this.audioCooldownRemaining <= 0) {
          this.audioCooldownRemaining = ShardPoolAndAudioThrottle.AudioCooldownSec;
          this.comboSemitone = (this.comboSemitone + 1) % 13;
          outResult.audioTriggered = true;
          outResult.audioSemitone = this.comboSemitone;
        }
        continue;
      }

      if (distSq <= vacRadiusSq && distSq > 1e-4) {
        const dist = Math.sqrt(distSq);
        const accel = 780 + (1 - dist / vacuumRadius) * 1450;
        slot.vx += (dx / dist) * accel * dt;
        slot.vy += (dy / dist) * accel * dt;
        slot.magnetized = true;
      }

      slot.x += slot.vx * dt;
      slot.y += slot.vy * dt;

      if (slot.x < 16) {
        slot.x = 16;
        slot.vx = Math.abs(slot.vx) * 0.5;
      } else if (slot.x > ARENA_WIDTH - 16) {
        slot.x = ARENA_WIDTH - 16;
        slot.vx = -Math.abs(slot.vx) * 0.5;
      }

      if (slot.y < 16) {
        slot.y = 16;
        slot.vy = Math.abs(slot.vy) * 0.5;
      } else if (slot.y > ARENA_HEIGHT - 16) {
        slot.y = ARENA_HEIGHT - 16;
        slot.vy = -Math.abs(slot.vy) * 0.5;
      }
    }
  }

  vacuumAllImmediate(): number {
    let total = 0;
    for (let i = 0; i < ShardPoolAndAudioThrottle.MaxCapacity; i++) {
      const slot = this.slots[i];
      if (!slot.active) continue;
      total += slot.value;
      slot.active = false;
    }
    return total;
  }

  /**
   * Used by Gold Shard Harvesters to siphon nearby uncollected shards in the arena.
   */
  siphonNearestShard(x: number, y: number, radius: number): number {
    const rSq = radius * radius;
    for (let i = 0; i < ShardPoolAndAudioThrottle.MaxCapacity; i++) {
      const slot = this.slots[i];
      if (!slot.active || slot.magnetized || slot.ageSec < 0.45) continue;
      const dx = slot.x - x;
      const dy = slot.y - y;
      if (dx * dx + dy * dy <= rSq) {
        const val = slot.value;
        slot.active = false;
        return val;
      }
    }
    return 0;
  }

  fillSoA(view: SignalShardSoAView): void {
    let writeIdx = 0;
    for (let i = 0; i < ShardPoolAndAudioThrottle.MaxCapacity; i++) {
      const slot = this.slots[i];
      if (!slot.active) continue;

      view.x[writeIdx] = slot.x;
      view.y[writeIdx] = slot.y;
      view.rotation[writeIdx] = slot.rotation;
      view.radius[writeIdx] = slot.magnetized ? 6.5 : 5.5;

      if (slot.magnetized) {
        // #FEF08A magnetizing shard highlight
        view.r[writeIdx] = 254 / 255;
        view.g[writeIdx] = 240 / 255;
        view.b[writeIdx] = 138 / 255;
      } else {
        // #F59E0B yield amber
        view.r[writeIdx] = 245 / 255;
        view.g[writeIdx] = 158 / 255;
        view.b[writeIdx] = 11 / 255;
      }
      writeIdx++;
    }
    view.count = writeIdx;
  }
}
