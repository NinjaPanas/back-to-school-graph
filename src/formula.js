// Читає формулу (LaTeX від MathLive) і робить з неї функцію (x, v) => число.
// v — значення сталих: {a: 1, k: 2, ...}. Тут немає нічого про екран.
const CONSTANTS = ['a', 'b', 'c', 'd', 'k', 'l', 'm', 'n', 'p', 'q', 'r'];   // ті, що мають кнопки
// Сталою може бути будь-яка латинська літера, крім x та y (e — це число 2,718…)
const isConstant = c => /^[a-z]$/.test(c) && c !== 'x' && c !== 'y' && c !== 'e';
// Порядок для кнопки «стала» — за абеткою; e, i, o пропускаємо — їх легко сплутати
const NEXT_CONSTANTS = [...'abcdfghjklmnpqrstuvwz'];

// Функції. log окремо: у нього є основа.
const FUNCTIONS = {
  '\\sin': Math.sin, '\\cos': Math.cos, '\\ln': Math.log, '\\lg': Math.log10,
  '\\tg': Math.tan, '\\tan': Math.tan,
  '\\ctg': x => Math.cos(x) / Math.sin(x), '\\cot': x => Math.cos(x) / Math.sin(x),
  // обернені: arcctg — від 0 до π, як у підручнику
  '\\arcsin': Math.asin, '\\arccos': Math.acos, '\\arctg': Math.atan, '\\arctan': Math.atan,
  '\\arcctg': x => Math.PI / 2 - Math.atan(x), '\\arccot': x => Math.PI / 2 - Math.atan(x),
};
const NUMBERS = { '\\pi': Math.PI, e: Math.E, E: Math.E, '\\exponentialE': Math.E };   // велика E — те саме число (буває при вставці)
const isFunction = s => s === '\\log' || Object.prototype.hasOwnProperty.call(FUNCTIONS, s);
// Як повернути дію назад: arcsin y = x → y = sin x, але лише там, де x — можливе значення арксинуса
const between = (t, low, high, f) => t >= low && t <= high ? f(t) : NaN;
const INVERSE = {
  '\\ln': Math.exp, '\\lg': t => Math.pow(10, t),
  '\\arcsin': t => between(t, -Math.PI / 2, Math.PI / 2, Math.sin),
  '\\arccos': t => between(t, 0, Math.PI, Math.cos),
  '\\arctg': t => Math.abs(t) < Math.PI / 2 ? Math.tan(t) : NaN,
  '\\arcctg': t => t > 0 && t < Math.PI ? 1 / Math.tan(t) : NaN,
};
INVERSE['\\arctan'] = INVERSE['\\arctg'];
const ARC_OF = { '\\sin': '\\arcsin', '\\cos': '\\arccos', '\\tg': '\\arctg', '\\tan': '\\arctan',
  '\\ctg': '\\arcctg', '\\cot': '\\arccot' };
INVERSE['\\arccot'] = INVERSE['\\arcctg'];
const validBase = b => b > 0 && b !== 1;

class FormulaError extends Error {}
const INCOMPLETE = 'incomplete';   // FormulaError несе ключ напису (i18n.js)

function tokenize(latex) {
  const clean = latex
    .replace(/\{,\}/g, ',')
    .replace(/\\m?left\s*(\||\\[lr]?vert(?![a-zA-Z]))/g, '\\lvert ')     // модуль: ліва і права риски
    .replace(/\\m?right\s*(\||\\[lr]?vert(?![a-zA-Z]))/g, '\\rvert ')
    .replace(/\\operatorname\{(?:\\mathrm\{)?(arc[a-z]+)\}?\}/g, '\\$1')   // arccot у MathLive — лише так
    .replace(/\\(left|right|mleft|mright|displaystyle|textstyle|bigl|bigr)(?![a-zA-Z])/g, '')
    .replace(/\\[,;:! ]/g, '')
    .replace(/−/g, '-');
  return clean.match(/\\[a-zA-Z]+|\\.|[^\s]/g) || [];
}

// Дії. Кожна повертає функцію (x, v) => число; значення y лежить у v.y. hasY — чи є всередині y.
// Якщо y стоїть один раз і дію можна повернути назад, у функції є ще solve:
// solve(x, v, t) — усі y, при яких вираз дорівнює t (кількість завжди однакова, зайві — NaN).
// Так рівняння y^2 = x перетворюється на дві гілки: √x і −√x.
function node(f, operands, solve) {
  const withY = operands.filter(o => o.hasY);
  f.hasY = withY.length > 0;
  if (withY.length === 1 && withY[0].solve) f.solve = solve[operands.indexOf(withY[0])];
  return f;
}
// Множники: добуток дорівнює нулю, коли нулю дорівнює хоч один із них. Степінь і корінь — нуль разом з основою.
// Кожен множник — {f, guard, also}: f — що прирівнюємо до нуля; guard — з чого його взято (√(x+2) для x+2):
// де guard не існує, там немає і всього добутку, тож лінії інших множників там обриваються.
// also — умова для власної лінії: x²−1 у дробі (x²−1)/y — лише там, де y ≠ 0.
const factorsOf = (f, v) => f.factors ? f.factors(v) : [{ f, guard: f }];
const withFactors = (f, factors) => { f.factors = factors; return f; };
const basePart = (f, a, degree) => withFactors(f, v => {
  const n = degree.hasY ? NaN : degree(0.37, v);
  return n > 0 && n === degree(1.7, v) ? factorsOf(a, v).map(p => ({ ...p, guard: f })) : [{ f, guard: f }];
});
const add = (a, b) => node((x, v) => a(x, v) + b(x, v), [a, b],
  [(x, v, t) => a.solve(x, v, t - b(x, v)), (x, v, t) => b.solve(x, v, t - a(x, v))]);
const subtract = (a, b) => node((x, v) => a(x, v) - b(x, v), [a, b],
  [(x, v, t) => a.solve(x, v, t + b(x, v)), (x, v, t) => b.solve(x, v, a(x, v) - t)]);
const negate = a => withFactors(node((x, v) => -a(x, v), [a], [(x, v, t) => a.solve(x, v, -t)]), v => factorsOf(a, v));
const multiply = (a, b) => withFactors(node((x, v) => a(x, v) * b(x, v), [a, b],
  [(x, v, t) => a.solve(x, v, t / b(x, v)), (x, v, t) => b.solve(x, v, t / a(x, v))]), v => [...factorsOf(a, v), ...factorsOf(b, v)]);
// Дріб дорівнює нулю, коли нулю дорівнює чисельник, а знаменник — ні. Розкладаємо, лише коли в знаменнику є y:
// дроби з одним x і так малюються правильно (вертикальні прямі)
const divide = (a, b) => {
  const f = node((x, v) => a(x, v) / b(x, v), [a, b],
    [(x, v, t) => a.solve(x, v, b(x, v) === 0 ? NaN : t * b(x, v)), (x, v, t) => b.solve(x, v, a(x, v) / t)]);
  return withFactors(f, v => !b.hasY ? [{ f, guard: f }] : factorsOf(a, v).map(p => ({
    ...p, also: p.also ? (x, w) => p.also(x, w) / b(x, w) : (x, w) => 1 / b(x, w) })));
};
const raise = (a, b) => basePart(node((x, v) => Math.pow(a(x, v), b(x, v)), [a, b], [
  (x, v, t) => {
    const n = b(x, v), whole = Number.isInteger(n), odd = whole && n % 2 !== 0;
    const size = n === 0 || (t < 0 && !odd) ? NaN : root(Math.abs(t), n);
    return [...a.solve(x, v, t < 0 ? -size : size), ...a.solve(x, v, whole && !odd ? -size : NaN)];
  },
  (x, v, t) => { const base = a(x, v); return b.solve(x, v, validBase(base) ? Math.log(t) / Math.log(base) : NaN); },
]), a, b);
const absolute = a => node((x, v) => Math.abs(a(x, v)), [a],
  [(x, v, t) => { const size = t < 0 ? NaN : t; return [...a.solve(x, v, size), ...a.solve(x, v, size === 0 ? NaN : -size)]; }]);
const takeRoot = (a, degree) => basePart(node((x, v) => root(a(x, v), degree(x, v)), [a, degree], [
  (x, v, t) => { const n = degree(x, v); return a.solve(x, v, t < 0 && n % 2 === 0 || t < 0 && !Number.isInteger(n) ? NaN : Math.pow(t, n)); },
]), a, degree);

function root(value, degree) {
  if (degree === 2) return Math.sqrt(value);
  if (degree === 3) return Math.cbrt(value);
  if (Number.isInteger(degree) && degree % 2 !== 0 && value < 0) return -Math.pow(-value, 1 / degree);
  return Math.pow(value, 1 / degree);
}

// Рівняння цілком. Повертає null для порожнього рядка (або самого «y =»), інакше {left, right, constants, bases}:
// left і right — функції (x, v); bases — сталі, що стоять основою логарифма. Помилка — FormulaError.
const isBlank = latex => /^\s*(y\s*=)?\s*$/.test(latex);
function compileEquation(latex) {
  if (isBlank(latex)) return null;
  const parts = latex.split('=');
  if (parts.length > 2) throw new FormulaError('oneEquals');
  const sides = parts.map(compileFormula);
  if (sides.length === 1) {   // без знака = вважаємо, що це y = …
    if (sides[0].f.hasY) throw new FormulaError('addEquals');
    sides.unshift(compileFormula('y'));
  }
  return {
    left: sides[0].f, right: sides[1].f,
    constants: sides.flatMap(s => s.constants), bases: sides.flatMap(s => s.bases),
  };
}

// Що саме малювати при цих значеннях сталих. Список кривих:
// {f} — y = f(x); {xOnly} — прямі x = …, де xOnly(x) = 0; {F} — усі точки, де F(x, y) = 0.
// part — номер множника: (y − x)(y + x) = 0 — це дві окремі лінії, і їхні перетини шукаємо, як у двох рівнянь.
function curvesOf({ left, right }, values) {
  for (const [a, b] of [[left, right], [right, left]]) {
    if (b.hasY || [-2.1, 0, 0.37, 1.7].some(x => b(x, values) !== 0)) continue;
    const factors = factorsOf(a, values);
    if (factors.length > 1 || factors[0].f !== a) {
      return factors.flatMap((p, part) => factorCurves(p, factors.filter(q => q !== p), values).map(c => ({ ...c, part })));
    }
  }
  return equationCurves(left, right, values);
}

// Лінії одного множника. Там, де інші множники не існують (√x при x < 0), немає і всього добутку
function factorCurves({ f: factor, also }, others, values) {
  const v = { ...values };
  const exists = (x, y) => {
    v.y = y;
    return others.every(q => Number.isFinite(q.guard(x, v)) && (!q.also || Number.isFinite(q.also(x, v))))
      && (!also || Number.isFinite(also(x, v)));
  };
  const curves = equationCurves(factor, () => 0, values);
  if ([-1e3, -4.1, -0.6, 0, 0.37, 5.3, 1e3].every(x => [-1e3, -2.3, 0, 0.7, 1e3].every(y => exists(x, y)))) return curves;
  return curves.map(({ f, F, xOnly }) => {
    if (f) return { f: x => { const y = f(x); return exists(x, y) ? y : NaN; } };
    if (F) return { F: (x, y) => exists(x, y) ? F(x, y) : NaN };
    return { F: (x, y) => exists(x, y) ? xOnly(x) : NaN };
  });
}

function equationCurves(left, right, values) {
  for (const [a, b] of [[left, right], [right, left]]) {
    if (a.solve && !b.hasY) return a.solve(0, values, 0).map((_, n) => ({ f: x => a.solve(x, values, b(x, values))[n] }));
  }
  if (!left.hasY && !right.hasY) return [{ xOnly: x => left(x, values) - right(x, values) }];
  const v = { ...values };
  const F = (x, y) => { v.y = y; return left(x, v) - right(x, v); };
  const branches = quadraticBranches(F);
  return branches ? branches.map(f => ({ f })) : [{ F }];
}

// Одна частина рівняння: {f, constants, bases}
function compileFormula(latex) {
  const t = tokenize(latex);
  const used = new Set(), bases = new Set();
  let i = 0;

  const isDigit = s => s !== undefined && /^[0-9]$/.test(s);
  const isCdot = s => s === '\\cdot' || s === '\\times' || s === '*';
  const startsFactor = s => s !== undefined &&
    (/^[0-9a-zA-Z({.,]$/.test(s) || ['\\frac', '\\dfrac', '\\tfrac', '\\sqrt', '\\placeholder', '\\lparen', '\\lvert'].includes(s) ||
      isFunction(s) || Object.prototype.hasOwnProperty.call(NUMBERS, s));

  function sum() {
    let left = product();
    while (t[i] === '+' || t[i] === '-') {
      const plus = t[i++] === '+', a = left, b = product();
      left = plus ? add(a, b) : subtract(a, b);
    }
    return left;
  }

  function product() {
    if (t[i] === '-') { i++; return negate(product()); }
    if (t[i] === '+') { i++; return product(); }
    let left = power();
    for (;;) {
      const a = left;
      if (isCdot(t[i])) {
        i++;
        const negative = t[i] === '-';
        if (negative) i++;
        const b = power();
        left = multiply(negative ? negate(a) : a, b);
      } else if (t[i] === '/') {
        i++;
        const b = power();
        left = divide(a, b);
      } else if (startsFactor(t[i])) {
        const b = power();
        left = multiply(a, b);
      } else return left;
    }
  }

  function power() {
    const base = primary();
    if (t[i] !== '^') return base;
    i++;
    return raise(base, argument());
  }

  // {вираз} або один символ: MathLive пише \frac12 і x^2 без дужок
  function argument() {
    if (t[i] === '{') return group('}');
    if (isDigit(t[i])) { const n = Number(t[i++]); return () => n; }
    return primary();
  }

  function group(close) {
    i++;
    if (t[i] === close || t[i] === undefined) throw new FormulaError(INCOMPLETE);
    const inner = sum();
    if (t[i] !== close) throw new FormulaError(t[i] === undefined ? 'unclosed' : 'unknown');
    i++;
    return inner;
  }

  // sin(x), sin 2x, sin^2 x, log_a(x)
  // sin^{-1}(x) — арксинус, як на калькуляторі; (sin x)^{-1} і sin(x)^{-1} — це 1/sin x
  function functionCall() {
    let name = t[i++];
    let exponent = null, base = () => 10;
    while (t[i] === '^' || (t[i] === '_' && name === '\\log')) {
      if (t[i++] === '^') {
        if (t.slice(i, i + 4).join('') === '{-1}' && !exponent) {
          if (ARC_OF[name]) { name = ARC_OF[name]; i += 4; continue; }
          throw new FormulaError(/^\\(ln|lg|log)$/.test(name) ? 'inverseLog' : 'minusOne');
        }
        exponent = argument();
      } else {
        const letter = t[i] === '{' && t[i + 2] === '}' ? t[i + 1] : t[i];
        base = argument();
        if (isConstant(letter)) bases.add(letter);
      }
    }
    const fn = FUNCTIONS[name];
    let arg;
    if (t[i] === '(' || t[i] === '\\lparen') arg = primary();
    else {
      arg = power();
      while (startsFactor(t[i]) && !isFunction(t[i])) {
        arg = multiply(arg, power());
      }
    }
    const value = name === '\\log'
      ? node((x, v) => { const b = base(x, v); return validBase(b) ? Math.log(arg(x, v)) / Math.log(b) : NaN; },
        [arg, base], [(x, v, t) => { const b = base(x, v); return arg.solve(x, v, validBase(b) ? Math.pow(b, t) : NaN); }])
      : node((x, v) => fn(arg(x, v)), [arg],
        [INVERSE[name] && ((x, v, t) => arg.solve(x, v, INVERSE[name](t)))]);
    return exponent ? raise(value, exponent) : value;
  }

  function primary() {
    const s = t[i];
    if (s === undefined) throw new FormulaError('unfinished');
    if (isDigit(s) || s === '.' || s === ',') return number();
    if (s === '(') return group(')');
    if (s === '\\lparen') return group('\\rparen');
    if (s === '\\lvert') return absolute(group('\\rvert'));
    if (s === '{') return group('}');
    if (s === '\\placeholder') throw new FormulaError(INCOMPLETE);
    if (s === '\\frac' || s === '\\dfrac' || s === '\\tfrac') {
      i++;
      const a = argument(), b = argument();
      return divide(a, b);
    }
    if (s === '\\sqrt') {
      i++;
      const degree = t[i] === '[' ? group(']') : () => 2;
      const a = argument();
      return takeRoot(a, degree);
    }
    if (isFunction(s)) return functionCall();
    if (Object.prototype.hasOwnProperty.call(NUMBERS, s)) { i++; return () => NUMBERS[s]; }
    if (/^[a-zA-Z]$/.test(s)) {
      i++;
      const name = s.toLowerCase();
      if (name === 'x') return x => x;
      if (name === 'y') {
        const y = (x, v) => v.y;
        y.hasY = true;
        y.solve = (x, v, t) => [t];
        return y;
      }
      used.add(name);
      return (x, v) => v[name];
    }
    if ('+-^)}]/'.includes(s) || s === '\\rvert' || isCdot(s)) throw new FormulaError('unfinished');
    throw new FormulaError('unknown');
  }

  function number() {
    let text = '';
    for (; isDigit(t[i]) || t[i] === '.' || t[i] === ','; i++) text += t[i] === ',' ? '.' : t[i];
    const n = Number(text);
    if (!Number.isFinite(n)) throw new FormulaError('badNumber');
    // мішане число: 2 1/2 — це 2,5, а не 2 · 1/2
    const mixed = /^\d+$/.test(text) &&
      t.slice(i).join('').match(/^\\[dt]?frac(?:(\d)|\{(\d+)\})(?:(\d)|\{(\d+)\})/);
    if (mixed) {
      i += mixed[0].match(/\\[a-zA-Z]+|./g).length;
      const value = n + Number(mixed[1] || mixed[2]) / Number(mixed[3] || mixed[4]);
      return () => value;
    }
    return () => n;
  }

  const f = sum();
  if (i < t.length) throw new FormulaError('unknown');
  return { f, constants: [...used], bases: [...bases] };
}
