export class Transmission {
  constructor({ gearRatios = [2.8, 1.9, 1.4, 1.1, 0.9, 0.75], finalDrive = 3.42, redline = 7500 } = {}) {
    this.gearRatios = gearRatios;
    this.finalDrive = finalDrive;
    this.redline = redline; // rpm
    this.currentGear = 0; // 0 => neutral index offset -1 conceptually
    this.auto = true;
    this.clutchEngaged = true;
  }

  get engagedRatio() {
    if (this.currentGear <= 0) return 0; // neutral or below
    return this.gearRatios[this.currentGear - 1] * this.finalDrive;
  }

  shiftUp() {
    if (this.currentGear < this.gearRatios.length) {
      this.currentGear++;
    }
  }

  shiftDown() {
    if (this.currentGear > 0) {
      this.currentGear--;
    }
  }

  toggleMode() { this.auto = !this.auto; }

  updateAuto(rpm, throttle) {
    if (!this.auto) return;
    // Simple thresholds: shift up near 90% redline, shift down if below 2000 rpm (except gear1)
    if (this.currentGear === 0 && throttle > 0.1) {
      this.currentGear = 1; // launch
      return;
    }
    if (rpm > this.redline * 0.9 && this.currentGear < this.gearRatios.length) {
      this.shiftUp();
    } else if (rpm < 1800 && this.currentGear > 1) {
      this.shiftDown();
    }
  }

  getDisplayGear() {
    if (this.currentGear === 0) return 'N';
    return String(this.currentGear);
  }
}
