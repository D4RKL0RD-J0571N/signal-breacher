// Deterministic 32-bit Linear Congruential Generator (LCG) utilities

/** Advances a 32-bit unsigned LCG state by one step (Numerical Recipes constants). */
export function stepLcg(state: number): number {
  return (Math.imul(1664525, state >>> 0) + 1013904223) >>> 0;
}

/** Seeded pseudo-random number generator matching Signal Breacher's deterministic sim. */
export class LcgPrng {
  private state: number;

  constructor(seed = 1337) {
    this.state = seed >>> 0 || 1337;
  }

  /** Resets the internal 32-bit seed state. */
  reseed(seed: number): void {
    this.state = seed >>> 0 || 1337;
  }

  /** Returns a uniform float in [0, 1). */
  next(): number {
    this.state = stepLcg(this.state);
    return this.state / 4294967296;
  }

  /** Returns a uniform float in [min, max). */
  range(min: number, max: number): number {
    return min + this.next() * (max - min);
  }

  /** Returns a uniform integer in [0, maxExclusive). */
  int(maxExclusive: number): number {
    if (maxExclusive <= 1) return 0;
    return Math.floor(this.next() * maxExclusive);
  }
}
