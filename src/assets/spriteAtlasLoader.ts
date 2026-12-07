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
  if (slotId === 'breach_core' || slotId === 'boss_nullifier' || slotId === 'decor_nebula_cloud') {
    return 512;
  }
  if (
    slotId === 'data_shard' ||
    slotId === 'rail_dart' ||
    slotId === 'void_bolt' ||
    slotId === 'null_mine' ||
    slotId === 'escort_drone'
  ) {
    return 128;
  }
  return 256;
}

function downscaleToCanvas(src: SpriteDrawable, maxDim: number): SpriteDrawable {
  if (typeof document === 'undefined') return src;
  const sw = src instanceof HTMLImageElement ? src.naturalWidth || src.width : src.width;
  const sh = src instanceof HTMLImageElement ? src.naturalHeight || src.height : src.height;
  if (sw <= maxDim && sh <= maxDim) return src;
  const scale = maxDim / Math.max(1, sw, sh);
  const tw = Math.max(1, Math.round(sw * scale));
  const th = Math.max(1, Math.round(sh * scale));
  const c = document.createElement('canvas');
  c.width = tw;
  c.height = th;
  const cctx = c.getContext('2d');
  if (!cctx) return src;
  cctx.imageSmoothingEnabled = true;
  cctx.imageSmoothingQuality = 'high';
  cctx.drawImage(src, 0, 0, tw, th);
  return c;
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
        entry.mip256 = maxDim > 256 ? downscaleToCanvas(processed, 256) : processed;
        entry.mip128 = maxDim > 128 ? downscaleToCanvas(processed, 128) : processed;
        entry.mip64 = maxDim > 64 ? downscaleToCanvas(processed, 64) : processed;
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
