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
 * Coordinates stage pointer aiming and simultaneous one-finger OR two-thumb Hold-to-Overclock.
 */
export class TouchControlController {
  private activeTouchPointerId: number | null = null;
  private stageHoldActive = false;
  private padHoldActive = false;

  /** Maps client coordinates onto the logical 1280x720 arena coordinate space. */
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

  /** Begins stage pointer tracking; returns whether instant Overclock should fire (mouse click). */
  handleStagePointerDown(
    pointerId: number,
    pointerType: string,
    button: number,
    canInteract: boolean
  ): { trackAim: boolean; triggerImmediatePulse: boolean } {
    if (pointerType === 'mouse') {
      if (button === 0 && canInteract) {
        this.stageHoldActive = true;
        return { trackAim: true, triggerImmediatePulse: true };
      }
      return { trackAim: true, triggerImmediatePulse: false };
    }

    if (this.activeTouchPointerId !== null && this.activeTouchPointerId !== pointerId) {
      return { trackAim: false, triggerImmediatePulse: false };
    }

    this.activeTouchPointerId = pointerId;
    this.stageHoldActive = canInteract;
    return { trackAim: true, triggerImmediatePulse: false };
  }

  /** Returns true if pointerMove should update the arena aim reticle. */
  shouldTrackMove(pointerId: number, pointerType: string): boolean {
    if (pointerType === 'mouse') return true;
    return this.activeTouchPointerId === pointerId;
  }

  /** Releases active stage pointer tracking when the finger lifts or cancels. */
  handleStagePointerEnd(pointerId: number, pointerType: string): void {
    if (pointerType === 'mouse') {
      this.stageHoldActive = false;
      return;
    }
    if (this.activeTouchPointerId === pointerId) {
      this.activeTouchPointerId = null;
      this.stageHoldActive = false;
    }
  }

  /** Updates dedicated mobile Overclock Hold Pad state independently of stage aiming. */
  setPadHoldActive(active: boolean): void {
    this.padHoldActive = active;
  }

  /** Resets all active holds (used on pause, modal open, or run end). */
  reset(): void {
    this.activeTouchPointerId = null;
    this.stageHoldActive = false;
    this.padHoldActive = false;
  }
}
