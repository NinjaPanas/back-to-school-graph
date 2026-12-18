// Draws the grid, the axes and the curves on a canvas. The X and Y scales are always the same.
class Plot {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.curves = [];
    this.points = [];
    this.pointer = null;   // where the mouse or the last touch is — the coordinates are shown there
    this.cache = null;     // ready curves and points: a mouse move only redraws the label
    this.held = false;     // a slider is being dragged — points are searched for when it is released
    this.quietAt = 0;      // until this time the wheel is being turned
    this.styles = getComputedStyle(canvas);   // the colours come from style.css
    window.addEventListener('settings', () => this.draw());
    this.reset();
    this.bindMouse();
    new ResizeObserver(() => this.draw()).observe(canvas);
  }

  color(name) { return this.colors ? this.colors[name] : this.styles.getPropertyValue(name).trim(); }

  // half — how many units from the centre to the nearest edge
  reset() { this.cx = 0; this.cy = 0; this.half = 10; this.draw(); }

  zoom(factor, px, py) {
    const before = px === undefined ? null : [this.toX(px), this.toY(py)];
    this.half = Math.min(1e9, Math.max(1e-3, this.half * factor));
    if (before) {   // the point under the mouse stays in place
      this.measure();
      this.cx += before[0] - this.toX(px);
      this.cy += before[1] - this.toY(py);
    }
    this.draw();
  }

  measure() {
    this.w = this.canvas.clientWidth;
    this.h = this.canvas.clientHeight;
    this.scale = Math.min(this.w, this.h) / 2 / this.half;
  }
  toX(px) { return this.cx + (px - this.w / 2) / this.scale; }
  toY(py) { return this.cy - (py - this.h / 2) / this.scale; }
  px(x) { return this.w / 2 + (x - this.cx) * this.scale; }
  py(y) { return this.h / 2 - (y - this.cy) * this.scale; }

  bindMouse() {
    const c = this.canvas;
    c.addEventListener('wheel', e => {
      e.preventDefault();
      this.quietAt = performance.now() + 250;
      clearTimeout(this.quietTimer);
      this.quietTimer = setTimeout(() => this.draw(), 260);   // stopped — search for points
      this.zoom(Math.exp(Math.sign(e.deltaY) * 0.15), e.offsetX, e.offsetY);
    }, { passive: false });
    // one finger or the mouse — move; two fingers — move and zoom
    const touches = this.touches = new Map();
    const where = e => { const r = c.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
    const grip = () => {
      const [a, b = a] = [...touches.values()];
      return { x: (a[0] + b[0]) / 2, y: (a[1] + b[1]) / 2, size: Math.hypot(a[0] - b[0], a[1] - b[1]) };
    };
    // in the full-screen Android app a swipe from the edge of the screen brings out the system bars: it must not move the graph
    const fromEdge = e => window.AndroidApp && Math.min(e.clientX, e.clientY, innerWidth - e.clientX, innerHeight - e.clientY) < 16;
    c.addEventListener('pointerdown', e => {
      if (fromEdge(e)) return;
      touches.set(e.pointerId, where(e));
      c.setPointerCapture(e.pointerId);
    });
    const point = e => {   // a finger is harder to aim than a mouse
      const [x, y] = where(e);
      this.pointer = { x, y, reach: e.pointerType === 'mouse' ? 14 : 30 };
      this.draw();
    };
    c.addEventListener('pointerdown', point);
    c.addEventListener('pointerleave', e => { if (e.pointerType === 'mouse') { this.pointer = null; this.draw(); } });
    c.addEventListener('pointermove', e => {
      point(e);
      if (!touches.has(e.pointerId)) return;
      const before = grip();
      touches.set(e.pointerId, where(e));
      const after = grip();
      this.measure();
      this.cx -= (after.x - before.x) / this.scale;
      this.cy += (after.y - before.y) / this.scale;
      if (before.size > 10 && after.size > 10) this.zoom(before.size / after.size, after.x, after.y);
      this.draw();
    });
    for (const type of ['pointerup', 'pointercancel']) c.addEventListener(type, e => {
      touches.delete(e.pointerId);
      if (!touches.size) this.draw();   // released — search for points
    });
  }

  draw() {
    if (this.pending) return;
    this.pending = true;
    requestAnimationFrame(() => { this.pending = false; this.render(); });
  }

  render() {
    this.measure();
    if (!this.w || !this.h) return;
    const { ctx, canvas } = this, dpr = window.devicePixelRatio || 1;
    canvas.width = Math.round(this.w * dpr);
    canvas.height = Math.round(this.h * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    this.paint();
  }

  // The same as on the screen now, but on another canvas and always in light colours: the picture goes into an exercise book or a document
  paintOn(ctx, transparent) {
    const root = document.documentElement, { theme } = root.dataset, before = [this.ctx, this.pointer];
    root.dataset.theme = 'light';
    const names = ['--surface', '--grid', '--grid-major', '--axis', '--text', '--touch', ...this.curves.map(c => c.color)];
    const colors = Object.fromEntries(names.map(name => [name, this.color(name)]));
    root.dataset.theme = theme;
    if (transparent) colors['--surface'] = 'transparent';
    this.measure();
    Object.assign(this, { ctx, colors, pointer: null });
    try { this.paint(true); } finally { [this.ctx, this.pointer] = before; this.colors = null; }
    return colors['--surface'];
  }
  svg(transparent) {
    const ctx = new SvgContext(), background = this.paintOn(ctx, transparent);
    return ctx.toString(this.w, this.h, background);
  }
  png(transparent) {
    this.measure();
    const canvas = document.createElement('canvas'), zoom = 2400 / Math.max(this.w, this.h);   // enough for printing too
    canvas.width = Math.round(this.w * zoom);
    canvas.height = Math.round(this.h * zoom);
    const ctx = canvas.getContext('2d');
    ctx.scale(zoom, zoom);
    const background = this.paintOn(ctx, transparent);
    ctx.globalCompositeOperation = 'destination-over';   // the background goes under what is already drawn
    ctx.fillStyle = background;
    ctx.fillRect(0, 0, this.w, this.h);
    return new Promise(done => canvas.toBlob(done, 'image/png'));
  }

  // The graph is being moved (finger, mouse, slider, wheel): we do not search for points — that takes longest
  get busy() { return this.held || this.touches.size > 0 || performance.now() < this.quietAt; }

  // full — search for points even while moving (a picture for a file)
  paint(full = false) {
    this.drawGrid();
    const axesOnTop = settings.axes === 'top';
    if (!axesOnTop) this.drawAxes();
    // curves are rebuilt only when the formulas, constants, scale or size have changed
    const view = [this.cx, this.cy, this.scale, this.w, this.h].join();
    if (!this.cache || this.cache.curves !== this.curves || this.cache.view !== view) {
      this.cache = { curves: this.curves, view, traced: this.curves.map(c => ({ ...c, ...this.trace(c) })), points: null };
    }
    const { traced } = this.cache;
    for (const curve of traced) this.drawCurve(curve);
    if (settings.points === 'show' && !this.cache.points && (full || !this.busy)) this.cache.points = this.specialPoints(traced);
    this.points = settings.points === 'show' ? this.cache.points || [] : [];
    if (axesOnTop) this.drawAxes();
    this.drawPoints();
  }

  // x and y every half pixel
  gridX() { return Array.from({ length: Math.floor(this.w * 2) + 1 }, (_, i) => this.toX(i / 2)); }
  gridY() { return Array.from({ length: Math.floor(this.h * 2) + 1 }, (_, i) => this.toY(this.h - i / 2)); }

  // Pieces of a curve for drawing; for the kinds of curves see curvesOf
  trace({ f, xOnly, check, F }) {
    if (f) return { pieces: this.segments(f) };
    if (F) return { pieces: contour((px, py) => F(this.toX(px), this.toY(py)), this.w, this.h) };
    const grid = this.gridX(), zero = () => 0;
    const xs = commonPoints(xOnly, zero, grid, grid.map(xOnly), grid.map(zero), 1 / this.scale).map(p => p.x)
      .filter(x => !check || check(x));
    return { xs, pieces: xs.map(x => [[this.px(x), 0], [this.px(x), this.h]]) };
  }

  specialPoints(curves) {
    const list = curves.map(({ f, F, xs, row, part, pieces }) => ({
      f, F, xs, row, part,
      segments: F && pieces.map(piece => Object.assign(piece.map(([px, py]) => [this.toX(px), this.toY(py)]), { touching: piece.touching })),
      edges: f && pieces.flatMap(p => [p[0], p[p.length - 1]])
        .filter(([px, py]) => px > 0 && px < this.w && py > -5 && py < this.h + 5).map(([px]) => this.toX(px)),
    }));
    const points = findPoints(list, this.gridX(), this.gridY(), 1 / this.scale)
      .filter(p => this.py(p.y) >= 0 && this.py(p.y) <= this.h);
    return points.length > 200 ? [] : points;   // a solid mess of points would explain nothing
  }

  drawPoints() {
    const { ctx } = this;
    const dot = (p, radius, color) => {
      ctx.beginPath(); ctx.arc(this.px(p.x), this.py(p.y), radius, 0, 2 * Math.PI); ctx.fillStyle = color; ctx.fill();
    };
    const surface = this.color('--surface'), text = this.color('--text'), touch = this.color('--touch');
    for (const p of this.points) {
      dot(p, 6, surface);
      dot(p, 4.5, p.touch ? touch : text);
    }
    if (!this.pointer) return;
    const distance = p => Math.hypot(this.px(p.x) - this.pointer.x, this.py(p.y) - this.pointer.y);
    const near = this.points.filter(p => distance(p) < this.pointer.reach).sort((a, b) => distance(a) - distance(b))[0];
    if (near) this.drawLabel(near);
  }

  drawLabel(p) {
    const { ctx } = this;
    const digits = Math.max(2, Math.ceil(Math.log10(this.scale)) + 1);
    let exact = true;
    const number = v => {
      const shown = Number(v.toFixed(Math.min(digits, 12)));
      if (Math.abs(v - shown) > 1e-7 / Math.max(1, this.scale / 100)) exact = false;
      return formatNumber(shown || 0, { maximumFractionDigits: 12 });
    };
    const pair = `(${number(p.x)}${english() ? ',' : ';'} ${number(p.y)})`;   // in English the comma is not confused with the decimal one
    const label = `${p.touch ? t('touch') + ' ' : ''}${exact ? '' : '≈ '}${pair}`;
    ctx.font = '15px system-ui, sans-serif'; ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
    const width = ctx.measureText(label).width + 16, height = 28;
    const x = Math.min(this.w - width - 4, Math.max(4, this.px(p.x) + 12));
    const above = this.py(p.y) - height - 10, y = above > 4 ? above : this.py(p.y) + 12;
    ctx.beginPath();
    if (ctx.roundRect) ctx.roundRect(x, y, width, height, 6); else ctx.rect(x, y, width, height);   // old Safari
    ctx.fillStyle = this.color('--surface'); ctx.fill();
    ctx.lineWidth = 1.5; ctx.strokeStyle = this.color(p.touch ? '--touch' : '--axis'); ctx.stroke();
    ctx.fillStyle = this.color('--text'); ctx.fillText(label, x + 8, y + height / 2 + 1);
  }

  // The grid and labels are «round» numbers (1, 2 or 5 times a power of ten). Labels as often as possible,
  // but so that the digits do not overlap (fractional ones, like 0.5, only when there is room), and always on grid lines.
  // A cell is a fraction of the label step (1, 1/2 or 1/5), 12–80 pixels in size, close to 22.
  steps() {
    if (settings.grid === 'coarse') {   // as before 0.3.16: a cell of at least 45 pixels, a label on every line
      const raw = 45 / this.scale, p = Math.pow(10, Math.floor(Math.log10(raw)));
      const step = p * [1, 2, 5, 10].find(m => m * p >= raw);
      return { grid: step, label: step };
    }
    const ctx = Plot.measurer || (Plot.measurer = document.createElement('canvas').getContext('2d'));
    ctx.font = '13px system-ui, sans-serif';
    const ends = [this.toX(0), this.toX(this.w), this.toY(0), this.toY(this.h)];
    const p = Math.pow(10, Math.floor(Math.log10(12 / this.scale)));
    const nice = [];
    for (let e = p; nice.length < 9; e *= 10) for (const m of [1, 2, 5]) if (e * m * this.scale >= 12) nice.push(e * m);
    for (const label of nice) {
      const text = this.labeler(label);
      const widest = Math.max(...ends.map(v => ctx.measureText(text(Math.round(v / label) * label)).width));
      if (label * this.scale < Math.max(widest + 12, label >= 1 - 1e-9 ? 0 : 44)) continue;
      const grids = [5, 2, 1].map(k => label / k)
        .filter(g => nice.some(n => Math.abs(n / g - 1) < 1e-6) && g * this.scale <= 80);
      const near = g => Math.abs(Math.log(g * this.scale / 22));
      return { label, grid: grids.length ? grids.reduce((a, b) => near(b) < near(a) ? b : a) : label };
    }
    const last = nice[nice.length - 1];
    return { label: last, grid: last };
  }
  gridStep() { return this.steps().grid; }
  labelStep() { return this.steps().label; }
  labeler(step) {
    const digits = Math.max(0, -Math.floor(Math.log10(step) + 1e-9));
    return v => formatNumber(v, Math.abs(v) >= 1e6
      ? { notation: 'scientific', maximumFractionDigits: 3 }
      : { maximumFractionDigits: digits });
  }
  gridRange(step) {
    return {
      i0: Math.ceil(this.toX(0) / step), i1: Math.floor(this.toX(this.w) / step),
      j0: Math.ceil(this.toY(this.h) / step), j1: Math.floor(this.toY(0) / step),
    };
  }
  line(x0, y0, x1, y1) {
    const { ctx } = this;
    ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.stroke();
  }

  // Major lines — the ones with digits next to them: a bit thicker and darker (when there are finer ones between them)
  drawGrid() {
    const { ctx, w, h } = this, { grid: step, label } = this.steps(), { i0, i1, j0, j1 } = this.gridRange(step);
    const every = Math.round(label / step);
    for (const major of every > 1 ? [false, true] : [false]) {
      ctx.lineWidth = major ? 1.6 : 1; ctx.strokeStyle = this.color(major ? '--grid-major' : '--grid');
      const take = n => every === 1 || (n % every === 0) === major;
      for (let i = i0; i <= i1; i++) if (take(i)) this.line(this.px(i * step), 0, this.px(i * step), h);
      for (let j = j0; j <= j1; j++) if (take(j)) this.line(0, this.py(j * step), w, this.py(j * step));
    }
  }

  // Axes, arrows and digits: over the curves or under them — as the settings say
  drawAxes() {
    const { ctx, w, h } = this, step = this.gridStep(), { i0, i1, j0, j1 } = this.gridRange(step);
    const every = Math.round(this.labelStep() / step), label = this.labeler(step);
    const axisX = Math.min(w, Math.max(0, this.px(0))), axisY = Math.min(h, Math.max(0, this.py(0)));
    const x0 = this.px(0), y0 = this.py(0);
    ctx.strokeStyle = ctx.fillStyle = this.color('--axis'); ctx.lineWidth = 1.5;
    const arrow = (...points) => {
      ctx.beginPath(); points.forEach(([x, y]) => ctx.lineTo(x, y)); ctx.closePath(); ctx.fill();
    };
    if (x0 >= 0 && x0 <= w) {
      this.line(x0, 8, x0, h);
      arrow([x0, 1], [x0 - 5, 14], [x0, 11], [x0 + 5, 14]);
    }
    if (y0 >= 0 && y0 <= h) {
      this.line(0, y0, w - 8, y0);
      arrow([w - 1, y0], [w - 14, y0 - 5], [w - 11, y0], [w - 14, y0 + 5]);
    }

    ctx.font = '13px system-ui, sans-serif'; ctx.fillStyle = this.color('--axis'); ctx.lineJoin = 'round';
    const halo = this.color('--surface');
    const text = (s, x, y) => {
      ctx.lineWidth = 4; ctx.strokeStyle = halo; ctx.strokeText(s, x, y); ctx.fillText(s, x, y);
    };
    ctx.textAlign = 'center'; ctx.textBaseline = 'top';
    const ty = Math.min(h - 20, axisY + 6);
    for (let i = i0; i <= i1; i++) {
      const x = this.px(i * step);
      if (i !== 0 && i % every === 0 && x > 14 && x < w - 30) text(label(i * step), x, ty);
    }
    const left = axisX < 60;
    ctx.textAlign = left ? 'left' : 'right'; ctx.textBaseline = 'middle';
    for (let j = j0; j <= j1; j++) {
      const y = this.py(j * step);
      if (j !== 0 && j % every === 0 && y > 26 && y < h - 10) text(label(j * step), left ? axisX + 7 : axisX - 7, y);
    }
    if (axisX > 20 && axisX < w && axisY > 0 && axisY < h - 20) {
      ctx.textAlign = 'right'; ctx.textBaseline = 'top'; text('0', axisX - 6, axisY + 6);
    }
    ctx.font = 'italic 18px Georgia, serif';
    ctx.textAlign = 'right'; ctx.textBaseline = 'bottom'; text('x', w - 8, Math.max(24, axisY - 7));
    ctx.textAlign = 'left'; ctx.textBaseline = 'top'; text('y', Math.min(w - 20, axisX + 9), 4);
  }

  // Splits a curve into continuous pieces: a list of arrays of points [px, py]
  segments(f) {
    const at = px => { const y = f(this.toX(px)); return Number.isFinite(y) ? this.py(y) : NaN; };
    const pieces = [];
    let piece = [];
    const close = () => { if (piece.length) pieces.push(piece); piece = []; };
    // the edge of the domain: between a point where the function exists and a point where it does not
    const edge = (good, bad) => {
      for (let n = 0; n < 45; n++) { const m = (good + bad) / 2; if (Number.isNaN(at(m))) bad = m; else good = m; }
      return [good, at(good)];
    };
    let x0 = -1, y0 = at(x0);
    if (!Number.isNaN(y0)) piece.push([x0, y0]);
    for (let x1 = -0.5; x1 <= this.w + 1; x1 += 0.5) {
      const y1 = at(x1), ok0 = !Number.isNaN(y0), ok1 = !Number.isNaN(y1);
      if (ok0 && ok1) {
        const outside = (y0 < 0 && y1 < 0) || (y0 > this.h && y1 > this.h);
        if (!outside && Math.abs(y1 - y0) > 15) {
          const gap = this.findGap(at, x0, y0, x1, y1);
          if (gap) { piece.push(gap[0]); close(); piece.push(gap[1]); }
        }
        piece.push([x1, y1]);
      } else if (ok0) {
        piece.push(edge(x0, x1)); close();
      } else if (ok1) {
        piece.push(edge(x1, x0), [x1, y1]);
      }
      x0 = x1; y0 = y1;
    }
    close();
    return pieces;
  }

  // A discontinuity or just a very steep line? Halve the segment: for a steep line the difference vanishes, for a discontinuity it does not.
  findGap(at, a, ya, b, yb) {
    const start = Math.abs(yb - ya);
    for (let n = 0; n < 40; n++) {
      const m = (a + b) / 2, ym = at(m);
      if (m === a || m === b) break;
      if (Number.isNaN(ym)) return [[a, ya], [b, yb]];
      if (Math.abs(ym - ya) > Math.abs(yb - ym)) { b = m; yb = ym; } else { a = m; ya = ym; }
      if (Math.abs(yb - ya) < start * 0.01) return null;
    }
    return Math.abs(yb - ya) > start * 0.5 ? [[a, ya], [b, yb]] : null;
  }

  drawCurve({ pieces, color }) {
    const { ctx, h } = this, top = -50, bottom = h + 50;
    ctx.strokeStyle = this.color(color); ctx.lineWidth = 2.5; ctx.lineJoin = 'round'; ctx.lineCap = 'round';
    ctx.beginPath();
    for (const points of pieces) {
      let pen = null;
      for (let i = 1; i < points.length; i++) {
        const [xa, ya] = points[i - 1], [xb, yb] = points[i];
        if ((ya < top && yb < top) || (ya > bottom && yb > bottom)) { pen = null; continue; }
        // clip outside the screen so that the canvas does not get millions of pixels
        const clip = (x, y) => {
          const edge = y < top ? top : y > bottom ? bottom : null;
          return edge === null ? [x, y] : [xa + (xb - xa) * (edge - ya) / (yb - ya), edge];
        };
        const p = clip(xa, ya), q = clip(xb, yb);
        if (!pen || pen[0] !== p[0] || pen[1] !== p[1]) ctx.moveTo(...p);
        ctx.lineTo(...q);
        pen = q;
      }
    }
    ctx.stroke();
  }
}
