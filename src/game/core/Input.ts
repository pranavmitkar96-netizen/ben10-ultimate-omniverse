// Unified keyboard / mouse / touch input. UI controls feed the same
// action map so desktop and mobile play identically.
export type Action =
  | 'forward'
  | 'back'
  | 'left'
  | 'right'
  | 'jump'
  | 'attack'
  | 'special1'
  | 'special2'
  | 'dodge'
  | 'sprint'
  | 'block'
  | 'interact'
  | 'omnitrix'
  | 'map'
  | 'missions'
  | 'pause'
  | 'camera';

const KEY_MAP: Record<string, Action> = {
  KeyW: 'forward',
  ArrowUp: 'forward',
  KeyS: 'back',
  ArrowDown: 'back',
  KeyA: 'left',
  ArrowLeft: 'left',
  KeyD: 'right',
  ArrowRight: 'right',
  Space: 'jump',
  KeyJ: 'attack',
  KeyK: 'special1',
  KeyL: 'special2',
  KeyE: 'special2',
  ShiftLeft: 'sprint',
  ShiftRight: 'sprint',
  KeyC: 'dodge',
  KeyV: 'camera',
  KeyQ: 'omnitrix',
  Tab: 'omnitrix',
  KeyM: 'map',
  KeyN: 'missions',
  Escape: 'pause',
  KeyF: 'interact',
  KeyR: 'block',
};

export class Input {
  private held = new Set<Action>();
  private pressed = new Set<Action>();
  private virtual = new Set<Action>();
  private lookX = 0;
  private lookY = 0;
  private wheel = 0;
  private touchMove = { x: 0, y: 0 };
  private dragging = false;
  private lastPointer = { x: 0, y: 0 };
  private pointerLocked = false;
  private lockedLook = { x: 0, y: 0 };
  enabled = true;
  onAction?: (a: Action) => void;

  constructor(private canvas: HTMLElement) {
    window.addEventListener('keydown', this.onKeyDown);
    window.addEventListener('keyup', this.onKeyUp);
    canvas.addEventListener('mousedown', this.onMouseDown);
    window.addEventListener('mouseup', this.onMouseUp);
    window.addEventListener('mousemove', this.onMouseMove);
    canvas.addEventListener('contextmenu', this.prevent);
    canvas.addEventListener('wheel', this.onWheel, { passive: false });
    window.addEventListener('blur', this.releaseAll);
    document.addEventListener('pointerlockchange', this.onLockChange);
    canvas.addEventListener('touchstart', this.onTouchStart, { passive: false });
    canvas.addEventListener('touchmove', this.onTouchMove, { passive: false });
    canvas.addEventListener('touchend', this.onTouchEnd, { passive: false });
    canvas.addEventListener('touchcancel', this.onTouchEnd, { passive: false });
  }

  private prevent = (e: Event) => e.preventDefault();

  private onLockChange = () => {
    this.pointerLocked = document.pointerLockElement === this.canvas;
  };

  private onKeyDown = (e: KeyboardEvent) => {
    const target = e.target as HTMLElement;
    if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA')) return;
    const a = KEY_MAP[e.code];
    if (!a) return;
    if (a === 'omnitrix' || a === 'pause' || a === 'map' || a === 'missions') e.preventDefault();
    const first = !this.held.has(a);
    if (first) this.pressed.add(a);
    this.held.add(a);
    if (first) this.onAction?.(a);
  };

  private onKeyUp = (e: KeyboardEvent) => {
    const a = KEY_MAP[e.code];
    if (!a) return;
    this.held.delete(a);
  };

  private onMouseDown = (e: MouseEvent) => {
    if (!this.enabled) return;
    if (e.button === 0) {
      if (!this.pointerLocked && document.pointerLockElement === null) {
        this.canvas.requestPointerLock?.();
      }
      this.press('attack');
    }
    if (e.button === 2) this.press('block');
  };

  private onMouseUp = (e: MouseEvent) => {
    if (e.button === 0) this.release('attack');
    if (e.button === 2) this.release('block');
  };

  private onMouseMove = (e: MouseEvent) => {
    if (!this.enabled) return;
    if (this.pointerLocked) {
      this.lockedLook.x += e.movementX;
      this.lockedLook.y += e.movementY;
    } else if (this.dragging) {
      this.lookX += e.clientX - this.lastPointer.x;
      this.lookY += e.clientY - this.lastPointer.y;
      this.lastPointer = { x: e.clientX, y: e.clientY };
    }
  };

  private onWheel = (e: WheelEvent) => {
    e.preventDefault();
    this.wheel += Math.sign(e.deltaY);
  };

  private onTouchStart = (e: TouchEvent) => {
    if (!this.enabled) return;
    const t = e.changedTouches[0];
    if (!t) return;
    if (t.clientX > window.innerWidth * 0.35) {
      this.dragging = true;
      this.lastPointer = { x: t.clientX, y: t.clientY };
    }
  };

  private onTouchMove = (e: TouchEvent) => {
    if (!this.dragging) return;
    e.preventDefault();
    const t = e.changedTouches[0];
    if (!t) return;
    this.lookX += (t.clientX - this.lastPointer.x) * 1.25;
    this.lookY += (t.clientY - this.lastPointer.y) * 1.25;
    this.lastPointer = { x: t.clientX, y: t.clientY };
  };

  private onTouchEnd = () => {
    this.dragging = false;
  };

  private releaseAll = () => {
    this.held.clear();
    this.virtual.clear();
    this.dragging = false;
  };

  press(a: Action) {
    if (!this.held.has(a)) this.pressed.add(a);
    this.held.add(a);
    this.onAction?.(a);
  }

  release(a: Action) {
    this.held.delete(a);
  }

  setVirtual(a: Action, down: boolean) {
    if (down) {
      if (!this.virtual.has(a)) this.pressed.add(a);
      this.virtual.add(a);
      this.onAction?.(a);
    } else {
      this.virtual.delete(a);
    }
  }

  setMoveAxis(x: number, y: number) {
    this.touchMove.x = x;
    this.touchMove.y = y;
  }

  addLook(dx: number, dy: number) {
    this.lookX += dx;
    this.lookY += dy;
  }

  isDown(a: Action) {
    return this.held.has(a) || this.virtual.has(a);
  }

  justPressed(a: Action) {
    return this.pressed.has(a);
  }

  consumeLook() {
    const out = {
      x: this.lookX + this.lockedLook.x,
      y: this.lookY + this.lockedLook.y,
    };
    this.lookX = 0;
    this.lookY = 0;
    this.lockedLook.x = 0;
    this.lockedLook.y = 0;
    return out;
  }

  consumeWheel() {
    const w = this.wheel;
    this.wheel = 0;
    return w;
  }

  moveVector() {
    let x = this.touchMove.x;
    let y = this.touchMove.y;
    if (this.isDown('forward')) y -= 1;
    if (this.isDown('back')) y += 1;
    if (this.isDown('left')) x -= 1;
    if (this.isDown('right')) x += 1;
    const len = Math.hypot(x, y);
    if (len > 1) {
      x /= len;
      y /= len;
    }
    return { x, y };
  }

  endFrame() {
    this.pressed.clear();
  }

  lockPointer() {
    this.canvas.requestPointerLock?.();
  }

  get isPointerLocked() {
    return this.pointerLocked;
  }
}
