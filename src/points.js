// Шукає особливі точки: перетини кривих з осями та між собою і точки дотику.
// Тут лише числа, без екрана. Криві трьох видів (див. curvesOf):
// {f, row, edges} — y = f(x), edges — x, де крива починається або обривається;
// {xs, row} — вертикальні прямі; {F, row, segments} — крива F(x, y) = 0, уже поділена на відрізки.

// Найменше |d| на відрізку [a, b] (золотий переріз)
function smallest(d, a, b) {
  const g = (Math.sqrt(5) - 1) / 2;
  const size = x => { const v = Math.abs(d(x)); return Number.isNaN(v) ? Infinity : v; };
  let p = b - g * (b - a), q = a + g * (b - a), sp = size(p), sq = size(q);
  for (let n = 0; n < 80; n++) {
    if (sp <= sq) { b = q; q = p; sq = sp; p = b - g * (b - a); sp = size(p); }
    else { a = p; p = q; sp = sq; q = a + g * (b - a); sq = size(q); }
  }
  return sp <= sq ? p : q;
}

function signChange(d, a, b) {
  const sign = Math.sign(d(a));
  for (let n = 0; n < 80; n++) {
    const m = (a + b) / 2;
    if (Math.sign(d(m)) === sign) a = m; else b = m;
  }
  return Math.abs(d(a)) < Math.abs(d(b)) ? a : b;
}

// Дотик: поблизу точки різниця зникає швидше, ніж відстань до неї. У перетину чи зламу (|x|) — ні.
function isTouch(d, x, pixel) {
  const slope = h => Math.abs(d(x + h) - d(x)) / Math.abs(h);
  return [1, -1].every(side => {
    const far = slope(side * pixel / 2), near = slope(side * pixel / 200);
    return near <= far * 0.1 + 1e-9;
  });
}

// x, у яких f = g; values — значення f і g у точках xs
function commonPoints(f, g, xs, fs, gs, pixel) {
  const d = x => f(x) - g(x), found = [];
  const small = (x, k) => Math.abs(d(x)) <= k * Math.max(1, Math.abs(f(x)));
  const v = xs.map((_, i) => {
    const t = fs[i] - gs[i];
    if (!Number.isFinite(t)) return NaN;
    return Math.abs(t) <= 1e-9 * Math.max(1, Math.abs(fs[i])) ? 0 : t;
  });
  for (let i = 0; i < xs.length; i++) {
    if (v[i] === 0) {
      let j = i;
      while (v[j + 1] === 0) j++;
      // довга ділянка нулів — криві збігаються або ледь не зливаються, окремої точки там немає
      if (j === i) found.push(xs[i]);
      // і навпаки: зі збігу криві виходять різко, а від дотику розходяться плавно
      else if (i > 0 && j < xs.length - 1 && j - i < 120 &&
        (j - i < 5 || Math.max(Math.abs(v[i - 1]), Math.abs(v[j + 1])) < 1e-6 * Math.max(1, Math.abs(fs[i])))) found.push(smallest(d, xs[i - 1], xs[j + 1]));
      i = j;
    } else if (v[i] * v[i + 1] < 0) {
      const x = signChange(d, xs[i], xs[i + 1]);
      if (small(x, 1e-6)) found.push(x);   // інакше це розрив, а не перетин
    } else if (v[i] * v[i - 1] > 0 && v[i] * v[i + 1] > 0 &&
        Math.abs(v[i]) < Math.abs(v[i - 1]) && Math.abs(v[i]) <= Math.abs(v[i + 1])) {
      const x = smallest(d, xs[i - 1], xs[i + 1]);
      if (small(x, 1e-9)) found.push(x);
    }
  }
  return found.map(x => ({ x, y: f(x), touch: isTouch(d, x, pixel) }));
}

// На краю кривої (коло біля x = 3) дотична вертикальна
function isVertical({ f }, x, pixel) {
  return [1, -1].some(side => {
    const slope = h => Math.abs(f(x + side * h) - f(x)) / h;
    return slope(pixel / 200) > 3 * slope(pixel / 2);
  });
}

// Де F(x(t), y(t)) = 0, якщо йти вздовж лінії: list — усі t на екрані, point(t) — точка [x, y]
function zerosAlong(F, point, list, pixel) {
  const h = t => F(...point(t)), zero = () => 0;
  return commonPoints(h, zero, list, list.map(h), list.map(zero), pixel).map(({ x: t, touch }) => {
    const [x, y] = point(t);
    // у перехресті самої кривої F теж зникає двічі, але це не дотик
    const crossroads = touch && isTouch(s => F(s, y), x, pixel) && isTouch(s => F(x, s), y, pixel);
    return { x, y, touch: touch && !crossroads };
  });
}

// Перетини двох кривих F = 0 та G = 0: ідемо по відрізках першої, а знайдене місце уточнюємо методом Ньютона
function meetings(a, b, pixel, touchingOnly = false) {
  const found = [], { F } = a, G = b.F, d = pixel / 100;
  for (const segment of a.segments) {
    const [p, q] = segment;
    if ((touchingOnly && !segment.touching) || G(...p) < 0 === G(...q) < 0) continue;
    if (segment.touching) {   // тут нахил F нульовий, Ньютон не працює: ділимо сам відрізок
      const point = t => [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t];
      const [x, y] = point(signChange(t => G(...point(t)), 0, 1));
      found.push({ x, y, touch: false });
      continue;
    }
    let x = (p[0] + q[0]) / 2, y = (p[1] + q[1]) / 2, step = Infinity;
    for (let n = 0; n < 30 && step > 1e-9 * pixel; n++) {
      const slope = H => [(H(x + d, y) - H(x - d, y)) / (2 * d), (H(x, y + d) - H(x, y - d)) / (2 * d)];
      const [fx, fy] = slope(F), [gx, gy] = slope(G), f = F(x, y), g = G(x, y), det = fx * gy - fy * gx;
      const dx = (g * fy - f * gy) / det, dy = (f * gx - g * fx) / det;
      x += dx; y += dy; step = Math.hypot(dx, dy);
    }
    if (step < 1e-3 * pixel && Math.hypot(x - p[0], y - p[1]) < 6 * pixel) found.push({ x, y, touch: false });
  }
  return found;
}

// Де крива F = 0 перетинає сама себе: там F дорівнює нулю разом з обома нахилами
function selfCrossings({ F, segments }, pixel) {
  const found = [], rejected = [], d = pixel / 100, e = pixel / 2;
  const near = (list, x, y, reach) => list.some(c => Math.hypot(c.x - x, c.y - y) < reach * pixel);
  const step = (x, y) => {   // крок Ньютона до місця, де обидва нахили нульові
    const gx = (F(x + d, y) - F(x - d, y)) / (2 * d), gy = (F(x, y + d) - F(x, y - d)) / (2 * d), c = 2 * F(x, y);
    const xx = (F(x + e, y) + F(x - e, y) - c) / e / e, yy = (F(x, y + e) + F(x, y - e) - c) / e / e;
    const xy = (F(x + e, y + e) - F(x + e, y - e) - F(x - e, y + e) + F(x - e, y - e)) / (4 * e * e);
    const det = xx * yy - xy * xy;
    return [(xy * gy - yy * gx) / det, (xy * gx - xx * gy) / det];
  };
  for (const segment of segments) {
    if (segment.touching) continue;
    if (found.length > 200) break;   // стільки точок однаково не показуємо
    const [p, q] = segment, x0 = (p[0] + q[0]) / 2, y0 = (p[1] + q[1]) / 2;
    if (near(found, x0, y0, 4)) continue;
    let x = x0, y = y0, size = Infinity;
    for (let n = 0; n < 40 && size > 1e-9 * pixel; n++) {
      const [dx, dy] = step(x, y), next = Math.hypot(dx, dy);
      if (!(next < 4 * pixel) || (n > 12 && next > 0.01 * pixel)) break;   // поруч перехрестя немає
      x += dx; y += dy; size = next;
    }
    if (size > 1e-4 * pixel || Math.hypot(x - x0, y - y0) > 6 * pixel || near(found, x, y, 0.5) || near(rejected, x, y, 0.5)) continue;
    // обходимо точку по колу: у перехрестя знак міняється щонайменше чотири рази
    const around = Array.from({ length: 180 }, (_, i) => F(x + e * Math.cos(i * Math.PI / 90), y + e * Math.sin(i * Math.PI / 90)));
    const changes = around.filter((v, i) => v < 0 !== around[(i + 1) % 180] < 0).length;
    if (changes >= 4 && Math.abs(F(x, y)) <= 1e-4 * Math.max(...around.map(Math.abs))) found.push({ x, y, touch: false });
    else rejected.push({ x, y });
  }
  return found;
}

function findPoints(all, grid, gridY, pixel) {
  const curves = all.filter(c => c.f), points = [], zero = () => 0;
  const sameLine = (a, b) => a.row === b.row && a.part === b.part;
  const evaluate = curves.map(c => grid.map(c.f));
  const compare = (a, b) => {
    const edges = [...a.edges, ...(b ? b.edges : [])];
    const g = b ? b.f : zero;
    const ia = curves.indexOf(a), ib = curves.indexOf(b);
    points.push(...commonPoints(a.f, g, grid, evaluate[ia], b ? evaluate[ib] : grid.map(zero), pixel));
    for (const x of edges) {
      // між краєм і сусідньою точкою сітки теж може бути перетин
      const i = grid.findIndex(t => t > x);
      if (i > 0) {
        for (const end of [grid[i - 1], grid[i]]) {
          const [va, vb] = [a.f(x) - g(x), a.f(end) - g(end)];
          if (va * vb < 0 && Math.abs(va) > pixel / 100) {
            const t = signChange(s => a.f(s) - g(s), x, end);
            if (Math.abs(a.f(t) - g(t)) <= 1e-6 * Math.max(1, Math.abs(a.f(t)))) points.push({ x: t, y: a.f(t), touch: false });
          }
        }
      }
      if (Math.abs(a.f(x) - g(x)) <= pixel / 20) points.push({ x, y: g(x), touch: false });
    }
    // два кола, що торкаються боками: спільний у них лише край
    if (b) for (const x of a.edges) for (const t of b.edges) {
      if (Math.abs(x - t) < pixel / 100 && Math.abs(a.f(x) - b.f(t)) < pixel / 100) {
        points.push({ x, y: a.f(x), touch: isVertical(a, x, pixel) && isVertical(b, t, pixel) });
      }
    }
  };
  curves.forEach((a, i) => {
    compare(a, null);                                        // вісь x
    const y = a.f(0);
    if (Number.isFinite(y) && grid[0] <= 0 && grid[grid.length - 1] >= 0) points.push({ x: 0, y, touch: false });   // вісь y
    for (const b of curves.slice(i + 1)) {
      if (!sameLine(a, b)) compare(a, b);
      // дві гілки одного рівняння: позначаємо лише перехрестя (y² = x²), а не місце, де крива просто завертає (коло)
      else points.push(...commonPoints(a.f, b.f, grid, evaluate[i], evaluate[curves.indexOf(b)], pixel)
        .filter(p => !a.edges.some(x => Math.abs(x - p.x) < pixel)));
    }
  });
  const yAxisSeen = grid[0] <= 0 && grid[grid.length - 1] >= 0;
  for (const a of all) {
    if (a.xs) for (const c of a.xs) points.push({ x: c, y: 0, touch: false });
    if (a.F) {
      points.push(...zerosAlong(a.F, x => [x, 0], grid, pixel));
      if (yAxisSeen) points.push(...zerosAlong(a.F, y => [0, y], gridY, pixel));
      points.push(...selfCrossings(a, pixel));
    }
    for (const b of all) {
      if (sameLine(a, b)) continue;
      if (a.xs) for (const c of a.xs) {
        if (b.f) points.push({ x: c, y: b.f(c), touch: b.edges.some(x => Math.abs(x - c) < pixel / 100) && isVertical(b, c, pixel) });
        if (b.F) points.push(...zerosAlong(b.F, y => [c, y], gridY, pixel));
      }
      if (a.F && b.f) points.push(...zerosAlong(a.F, x => [x, b.f(x)], grid, pixel));
      if (a.F && b.F && all.indexOf(a) < all.indexOf(b)) points.push(...meetings(a, b, pixel), ...meetings(b, a, pixel, true));
    }
  }
  // одна точка могла знайтися кілька разів
  const unique = [];
  for (const p of points) {
    if (!Number.isFinite(p.y)) continue;
    const same = unique.find(q => Math.hypot(p.x - q.x, p.y - q.y) < pixel);
    if (!same) unique.push(p);
    else if (p.touch) same.touch = true;
  }
  return unique;
}
