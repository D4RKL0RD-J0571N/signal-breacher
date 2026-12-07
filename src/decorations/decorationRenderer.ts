// Dual SPR <-> SDF Orbital Decoration Renderer with Frustum Culling
import type { SpriteAtlasLoader } from '../assets/spriteAtlasLoader';
import { isWorldPointInView, type CameraState } from '../engine/cameraController';
import {
  DECORATION_KIND_META,
  type DecorationLayer,
  type DecorationProp,
} from './decorationRegistry';

export type DecorationFilterMode = 'all' | 'static_only' | 'dynamic_only';

/** Returns true when a decoration prop requires per-frame redraws rather than static baking. */
export function isDecorationDynamic(
  prop: DecorationProp,
  useSprites: boolean,
  reducedMotion: boolean
): boolean {
  if (reducedMotion) return false;
  if (Math.abs(prop.rotSpeed) > 1e-4) return true;
  return !useSprites && prop.kind === 'nav_beacon';
}

/** Renders all enabled decorations on the specified layer with SPR/SDF fallback parity and frustum culling. */
export function renderDecorations(
  ctx: CanvasRenderingContext2D,
  decorations: readonly DecorationProp[],
  layer: DecorationLayer,
  timeSec: number,
  useSprites: boolean,
  spriteAtlas: SpriteAtlasLoader | undefined,
  reducedMotion: boolean,
  filterMode: DecorationFilterMode = 'all',
  camView?: Pick<CameraState, 'x' | 'y' | 'zoom'>
): void {
  for (let i = 0; i < decorations.length; i++) {
    const prop = decorations[i];
    if (!prop.enabled || prop.layer !== layer) continue;
    const isDynamic = isDecorationDynamic(prop, useSprites, reducedMotion);
    if (filterMode === 'static_only' && isDynamic) continue;
    if (filterMode === 'dynamic_only' && !isDynamic) continue;

    const meta = DECORATION_KIND_META[prop.kind];
    const size = meta.baseSizePx * prop.scale;
    if (camView && !isWorldPointInView(camView, prop.x, prop.y, size * 0.65)) {
      continue;
    }
    const angle = reducedMotion ? prop.rotation : prop.rotation + prop.rotSpeed * timeSec;
    const img = useSprites && spriteAtlas ? spriteAtlas.getDrawable(meta.assetSlot) : null;

    ctx.save();
    ctx.globalAlpha = prop.alpha;
    ctx.translate(prop.x, prop.y);
    ctx.rotate(angle);

    if (img) {
      ctx.drawImage(img, -size * 0.5, -size * 0.5, size, size);
    } else {
      drawSdfDecorationVector(ctx, prop.kind, size * 0.5, timeSec, reducedMotion);
    }
    ctx.restore();
  }
}

function drawSdfDecorationVector(
  ctx: CanvasRenderingContext2D,
  kind: DecorationProp['kind'],
  r: number,
  timeSec: number,
  reducedMotion: boolean
): void {
  if (kind === 'nebula_cloud') {
    const grad = ctx.createRadialGradient(0, 0, r * 0.1, 0, 0, r);
    grad.addColorStop(0, 'rgba(245, 158, 11, 0.16)');
    grad.addColorStop(0.55, 'rgba(217, 119, 6, 0.08)');
    grad.addColorStop(1, 'rgba(17, 18, 20, 0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.fill();
    return;
  }

  if (kind === 'relay_pylon') {
    ctx.strokeStyle = '#E4E4E7';
    ctx.fillStyle = 'rgba(39, 39, 42, 0.55)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(-r * 0.85, -r * 0.85);
    ctx.lineTo(r * 0.85, r * 0.85);
    ctx.moveTo(r * 0.85, -r * 0.85);
    ctx.lineTo(-r * 0.85, r * 0.85);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.42, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    return;
  }

  if (kind === 'nav_beacon') {
    const pulse = reducedMotion ? 0.8 : 0.45 + 0.55 * Math.sin(timeSec * 3.5);
    ctx.strokeStyle = '#F59E0B';
    ctx.fillStyle = 'rgba(28, 28, 32, 0.78)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    for (let v = 0; v < 8; v++) {
      const a = (v * Math.PI) / 4;
      if (v === 0) ctx.moveTo(Math.cos(a) * r * 0.75, Math.sin(a) * r * 0.75);
      else ctx.lineTo(Math.cos(a) * r * 0.75, Math.sin(a) * r * 0.75);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.2, 0, Math.PI * 2);
    ctx.fillStyle = `rgba(251, 191, 36, ${pulse})`;
    ctx.fill();
    return;
  }

  // orbital_debris
  ctx.strokeStyle = 'rgba(161, 161, 170, 0.65)';
  ctx.fillStyle = 'rgba(36, 36, 40, 0.6)';
  ctx.lineWidth = 1.25;
  ctx.beginPath();
  ctx.moveTo(-r * 0.7, -r * 0.35);
  ctx.lineTo(r * 0.25, -r * 0.75);
  ctx.lineTo(r * 0.8, r * 0.15);
  ctx.lineTo(-r * 0.15, r * 0.72);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
}
