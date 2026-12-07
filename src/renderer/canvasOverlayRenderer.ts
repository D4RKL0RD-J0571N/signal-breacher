import { kindNumToAssetSlot } from '../assets/assetPackRegistry';
import { sharedWeaponComposer } from '../assets/layeredWeaponComposer';
import type { SpriteAtlasLoader } from '../assets/spriteAtlasLoader';
import { renderDecorations } from '../decorations/decorationRenderer';
import { CAMERA_MIN_ZOOM, isWorldPointInView, worldToScreen } from '../engine/cameraController';
import { getThemeDefinition } from '../themes/themeRegistry';
import { rgbToRgbaCss } from '../utils/color';
import {
  ARENA_HEIGHT,
  ARENA_WIDTH,
  type EngineRenderFrame,
  type RenderVisualOptions,
  type SniperBeamView,
  type TurretSoAView,
} from './rendererTypes';
import { StaticBackdropCache } from './staticBackdropCache';

const ORBITAL_RING_RADII = [320, 680, 1120, 1500] as const;

export class CanvasOverlayRenderer {
  private dpr: number;
  private animTimeSec = 0;
  private readonly backdropCache = new StaticBackdropCache();
  private readonly camViewScratch = { x: 0, y: 0, zoom: 1 };
  private readonly screenPtScratch = { x: 0, y: 0 };

  constructor(dpr = Math.min(2.5, typeof window !== 'undefined' ? window.devicePixelRatio || 1 : 1)) {
    this.dpr = Math.max(0.75, Math.min(2.5, dpr));
  }

  /** Dynamically updates backing DPR (supports up to 2.5x SSAA supersampling). */
  setDpr(nextDpr: number): void {
    const clamped = Math.max(0.75, Math.min(2.5, nextDpr));
    if (Math.abs(clamped - this.dpr) > 1e-3) {
      this.dpr = clamped;
      this.backdropCache.invalidate();
    }
  }

  syncCanvasBackingSize(canvas: HTMLCanvasElement): void {
    const w = Math.round(ARENA_WIDTH * this.dpr);
    const h = Math.round(ARENA_HEIGHT * this.dpr);
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w;
      canvas.height = h;
    }
  }

  renderOverlay(
    ctx: CanvasRenderingContext2D,
    frame: EngineRenderFrame,
    options: RenderVisualOptions,
    includeFallbackArena: boolean,
    spriteAtlas?: SpriteAtlasLoader,
    dt = 0.016
  ): void {
    this.animTimeSec += dt;
    ctx.save();
    ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    ctx.clearRect(0, 0, ARENA_WIDTH, ARENA_HEIGHT);

    const useSprites = options.artMode === 'nanobanana_sprites' && Boolean(spriteAtlas);
    const showDecor = options.showDecorations !== false && Boolean(options.decorations?.length);
    const theme = getThemeDefinition(options.themeId);
    const camZoom = Math.max(CAMERA_MIN_ZOOM, frame.cameraZoom || 1);
    this.camViewScratch.x = frame.cameraX;
    this.camViewScratch.y = frame.cameraY;
    this.camViewScratch.zoom = camZoom;

    if (includeFallbackArena) {
      const staticBg = this.backdropCache.getOrBuild(this.dpr, options, true, spriteAtlas);
      if (staticBg) {
        ctx.drawImage(staticBg, 0, 0, ARENA_WIDTH, ARENA_HEIGHT);
      } else {
        this.drawFallbackGridOnly(ctx, options);
      }
      this.drawFallbackArena(ctx, frame, options);
    } else {
      const staticBg = this.backdropCache.getOrBuild(this.dpr, options, false, spriteAtlas);
      if (staticBg) {
        ctx.save();
        ctx.translate(frame.shakeX, frame.shakeY);
        ctx.drawImage(staticBg, 0, 0, ARENA_WIDTH, ARENA_HEIGHT);
        ctx.restore();
      }
    }

    ctx.save();
    // Unified world->screen camera projection with post-zoom screen-space shake (matches WebGL2 shaders)
    ctx.translate(ARENA_WIDTH * 0.5 + frame.shakeX, ARENA_HEIGHT * 0.5 + frame.shakeY);
    ctx.scale(camZoom, camZoom);
    ctx.translate(-frame.cameraX, -frame.cameraY);

    if (showDecor && options.decorations) {
      renderDecorations(
        ctx,
        options.decorations,
        'below_grid',
        this.animTimeSec,
        useSprites,
        spriteAtlas,
        options.reducedMotion,
        'all',
        this.camViewScratch
      );
      renderDecorations(
        ctx,
        options.decorations,
        'above_grid',
        this.animTimeSec,
        useSprites,
        spriteAtlas,
        options.reducedMotion,
        'all',
        this.camViewScratch
      );
    }

    // 0. Breach Core Integrity Ring & Shield Aura
    if (frame.phase === 'ActiveRun') {
      const coreRatio = Math.max(0, frame.coreIntegrity / Math.max(1, frame.maxCoreIntegrity));
      const critical = coreRatio <= 0.3;

      ctx.beginPath();
      ctx.arc(frame.coreX, frame.coreY, frame.coreRadius + 9, 0, Math.PI * 2);
      ctx.strokeStyle = 'rgba(161, 161, 170, 0.18)';
      ctx.lineWidth = 3;
      ctx.stroke();

      ctx.beginPath();
      ctx.arc(
        frame.coreX,
        frame.coreY,
        frame.coreRadius + 9,
        -Math.PI * 0.5,
        -Math.PI * 0.5 + Math.PI * 2 * coreRatio
      );
      ctx.strokeStyle = critical ? theme.arena.threatBoss : theme.arena.coreRing;
      ctx.lineWidth = 3;
      ctx.stroke();

      if (frame.coreShieldTimer > 0) {
        ctx.beginPath();
        ctx.arc(frame.coreX, frame.coreY, frame.coreRadius + 16, 0, Math.PI * 2);
        ctx.strokeStyle = theme.arena.coreShield;
        ctx.lineWidth = 2;
        ctx.stroke();
      }
    }

    // 0b. Corruptor Tether Beams, Void Sniper Sightlines, Dive Telegraphs & Squadron Flight Trails
    this.drawSniperBeams(ctx, frame.sniperBeams);
    const tethers = frame.corruptorTethers;
    for (let i = 0; i < tethers.count; i++) {
      const ch = tethers.chargeRatio[i];
      ctx.beginPath();
      ctx.moveTo(tethers.x[i], tethers.y[i]);
      ctx.lineTo(frame.coreX, frame.coreY);
      ctx.strokeStyle = `rgba(251, 113, 133, ${0.22 + ch * 0.68})`;
      ctx.lineWidth = 1 + ch * 2.5;
      ctx.stroke();
    }

    if (!options.reducedMotion) {
      const trails = frame.flightTrails;
      ctx.lineWidth = 1.6;
      for (let i = 0; i < trails.count; i++) {
        ctx.beginPath();
        ctx.moveTo(trails.x1[i], trails.y1[i]);
        ctx.lineTo(trails.x2[i], trails.y2[i]);
        ctx.strokeStyle = `rgba(${Math.round(trails.r[i] * 255)}, ${Math.round(
          trails.g[i] * 255
        )}, ${Math.round(trails.b[i] * 255)}, ${trails.alpha[i]})`;
        ctx.stroke();
      }
    }

    const tels = frame.diveTelegraphs;
    if (tels.count > 0) {
      ctx.setLineDash([5, 5]);
      for (let i = 0; i < tels.count; i++) {
        ctx.beginPath();
        ctx.moveTo(tels.x1[i], tels.y1[i]);
        ctx.lineTo(tels.x2[i], tels.y2[i]);
        ctx.strokeStyle = `rgba(251, 146, 60, ${0.25 + tels.ratio[i] * 0.55})`;
        ctx.lineWidth = 1.3;
        ctx.stroke();
      }
      ctx.setLineDash([]);
    }

    // 0c. Armed Mines trigger perimeters & Sprite Entity Pass (when NanoBanana mode active)
    const projs = frame.projectiles;
    for (let i = 0; i < projs.count; i++) {
      if (projs.ptype[i] === 1) {
        ctx.beginPath();
        ctx.arc(projs.x[i], projs.y[i], projs.radius[i] * 0.55, 0, Math.PI * 2);
        ctx.strokeStyle = 'rgba(251, 146, 60, 0.32)';
        ctx.setLineDash([4, 4]);
        ctx.lineWidth = 1.25;
        ctx.stroke();
        ctx.setLineDash([]);
      }
    }

    if (!options.reducedMotion) {
      this.drawThrusterCones(ctx, frame);
    }

    if (useSprites && spriteAtlas) {
      const pickMipForSize = (worldSize: number): 64 | 128 | 256 | undefined => {
        const screenPx = worldSize * camZoom * this.dpr;
        if (screenPx > 210) return undefined;
        if (screenPx > 104) return 256;
        if (screenPx > 48) return 128;
        return 64;
      };

      // Shards (dynamic zoom+SSAA mip for crisp faceted crystal detail at every zoom)
      const shardBucket = pickMipForSize(28);
      const shardImg = spriteAtlas.getDrawable('data_shard', shardBucket);
      if (shardImg) {
        const shards = frame.shards;
        for (let i = 0; i < shards.count; i++) {
          const sx = shards.x[i];
          const sy = shards.y[i];
          if (!isWorldPointInView(this.camViewScratch, sx, sy, 32)) continue;
          const size = shards.radius[i] * 3.0;
          ctx.save();
          ctx.translate(sx, sy);
          ctx.rotate(shards.rotation[i]);
          ctx.drawImage(shardImg, -size * 0.5, -size * 0.5, size, size);
          ctx.restore();
        }
      }

      // Projectiles, Mines & Enemy Void Bolts (dynamic zoom+SSAA mip)
      const projBucket = pickMipForSize(30);
      for (let i = 0; i < projs.count; i++) {
        const px = projs.x[i];
        const py = projs.y[i];
        if (!isWorldPointInView(this.camViewScratch, px, py, 36)) continue;
        const pSlot =
          projs.ptype[i] === 1
            ? 'null_mine'
            : projs.ptype[i] === 3
              ? 'void_bolt'
              : 'rail_dart';
        const pImg = spriteAtlas.getDrawable(pSlot, projBucket);
        if (!pImg) continue;
        const size = projs.ptype[i] === 1 ? 30 : projs.ptype[i] === 3 ? 26 : 28;
        ctx.save();
        ctx.translate(px, py);
        ctx.rotate(projs.rotation[i]);
        ctx.drawImage(pImg, -size * 0.5, -size * 0.5, size, size);
        ctx.restore();
      }

      // Nodes, Core & Boss (dynamic supersampled mip pyramid: 64 -> 128 -> 256 -> 512 full-res)
      const nodesForSprite = frame.nodes;
      for (let i = 0; i < nodesForSprite.count; i++) {
        const nx = nodesForSprite.x[i];
        const ny = nodesForSprite.y[i];
        const size = nodesForSprite.radius[i] * 2.45;
        if (!isWorldPointInView(this.camViewScratch, nx, ny, size)) continue;
        const slotId = kindNumToAssetSlot(
          nodesForSprite.kind[i],
          Boolean(nodesForSprite.isBoss[i]),
          Boolean(nodesForSprite.isElite[i])
        );
        const bucket =
          nodesForSprite.isBoss[i] || nodesForSprite.kind[i] === 5
            ? undefined
            : pickMipForSize(size);
        const img = spriteAtlas.getDrawable(slotId, bucket);
        if (!img) continue;
        ctx.save();
        ctx.globalAlpha = nodesForSprite.alpha[i];
        ctx.translate(nx, ny);
        ctx.rotate(nodesForSprite.rotation[i]);
        ctx.drawImage(img, -size * 0.5, -size * 0.5, size, size);
        if (nodesForSprite.r[i] + nodesForSprite.g[i] + nodesForSprite.b[i] >= 2.85) {
          ctx.globalCompositeOperation = 'lighter';
          ctx.globalAlpha = nodesForSprite.alpha[i] * 0.65;
          ctx.drawImage(img, -size * 0.5, -size * 0.5, size, size);
        }
        ctx.restore();
      }
    }

    // 1. Enemy HP rings, Elite Auras, Status indicators & Corruptor proximity charge
    const nodes = frame.nodes;
    for (let i = 0; i < nodes.count; i++) {
      if (nodes.dissolving[i]) continue;
      const nx = nodes.x[i];
      const ny = nodes.y[i];
      const nr = nodes.radius[i];
      const hp = nodes.hpRatio[i];

      if (hp < 0.99) {
        ctx.beginPath();
        ctx.arc(nx, ny, Math.max(4, nr * 0.56), -Math.PI * 0.5, -Math.PI * 0.5 + Math.PI * 2 * hp);
        ctx.strokeStyle = 'rgba(244, 244, 245, 0.82)';
        ctx.lineWidth = 2;
        ctx.stroke();
      }

      if (nodes.isElite[i]) {
        ctx.beginPath();
        ctx.arc(nx, ny, 115, 0, Math.PI * 2);
        ctx.strokeStyle = 'rgba(244, 63, 94, 0.22)';
        ctx.setLineDash([6, 6]);
        ctx.lineWidth = 1.25;
        ctx.stroke();
        ctx.setLineDash([]);
      }

      // Status indicators (subtle elemental arcs/pips that preserve silhouette readability)
      if (nodes.shocked[i]) {
        ctx.beginPath();
        ctx.setLineDash([4, 6]);
        ctx.arc(nx, ny, nr + 3, 0, Math.PI * 2);
        ctx.strokeStyle = 'rgba(103, 232, 249, 0.55)';
        ctx.lineWidth = 1.15;
        ctx.stroke();
        ctx.setLineDash([]);
      }
      if (nodes.burning[i]) {
        ctx.beginPath();
        ctx.arc(nx + nr * 0.5, ny - nr * 0.5, 3, 0, Math.PI * 2);
        ctx.fillStyle = '#FB923C';
        ctx.fill();
      }
      if (nodes.corrupted[i]) {
        ctx.beginPath();
        ctx.arc(nx - nr * 0.5, ny - nr * 0.5, 3, 0, Math.PI * 2);
        ctx.fillStyle = '#C084FC';
        ctx.fill();
      }
      if (nodes.leeched[i]) {
        ctx.beginPath();
        ctx.arc(nx, ny + nr * 0.6, 3, 0, Math.PI * 2);
        ctx.fillStyle = '#F472B6';
        ctx.fill();
      }
      if (nodes.painted[i]) {
        const lockR = nr + 6;
        ctx.beginPath();
        ctx.moveTo(nx - lockR, ny - lockR + 5);
        ctx.lineTo(nx - lockR, ny - lockR);
        ctx.lineTo(nx - lockR + 5, ny - lockR);
        ctx.moveTo(nx + lockR - 5, ny - lockR);
        ctx.lineTo(nx + lockR, ny - lockR);
        ctx.lineTo(nx + lockR, ny - lockR + 5);
        ctx.moveTo(nx - lockR, ny + lockR - 5);
        ctx.lineTo(nx - lockR, ny + lockR);
        ctx.lineTo(nx - lockR + 5, ny + lockR);
        ctx.moveTo(nx + lockR - 5, ny + lockR);
        ctx.lineTo(nx + lockR, ny + lockR);
        ctx.lineTo(nx + lockR, ny + lockR - 5);
        ctx.strokeStyle = theme.arena.reticlePrimary;
        ctx.lineWidth = 1.6;
        ctx.stroke();
      }

      const charge = nodes.corruptorCharge[i];
      if (charge > 0.01) {
        ctx.beginPath();
        ctx.arc(nx, ny, nr + 8, -Math.PI * 0.5, -Math.PI * 0.5 + Math.PI * 2 * charge);
        ctx.strokeStyle = '#FB7185';
        ctx.lineWidth = 3;
        ctx.stroke();
      }
    }

    // 1b. Boss Nullifier Telegraphs
    if (frame.bossActive) {
      if (frame.bossShielded) {
        ctx.beginPath();
        ctx.arc(frame.bossX, frame.bossY, 44, 0, Math.PI * 2);
        ctx.strokeStyle = 'rgba(244, 63, 94, 0.82)';
        ctx.lineWidth = 3;
        ctx.stroke();
      } else if (frame.bossExposed) {
        ctx.beginPath();
        ctx.arc(frame.bossX, frame.bossY, 46, 0, Math.PI * 2);
        ctx.strokeStyle = theme.arena.reticlePrimary;
        ctx.setLineDash([6, 4]);
        ctx.lineWidth = 2.5;
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.font = '700 10px ui-monospace, monospace';
        ctx.fillStyle = theme.arena.reticlePrimary;
        ctx.textAlign = 'center';
        ctx.fillText('EXPOSED (1.6x)', frame.bossX, frame.bossY - 52);
      }

      if (frame.bossChannelRatio > 0.08) {
        ctx.beginPath();
        ctx.moveTo(frame.bossX, frame.bossY);
        ctx.lineTo(frame.coreX, frame.coreY);
        ctx.strokeStyle = `rgba(244, 63, 94, ${0.25 + frame.bossChannelRatio * 0.7})`;
        ctx.lineWidth = 1.5 + frame.bossChannelRatio * 3.5;
        ctx.stroke();
      }
    }

    // 2. Autonomous Orbital Drones, Citadel Turrets & Thermal Beams
    this.drawBeams(ctx, frame);
    this.drawTurrets(ctx, frame.turrets, useSprites);

    const drones = frame.drones;
    const droneImg = useSprites && spriteAtlas ? spriteAtlas.getDrawable('escort_drone', 128) : null;
    for (let i = 0; i < drones.count; i++) {
      const dx = drones.x[i];
      const dy = drones.y[i];
      const dr = drones.radius[i];

      ctx.beginPath();
      ctx.arc(dx, dy, dr, 0, Math.PI * 2);
      ctx.strokeStyle = 'rgba(16, 185, 129, 0.22)';
      ctx.lineWidth = 1.25;
      ctx.stroke();

      if (droneImg) {
        ctx.save();
        ctx.translate(dx, dy);
        ctx.rotate(drones.angle[i]);
        ctx.drawImage(droneImg, -12, -12, 24, 24);
        ctx.restore();
      } else {
        ctx.beginPath();
        for (let v = 0; v < 6; v++) {
          const a = drones.angle[i] + (v * Math.PI) / 3;
          const px = dx + Math.cos(a) * 7;
          const py = dy + Math.sin(a) * 7;
          if (v === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.closePath();
        ctx.fillStyle = 'rgba(16, 185, 129, 0.35)';
        ctx.fill();
        ctx.strokeStyle = '#34D399';
        ctx.lineWidth = 1.5;
        ctx.stroke();
      }

      // Subtle directional nose sightline indicating drone facing toward threat/Core
      const noseX = dx + Math.cos(drones.angle[i]) * 14;
      const noseY = dy + Math.sin(drones.angle[i]) * 14;
      const tipX = dx + Math.cos(drones.angle[i]) * 19;
      const tipY = dy + Math.sin(drones.angle[i]) * 19;
      ctx.beginPath();
      ctx.moveTo(noseX, noseY);
      ctx.lineTo(tipX, tipY);
      ctx.strokeStyle = theme.arena.droneFriendly;
      ctx.lineWidth = 1.6;
      ctx.stroke();
    }

    // 3. Overclock recharge + Hold-to-Overclock charge rings around reticle
    if (frame.phase === 'ActiveRun' && frame.overclockReadyRatio < 0.999) {
      ctx.beginPath();
      ctx.arc(
        frame.cursorX,
        frame.cursorY,
        14,
        -Math.PI * 0.5,
        -Math.PI * 0.5 + Math.PI * 2 * frame.overclockReadyRatio
      );
      ctx.strokeStyle = theme.arena.reticlePrimary;
      ctx.lineWidth = 2;
      ctx.stroke();
    }
    if (frame.phase === 'ActiveRun' && (frame.overclockHoldChargeRatio > 0.02 || frame.overclockHoldActive)) {
      const chargeR = 23 + (frame.overclockHoldActive ? Math.sin(this.animTimeSec * 18) * 1.5 : 0);
      ctx.beginPath();
      ctx.arc(frame.cursorX, frame.cursorY, chargeR, 0, Math.PI * 2);
      ctx.strokeStyle = 'rgba(244, 244, 245, 0.22)';
      ctx.lineWidth = 1.4;
      ctx.stroke();

      if (frame.overclockHoldChargeRatio > 0.02) {
        ctx.beginPath();
        ctx.arc(
          frame.cursorX,
          frame.cursorY,
          chargeR,
          -Math.PI * 0.5,
          -Math.PI * 0.5 + Math.PI * 2 * frame.overclockHoldChargeRatio
        );
        ctx.strokeStyle = theme.arena.shardFill;
        ctx.lineWidth = 3.2;
        ctx.stroke();
      }
    }

    // 4. Floating +Shard / combat texts
    if (options.showFloatingTexts) {
      const fts = frame.floatingTexts;
      ctx.font = '700 12px ui-monospace, SFMono-Regular, Menlo, monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      for (let i = 0; i < fts.count; i++) {
        ctx.globalAlpha = fts.alpha[i];
        ctx.fillStyle = theme.ui.bgVoid;
        ctx.fillText(fts.text[i], fts.x[i] + 1, fts.y[i] + 1);
        ctx.fillStyle = fts.color[i];
        ctx.fillText(fts.text[i], fts.x[i], fts.y[i]);
      }
      ctx.globalAlpha = 1;
    }

    ctx.restore();

    // 4b. Screen-space Off-Screen Threat Edge Indicators (Elites, Boss, Void Snipers outside frustum)
    if (frame.phase === 'ActiveRun') {
      this.drawOffscreenThreatIndicators(ctx, frame, theme.arena.threatBoss);
    }

    // 5. Optional 9:16 TikTok / Shorts Safe-Zone Guide (405px centered corridor on 1280x720)
    if (options.showShortsSafeGuide) {
      const corridorW = Math.round((ARENA_HEIGHT * 9) / 16);
      const x0 = (ARENA_WIDTH - corridorW) * 0.5;
      ctx.fillStyle = 'rgba(10, 10, 12, 0.42)';
      ctx.fillRect(0, 0, x0, ARENA_HEIGHT);
      ctx.fillRect(x0 + corridorW, 0, x0, ARENA_HEIGHT);

      ctx.setLineDash([6, 4]);
      ctx.strokeStyle = theme.arena.reticlePrimary;
      ctx.lineWidth = 1.5;
      ctx.strokeRect(x0 + 0.5, 0.5, corridorW - 1, ARENA_HEIGHT - 1);
      ctx.setLineDash([]);

      ctx.font = '600 10px ui-monospace, monospace';
      ctx.fillStyle = theme.arena.reticlePrimary;
      ctx.textAlign = 'center';
      ctx.fillText(`9:16 SHORTS SAFE ZONE (${corridorW}px)`, ARENA_WIDTH * 0.5, ARENA_HEIGHT - 14);
    }

    ctx.restore();
  }

  private drawBeams(ctx: CanvasRenderingContext2D, frame: EngineRenderFrame): void {
    const beams = frame.beams;
    if (beams.count <= 0) return;
    ctx.save();
    ctx.lineCap = 'round';
    for (let i = 0; i < beams.count; i++) {
      const r = Math.round(beams.r[i] * 255);
      const g = Math.round(beams.g[i] * 255);
      const b = Math.round(beams.b[i] * 255);
      ctx.beginPath();
      ctx.moveTo(beams.x1[i], beams.y1[i]);
      ctx.lineTo(beams.x2[i], beams.y2[i]);
      ctx.strokeStyle = `rgba(${r}, ${g}, ${b}, ${beams.alpha[i] * 0.35})`;
      ctx.lineWidth = beams.width[i] * 2.2;
      ctx.stroke();

      ctx.beginPath();
      ctx.moveTo(beams.x1[i], beams.y1[i]);
      ctx.lineTo(beams.x2[i], beams.y2[i]);
      ctx.strokeStyle = `rgba(255, 255, 255, ${beams.alpha[i] * 0.85})`;
      ctx.lineWidth = Math.max(1.5, beams.width[i] * 0.65);
      ctx.stroke();
    }
    ctx.restore();
  }

  private drawSniperBeams(ctx: CanvasRenderingContext2D, sniperBeams: SniperBeamView): void {
    if (sniperBeams.count <= 0) return;
    ctx.save();
    ctx.lineCap = 'round';
    for (let i = 0; i < sniperBeams.count; i++) {
      const ch = sniperBeams.chargeRatio[i];
      const pulse = 0.72 + 0.28 * Math.sin(this.animTimeSec * 24 + i);
      ctx.beginPath();
      ctx.moveTo(sniperBeams.x1[i], sniperBeams.y1[i]);
      ctx.lineTo(sniperBeams.x2[i], sniperBeams.y2[i]);
      ctx.setLineDash(ch > 0.72 ? [] : [10, 8]);
      ctx.strokeStyle = `rgba(244, 63, 94, ${(0.24 + ch * 0.68) * pulse})`;
      ctx.lineWidth = 1.2 + ch * 2.4;
      ctx.stroke();

      if (ch > 0.6) {
        ctx.setLineDash([]);
        ctx.beginPath();
        ctx.moveTo(sniperBeams.x1[i], sniperBeams.y1[i]);
        ctx.lineTo(sniperBeams.x2[i], sniperBeams.y2[i]);
        ctx.strokeStyle = `rgba(255, 228, 230, ${(ch - 0.6) * 2.0})`;
        ctx.lineWidth = 1.1;
        ctx.stroke();
      }
    }
    ctx.setLineDash([]);
    ctx.restore();
  }

  private drawThrusterCones(ctx: CanvasRenderingContext2D, frame: EngineRenderFrame): void {
    const nodes = frame.nodes;
    ctx.save();
    for (let i = 0; i < nodes.count; i++) {
      if (nodes.dissolving[i] || nodes.kind[i] === 5) continue;
      const spd = nodes.speed[i];
      if (spd < 28) continue;
      const nx = nodes.x[i];
      const ny = nodes.y[i];
      const nr = nodes.radius[i];
      if (!isWorldPointInView(this.camViewScratch, nx, ny, nr + 24)) continue;

      const ang = nodes.rotation[i];
      const flicker = 0.78 + 0.22 * Math.sin(this.animTimeSec * 36 + i * 2.1);
      const len = Math.min(26, (nr * 0.55 + spd * 0.045) * flicker);
      const backX = nx - Math.cos(ang) * (nr * 0.85);
      const backY = ny - Math.sin(ang) * (nr * 0.85);
      const tipX = backX - Math.cos(ang) * len;
      const tipY = backY - Math.sin(ang) * len;
      const perpX = -Math.sin(ang) * (nr * 0.26);
      const perpY = Math.cos(ang) * (nr * 0.26);

      ctx.beginPath();
      ctx.moveTo(backX + perpX, backY + perpY);
      ctx.lineTo(tipX, tipY);
      ctx.lineTo(backX - perpX, backY - perpY);
      ctx.closePath();
      ctx.fillStyle = nodes.isSniper[i]
        ? 'rgba(244, 63, 94, 0.52)'
        : nodes.isElite[i]
          ? 'rgba(251, 146, 60, 0.55)'
          : 'rgba(251, 191, 36, 0.36)';
      ctx.fill();
    }
    ctx.restore();
  }

  private drawOffscreenThreatIndicators(
    ctx: CanvasRenderingContext2D,
    frame: EngineRenderFrame,
    bossHex: string
  ): void {
    const nodes = frame.nodes;
    const padX = 28;
    const padTop = 64;
    const padBot = 58;
    const cx = ARENA_WIDTH * 0.5;
    const cy = ARENA_HEIGHT * 0.5;
    const maxDx = cx - padX;
    const maxDyTop = cy - padTop;
    const maxDyBot = cy - padBot;

    const projectToEdge = (sx: number, sy: number) => {
      const dx = sx - cx;
      const dy = sy - cy;
      const limitY = dy < 0 ? maxDyTop : maxDyBot;
      const scale = Math.min(maxDx / Math.max(1, Math.abs(dx)), limitY / Math.max(1, Math.abs(dy)));
      return { ix: cx + dx * scale, iy: cy + dy * scale, ang: Math.atan2(dy, dx) };
    };

    ctx.save();

    // 1. AEGIS-9 Base Home Beacon when player pans away from Core
    const coreSp = worldToScreen(this.camViewScratch, frame.coreX, frame.coreY, this.screenPtScratch);
    if (
      coreSp.x < 12 ||
      coreSp.x > ARENA_WIDTH - 12 ||
      coreSp.y < 12 ||
      coreSp.y > ARENA_HEIGHT - 12
    ) {
      const { ix, iy, ang } = projectToEdge(coreSp.x, coreSp.y);
      ctx.save();
      ctx.translate(ix, iy);
      ctx.rotate(ang);
      ctx.beginPath();
      ctx.moveTo(11, 0);
      ctx.lineTo(-7, 7);
      ctx.lineTo(-3, 0);
      ctx.lineTo(-7, -7);
      ctx.closePath();
      ctx.fillStyle = '#38BDF8';
      ctx.fill();
      ctx.strokeStyle = '#FDE68A';
      ctx.lineWidth = 1.4;
      ctx.stroke();
      ctx.restore();

      ctx.font = '700 9px "Oxanium", ui-monospace, monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = '#38BDF8';
      ctx.fillText('AEGIS-9', ix - Math.cos(ang) * 26, iy - Math.sin(ang) * 18);
    }

    // 2. Priority Threat Chevrons (Boss, Elites, Void Snipers + capped Armada ticks)
    let swarmTicksShown = 0;
    for (let i = 0; i < nodes.count; i++) {
      if (nodes.dissolving[i]) continue;
      const isBoss = Boolean(nodes.isBoss[i]);
      if (nodes.kind[i] === 5 && !isBoss) continue; // Skip AEGIS-9 Core entry

      const isElite = Boolean(nodes.isElite[i]);
      const isSniper = Boolean(nodes.isSniper[i]);
      const isPriority = isBoss || isElite || isSniper;
      if (!isPriority && swarmTicksShown >= 8) continue;

      const sp = worldToScreen(this.camViewScratch, nodes.x[i], nodes.y[i], this.screenPtScratch);
      if (sp.x >= 18 && sp.x <= ARENA_WIDTH - 18 && sp.y >= 18 && sp.y <= ARENA_HEIGHT - 18) {
        continue;
      }

      const { ix, iy, ang } = projectToEdge(sp.x, sp.y);
      const sz = isBoss ? 12 : isElite ? 9.5 : isSniper ? 8.5 : 5.5;

      ctx.save();
      ctx.translate(ix, iy);
      if (isSniper) {
        const pulse = 0.55 + 0.45 * Math.sin(this.animTimeSec * 14 + i);
        ctx.beginPath();
        ctx.arc(0, 0, sz + 4 + pulse * 2.5, 0, Math.PI * 2);
        ctx.strokeStyle = `rgba(244, 63, 94, ${0.45 + pulse * 0.45})`;
        ctx.lineWidth = 1.4;
        ctx.stroke();
      }
      ctx.rotate(ang);
      ctx.beginPath();
      ctx.moveTo(sz, 0);
      ctx.lineTo(-sz * 0.8, sz * 0.72);
      ctx.lineTo(-sz * 0.35, 0);
      ctx.lineTo(-sz * 0.8, -sz * 0.72);
      ctx.closePath();
      ctx.fillStyle = isBoss
        ? bossHex
        : isSniper
          ? '#F43F5E'
          : isElite
            ? '#FB923C'
            : 'rgba(251, 113, 133, 0.72)';
      ctx.fill();
      if (isPriority) {
        ctx.strokeStyle = '#FFFFFF';
        ctx.lineWidth = 1.2;
        ctx.stroke();
      }
      ctx.restore();

      if (!isPriority) swarmTicksShown++;
    }
    ctx.restore();
  }

  private drawTurrets(ctx: CanvasRenderingContext2D, turrets: TurretSoAView, useSprites: boolean): void {
    for (let i = 0; i < turrets.count; i++) {
      const tx = turrets.x[i];
      const ty = turrets.y[i];
      const tr = turrets.radius[i];
      const ang = turrets.angle[i];
      const kind = turrets.kind[i];
      const recoilPx = turrets.recoil[i] * 5.2;
      const flash = turrets.muzzleFlash[i];
      const col = `rgb(${Math.round(turrets.r[i] * 255)}, ${Math.round(turrets.g[i] * 255)}, ${Math.round(turrets.b[i] * 255)})`;
      const turretSprite = useSprites ? sharedWeaponComposer.getTurretSpriteMip128(kind) : null;

      ctx.save();
      ctx.translate(tx - Math.cos(ang) * recoilPx, ty - Math.sin(ang) * recoilPx);
      if (turretSprite) {
        ctx.beginPath();
        ctx.arc(0, 0, tr * 1.15, 0, Math.PI * 2);
        ctx.strokeStyle = col;
        ctx.globalAlpha = 0.45;
        ctx.lineWidth = 1.6;
        ctx.stroke();
        ctx.globalAlpha = 1;
        // Top-down weapon chassis artwork faces -Y (up); rotate +90deg so barrels track aim angle
        ctx.rotate(ang + Math.PI * 0.5);
        const drawSize = tr * 2.65;
        ctx.drawImage(turretSprite, -drawSize * 0.5, -drawSize * 0.5, drawSize, drawSize);
        if (flash > 0.05) {
          ctx.beginPath();
          ctx.arc(0, -tr * 1.28, 3.5 + flash * 6.5, 0, Math.PI * 2);
          ctx.fillStyle = `rgba(255, 250, 220, ${flash * 0.85})`;
          ctx.fill();
        }
        if (turrets.lockedPaint[i]) {
          ctx.beginPath();
          ctx.arc(0, 0, tr * 1.32, 0, Math.PI * 2);
          ctx.strokeStyle = 'rgba(245, 158, 11, 0.72)';
          ctx.lineWidth = 1.4;
          ctx.stroke();
        }
        ctx.restore();
        continue;
      }

      ctx.rotate(ang);
      ctx.strokeStyle = col;
      ctx.fillStyle = 'rgba(20, 22, 26, 0.86)';
      ctx.lineWidth = 1.8;

      if (kind === 1) {
        // Arc Coil Pylon diamond + inner emitter
        ctx.beginPath();
        ctx.moveTo(tr, 0);
        ctx.lineTo(0, tr * 0.8);
        ctx.lineTo(-tr, 0);
        ctx.lineTo(0, -tr * 0.8);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(0, 0, tr * 0.32, 0, Math.PI * 2);
        ctx.fillStyle = col;
        ctx.fill();
      } else if (kind === 4) {
        // Spinning Orbital Sawblade
        ctx.beginPath();
        const teeth = 8;
        for (let t = 0; t < teeth * 2; t++) {
          const a = (t * Math.PI) / teeth;
          const rStep = t % 2 === 0 ? tr : tr * 0.56;
          if (t === 0) ctx.moveTo(Math.cos(a) * rStep, Math.sin(a) * rStep);
          else ctx.lineTo(Math.cos(a) * rStep, Math.sin(a) * rStep);
        }
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      } else {
        // Rotary Turret / Thermal Sentry / Seeker hull + forward gun barrel
        ctx.beginPath();
        ctx.arc(0, 0, tr * 0.78, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(tr * 0.25, -2.5);
        ctx.lineTo(tr * 1.25, -1.8);
        ctx.lineTo(tr * 1.25, 1.8);
        ctx.lineTo(tr * 0.25, 2.5);
        ctx.closePath();
        ctx.fillStyle = col;
        ctx.fill();
      }

      if (flash > 0.05) {
        ctx.beginPath();
        ctx.arc(tr * 1.32, 0, 3 + flash * 5.5, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(255, 250, 220, ${flash * 0.85})`;
        ctx.fill();
      }

      if (turrets.lockedPaint[i]) {
        ctx.beginPath();
        ctx.arc(0, 0, tr + 3, 0, Math.PI * 2);
        ctx.strokeStyle = 'rgba(245, 158, 11, 0.55)';
        ctx.lineWidth = 1.2;
        ctx.stroke();
      }
      ctx.restore();
    }
  }

  private drawFallbackGridOnly(ctx: CanvasRenderingContext2D, options: RenderVisualOptions): void {
    const theme = getThemeDefinition(options.themeId);
    ctx.fillStyle = options.highContrastGrid ? theme.ui.bgVoid : theme.ui.bgSurface;
    ctx.fillRect(0, 0, ARENA_WIDTH, ARENA_HEIGHT);
  }

  private drawFallbackArena(
    ctx: CanvasRenderingContext2D,
    frame: EngineRenderFrame,
    options: RenderVisualOptions
  ): void {
    const theme = getThemeDefinition(options.themeId);
    const camZoom = Math.max(CAMERA_MIN_ZOOM, frame.cameraZoom || 1);

    ctx.save();
    ctx.translate(ARENA_WIDTH * 0.5 + frame.shakeX, ARENA_HEIGHT * 0.5 + frame.shakeY);
    ctx.scale(camZoom, camZoom);
    ctx.translate(-frame.cameraX, -frame.cameraY);

    // Subtle Deep Void orbital range rings centered on AEGIS-9
    ctx.strokeStyle = options.highContrastGrid
      ? 'rgba(161, 161, 170, 0.20)'
      : 'rgba(161, 161, 170, 0.09)';
    ctx.lineWidth = 1.2 / camZoom;
    for (let i = 0; i < ORBITAL_RING_RADII.length; i++) {
      ctx.beginPath();
      ctx.arc(frame.coreX, frame.coreY, ORBITAL_RING_RADII[i], 0, Math.PI * 2);
      ctx.stroke();
    }

    const nodes = frame.nodes;
    for (let i = 0; i < nodes.count; i++) {
      ctx.save();
      ctx.globalAlpha = nodes.alpha[i];
      ctx.translate(nodes.x[i], nodes.y[i]);
      ctx.rotate(nodes.rotation[i]);
      const r = nodes.radius[i];
      const kind = Math.round(nodes.kind[i]);

      ctx.beginPath();
      if (kind === 0) {
        ctx.rect(-r * 0.86, -r * 0.86, r * 1.72, r * 1.72);
        ctx.fillStyle = 'rgba(225, 29, 72, 0.28)';
        ctx.strokeStyle = theme.arena.threatPrimary;
      } else if (kind === 1) {
        for (let v = 0; v < 6; v++) {
          const a = (v * Math.PI) / 3;
          if (v === 0) ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r);
          else ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
        }
        ctx.closePath();
        ctx.fillStyle = 'rgba(234, 88, 12, 0.36)';
        ctx.strokeStyle = theme.arena.threatHeavy;
      } else if (kind === 2) {
        for (let v = 0; v < 3; v++) {
          const a = (v * Math.PI * 2) / 3;
          if (v === 0) ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r);
          else ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
        }
        ctx.closePath();
        ctx.fillStyle = 'rgba(245, 158, 11, 0.28)';
        ctx.strokeStyle = theme.arena.threatHarvester;
      } else if (kind === 5) {
        for (let v = 0; v < 8; v++) {
          const a = (v * Math.PI) / 4;
          if (v === 0) ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r);
          else ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
        }
        ctx.closePath();
        ctx.fillStyle = nodes.isBoss[i]
          ? 'rgba(244, 63, 94, 0.35)'
          : 'rgba(245, 158, 11, 0.28)';
        ctx.strokeStyle = nodes.isBoss[i] ? theme.arena.threatBoss : theme.arena.coreRing;
      } else {
        ctx.moveTo(0, -r);
        ctx.lineTo(r, 0);
        ctx.lineTo(0, r);
        ctx.lineTo(-r, 0);
        ctx.closePath();
        ctx.fillStyle = 'rgba(244, 63, 94, 0.32)';
        ctx.strokeStyle = '#FDA4AF';
      }
      ctx.fill();
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.restore();
    }

    const projs = frame.projectiles;
    for (let i = 0; i < projs.count; i++) {
      ctx.save();
      ctx.translate(projs.x[i], projs.y[i]);
      ctx.rotate(projs.rotation[i]);
      ctx.fillStyle = `rgb(${Math.round(projs.r[i] * 255)}, ${Math.round(
        projs.g[i] * 255
      )}, ${Math.round(projs.b[i] * 255)})`;
      if (projs.ptype[i] === 1) {
        ctx.beginPath();
        ctx.arc(0, 0, 6, 0, Math.PI * 2);
        ctx.fill();
      } else if (projs.ptype[i] === 3) {
        ctx.beginPath();
        ctx.moveTo(9, 0);
        ctx.lineTo(0, 5);
        ctx.lineTo(-9, 0);
        ctx.lineTo(0, -5);
        ctx.closePath();
        ctx.fill();
      } else {
        ctx.fillRect(-8, -3, 16, 6);
      }
      ctx.restore();
    }

    const shards = frame.shards;
    for (let i = 0; i < shards.count; i++) {
      ctx.save();
      ctx.translate(shards.x[i], shards.y[i]);
      ctx.rotate(shards.rotation[i]);
      const r = shards.radius[i];
      ctx.beginPath();
      ctx.moveTo(0, -r);
      ctx.lineTo(r, 0);
      ctx.lineTo(0, r);
      ctx.lineTo(-r, 0);
      ctx.closePath();
      ctx.fillStyle = shards.g[i] > 0.8 ? '#FEF08A' : '#F59E0B';
      ctx.fill();
      ctx.restore();
    }

    const sw = frame.shockwaves;
    for (let i = 0; i < sw.count; i++) {
      ctx.beginPath();
      ctx.arc(sw.x[i], sw.y[i], sw.radius[i], 0, Math.PI * 2);
      ctx.strokeStyle = `rgba(${Math.round(sw.r[i] * 255)}, ${Math.round(
        sw.g[i] * 255
      )}, ${Math.round(sw.b[i] * 255)}, ${sw.alpha[i]})`;
      ctx.lineWidth = sw.thickness[i];
      ctx.stroke();
    }

    const arcs = frame.arcs;
    for (let i = 0; i < arcs.count; i++) {
      ctx.beginPath();
      ctx.moveTo(arcs.x1[i], arcs.y1[i]);
      ctx.lineTo(arcs.jitterX[i], arcs.jitterY[i]);
      ctx.lineTo(arcs.x2[i], arcs.y2[i]);
      ctx.strokeStyle = `rgba(192, 132, 252, ${arcs.alpha[i]})`;
      ctx.lineWidth = 2;
      ctx.stroke();
    }

    const pts = frame.particles;
    for (let i = 0; i < pts.count; i++) {
      ctx.beginPath();
      ctx.arc(pts.x[i], pts.y[i], pts.radius[i], 0, Math.PI * 2);
      ctx.fillStyle = rgbToRgbaCss(pts.r[i], pts.g[i], pts.b[i], pts.alpha[i]);
      ctx.fill();
    }

    if (frame.phase === 'ActiveRun') {
      ctx.setLineDash([5, 5]);
      ctx.beginPath();
      ctx.arc(frame.cursorX, frame.cursorY, frame.vacuumRadius, 0, Math.PI * 2);
      ctx.strokeStyle = theme.arena.reticleSecondary;
      ctx.lineWidth = 1.5;
      ctx.stroke();
      ctx.setLineDash([]);

      ctx.beginPath();
      ctx.arc(frame.cursorX, frame.cursorY, frame.scannerRadius, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(245, 158, 11, 0.05)';
      ctx.fill();
      ctx.strokeStyle = theme.arena.reticlePrimary;
      ctx.lineWidth = 1.5;
      ctx.stroke();

      ctx.beginPath();
      ctx.arc(frame.cursorX, frame.cursorY, 3, 0, Math.PI * 2);
      ctx.fillStyle = theme.arena.coreRing;
      ctx.fill();
    }

    ctx.restore();
  }
}
