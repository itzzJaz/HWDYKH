export class HUD {
  constructor() {
    this.el = {
      speed: document.getElementById('speed'),
      rpm: document.getElementById('rpm'),
      gear: document.getElementById('gear'),
      mode: document.getElementById('mode'),
      msg: document.getElementById('messages'),
      fps: document.getElementById('fps'),
      pause: document.getElementById('pause-overlay'),
      resumeBtn: document.getElementById('resumeBtn'),
      resetBtn: document.getElementById('resetBtn')
    };
    this.lastFpsTime = performance.now();
    this.frameCount = 0;
  }

  update(car, paused, dt) {
    // Speed in km/h
    const speedKmh = car.velocity.length() * 3.6;
    this.el.speed.textContent = speedKmh.toFixed(1) + ' km/h';
    this.el.rpm.textContent = Math.round(car.engineRPM);
    this.el.gear.textContent = car.transmission.getDisplayGear();
    this.el.mode.textContent = car.transmission.auto ? 'AUTO' : 'MAN';
    this.el.pause.classList.toggle('active', paused);

    // FPS calculation
    this.frameCount++;
    const now = performance.now();
    if (now - this.lastFpsTime > 500) {
      const fps = (this.frameCount / ((now - this.lastFpsTime)/1000));
      this.el.fps.textContent = fps.toFixed(0);
      this.frameCount = 0;
      this.lastFpsTime = now;
    }
  }

  setMessage(text) {
    this.el.msg.textContent = text;
  }
}
