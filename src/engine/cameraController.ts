// Pure Zero-GC Deep Void Camera Controller (0.45x - 2.0x Zoom + Feedback-Free Look-Ahead Pan)
import {
  ARENA_HEIGHT,
  ARENA_WIDTH,
  CORE_X,
  CORE_Y,
  WORLD_HEIGHT,
  WORLD_WIDTH,
} from '../renderer/rendererTypes';
import { clamp } from '../utils/math';

export const CAMERA_MIN_ZOOM = 0.45;
export const CAMERA_MAX_ZOOM = 2.0;
export const CAMERA_DEFAULT_ZOOM = 0.85;

export interface CameraState {
  x: number;
  y: number;
  zoom: number;
  targetX: number;
  targetY: number;
  targetZoom: number;
  minZoom: number;
  maxZoom: number;
}

export interface Point2D {
  x: number;
  y: number;
}

/** Initializes a Deep Void camera centered on AEGIS-9 with crisp default framing. */
export function createDefaultCameraState(initialZoom = CAMERA_DEFAULT_ZOOM): CameraState {
  const z = clamp(initialZoom, CAMERA_MIN_ZOOM, CAMERA_MAX_ZOOM);
  return {
    x: CORE_X,
    y: CORE_Y,
    zoom: z,
    targetX: CORE_X,
    targetY: CORE_Y,
    targetZoom: z,
    minZoom: CAMERA_MIN_ZOOM,
    maxZoom: CAMERA_MAX_ZOOM,
  };
}

/** Sets clamped target camera zoom level (e.g. from wheel, pinch, or HUD +/- presets). */
export function setTargetZoom(cam: CameraState, nextZoom: number): number {
  cam.targetZoom = clamp(nextZoom, cam.minZoom, cam.maxZoom);
  return cam.targetZoom;
}

/** Adjusts target camera zoom multiplicatively or by fixed step cleanly. */
export function adjustTargetZoom(cam: CameraState, deltaZoom: number): number {
  return setTargetZoom(cam, cam.targetZoom + deltaZoom);
}

/**
 * Advances smooth camera zoom and screen-space look-ahead pan without cursor feedback loops.
 * `normScreenX` and `normScreenY` lie in [-1, 1] relative to the viewport center.
 */
export function stepCamera(
  cam: CameraState,
  normScreenX: number,
  normScreenY: number,
  dt: number
): void {
  const zoomRate = 1 - Math.exp(-10.5 * dt);
  cam.zoom += (cam.targetZoom - cam.zoom) * zoomRate;

  const panFactor = clamp((cam.zoom - 0.65) / 1.35, 0, 1);
  const maxOffsetX = 320 * panFactor;
  const maxOffsetY = 190 * panFactor;
  const desiredX = CORE_X + clamp(normScreenX, -1, 1) * maxOffsetX;
  const desiredY = CORE_Y + clamp(normScreenY, -1, 1) * maxOffsetY;

  const halfViewW = (ARENA_WIDTH * 0.5) / Math.max(cam.minZoom, cam.zoom);
  const halfViewH = (ARENA_HEIGHT * 0.5) / Math.max(cam.minZoom, cam.zoom);

  cam.targetX =
    halfViewW * 2 >= WORLD_WIDTH
      ? CORE_X
      : clamp(desiredX, halfViewW, WORLD_WIDTH - halfViewW);
  cam.targetY =
    halfViewH * 2 >= WORLD_HEIGHT
      ? CORE_Y
      : clamp(desiredY, halfViewH, WORLD_HEIGHT - halfViewH);

  const panRate = 1 - Math.exp(-7.5 * dt);
  cam.x += (cam.targetX - cam.x) * panRate;
  cam.y += (cam.targetY - cam.y) * panRate;
}

/** Converts viewport logical coordinates (1280x720) to 3200x1800 Deep Void world coordinates. */
export function screenToWorld(
  cam: Pick<CameraState, 'x' | 'y' | 'zoom'>,
  screenX: number,
  screenY: number,
  out: Point2D = { x: 0, y: 0 }
): Point2D {
  const z = Math.max(CAMERA_MIN_ZOOM, cam.zoom);
  out.x = clamp((screenX - ARENA_WIDTH * 0.5) / z + cam.x, 12, WORLD_WIDTH - 12);
  out.y = clamp((screenY - ARENA_HEIGHT * 0.5) / z + cam.y, 12, WORLD_HEIGHT - 12);
  return out;
}

/** Converts 3200x1800 Deep Void world coordinates to 1280x720 viewport logical coordinates. */
export function worldToScreen(
  cam: Pick<CameraState, 'x' | 'y' | 'zoom'>,
  worldX: number,
  worldY: number,
  out: Point2D = { x: 0, y: 0 }
): Point2D {
  const z = Math.max(CAMERA_MIN_ZOOM, cam.zoom);
  out.x = (worldX - cam.x) * z + ARENA_WIDTH * 0.5;
  out.y = (worldY - cam.y) * z + ARENA_HEIGHT * 0.5;
  return out;
}

/** Returns true when a world-space point + padding lies within the current camera frustum. */
export function isWorldPointInView(
  cam: Pick<CameraState, 'x' | 'y' | 'zoom'>,
  worldX: number,
  worldY: number,
  padWorldPx = 40
): boolean {
  const z = Math.max(CAMERA_MIN_ZOOM, cam.zoom);
  const halfW = (ARENA_WIDTH * 0.5) / z + padWorldPx;
  const halfH = (ARENA_HEIGHT * 0.5) / z + padWorldPx;
  return Math.abs(worldX - cam.x) <= halfW && Math.abs(worldY - cam.y) <= halfH;
}
