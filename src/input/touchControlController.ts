// Pure Multi-Touch & Pointer State Coordinator (Drag-to-Aim + Keep-Pressing Hold-to-Overclock)
import { ARENA_HEIGHT, ARENA_WIDTH } from '../renderer/rendererTypes';

export interface ArenaPoint {
  x: number;
  y: number;
}

export interface StageRectLike {
  left: number;
  top: number;
  width: number;
  height: number;
}

/**
 * Coordinates stage pointer aiming, simultaneous Hold-to-Overclock, and 2-finger Pinch-to-Zoom
 * (cancelling stage Overclock hold immediately when a second finger touches down).
 */
export class TouchControlController {
  private activeTouchPointerId: number | null = null;
  private secondaryTouchPointerId: number | null = null;
  private p1X = 0;
  private p1Y = 0;
  private p2X = 0;
  private p2Y = 0;
  private pinchPrevDist = 0;
  private pinching = false;
  private stageHoldActive = false;
  private padHoldActive = false;

  /** Maps client coordinates onto the logical 1280x720 viewport coordinate space. */
  static clientToArena(clientX: number, clientY: number, rect: StageRectLike): ArenaPoint {
    if (rect.width <= 0 || rect.height <= 0) {
      return { x: ARENA_WIDTH * 0.5, y: ARENA_HEIGHT * 0.5 };
    }
    const x = Math.max(0, Math.min(ARENA_WIDTH, ((clientX - rect.left) / rect.width) * ARENA_WIDTH));
    const y = Math.max(0, Math.min(ARENA_HEIGHT, ((clientY - rect.top) / rect.height) * ARENA_HEIGHT));
    return { x, y };
  }

  /** Returns true when either stage press-and-hold or dedicated Overclock pad is pressed. */
  isOverclockHeld(): boolean {
    return this.stageHoldActive || this.padHoldActive;
  }

  /** Returns true while a 2-finger stage pinch-to-zoom gesture is in progress. */
  isPinching(): boolean {
    return this.pinching;
  }

  /** Begins stage pointer tracking; cancels Overclock hold immediately if a 2nd touch begins a pinch. */
  handleStagePointerDown(
    pointerId: number,
    pointerType: string,
    button: number,
    canInteract: boolean,
    clientX = 0,
    clientY = 0
  ): { trackAim: boolean; triggerImmediatePulse: boolean; cancelOverclockHold: boolean } {
    if (pointerType === 'mouse') {
      if (button === 0 && canInteract) {
        this.stageHoldActive = true;
        return { trackAim: true, triggerImmediatePulse: true, cancelOverclockHold: false };
      }
      return { trackAim: true, triggerImmediatePulse: false, cancelOverclockHold: false };
    }

    if (this.activeTouchPointerId !== null && this.activeTouchPointerId !== pointerId) {
      if (this.secondaryTouchPointerId === null) {
        this.secondaryTouchPointerId = pointerId;
        this.p2X = clientX;
        this.p2Y = clientY;
        this.pinchPrevDist = Math.hypot(this.p2X - this.p1X, this.p2Y - this.p1Y);
        this.pinching = true;
        const wasHeld = this.stageHoldActive;
        this.stageHoldActive = false;
        return { trackAim: false, triggerImmediatePulse: false, cancelOverclockHold: wasHeld };
      }
      return { trackAim: false, triggerImmediatePulse: false, cancelOverclockHold: false };
    }

    this.activeTouchPointerId = pointerId;
    this.p1X = clientX;
    this.p1Y = clientY;
    this.stageHoldActive = canInteract;
    return { trackAim: true, triggerImmediatePulse: false, cancelOverclockHold: false };
  }

  /** Updates tracked touch positions and returns zoom scale ratio (>0) when pinching with 2 fingers. */
  handleStagePointerMove(
    pointerId: number,
    pointerType: string,
    clientX: number,
    clientY: number
  ): { pinchZoomDelta: number } {
    if (pointerType === 'mouse') return { pinchZoomDelta: 0 };
    if (pointerId === this.activeTouchPointerId) {
      this.p1X = clientX;
      this.p1Y = clientY;
    } else if (pointerId === this.secondaryTouchPointerId) {
      this.p2X = clientX;
      this.p2Y = clientY;
    } else {
      return { pinchZoomDelta: 0 };
    }

    if (this.pinching && this.activeTouchPointerId !== null && this.secondaryTouchPointerId !== null) {
      const dist = Math.hypot(this.p2X - this.p1X, this.p2Y - this.p1Y);
      const prev = this.pinchPrevDist;
      this.pinchPrevDist = dist;
      if (prev > 12 && dist > 12) {
        return { pinchZoomDelta: (dist - prev) * 0.0045 };
      }
    }
    return { pinchZoomDelta: 0 };
  }

  /** Returns true if pointerMove should update the arena aim reticle. */
  shouldTrackMove(pointerId: number, pointerType: string): boolean {
    if (pointerType === 'mouse') return true;
    if (this.pinching) return false;
    return this.activeTouchPointerId === pointerId;
  }

  /** Releases active stage pointer tracking when the finger lifts or cancels. */
  handleStagePointerEnd(pointerId: number, pointerType: string): void {
    if (pointerType === 'mouse') {
      this.stageHoldActive = false;
      return;
    }
    if (this.secondaryTouchPointerId === pointerId) {
      this.secondaryTouchPointerId = null;
      this.pinching = false;
      this.pinchPrevDist = 0;
      return;
    }
    if (this.activeTouchPointerId === pointerId) {
      this.activeTouchPointerId = this.secondaryTouchPointerId;
      this.p1X = this.p2X;
      this.p1Y = this.p2Y;
      this.secondaryTouchPointerId = null;
      this.pinching = false;
      this.pinchPrevDist = 0;
      this.stageHoldActive = false;
    }
  }

  /** Updates dedicated mobile Overclock Hold Pad state independently of stage aiming. */
  setPadHoldActive(active: boolean): void {
    this.padHoldActive = active;
  }

  /** Resets all active holds and pinch tracking (used on pause, modal open, or run end). */
  reset(): void {
    this.activeTouchPointerId = null;
    this.secondaryTouchPointerId = null;
    this.pinching = false;
    this.pinchPrevDist = 0;
    this.stageHoldActive = false;
    this.padHoldActive = false;
  }
}
