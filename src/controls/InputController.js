export class InputController {
  constructor() {
    this.keys = new Set();
    this.modeToggle = false;
    this.shiftUpPressed = false;
    this.shiftDownPressed = false;
    this.pausePressed = false;
    this.resetPressed = false;
    this.cameraPressed = false;
  this.virtual = { throttle: 0, brake: 0, steer: 0, handbrake: 0 };

    window.addEventListener('keydown', e => this._onKey(e, true));
    window.addEventListener('keyup', e => this._onKey(e, false));
  }

  _onKey(e, down) {
    const k = e.key.toLowerCase();
    if (down) this.keys.add(k); else this.keys.delete(k);

    if (down) {
      if (k === 'm') this.modeToggle = true;
      if (k === 'e') this.shiftUpPressed = true;
      if (k === 'q') this.shiftDownPressed = true;
      if (k === 'p') this.pausePressed = true;
      if (k === 'r') this.resetPressed = true;
      if (k === 'c') this.cameraPressed = true;
    }
  }

  consumeFlags() {
    const flags = {
      modeToggle: this.modeToggle,
      shiftUp: this.shiftUpPressed,
      shiftDown: this.shiftDownPressed,
      pause: this.pausePressed,
      reset: this.resetPressed,
      camera: this.cameraPressed
    };
    this.modeToggle = this.shiftUpPressed = this.shiftDownPressed = false;
    this.pausePressed = this.resetPressed = this.cameraPressed = false;
    return flags;
  }

  sample() {
    const throttle = (this.keys.has('w') || this.keys.has('arrowup')) ? 1 : 0;
    const brake = (this.keys.has('s') || this.keys.has('arrowdown')) ? 1 : 0;
    let steer = 0;
    if (this.keys.has('a') || this.keys.has('arrowleft')) steer -= 1;
    if (this.keys.has('d') || this.keys.has('arrowright')) steer += 1;
    const handbrake = this.keys.has(' ');
  return { throttle: Math.max(this.virtual.throttle, throttle), 
       brake: Math.max(this.virtual.brake, brake), 
       steer: this.virtual.steer !== 0 ? this.virtual.steer : steer, 
       handbrake: Math.max(this.virtual.handbrake, handbrake) };
  const el = document.getElementById(id);
  if (!el) return;
  const start = (e) => { e.preventDefault(); onPress(); };
  const end = (e) => { e.preventDefault(); onRelease(); };
  ['touchstart', 'mousedown'].forEach(ev => el.addEventListener(ev, start, { passive: false }));
  ['touchend', 'touchcancel', 'mouseup', 'mouseleave'].forEach(ev => el.addEventListener(ev, end, { passive: false }));
  this.bindVirtualButton('btnThrottle', () => { this.virtual.throttle = 1; }, () => { this.virtual.throttle = 0; });
  this.bindVirtualButton('btnBrake', () => { this.virtual.brake = 1; }, () => { this.virtual.brake = 0; });
  this.bindVirtualButton('btnLeft', () => { this.virtual.steer = -1; }, () => { if (this.virtual.steer < 0) this.virtual.steer = 0; });
  this.bindVirtualButton('btnRight', () => { this.virtual.steer = 1; }, () => { if (this.virtual.steer > 0) this.virtual.steer = 0; });
  this.bindVirtualButton('btnHandbrake', () => { this.virtual.handbrake = 1; }, () => { this.virtual.handbrake = 0; });
  this.bindVirtualButton('btnShiftUp', () => { this.shiftUpPressed = true; }, () => { this.shiftUpPressed = false; });
  this.bindVirtualButton('btnShiftDown', () => { this.shiftDownPressed = true; }, () => { this.shiftDownPressed = false; });
  }
}
