import {
  ASSET_SLOT_DEFINITIONS,
  resolveSlotUrl,
  type AssetPackOverrides,
  type AssetSlotId,
} from './assetPackRegistry';

export type SpriteDrawable = HTMLImageElement | HTMLCanvasElement;

interface CachedEntry {
  url: string;
  drawable: SpriteDrawable | null;
  status: 'loading' | 'ready' | 'error';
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

  syncOverrides(next: AssetPackOverrides): void {
    this.overrides = next;
    for (const def of ASSET_SLOT_DEFINITIONS) {
      const targetUrl = resolveSlotUrl(def.id, next);
      if (!targetUrl) {
        this.cache.delete(def.id);
        continue;
      }

      const existing = this.cache.get(def.id);
      if (existing && existing.url === targetUrl && existing.status !== 'error') {
        continue;
      }

      const entry: CachedEntry = { url: targetUrl, drawable: null, status: 'loading' };
      this.cache.set(def.id, entry);

      const img = new Image();
      img.crossOrigin = 'anonymous';
      img.onload = () => {
        if (this.cache.get(def.id) !== entry) return;
        entry.drawable = def.chromaKeyBlack
          ? this.ensureTransparentBackground(img)
          : img;
        entry.status = 'ready';
        this.notify();
      };
      img.onerror = () => {
        if (this.cache.get(def.id) !== entry) return;
        entry.drawable = null;
        entry.status = 'error';
        this.notify();
      };
      img.src = targetUrl;
    }
    this.notify();
  }

  private ensureTransparentBackground(img: HTMLImageElement): SpriteDrawable {
    if (typeof document === 'undefined') return img;
    const w = Math.max(1, img.naturalWidth || img.width || 128);
    const h = Math.max(1, img.naturalHeight || img.height || 128);
    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d');
    if (!ctx) return img;

    ctx.drawImage(img, 0, 0, w, h);
    try {
      const imageData = ctx.getImageData(0, 0, w, h);
      const d = imageData.data;

      // If corners already have native PNG transparency, keep original image untouched
      const corners = [
        3,
        (w - 1) * 4 + 3,
        (h - 1) * w * 4 + 3,
        ((h - 1) * w + (w - 1)) * 4 + 3,
      ];
      if (corners.every((idx) => d[idx] < 24)) {
        return img;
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
      return img;
    }
  }

  getDrawable(slotId: AssetSlotId): SpriteDrawable | null {
    if (this.overrides.disabledSlots.includes(slotId)) return null;
    const entry = this.cache.get(slotId);
    if (!entry || entry.status !== 'ready') return null;
    return entry.drawable;
  }

  getDisplaySrc(slotId: AssetSlotId): string | null {
    return resolveSlotUrl(slotId, this.overrides);
  }
}
