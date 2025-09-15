export class AnalogSpeedometer {
  constructor(maxDisplay = 360) {
    this.maxDisplay = maxDisplay; // km/h
    this.canvas = document.getElementById('speedDial');
    this.ctx = this.canvas.getContext('2d');
    this.w = this.canvas.width;
    this.h = this.canvas.height;
    this.cx = this.w/2; this.cy = this.h/2;
    this.radius = (Math.min(this.w, this.h)/2) - 8;
    this.prevValue = 0;
    this._drawBase();
  }

  _drawBase() {
    const ctx = this.ctx;
    ctx.clearRect(0,0,this.w,this.h);
    ctx.save();
    ctx.translate(this.cx, this.cy);
    // Outer ring
    ctx.beginPath();
    ctx.arc(0,0,this.radius,0,Math.PI*2);
    const grad = ctx.createRadialGradient(0,0,this.radius*0.2,0,0,this.radius);
    grad.addColorStop(0,'#0a141c');
    grad.addColorStop(1,'#142635');
    ctx.fillStyle = grad;
    ctx.fill();
    ctx.lineWidth = 4; ctx.strokeStyle = '#1e3b4e'; ctx.stroke();

    // Ticks
    const max = this.maxDisplay;
    for (let v=0; v<=max; v+=10) {
      const a = this._valueToAngle(v);
      const inner = this.radius * (v % 50 === 0 ? 0.62 : 0.7);
      const outer = this.radius * 0.9;
      ctx.beginPath();
      ctx.lineWidth = v % 50 === 0 ? 3 : 1;
      ctx.strokeStyle = v % 50 === 0 ? '#28d1ff' : '#8aa7b5';
      ctx.moveTo(Math.cos(a)*inner, Math.sin(a)*inner);
      ctx.lineTo(Math.cos(a)*outer, Math.sin(a)*outer);
      ctx.stroke();
      if (v % 50 === 0) {
        ctx.save();
        ctx.fillStyle = '#b6d9ec';
        ctx.font = '11px system-ui';
        ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        const tx = Math.cos(a)* (this.radius*0.5);
        const ty = Math.sin(a)* (this.radius*0.5);
        ctx.fillText(String(v), tx, ty);
        ctx.restore();
      }
    }

    // Center hub
    ctx.beginPath(); ctx.arc(0,0,10,0,Math.PI*2); ctx.fillStyle='#0f1f28'; ctx.fill();
    ctx.lineWidth=3; ctx.strokeStyle='#28d1ff'; ctx.stroke();

    ctx.restore();
  }

  _valueToAngle(v) {
    // Gauge arc from -120deg to +120deg
    const span = (240 * Math.PI/180);
    const start = (-120 * Math.PI/180);
    const t = Math.min(1, Math.max(0, v/this.maxDisplay));
    return start + t * span;
  }

  update(speedKmh) {
    // Redraw needle only (clear overlay)
    this._drawBase();
    const ctx = this.ctx;
    ctx.save();
    ctx.translate(this.cx, this.cy);
    const angle = this._valueToAngle(speedKmh);
    ctx.rotate(angle);
    // Needle
    ctx.beginPath();
    ctx.moveTo(-6,0);
    ctx.lineTo(this.radius*0.85,0);
    ctx.lineWidth = 4;
    ctx.strokeStyle = '#ff4136';
    ctx.stroke();
    ctx.restore();
  }
}
