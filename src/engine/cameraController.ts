// Pure Zero-GC Deep Void Camera Controller (0.40x - 2.0x Zoom + Free Panning + Look-Ahead)
import {
  ARENA_HEIGHT,
  ARENA_WIDTH,
  CORE_X,
  CORE_Y,
  WORLD_HEIGHT,
  WORLD_WIDTH,
} from '../renderer/rendererTypes';
import { clamp } from '../utils/math';

export const CAMERA_MIN_ZOOM = 0.4;
export const CAMERA_MAX_ZOOM = 2.0;
export const CAMERA_DEFAULT_ZOOM = 0.85;

export interface CameraState {
  x: number;
  y: number;
  zoom: number;
  targetX: number;
  targetY: number;
  targetZoom: number;
  anchorX: number;
  anchorY: number;
  panInputX: number;
  panInputY: number;
  edgePanEnabled: boolean;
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
    anchorX: CORE_X,
    anchorY: CORE_Y,
    panInputX: 0,
    panInputY: 0,
    edgePanEnabled: true,
    minZoom: CAMERA_MIN_ZOOM,
    maxZoom: CAMERA_MAX_ZOOM,
  };
}

function clampAnchorToWorld(cam: CameraState): void {
  const z = Math.max(cam.minZoom, cam.zoom);
  const halfViewW = (ARENA_WIDTH * 0.5) / z;
  const halfViewH = (ARENA_HEIGHT * 0.5) / z;
  cam.anchorX =
    halfViewW * 2 >= WORLD_WIDTH
      ? CORE_X
      : clamp(cam.anchorX, halfViewW, WORLD_WIDTH - halfViewW);
  cam.anchorY =
    halfViewH * 2 >= WORLD_HEIGHT
      ? CORE_Y
      : clamp(cam.anchorY, halfViewH, WORLD_HEIGHT - halfViewH);
}

/** Sets clamped target camera zoom level (e.g. from wheel, pinch, or HUD +/- presets). */
export function setTargetZoom(cam: CameraState, nextZoom: number): number {
  cam.targetZoom = clamp(nextZoom, cam.minZoom, cam.maxZoom);
  return cam.targetZoom;
}

/** Adjusts target camera zoom cleanly within [0.40x, 2.0x]. */
export function adjustTargetZoom(cam: CameraState, deltaZoom: number): number {
  return setTargetZoom(cam, cam.targetZoom + deltaZoom);
}

/** Sets persistent free-pan world anchor (used by Tactical Radar click/drag). */
export function setCameraAnchor(cam: CameraState, worldX: number, worldY: number): void {
  cam.anchorX = worldX;
  cam.anchorY = worldY;
  clampAnchorToWorld(cam);
}

/** Pans the free camera anchor by a world-space delta (used by Right/Middle-click drag). */
export function panCameraByWorldDelta(cam: CameraState, dxWorld: number, dyWorld: number): void {
  cam.anchorX += dxWorld;
  cam.anchorY += dyWorld;
  clampAnchorToWorld(cam);
}

/** Smoothly recenters the Deep Void camera onto AEGIS-9 Base Core. */
export function recenterCameraOnCore(cam: CameraState): void {
  cam.anchorX = CORE_X;
  cam.anchorY = CORE_Y;
}

/** Feeds keyboard free-pan axes in [-1, 1] (WASD / Arrow keys). */
export function setCameraPanInput(cam: CameraState, dx: number, dy: number): void {
  cam.panInputX = clamp(dx, -1, 1);
  cam.panInputY = clamp(dy, -1, 1);
}

/**
 * Advances smooth camera zoom, free WASD/edge panning across the full 3200x1800 Deep Void,
 * and subtle look-ahead offset without cursor feedback loops.
 */
export function stepCamera(
  cam: CameraState,
  normScreenX: number,
  normScreenY: number,
  dt: number,
  hasUserPointer = true
): void {
  const zoomRate = 1 - Math.exp(-10.5 * dt);
  cam.zoom += (cam.targetZoom - cam.zoom) * zoomRate;

  const z = Math.max(cam.minZoom, cam.zoom);
  const halfViewW = (ARENA_WIDTH * 0.5) / z;
  const halfViewH = (ARENA_HEIGHT * 0.5) / z;
  const canPanX = halfViewW * 2 < WORLD_WIDTH - 2;
  const canPanY = halfViewH * 2 < WORLD_HEIGHT - 2;

  // 1. Explicit WASD / Arrow keyboard pan
  const keyMag = Math.hypot(cam.panInputX, cam.panInputY);
  if (keyMag > 0.01) {
    const panSpd = 900 / Math.max(0.55, z);
    const inv = keyMag > 1 ? 1 / keyMag : 1;
    if (canPanX) cam.anchorX += cam.panInputX * inv * panSpd * dt;
    if (canPanY) cam.anchorY += cam.panInputY * inv * panSpd * dt;
  } else if (cam.edgePanEnabled && hasUserPointer) {
    // 2. Smooth desktop edge-scroll when moving cursor past the outer 14% viewport margin
    const edgeThreshold = 0.86;
    const edgeSpd = 560 / Math.max(0.55, z);
    const nx = clamp(normScreenX, -1, 1);
    const ny = clamp(normScreenY, -1, 1);
    if (canPanX && Math.abs(nx) > edgeThreshold) {
      const strength = (Math.abs(nx) - edgeThreshold) / (1 - edgeThreshold);
      cam.anchorX += Math.sign(nx) * strength * edgeSpd * dt;
    }
    if (canPanY && Math.abs(ny) > edgeThreshold) {
      const strength = (Math.abs(ny) - edgeThreshold) / (1 - edgeThreshold);
      cam.anchorY += Math.sign(ny) * strength * edgeSpd * dt;
    }
  }

  clampAnchorToWorld(cam);

  // 3. Subtle look-ahead feel around current anchor without ever locking player to Core
  const lookFactor = clamp((z - 0.48) / 1.2, 0, 1);
  const lookX = hasUserPointer ? clamp(normScreenX, -1, 1) * 90 * lookFactor : 0;
  const lookY = hasUserPointer ? clamp(normScreenY, -1, 1) * 60 * lookFactor : 0;

  cam.targetX = canPanX
    ? clamp(cam.anchorX + lookX, halfViewW, WORLD_WIDTH - halfViewW)
    : CORE_X;
  cam.targetY = canPanY
    ? clamp(cam.anchorY + lookY, halfViewH, WORLD_HEIGHT - halfViewH)
    : CORE_Y;

  const panRate = 1 - Math.exp(-11.5 * dt);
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
