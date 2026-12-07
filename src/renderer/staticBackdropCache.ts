import type { SpriteAtlasLoader } from '../assets/spriteAtlasLoader';
import { getThemeDefinition } from '../themes/themeRegistry';
import { ARENA_HEIGHT, ARENA_WIDTH, type RenderVisualOptions } from './rendererTypes';

/**
 * Caches optional screen-space Deep Void fallback fill or a user-overridden Studio backdrop.
 * Default gameplay commits 100% to Deep Void Space (retiring arena_backdrop unless custom-overridden),
 * and world-space decorations render directly in the camera-transformed pass with frustum culling.
 */
export class StaticBackdropCache {
  private buffer: HTMLCanvasElement | null = null;
  private cachedKey = '';

  /** Returns a cached backdrop canvas when fallback fill or a custom backdrop override is active. */
  getOrBuild(
    dpr: number,
    options: RenderVisualOptions,
    includeFallbackArena: boolean,
    spriteAtlas?: SpriteAtlasLoader
  ): HTMLCanvasElement | null {
    if (typeof document === 'undefined') return null;

    const useSprites = options.artMode === 'nanobanana_sprites' && Boolean(spriteAtlas);
    const hasCustomBackdrop =
      useSprites && Boolean(spriteAtlas?.hasCustomOverride('arena_backdrop'));
    const floorImg = hasCustomBackdrop && spriteAtlas
      ? spriteAtlas.getDrawable('arena_backdrop')
      : null;

    if (!includeFallbackArena && !floorImg) {
      return null;
    }

    const customUrl = floorImg && spriteAtlas ? spriteAtlas.getDisplaySrc('arena_backdrop') ?? '' : '';
    const key = `${dpr}|${options.themeId ?? 'carbon_amber'}|${options.highContrastGrid}|${includeFallbackArena}|${customUrl}`;

    if (this.buffer && this.cachedKey === key) {
      return this.buffer;
    }

    const targetW = Math.max(1, Math.round(ARENA_WIDTH * dpr));
    const targetH = Math.max(1, Math.round(ARENA_HEIGHT * dpr));
    if (!this.buffer) {
      this.buffer = document.createElement('canvas');
    }
    if (this.buffer.width !== targetW || this.buffer.height !== targetH) {
      this.buffer.width = targetW;
      this.buffer.height = targetH;
    }

    const ctx = this.buffer.getContext('2d');
    if (!ctx) return null;

    ctx.save();
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, ARENA_WIDTH, ARENA_HEIGHT);

    if (includeFallbackArena) {
      paintDeepVoidFallback(ctx, options);
    }

    if (floorImg) {
      ctx.save();
      ctx.globalAlpha = 0.44;
      ctx.drawImage(floorImg, 0, 0, ARENA_WIDTH, ARENA_HEIGHT);
      ctx.restore();
    }

    ctx.restore();
    this.cachedKey = key;
    return this.buffer;
  }

  invalidate(): void {
    this.cachedKey = '';
  }
}

function paintDeepVoidFallback(ctx: CanvasRenderingContext2D, options: RenderVisualOptions): void {
  const theme = getThemeDefinition(options.themeId);
  ctx.fillStyle = theme.ui.bgVoid;
  ctx.fillRect(0, 0, ARENA_WIDTH, ARENA_HEIGHT);
}
