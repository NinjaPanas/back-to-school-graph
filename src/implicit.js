// Equations in which y does not stand alone: y² + y = x² + x, sin y = x, x³ + y³ = 3xy.
// F(x, y) — the left side minus the right one; the curve is where F = 0. Only numbers here, no screen.

// If F is a polynomial in y of degree at most two, we solve it exactly and return two functions of x.
// Otherwise null. The degree is found from values: both 2y + y and (y − x)(y + 1) count.
function quadraticBranches(F) {
  const coefficients = x => {
    const s = Math.max(1, Math.abs(x)), c = F(x, 0), plus = F(x, s), minus = F(x, -s);
    const size = Math.max(Math.abs(c), Math.abs(plus), Math.abs(minus));
    const clean = v => Math.abs(v) <= 1e-13 * size ? 0 : v;   // a rounding error, not a real coefficient
    return [clean((plus + minus) / 2 - c) / s / s, clean((plus - minus) / 2) / s, c];
  };
  let checked = 0;
  for (const x of [-11.3, -2.1, -0.6, 0.37, 1.7, 4.9, 23.1]) {
    const [a, b, c] = coefficients(x), ys = [-1e5, -730, -8.1, -1.3, 0.013, 0.6, 3.7, 41, 1e5];
    const z = ys.map(y => F(x, y));
    if (z.every(Number.isNaN)) continue;   // for this x the expression does not exist at all, e.g. √x
    const same = Number.isFinite(c) && ys.every((y, i) =>
      Math.abs(z[i] - (a * y * y + b * y + c)) <= 1e-9 * (Math.abs(a) * y * y + Math.abs(b * y) + Math.abs(c) + 1));
    if (!same) return null;
    checked++;
  }
  if (!checked) return null;
  const roots = x => {
    const [a, b, c] = coefficients(x);
    let D = b * b - 4 * a * c;
    if (Math.abs(D) <= 1e-12 * (b * b + Math.abs(4 * a * c))) D = 0;
    const q = -(b + (b < 0 ? -1 : 1) * Math.sqrt(D)) / 2;
    if (q === 0) return a === 0 ? [NaN, NaN] : [0, 0];
    return [q / a, c / q];
  };
  const branches = [x => Math.min(...roots(x)), x => Math.max(...roots(x))];
  // y = x²y, i.e. (1 − x²)·y = 0: at x = ±1 all the coefficients are 0 and the equation holds for every y —
  // a vertical line, which no y = f(x) can give. Such x are zeros of a coefficient that is not always 0
  // (xOnly), where the other coefficients are 0 too (check).
  const SAMPLES = [-11.3, -2.1, -0.6, 0.37, 1.7, 4.9, 23.1];
  const k = [0, 1, 2].find(i => SAMPLES.some(x => { const v = coefficients(x)[i]; return v !== 0 && !Number.isNaN(v); }));
  if (k === undefined) return branches;
  branches.vertical = {
    xOnly: x => coefficients(x)[k],
    check: x => {
      const here = coefficients(x), near = [x - 1, x + 1].map(coefficients);
      return here.every((v, i) => Math.abs(v) <= 1e-7 * Math.max(1e-300, ...near.map(c => Math.abs(c[i]) || 0)));
    },
  };
  return branches;
}

// The curve F = 0 in a rectangle of w × h pixels: a list of segments [[x, y], [x, y]].
// The screen is divided into cells; where F changes sign there is a curve; its exact place on the cell side is found by bisection.
function contour(F, w, h) {
  const STEP = 3, DEEP = 3, segments = [];
  const at = (x, y) => { const v = F(x, y); return Number.isFinite(v) ? v : NaN; };

  function crossing([xa, ya, va], [xb, yb, vb]) {
    if (va < 0 === vb < 0) return null;
    const start = Math.max(Math.abs(va), Math.abs(vb)), negative = va < 0;
    for (let n = 0; n < 16; n++) {
      const x = (xa + xb) / 2, y = (ya + yb) / 2, v = at(x, y);
      if (Number.isNaN(v)) return null;
      if (v < 0 === negative) { xa = x; ya = y; va = v; } else { xb = x; yb = y; vb = v; }
    }
    // the sign changed by a jump (1/y, tg y) — this is a discontinuity, not a curve
    if (Math.min(Math.abs(va), Math.abs(vb)) > 0.1 * start) return null;
    return Math.abs(va) < Math.abs(vb) ? [xa, ya] : [xb, yb];
  }

  // The sign at the corners is the same, but F bends so much here that it could cross zero twice (tg y near a discontinuity)
  function hidesCurve(a, b, c, d) {
    const p = a[2], q = b[2], r = c[2], s = d[2];
    const least = Math.min(Math.abs(p), Math.abs(q), Math.abs(r), Math.abs(s));
    if (least > Math.max(p, q, r, s) - Math.min(p, q, r, s)) return false;
    return !(4 * Math.abs(at((a[0] + c[0]) / 2, (a[1] + c[1]) / 2) - (p + q + r + s) / 4) < least);
  }

  function cell(a, b, c, d, depth) {   // the corners in a circle, each [x, y, F]
    const missing = Number.isNaN(a[2]) + Number.isNaN(b[2]) + Number.isNaN(c[2]) + Number.isNaN(d[2]);
    if (missing === 4) return;
    const na = a[2] < 0, nb = b[2] < 0, nc = c[2] < 0, nd = d[2] < 0;
    const changes = (na !== nb) + (nb !== nc) + (nc !== nd) + (nd !== na);
    if (!missing && !changes && !hidesCurve(a, b, c, d)) return;
    // the edge of the domain, a crossing, or a curve next to a discontinuity: look closer
    if ((missing || changes !== 2) && depth < DEEP) {
      const middle = (p, q) => { const x = (p[0] + q[0]) / 2, y = (p[1] + q[1]) / 2; return [x, y, at(x, y)]; };
      const ab = middle(a, b), bc = middle(b, c), cd = middle(c, d), da = middle(d, a), o = middle(a, c);
      cell(a, ab, o, da, depth + 1); cell(ab, b, bc, o, depth + 1);
      cell(o, bc, c, cd, depth + 1); cell(da, o, cd, d, depth + 1);
      return;
    }
    if (missing || !changes) return;
    const corners = [a, b, c, d];
    const p = corners.map((q, i) => crossing(q, corners[(i + 1) % 4]));
    const join = (q, r) => { if (q && r) segments.push([q, r]); };
    if (changes === 4) {
      const centre = at((a[0] + c[0]) / 2, (a[1] + c[1]) / 2);
      if (centre < 0 === a[2] < 0) { join(p[0], p[1]); join(p[2], p[3]); }
      else { join(p[3], p[0]); join(p[1], p[2]); }
    } else {
      const two = p.filter(Boolean);
      join(two[0], two[1]);
    }
  }

  // the grid is shifted so that its lines do not fall exactly on the axes and other «round» places
  const START = -STEP - 0.37, rows = [];
  for (let y = START; y <= h + STEP; y += STEP) {
    const line = [];
    for (let x = START; x <= w + STEP; x += STEP) line.push([x, y, at(x, y)]);
    if (rows.length) {
      const above = rows[rows.length - 1];
      for (let i = 1; i < line.length; i++) cell(above[i - 1], above[i], line[i], line[i - 1], 0);
    }
    rows.push(line);
  }
  addTouching();
  return segments;

  // sin y = 1, (y³ + y − x)² = 0: F reaches zero and turns back, the sign does not change.
  // Along the grid lines we look for places where |F| goes down to zero, and join the neighbouring ones.
  function addTouching() {
    const across = new Map(), down = new Map(), width = rows[0].length;   // cell side → the point on it
    const look = (p, q, r, put) => {
      const size = Math.max(Math.abs(p[2]), Math.abs(r[2])), v = Math.abs(q[2]);
      if (!(v <= 0.5 * size && v <= Math.abs(p[2]) && v <= Math.abs(r[2]))) return;
      if (p[2] * r[2] <= 0 || q[2] * p[2] < 0) return;
      const point = t => [p[0] + (r[0] - p[0]) * t, p[1] + (r[1] - p[1]) * t], d = t => at(...point(t));
      const t = smallest(d, 0, 1);
      if (Math.abs(d(t)) <= 1e-5 * size) put(point(t), t < 0.5 ? 0 : 1);
    };
    rows.forEach((line, j) => line.forEach((q, i) => {
      if (i > 0 && i < width - 1) look(line[i - 1], q, line[i + 1], (p, next) => across.set(j * width + i - 1 + next, p));
      if (j > 0 && j < rows.length - 1) look(rows[j - 1][i], q, rows[j + 1][i], (p, next) => down.set((j - 1 + next) * width + i, p));
    }));
    if (!across.size && !down.size) return;
    const join = (p, q) => { const s = [p, q]; s.touching = true; segments.push(s); };
    for (let j = 0; j < rows.length - 1; j++) for (let i = 0; i < width - 1; i++) {
      const k = j * width + i;
      const top = across.get(k), bottom = across.get(k + width), left = down.get(k), right = down.get(k + 1);
      const found = [top, bottom, left, right].filter(Boolean);
      if (found.length === 2) join(...found);
      else if (found.length > 2) { if (top && bottom) join(top, bottom); if (left && right) join(left, right); }
    }
  }
}
