import {
  WORLD_HEIGHT,
  WORLD_WIDTH,
  type SignalShardSoAView,
} from '../renderer/rendererTypes';

export interface ShardSlot {
  active: boolean;
  x: number;
  y: number;
  vx: number;
  vy: number;
  value: number;
  xpValue: number;
  rotation: number;
  magnetized: boolean;
  ageSec: number;
}

export interface ShardStepResult {
  collectedValue: number;
  collectedXp?: number;
  pickupsCount: number;
  audioTriggered: boolean;
  audioSemitone: number;
}

export interface ShardOverflowOut {
  value: number;
  xp: number;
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
        xpValue: 0,
        rotation: 0,
        magnetized: false,
        ageSec: 0,
      };
    }
  }

  reset(resetAudio = true): void {
    for (let i = 0; i < ShardPoolAndAudioThrottle.MaxCapacity; i++) {
      this.slots[i].active = false;
      this.slots[i].value = 0;
      this.slots[i].xpValue = 0;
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
   * Spawns a burst of up to 12 physical shard slots carrying both `totalValue` (currency)
   * and `totalXp` (experience absorbed when vacuumed).
   * Returns any overflow shard value immediately (and writes `{ value, xp }` into `overflowOut` when provided).
   */
  spawnBurst(
    x: number,
    y: number,
    totalValue: number,
    rng: () => number,
    totalXp = 0,
    overflowOut?: ShardOverflowOut
  ): number {
    const roundedValue = Math.max(0, Math.round(totalValue));
    const roundedXp = Math.max(0, Math.round(totalXp));
    if (overflowOut) {
      overflowOut.value = 0;
      overflowOut.xp = 0;
    }
    if (roundedValue === 0 && roundedXp === 0) return 0;

    const pieces = Math.max(1, Math.min(12, Math.max(roundedValue, Math.min(6, roundedXp))));
    const baseVal = Math.floor(roundedValue / pieces);
    const valRem = roundedValue % pieces;
    const baseXp = Math.floor(roundedXp / pieces);
    const xpRem = roundedXp % pieces;
    let overflowValue = 0;
    let overflowXp = 0;

    for (let i = 0; i < pieces; i++) {
      const slot = this.slots[this.writeCursor];
      this.writeCursor = (this.writeCursor + 1) % ShardPoolAndAudioThrottle.MaxCapacity;

      if (slot.active) {
        overflowValue += slot.value;
        overflowXp += slot.xpValue;
      }

      const angle = rng() * Math.PI * 2;
      const speed = 75 + rng() * 125;
      slot.active = true;
      slot.x = Math.min(WORLD_WIDTH - 24, Math.max(24, x));
      slot.y = Math.min(WORLD_HEIGHT - 24, Math.max(24, y));
      slot.vx = Math.cos(angle) * speed;
      slot.vy = Math.sin(angle) * speed;
      slot.value = baseVal + (i < valRem ? 1 : 0);
      slot.xpValue = baseXp + (i < xpRem ? 1 : 0);
      slot.rotation = rng() * Math.PI * 2;
      slot.magnetized = false;
      slot.ageSec = 0;
    }

    if (overflowOut) {
      overflowOut.value = overflowValue;
      overflowOut.xp = overflowXp;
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
    outResult.collectedXp = 0;
    outResult.pickupsCount = 0;
    outResult.audioTriggered = false;
    outResult.audioSemitone = this.comboSemitone;

    this.audioCooldownRemaining = Math.max(0, this.audioCooldownRemaining - dt);
    const damp = Math.pow(0.06, dt);
    const snapDistSq = 24 * 24;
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
        outResult.collectedXp += slot.xpValue;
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
        const accel = 880 + (1 - dist / vacuumRadius) * 1620;
        slot.vx += (dx / dist) * accel * dt;
        slot.vy += (dy / dist) * accel * dt;
        slot.magnetized = true;
      }

      slot.x += slot.vx * dt;
      slot.y += slot.vy * dt;

      if (slot.x < 24) {
        slot.x = 24;
        slot.vx = Math.abs(slot.vx) * 0.5;
      } else if (slot.x > WORLD_WIDTH - 24) {
        slot.x = WORLD_WIDTH - 24;
        slot.vx = -Math.abs(slot.vx) * 0.5;
      }

      if (slot.y < 24) {
        slot.y = 24;
        slot.vy = Math.abs(slot.vy) * 0.5;
      } else if (slot.y > WORLD_HEIGHT - 24) {
        slot.y = WORLD_HEIGHT - 24;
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
   * Used by Gold Shard Harvesters to siphon nearby uncollected shards in the arena,
   * preserving both currency value and XP yield on the harvester until destroyed.
   */
  siphonNearestShard(
    x: number,
    y: number,
    radius: number,
    outSiphon?: ShardOverflowOut
  ): number {
    if (outSiphon) {
      outSiphon.value = 0;
      outSiphon.xp = 0;
    }
    const rSq = radius * radius;
    for (let i = 0; i < ShardPoolAndAudioThrottle.MaxCapacity; i++) {
      const slot = this.slots[i];
      if (!slot.active || slot.magnetized || slot.ageSec < 0.45) continue;
      const dx = slot.x - x;
      const dy = slot.y - y;
      if (dx * dx + dy * dy <= rSq) {
        const val = slot.value;
        const xp = slot.xpValue;
        slot.active = false;
        if (outSiphon) {
          outSiphon.value = val;
          outSiphon.xp = xp;
        }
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
      view.radius[writeIdx] = slot.magnetized ? 8.2 : 6.8;

      if (slot.magnetized) {
        // #FEF08A magnetizing XP/Shard crystal highlight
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
