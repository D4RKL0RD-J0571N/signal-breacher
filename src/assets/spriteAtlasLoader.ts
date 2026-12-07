import {
  ASSET_SLOT_DEFINITIONS,
  resolveSlotUrl,
  type AssetPackOverrides,
  type AssetSlotId,
} from './assetPackRegistry';

export type SpriteDrawable = HTMLImageElement | HTMLCanvasElement;

export type SpriteMipBucket = 64 | 128 | 256 | 512 | 1280;

interface CachedEntry {
  url: string;
  drawable: SpriteDrawable | null;
  mip256: SpriteDrawable | null;
  mip128: SpriteDrawable | null;
  mip64: SpriteDrawable | null;
  status: 'loading' | 'ready' | 'error';
}

function resolveSlotMaxDim(slotId: AssetSlotId): SpriteMipBucket {
  if (slotId === 'arena_backdrop') return 1280;
  if (
    slotId === 'data_shard' ||
    slotId === 'rail_dart' ||
    slotId === 'void_bolt' ||
    slotId === 'null_mine' ||
    slotId === 'escort_drone'
  ) {
    return 256;
  }
  return 512;
}

/** Applies a mild alpha-preserving 3x3 unsharp crispness pass to counter downscale softening. */
function applySubtleUnsharp(canvas: HTMLCanvasElement, amount = 0.28): void {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  const w = canvas.width;
  const h = canvas.height;
  if (w < 8 || h < 8) return;
  try {
    const imgData = ctx.getImageData(0, 0, w, h);
    const src = imgData.data;
    const out = new Uint8ClampedArray(src);
    for (let y = 1; y < h - 1; y++) {
      for (let x = 1; x < w - 1; x++) {
        const idx = (y * w + x) * 4;
        if (src[idx + 3] < 24) continue;
        const up = idx - w * 4;
        const dn = idx + w * 4;
        const lf = idx - 4;
        const rt = idx + 4;
        // Skip transparent silhouette boundary pixels to prevent halo ringing
        if (
          src[up + 3] < 180 ||
          src[dn + 3] < 180 ||
          src[lf + 3] < 180 ||
          src[rt + 3] < 180
        ) {
          continue;
        }
        for (let c = 0; c < 3; c++) {
          const blur =
            (src[up + c] + src[dn + c] + src[lf + c] + src[rt + c]) * 0.25;
          out[idx + c] = Math.max(
            0,
            Math.min(255, Math.round(src[idx + c] + (src[idx + c] - blur) * amount))
          );
        }
      }
    }
    imgData.data.set(out);
    ctx.putImageData(imgData, 0, 0);
  } catch {
    // Tainted cross-origin canvas; skip unsharp safely
  }
}

/** Progressive 2x halving downscaler with optional crispness pass for sharp supersampled mips. */
function downscaleToCanvas(
  src: SpriteDrawable,
  maxDim: number,
  sharpenAmount = 0
): SpriteDrawable {
  if (typeof document === 'undefined') return src;
  let cur: SpriteDrawable = src;
  let cw = src instanceof HTMLImageElement ? src.naturalWidth || src.width : src.width;
  let ch = src instanceof HTMLImageElement ? src.naturalHeight || src.height : src.height;
  if (cw <= maxDim && ch <= maxDim) return src;

  const targetScale = maxDim / Math.max(1, cw, ch);
  const finalW = Math.max(1, Math.round(cw * targetScale));
  const finalH = Math.max(1, Math.round(ch * targetScale));

  while (cw * 0.5 > finalW && ch * 0.5 > finalH) {
    const nw = Math.max(finalW, Math.round(cw * 0.5));
    const nh = Math.max(finalH, Math.round(ch * 0.5));
    const stepC = document.createElement('canvas');
    stepC.width = nw;
    stepC.height = nh;
    const sctx = stepC.getContext('2d');
    if (!sctx) break;
    sctx.imageSmoothingEnabled = true;
    sctx.imageSmoothingQuality = 'high';
    sctx.drawImage(cur, 0, 0, nw, nh);
    cur = stepC;
    cw = nw;
    ch = nh;
  }

  const outC = document.createElement('canvas');
  outC.width = finalW;
  outC.height = finalH;
  const octx = outC.getContext('2d');
  if (!octx) return cur;
  octx.imageSmoothingEnabled = true;
  octx.imageSmoothingQuality = 'high';
  octx.drawImage(cur, 0, 0, finalW, finalH);
  if (sharpenAmount > 0) {
    applySubtleUnsharp(outC, sharpenAmount);
  }
  return outC;
}

/**
 * Loads NanoBanana / custom art assets and performs one-time edge-flood black-background
 * alpha keying only when an image lacks native PNG alpha, preventing black boxes on custom JPGs
 * while keeping dark interior armor plating intact.
 */
export class SpriteAtlasLoader {
  private readonly cache = new Map<AssetSlotId, CachedEntry>();
  private readonly listeners = new Set<() => void>();
  private overrides: AssetPackOverrides;

  constructor(initialOverrides: AssetPackOverrides) {
    this.overrides = initialOverrides;
    if (typeof window !== 'undefined' && typeof Image !== 'undefined') {
      this.syncOverrides(initialOverrides);
    }
  }

  subscribe(listener: () => void): () => void {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  private notify(): void {
    for (const fn of this.listeners) fn();
  }

  /** Returns true only when the user explicitly supplied a custom Studio URL/file for a slot. */
  hasCustomOverride(slotId: AssetSlotId): boolean {
    return Boolean(this.overrides.customUrls[slotId]?.trim());
  }

  syncOverrides(next: AssetPackOverrides): void {
    this.overrides = next;
    for (const def of ASSET_SLOT_DEFINITIONS) {
      if (def.id === 'arena_backdrop' && !this.hasCustomOverride('arena_backdrop')) {
        this.cache.delete(def.id);
        continue;
      }
      const targetUrl = resolveSlotUrl(def.id, next);
      if (!targetUrl) {
        this.cache.delete(def.id);
        continue;
      }

      const existing = this.cache.get(def.id);
      if (existing && existing.url === targetUrl && existing.status !== 'error') {
        continue;
      }

      const entry: CachedEntry = {
        url: targetUrl,
        drawable: null,
        mip256: null,
        mip128: null,
        mip64: null,
        status: 'loading',
      };
      this.cache.set(def.id, entry);

      const img = new Image();
      img.crossOrigin = 'anonymous';
      img.onload = () => {
        if (this.cache.get(def.id) !== entry) return;
        const maxDim = resolveSlotMaxDim(def.id);
        const scaled = downscaleToCanvas(img, maxDim);
        const processed = def.chromaKeyBlack
          ? this.ensureTransparentBackground(scaled)
          : scaled;
        entry.drawable = processed;
        entry.mip256 = maxDim > 256 ? downscaleToCanvas(processed, 256, 0.24) : processed;
        entry.mip128 = maxDim > 128 ? downscaleToCanvas(entry.mip256, 128, 0.28) : processed;
        entry.mip64 = maxDim > 64 ? downscaleToCanvas(entry.mip128, 64, 0.26) : processed;
        entry.status = 'ready';
        this.notify();
      };
      img.onerror = () => {
        if (this.cache.get(def.id) !== entry) return;
        entry.drawable = null;
        entry.mip256 = null;
        entry.mip128 = null;
        entry.mip64 = null;
        entry.status = 'error';
        this.notify();
      };
      img.src = targetUrl;
    }
    this.notify();
  }

  private ensureTransparentBackground(src: SpriteDrawable): SpriteDrawable {
    if (typeof document === 'undefined') return src;
    const w = Math.max(
      1,
      src instanceof HTMLImageElement ? src.naturalWidth || src.width || 128 : src.width || 128
    );
    const h = Math.max(
      1,
      src instanceof HTMLImageElement ? src.naturalHeight || src.height || 128 : src.height || 128
    );
    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d');
    if (!ctx) return src;

    ctx.drawImage(src, 0, 0, w, h);
    try {
      const imageData = ctx.getImageData(0, 0, w, h);
      const d = imageData.data;

      // If corners already have native PNG transparency, keep mip-scaled canvas/image untouched
      const corners = [
        3,
        (w - 1) * 4 + 3,
        (h - 1) * w * 4 + 3,
        ((h - 1) * w + (w - 1)) * 4 + 3,
      ];
      if (corners.every((idx) => d[idx] < 24)) {
        return src;
      }

      // Edge-connected flood-fill of pure black background for opaque custom uploads
      const total = w * h;
      const bg = new Uint8Array(total);
      const queue = new Int32Array(total);
      let head = 0;
      let tail = 0;

      const trySeed = (x: number, y: number) => {
        const idx = y * w + x;
        if (bg[idx]) return;
        const p = idx * 4;
        const lum = Math.max(d[p], d[p + 1], d[p + 2]);
        if (lum <= 42) {
          bg[idx] = 1;
          queue[tail++] = idx;
        }
      };

      for (let x = 0; x < w; x++) {
        trySeed(x, 0);
        trySeed(x, h - 1);
      }
      for (let y = 0; y < h; y++) {
        trySeed(0, y);
        trySeed(w - 1, y);
      }

      while (head < tail) {
        const curr = queue[head++];
        const cx = curr % w;
        const cy = (curr - cx) / w;

        const pushIfBg = (nx: number, ny: number) => {
          if (nx < 0 || nx >= w || ny < 0 || ny >= h) return;
          const nIdx = ny * w + nx;
          if (bg[nIdx]) return;
          const p = nIdx * 4;
          const lum = Math.max(d[p], d[p + 1], d[p + 2]);
          if (lum <= 36) {
            bg[nIdx] = 1;
            queue[tail++] = nIdx;
          }
        };

        pushIfBg(cx - 1, cy);
        pushIfBg(cx + 1, cy);
        pushIfBg(cx, cy - 1);
        pushIfBg(cx, cy + 1);
      }

      for (let i = 0; i < total; i++) {
        if (bg[i]) d[i * 4 + 3] = 0;
      }

      ctx.putImageData(imageData, 0, 0);
      return canvas;
    } catch {
      return src;
    }
  }

  /** Returns cached sprite drawable, optionally selecting pre-downscaled 64px, 128px, or 256px mipmaps. */
  getDrawable(slotId: AssetSlotId, bucket?: 64 | 128 | 256): SpriteDrawable | null {
    if (this.overrides.disabledSlots.includes(slotId)) return null;
    const entry = this.cache.get(slotId);
    if (!entry || entry.status !== 'ready') return null;
    if (bucket === 64) return entry.mip64 ?? entry.drawable;
    if (bucket === 128) return entry.mip128 ?? entry.drawable;
    if (bucket === 256) return entry.mip256 ?? entry.drawable;
    return entry.drawable;
  }

  getDisplaySrc(slotId: AssetSlotId): string | null {
    return resolveSlotUrl(slotId, this.overrides);
  }
}
