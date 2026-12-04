import type { SpriteAtlasLoader } from '../assets/spriteAtlasLoader';
import type { DecorationProp } from '../decorations/decorationRegistry';
import { renderDecorations } from '../decorations/decorationRenderer';
import { getThemeDefinition } from '../themes/themeRegistry';
import { ARENA_HEIGHT, ARENA_WIDTH, type RenderVisualOptions } from './rendererTypes';

/**
 * Caches static floor grid, NanoBanana backdrop artwork, and non-animated below-grid props
 * into a single offscreen buffer to eliminate heavy per-frame mobile 2D fill-rate costs.
 */
export class StaticBackdropCache {
  private buffer: HTMLCanvasElement | null = null;
  private cachedKey = '';

  /** Returns an up-to-date cached static arena backdrop canvas (or null outside browser DOM). */
  getOrBuild(
    dpr: number,
    options: RenderVisualOptions,
    includeFallbackArena: boolean,
    spriteAtlas?: SpriteAtlasLoader
  ): HTMLCanvasElement | null {
    if (typeof document === 'undefined') return null;

    const useSprites = options.artMode === 'nanobanana_sprites' && Boolean(spriteAtlas);
    const floorImg = useSprites && spriteAtlas ? spriteAtlas.getDrawable('arena_backdrop') : null;
    const showDecor = options.showDecorations !== false && Boolean(options.decorations?.length);
    const key = buildCacheKey(dpr, options, includeFallbackArena, Boolean(floorImg), showDecor);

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
      paintFallbackGrid(ctx, options);
    }

    if (floorImg) {
      ctx.save();
      ctx.globalAlpha = 0.44;
      ctx.drawImage(floorImg, 0, 0, ARENA_WIDTH, ARENA_HEIGHT);
      ctx.restore();
    }

    if (showDecor && options.decorations) {
      renderDecorations(
        ctx,
        options.decorations,
        'below_grid',
        0,
        useSprites,
        spriteAtlas,
        options.reducedMotion,
        'static_only'
      );
    }

    ctx.restore();
    this.cachedKey = key;
    return this.buffer;
  }

  invalidate(): void {
    this.cachedKey = '';
  }
}

function buildCacheKey(
  dpr: number,
  options: RenderVisualOptions,
  includeFallbackArena: boolean,
  hasFloorImg: boolean,
  showDecor: boolean
): string {
  const decorSig = showDecor && options.decorations
    ? hashDecorations(options.decorations)
    : '0';
  return `${dpr}|${options.themeId ?? 'carbon_amber'}|${options.artMode}|${options.highContrastGrid}|${options.reducedMotion}|${includeFallbackArena}|${hasFloorImg}|${decorSig}`;
}

function hashDecorations(decorations: readonly DecorationProp[]): string {
  let acc = `${decorations.length}`;
  for (let i = 0; i < decorations.length; i++) {
    const p = decorations[i];
    if (!p.enabled || p.layer !== 'below_grid') continue;
    acc += `:${p.id},${p.kind},${p.x},${p.y},${p.scale},${p.rotation},${p.rotSpeed},${p.alpha}`;
  }
  return acc;
}

function paintFallbackGrid(ctx: CanvasRenderingContext2D, options: RenderVisualOptions): void {
  const theme = getThemeDefinition(options.themeId);
  ctx.fillStyle = options.highContrastGrid ? theme.ui.bgVoid : theme.ui.bgSurface;
  ctx.fillRect(0, 0, ARENA_WIDTH, ARENA_HEIGHT);
  ctx.strokeStyle = options.highContrastGrid
    ? 'rgba(161, 161, 170, 0.14)'
    : 'rgba(161, 161, 170, 0.06)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  for (let x = 0; x <= ARENA_WIDTH; x += 40) {
    ctx.moveTo(x, 0);
    ctx.lineTo(x, ARENA_HEIGHT);
  }
  for (let y = 0; y <= ARENA_HEIGHT; y += 40) {
    ctx.moveTo(0, y);
    ctx.lineTo(ARENA_WIDTH, y);
  }
  ctx.stroke();
}
