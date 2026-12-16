/* Animated Lake Michigan at sunset, drawn on a canvas.
   Layers of waves from the horizon to the foreground, crests lit by the sun,
   and glints of light scattered along the sun's reflection. */
(function () {
  'use strict';

  function RLWaves(canvas, options) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.sunX = (options && options.sunX) || 0.6;
    this.speed = 1;
    this.t = Math.random() * 100;
    this.running = false;
    this.last = 0;

    this.layers = [
      { y: 0.0, a: 1.4, f: 0.012, s: 0.35, color: '#5d7f92', glow: 0.95, spread: 0.1 },
      { y: 0.07, a: 2.4, f: 0.016, s: 0.5, color: '#41687f', glow: 0.85, spread: 0.13 },
      { y: 0.16, a: 3.6, f: 0.013, s: 0.6, color: '#2f5770', glow: 0.75, spread: 0.17 },
      { y: 0.28, a: 5.5, f: 0.011, s: 0.72, color: '#224862', glow: 0.62, spread: 0.22 },
      { y: 0.42, a: 7.5, f: 0.009, s: 0.85, color: '#183c54', glow: 0.5, spread: 0.28 },
      { y: 0.58, a: 10, f: 0.0075, s: 1, color: '#123146', glow: 0.4, spread: 0.34 },
      { y: 0.76, a: 13, f: 0.006, s: 1.15, color: '#0c2536', glow: 0.3, spread: 0.42 },
    ];

    this.glints = [];
    for (var i = 0; i < 90; i++) {
      var depth = Math.pow(Math.random(), 1.3);
      this.glints.push({
        d: depth,
        off: gauss() * (0.03 + depth * 0.16),
        len: 4 + depth * 26 * Math.random(),
        ph: Math.random() * Math.PI * 2,
        sp: 1.2 + Math.random() * 2.8,
      });
    }

    this.resize = this.resize.bind(this);
    this.frame = this.frame.bind(this);
    window.addEventListener('resize', this.resize);
    this.resize();
  }

  function gauss() {
    var u = 1 - Math.random();
    var v = Math.random();
    return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v) * 0.5;
  }

  RLWaves.prototype.resize = function () {
    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    var w = this.canvas.clientWidth;
    var h = this.canvas.clientHeight;
    if (!w || !h) return;
    this.w = w;
    this.h = h;
    this.canvas.width = Math.round(w * dpr);
    this.canvas.height = Math.round(h * dpr);
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    this.draw();
  };

  RLWaves.prototype.waveY = function (L, x, base) {
    var t = this.t;
    return base +
      Math.sin(x * L.f + t * L.s) * L.a +
      Math.sin(x * L.f * 2.7 - t * L.s * 1.6 + 1.3) * L.a * 0.35 +
      Math.sin(x * L.f * 0.45 + t * L.s * 0.5 + 4.1) * L.a * 0.5;
  };

  RLWaves.prototype.draw = function () {
    var ctx = this.ctx;
    var w = this.w;
    var h = this.h;
    if (!w) return;
    var sx = this.sunX * w;
    ctx.clearRect(0, 0, w, h);

    for (var i = 0; i < this.layers.length; i++) {
      var L = this.layers[i];
      var base = L.y * h + (i === 0 ? 0 : 4);
      var step = 6;

      ctx.beginPath();
      ctx.moveTo(0, h);
      for (var x = 0; x <= w + step; x += step) ctx.lineTo(x, this.waveY(L, x, base));
      ctx.lineTo(w, h);
      ctx.closePath();
      ctx.fillStyle = L.color;
      ctx.fill();

      // sunlit crest
      var spread = L.spread * w;
      var g = ctx.createLinearGradient(sx - spread, 0, sx + spread, 0);
      g.addColorStop(0, 'rgba(247,184,95,0)');
      g.addColorStop(0.5, 'rgba(255,205,130,' + L.glow + ')');
      g.addColorStop(1, 'rgba(247,184,95,0)');
      ctx.beginPath();
      for (var x2 = Math.max(0, sx - spread); x2 <= Math.min(w, sx + spread); x2 += 4) {
        var y2 = this.waveY(L, x2, base);
        if (x2 === Math.max(0, sx - spread)) ctx.moveTo(x2, y2);
        else ctx.lineTo(x2, y2);
      }
      ctx.strokeStyle = g;
      ctx.lineWidth = 1 + i * 0.35;
      ctx.stroke();

      // faint cool highlight across the whole crest
      ctx.beginPath();
      for (var x3 = 0; x3 <= w; x3 += 8) {
        var y3 = this.waveY(L, x3, base);
        if (x3 === 0) ctx.moveTo(x3, y3);
        else ctx.lineTo(x3, y3);
      }
      ctx.strokeStyle = 'rgba(160,200,215,' + (0.12 - i * 0.012) + ')';
      ctx.lineWidth = 1;
      ctx.stroke();
    }

    // reflection column
    var col = ctx.createLinearGradient(0, 0, 0, h);
    col.addColorStop(0, 'rgba(255,196,110,0.38)');
    col.addColorStop(0.5, 'rgba(242,163,58,0.12)');
    col.addColorStop(1, 'rgba(242,163,58,0)');
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.beginPath();
    ctx.moveTo(sx - w * 0.05, 0);
    ctx.lineTo(sx + w * 0.05, 0);
    ctx.lineTo(sx + w * 0.24, h);
    ctx.lineTo(sx - w * 0.24, h);
    ctx.closePath();
    ctx.fillStyle = col;
    ctx.fill();

    // glints
    for (var j = 0; j < this.glints.length; j++) {
      var gl = this.glints[j];
      var a = Math.sin(this.t * gl.sp + gl.ph);
      if (a <= 0.2) continue;
      a = Math.pow(a, 3) * (0.95 - gl.d * 0.4);
      var gx = sx + gl.off * w;
      var gy = gl.d * h * 0.94 + 2;
      ctx.fillStyle = 'rgba(255,224,170,' + a.toFixed(3) + ')';
      ctx.fillRect(gx - gl.len / 2, gy, gl.len, 1 + gl.d * 1.6);
    }
    ctx.restore();
  };

  RLWaves.prototype.frame = function (now) {
    if (!this.running) return;
    var dt = this.last ? Math.min((now - this.last) / 1000, 0.05) : 0.016;
    this.last = now;
    this.t += dt * this.speed;
    this.draw();
    requestAnimationFrame(this.frame);
  };

  RLWaves.prototype.start = function () {
    if (this.running) return;
    this.running = true;
    this.last = 0;
    requestAnimationFrame(this.frame);
  };

  RLWaves.prototype.stop = function () {
    this.running = false;
  };

  window.RLWaves = RLWaves;
})();
