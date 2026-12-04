// Pre-allocated SoA view types for EffectsManager & Renderers

export interface ShockwaveFxView {
  count: number;
  x: Float32Array;
  y: Float32Array;
  radius: Float32Array;
  thickness: Float32Array;
  r: Float32Array;
  g: Float32Array;
  b: Float32Array;
  alpha: Float32Array;
}

export interface LightningArcFxView {
  count: number;
  x1: Float32Array;
  y1: Float32Array;
  x2: Float32Array;
  y2: Float32Array;
  jitterX: Float32Array;
  jitterY: Float32Array;
  r: Float32Array;
  g: Float32Array;
  b: Float32Array;
  alpha: Float32Array;
}

export interface FloatingTextView {
  count: number;
  x: Float32Array;
  y: Float32Array;
  alpha: Float32Array;
  text: string[];
  color: string[];
}

export interface ParticleFxView {
  count: number;
  x: Float32Array;
  y: Float32Array;
  radius: Float32Array;
  r: Float32Array;
  g: Float32Array;
  b: Float32Array;
  alpha: Float32Array;
}
