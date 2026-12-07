import React, { useEffect, useRef } from 'react';
import { CAMERA_DEFAULT_ZOOM } from '../engine/cameraController';
import type { SignalBreacherEngine } from '../engine/signalBreacherEngine';
import {
  ARENA_HEIGHT,
  ARENA_WIDTH,
  CORE_X,
  CORE_Y,
  WORLD_HEIGHT,
  WORLD_WIDTH,
} from '../renderer/rendererTypes';
import { IconCrosshair, IconRadar, IconZoomIn, IconZoomOut } from './TacticalIcons';

interface TacticalRadarMinimapProps {
  engineRef: React.RefObject<SignalBreacherEngine>;
  cameraZoom: number;
  compact: boolean;
  onNavigateWorld: (worldX: number, worldY: number) => void;
  onRecenter: () => void;
  onAdjustZoom: (delta: number) => void;
  onResetZoom: () => void;
}

const DESKTOP_W = 188;
const DESKTOP_H = 106;
const COMPACT_W = 128;
const COMPACT_H = 72;

export const TacticalRadarMinimap: React.FC<TacticalRadarMinimapProps> = ({
  engineRef,
  cameraZoom,
  compact,
  onNavigateWorld,
  onRecenter,
  onAdjustZoom,
  onResetZoom,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const draggingRef = useRef(false);
  const width = compact ? COMPACT_W : DESKTOP_W;
  const height = compact ? COMPACT_H : DESKTOP_H;

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = Math.min(2, window.devicePixelRatio || 1);
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);

    let rafId = 0;
    let lastDraw = 0;
    let sweepAngle = 0;

    const renderRadar = (now: number) => {
      if (now - lastDraw >= 45) {
        const dtSec = Math.min(0.1, (now - lastDraw) / 1000);
        lastDraw = now;
        sweepAngle = (sweepAngle + dtSec * 1.15) % (Math.PI * 2);

        const frame = engineRef.current.getRenderFrame();
        const sx = width / WORLD_WIDTH;
        const sy = height / WORLD_HEIGHT;

        ctx.save();
        ctx.scale(dpr, dpr);

        // Deep tactical radar substrate
        ctx.fillStyle = '#060a11';
        ctx.fillRect(0, 0, width, height);

        // Tactical grid lines
        ctx.strokeStyle = 'rgba(56, 189, 248, 0.09)';
        ctx.lineWidth = 0.75;
        ctx.beginPath();
        for (let gx = 1; gx < 4; gx++) {
          const px = (width * gx) / 4;
          ctx.moveTo(px, 0);
          ctx.lineTo(px, height);
        }
        for (let gy = 1; gy < 3; gy++) {
          const py = (height * gy) / 3;
          ctx.moveTo(0, py);
          ctx.lineTo(width, py);
        }
        ctx.stroke();

        // Concentric AEGIS-9 orbital range rings
        const corePx = CORE_X * sx;
        const corePy = CORE_Y * sy;
        ctx.strokeStyle = 'rgba(56, 189, 248, 0.14)';
        for (const r of [420, 820, 1280]) {
          ctx.beginPath();
          ctx.ellipse(corePx, corePy, r * sx, r * sy, 0, 0, Math.PI * 2);
          ctx.stroke();
        }

        // Subtle rotating sweep cone
        const sweepGrad = ctx.createRadialGradient(corePx, corePy, 2, corePx, corePy, width * 0.56);
        sweepGrad.addColorStop(0, 'rgba(56, 189, 248, 0.18)');
        sweepGrad.addColorStop(1, 'rgba(56, 189, 248, 0.0)');
        ctx.fillStyle = sweepGrad;
        ctx.beginPath();
        ctx.moveTo(corePx, corePy);
        ctx.arc(corePx, corePy, width * 0.58, sweepAngle - 0.55, sweepAngle);
        ctx.closePath();
        ctx.fill();

        // Data shards (subtle gold glints)
        const shards = frame.shards;
        ctx.fillStyle = 'rgba(251, 191, 36, 0.58)';
        for (let i = 0; i < shards.count; i++) {
          ctx.fillRect(shards.x[i] * sx - 0.7, shards.y[i] * sy - 0.7, 1.5, 1.5);
        }

        // Enemy Void Bolts (tiny magenta/rose sparks)
        const projs = frame.projectiles;
        ctx.fillStyle = 'rgba(251, 113, 133, 0.8)';
        for (let i = 0; i < projs.count; i++) {
          if (projs.ptype[i] !== 3) continue;
          ctx.fillRect(projs.x[i] * sx - 0.8, projs.y[i] * sy - 0.8, 1.6, 1.6);
        }

        // Active sniper laser sightlines on radar
        const sBeams = frame.sniperBeams;
        if (sBeams.count > 0) {
          ctx.strokeStyle = 'rgba(244, 63, 94, 0.75)';
          ctx.lineWidth = 0.9;
          for (let i = 0; i < sBeams.count; i++) {
            ctx.beginPath();
            ctx.moveTo(sBeams.x1[i] * sx, sBeams.y1[i] * sy);
            ctx.lineTo(sBeams.x2[i] * sx, sBeams.y2[i] * sy);
            ctx.stroke();
          }
        }

        // Enemy Armada blips
        const nodes = frame.nodes;
        for (let i = 0; i < nodes.count; i++) {
          if (nodes.dissolving[i]) continue;
          const isBoss = Boolean(nodes.isBoss[i]);
          if (nodes.kind[i] === 5 && !isBoss) continue; // Skip AEGIS-9 Core entry

          const bx = nodes.x[i] * sx;
          const by = nodes.y[i] * sy;
          const isSniper = Boolean(nodes.isSniper[i]);
          const isElite = Boolean(nodes.isElite[i]);

          if (isBoss) {
            ctx.fillStyle = '#F43F5E';
            ctx.beginPath();
            ctx.arc(bx, by, 4.2, 0, Math.PI * 2);
            ctx.fill();
            ctx.strokeStyle = '#FFE4E6';
            ctx.lineWidth = 1;
            ctx.stroke();
          } else if (isSniper) {
            const pulse = 0.6 + 0.4 * Math.sin(now * 0.012 + i);
            ctx.strokeStyle = `rgba(244, 63, 94, ${pulse})`;
            ctx.lineWidth = 1;
            ctx.beginPath();
            ctx.arc(bx, by, 4.2, 0, Math.PI * 2);
            ctx.stroke();
            ctx.fillStyle = '#FB7185';
            ctx.fillRect(bx - 1.6, by - 1.6, 3.2, 3.2);
          } else if (isElite) {
            ctx.fillStyle = '#D946EF';
            ctx.beginPath();
            ctx.arc(bx, by, 3.0, 0, Math.PI * 2);
            ctx.fill();
          } else if (nodes.kind[i] === 2) {
            ctx.fillStyle = '#F59E0B';
            ctx.fillRect(bx - 1.4, by - 1.4, 2.8, 2.8);
          } else if (nodes.kind[i] === 1) {
            ctx.fillStyle = '#FB923C';
            ctx.fillRect(bx - 1.7, by - 1.7, 3.4, 3.4);
          } else {
            ctx.fillStyle = '#FB7185';
            ctx.fillRect(bx - 1.3, by - 1.3, 2.6, 2.6);
          }
        }

        // AEGIS-9 Base Core Beacon
        ctx.fillStyle = '#38BDF8';
        ctx.beginPath();
        ctx.moveTo(corePx, corePy - 3.6);
        ctx.lineTo(corePx + 3.6, corePy);
        ctx.lineTo(corePx, corePy + 3.6);
        ctx.lineTo(corePx - 3.6, corePy);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = '#FDE68A';
        ctx.lineWidth = 1;
        ctx.stroke();

        // Live Camera Viewport Frustum Rectangle
        const z = Math.max(0.4, frame.cameraZoom || 0.85);
        const viewW = Math.min(WORLD_WIDTH, ARENA_WIDTH / z) * sx;
        const viewH = Math.min(WORLD_HEIGHT, ARENA_HEIGHT / z) * sy;
        const vx = Math.max(0.5, Math.min(width - viewW - 0.5, frame.cameraX * sx - viewW * 0.5));
        const vy = Math.max(0.5, Math.min(height - viewH - 0.5, frame.cameraY * sy - viewH * 0.5));
        ctx.strokeStyle = 'rgba(56, 189, 248, 0.92)';
        ctx.lineWidth = 1.25;
        ctx.strokeRect(vx, vy, viewW, viewH);
        ctx.fillStyle = 'rgba(56, 189, 248, 0.07)';
        ctx.fillRect(vx, vy, viewW, viewH);

        ctx.restore();
      }
      rafId = window.requestAnimationFrame(renderRadar);
    };

    rafId = window.requestAnimationFrame(renderRadar);
    return () => window.cancelAnimationFrame(rafId);
  }, [engineRef, width, height]);

  const mapPointerToWorld = (clientX: number, clientY: number) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const nx = Math.max(0, Math.min(1, (clientX - rect.left) / Math.max(1, rect.width)));
    const ny = Math.max(0, Math.min(1, (clientY - rect.top) / Math.max(1, rect.height)));
    onNavigateWorld(nx * WORLD_WIDTH, ny * WORLD_HEIGHT);
  };

  return (
    <div
      data-testid="tactical-radar-minimap"
      onPointerDown={(e) => e.stopPropagation()}
      className="pointer-events-auto flex flex-col items-end gap-1 select-none"
    >
      {/* Bespoke Google Flow Brushed-Titanium Radar Bezel Framing Live Interactive Canvas */}
      <div
        className="relative drop-shadow-[0_10px_22px_rgba(0,0,0,0.72)]"
        style={{
          width: `${width + (compact ? 20 : 28)}px`,
          height: `${height + (compact ? 18 : 26)}px`,
        }}
      >
        <canvas
          ref={canvasRef}
          data-testid="tactical-radar-canvas"
          style={{
            width: `${width}px`,
            height: `${height}px`,
            left: compact ? '10px' : '14px',
            top: compact ? '9px' : '13px',
          }}
          className="absolute block cursor-crosshair touch-none rounded-[2px]"
          onPointerDown={(e) => {
            e.stopPropagation();
            draggingRef.current = true;
            try {
              e.currentTarget.setPointerCapture?.(e.pointerId);
            } catch {
              // Ignore capture errors
            }
            mapPointerToWorld(e.clientX, e.clientY);
          }}
          onPointerMove={(e) => {
            if (!draggingRef.current) return;
            e.stopPropagation();
            mapPointerToWorld(e.clientX, e.clientY);
          }}
          onPointerUp={(e) => {
            draggingRef.current = false;
            try {
              e.currentTarget.releasePointerCapture?.(e.pointerId);
            } catch {
              // Ignore
            }
          }}
          onPointerCancel={() => {
            draggingRef.current = false;
          }}
        />
        <img
          src="./assets/ui/ui_radar_bezel.png"
          alt=""
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 w-full h-full object-fill select-none"
        />
        <div className="pointer-events-none absolute top-[3px] left-1/2 -translate-x-1/2 px-2 py-0.2 bg-slate-950/90 border border-sky-400/30 text-[8px] font-display font-bold tracking-[0.16em] text-sky-300 uppercase flex items-center gap-1 whitespace-nowrap">
          <IconRadar size={9} className="text-sky-400" />
          <span>SECTOR RADAR</span>
        </div>
      </div>

      {/* Integrated Compact Zoom & Recenter Rail */}
      <div
        data-testid="hud-zoom-controls"
        style={{ width: `${width + (compact ? 20 : 28)}px` }}
        className="sb-plate sb-plate-cyan sb-chamfer-sm flex items-center justify-between gap-1 px-2 py-0.5 text-[10px] font-telemetry"
      >
        <div className="flex items-center gap-0.5">
          <button
            type="button"
            tabIndex={-1}
            data-testid="hud-zoom-out"
            title="Zoom Out (Full Sector 0.4x)"
            onClick={(e) => {
              e.stopPropagation();
              e.currentTarget.blur();
              onAdjustZoom(-0.2);
            }}
            className="p-0.5 text-slate-300 hover:text-amber-300 cursor-pointer"
          >
            <IconZoomOut size={12} />
          </button>
          <button
            type="button"
            tabIndex={-1}
            data-testid="hud-zoom-reset"
            title={`Reset Zoom (${CAMERA_DEFAULT_ZOOM.toFixed(2)}x)`}
            onClick={(e) => {
              e.stopPropagation();
              e.currentTarget.blur();
              onResetZoom();
            }}
            className="px-1 text-amber-300 font-bold hover:text-amber-200 cursor-pointer tabular-nums"
          >
            {cameraZoom.toFixed(1)}x
          </button>
          <button
            type="button"
            tabIndex={-1}
            data-testid="hud-zoom-in"
            title="Zoom In (Up to 2.0x)"
            onClick={(e) => {
              e.stopPropagation();
              e.currentTarget.blur();
              onAdjustZoom(0.2);
            }}
            className="p-0.5 text-slate-300 hover:text-amber-300 cursor-pointer"
          >
            <IconZoomIn size={12} />
          </button>
        </div>

        <button
          type="button"
          tabIndex={-1}
          data-testid="hud-recenter-btn"
          title="Recenter on AEGIS-9 (C / Home)"
          onClick={(e) => {
            e.stopPropagation();
            e.currentTarget.blur();
            onRecenter();
          }}
          className="inline-flex items-center gap-1 px-1.5 py-0.5 text-[9px] font-display tracking-wider uppercase text-sky-300 hover:text-amber-300 cursor-pointer"
        >
          <IconCrosshair size={11} />
          {!compact && <span>CORE</span>}
        </button>
      </div>
    </div>
  );
};
