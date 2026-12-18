const ARCCOT = '\\operatorname{arccot}';   // арккотангенс англійською: окремої команди в MathLive немає
// Екран: рядки «y =», кнопки конструктора, бігунки.
const COLORS = Array.from({ length: 10 }, (_, i) => `--curve-${i}`);   // самі кольори — у style.css
const $ = id => document.getElementById(id);
const el = (tag, cls, text) => {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text !== undefined) e.textContent = text;
  return e;
};

MathfieldElement.fontsDirectory = null;   // шрифти вже всередині сторінки
MathfieldElement.soundsDirectory = null;

const plot = new Plot($('plot'));
const values = {};       // сталі: одна буква — одне значення на всі рядки
const sliders = {};
const rows = [];
let active = null;       // поле, у яке пишуть кнопки

// Корінь, дужки, дріб і степінь, всередині яких стоїть курсор, — жирні й сині.
// Жирність робимо обводкою: ширина знака не змінюється, і формула не стрибає.
let caretStyle = null, caretCss = '';
{
  // курсор або виділений порожній квадратик — всередині, але саме воно не виділене цілком
  const inside = ':has(.ML__caret, .ML__selected):not(.ML__selected, .ML__selected *)';
  const line = '> .ML__vlist-t > .ML__vlist-r > .ML__vlist > span >';
  // .ML__focused — поле у фокусі; .typing — фокус у прихованому полі для клавіатури телефону,
  // а курсор і підсвітку все одно показуємо, як у фокусі
  const highlight = on => {
    const root = `${on} :has(> .ML__sqrt-sign)${inside}`;
    const brackets = `${on} .ML__left-right${inside}`;
    const fraction = `${on} .ML__mfrac${inside}`;
    const power = `${on} .ML__msubsup${inside}`;
    return `
    ${root} > .ML__sqrt-sign, ${brackets} > .ML__open, ${brackets} > .ML__close {
      color: var(--accent);
      -webkit-text-stroke: 1.3px var(--accent);
    }
    ${root} ${line} .ML__sqrt-line, ${fraction} ${line} .ML__frac-line {
      color: var(--accent);
      background: var(--accent);
      box-shadow: 0 0 0 0.65px var(--accent);
    }
    ${power} {
      color: var(--accent);
      -webkit-text-stroke: 0.7px var(--accent);
    }`;
  };
  // перше правило: виділення і квадратики — за нашою темою, а не лише за системною
  caretCss = (`
    .ML__container {
      --_selection-color: var(--selected-text);
      --_selection-background-color: var(--selected);
      --_placeholder-color: var(--accent);
      --_smart-fence-color: currentColor;
    }
    ${highlight('.ML__focused')}
    ${highlight(':host(.typing)')}
    :host(.typing) .ML__caret::after, :host(.typing) .ML__text-caret::after { visibility: visible; }
    :host(.typing) .ML__selected { color: var(--_selection-color); background: var(--_selection-background-color); }
    /* запас після кінця довгої формули: курсор не ховається під хрестиком */
    [part=content] { padding-right: 40px; }
  `);
}
try { caretStyle = new CSSStyleSheet(); caretStyle.replaceSync(caretCss); } catch { caretStyle = null; }   // Safari до 16.4 — див. setUp

// ---------- рядки ----------
function paintRow(row, color) {
  row.color = color;
  row.box.style.setProperty('--c', `var(${color})`);
}
// палітра кольорів біля кружечка рядка
function showPalette(row) {
  let box = $('palette');
  if (!box) {
    box = el('div');
    box.id = 'palette';
    box.setAttribute('role', 'dialog');
    document.body.append(box);
    // торкнулися деінде — палітра закривається
    document.addEventListener('pointerdown', e => { if (!box.hidden && !box.contains(e.target)) box.hidden = true; }, true);
    document.addEventListener('keydown', e => { if (e.key === 'Escape') box.hidden = true; });
  }
  box.setAttribute('aria-label', t('curveColor'));
  box.replaceChildren(...COLORS.map((color, i) => {
    const b = el('button');
    b.style.setProperty('--c', `var(${color})`);
    b.setAttribute('aria-label', `${t('curveColor')} ${i + 1}`);
    b.setAttribute('aria-pressed', color === row.color);
    b.onpointerdown = b.onmousedown = e => e.preventDefault();   // курсор лишається у формулі
    b.onclick = () => { paintRow(row, color); box.hidden = true; redraw(); };
    return b;
  }));
  box.hidden = false;
  // під кружечком, а якщо внизу не вміщається — над ним
  const r = row.eye.getBoundingClientRect(), w = box.offsetWidth, h = box.offsetHeight;
  box.style.left = Math.max(4, Math.min(r.left - 8, innerWidth - w - 4)) + 'px';
  box.style.top = (r.bottom + 6 + h < innerHeight ? r.bottom + 6 : Math.max(4, r.top - 6 - h)) + 'px';
}
function toggleRow(row) {
  row.visible = !row.visible;
  row.box.classList.toggle('hidden', !row.visible);
}
function addRow() {
  const used = rows.map(r => r.color);
  const color = COLORS.find(c => !used.includes(c)) || COLORS[rows.length % COLORS.length];
  const row = { visible: true, compiled: null, box: el('div', 'row') };
  const eye = el('button', 'eye');
  paintRow(row, color);
  row.eye = eye;
  // короткий тап — сховати/показати криву; довгий тап або права кнопка — вибрати колір
  let timer = 0, held = false;
  eye.addEventListener('pointerdown', () => {
    held = false;
    clearTimeout(timer);
    timer = setTimeout(() => { held = true; showPalette(row); }, 500);
  });
  for (const type of ['pointerup', 'pointerleave', 'pointercancel']) eye.addEventListener(type, () => clearTimeout(timer));
  eye.oncontextmenu = e => { e.preventDefault(); clearTimeout(timer); held = true; showPalette(row); };
  eye.onclick = () => {
    if (held) { held = false; return; }
    toggleRow(row);
    redraw();
  };

  row.field = makeField();

  row.hint = el('span', 'hint');
  row.hint.onclick = () => flash(row.hint.textContent);   // на телефоні напис сховано, видно лише «!»
  row.remove = el('button', 'remove', '×');
  row.remove.onclick = () => {
    rows.splice(rows.indexOf(row), 1);
    row.box.remove();
    update();
  };
  row.grip = makeGrip(row);
  row.box.append(row.grip, eye, row.field, row.hint, row.remove);
  $('rows').append(row.box);
  setUp(row.field);
  startWithY(row.field);
  rows.push(row);
  translateRow(row);
  return row;
}

// Ручка: тягнемо рядок вгору чи вниз. Верхній рядок — верхня крива на графіку.
// Самі елементи не переставляємо (поле формули при цьому губить курсор), лише міняємо їм order.
function makeGrip(row) {
  const grip = el('button', 'grip');
  const swap = step => {
    const from = rows.indexOf(row), to = from + step;
    if (from < 0 || to < 0 || to >= rows.length - 1) return false;   // останній, порожній, лишається внизу
    rows.splice(from, 1);
    rows.splice(to, 0, row);
    placeRows();
    redraw();
    return true;
  };
  const middle = r => { const b = r.box.getBoundingClientRect(); return b.top + b.height / 2; };
  let pointer = null, offset = 0;
  const follow = () => {
    if (pointer === null) return;
    const list = $('rows'), frame = list.getBoundingClientRect();
    if (pointer < frame.top + 20) list.scrollTop -= 6;
    if (pointer > frame.bottom - 20) list.scrollTop += 6;
    for (;;) {
      const i = rows.indexOf(row);
      if (i > 0 && pointer < middle(rows[i - 1])) { if (!swap(-1)) break; }
      else if (i + 1 < rows.length - 1 && pointer > middle(rows[i + 1])) { if (!swap(1)) break; }
      else break;
    }
    row.box.style.transform = '';
    row.box.style.transform = `translateY(${pointer - offset - row.box.getBoundingClientRect().top}px)`;
    requestAnimationFrame(follow);
  };
  grip.onpointerdown = e => {
    e.preventDefault();   // курсор лишається у формулі
    grip.setPointerCapture(e.pointerId);
    pointer = e.clientY;
    offset = e.clientY - row.box.getBoundingClientRect().top;
    row.box.classList.add('dragged');
    follow();
  };
  grip.onpointermove = e => { if (pointer !== null) pointer = e.clientY; };
  grip.onpointerup = grip.onpointercancel = () => {
    pointer = null;
    row.box.style.transform = '';
    row.box.classList.remove('dragged');
  };
  grip.onkeydown = e => {
    const step = { ArrowUp: -1, ArrowDown: 1 }[e.key];
    if (step) { e.preventDefault(); swap(step); }
  };
  return grip;
}
function placeRows() {
  rows.forEach((r, i) => {
    const last = i === rows.length - 1;
    r.box.style.order = i;
    r.remove.style.visibility = r.grip.style.visibility = last ? 'hidden' : '';
  });
}

function makeField() {
  const field = document.createElement('math-field');
  field.setAttribute('math-virtual-keyboard-policy', 'manual');
  field.addEventListener('focusin', () => {
    typed = [];
    activate(field);
    if (phoneKeyboard()) setTimeout(toPhoneInput);   // клавіатура телефону лишається відкритою
  });
  field.addEventListener('pointerdown', () => { typed = []; });
  field.addEventListener('input', update);
  field.addEventListener('selection-change', () => keepCaretVisible(field));
  touchField(field);
  field.addEventListener('keydown', e => onKey(e, field), { capture: true });
  return field;
}
// Кожен рядок починається з «y =», але це звичайна частина формули: її можна виділити, скопіювати, змінити
function startWithY(field) {
  const text = () => field.getValue('latex');
  const toEnd = () => { field.position = field.lastOffset; };
  const reset = () => { field.setValue('y=', { silenceNotifications: true }); toEnd(); };
  const ySelected = () => { const [[a, b]] = field.selection.ranges; return Math.min(a, b) === 0 && Math.max(a, b) === 1; };
  reset();
  // перший дотик до y виділяє його, щоб кнопка (квадрат, корінь…) застосувалася до нього; другий — ставить курсор
  let second = false, caret = null;
  field.addEventListener('pointerdown', e => {
    second = field.hasFocus() && ySelected();
    // телефон: де стояв курсор до дотику (null — його тут не було або кнопки сховано)
    const ready = e.pointerType === 'touch' && $('keysToggle').offsetWidth && $('panel').dataset.keys === 'shown';
    caret = ready && active === field && field.selectionIsCollapsed ? field.position : null;
  }, { capture: true });
  field.addEventListener('click', e => {
    if (!e.isTrusted) return;   // на дотик редактор додає ще й власний click
    if (justGestured()) return;   // це був не дотик, а прокрутка пальцем чи виділення
    if ($('panel').dataset.keys === 'hidden') showKeys(true);
    if (phoneKeyboard()) setTimeout(toPhoneInput);
    if (!field.selectionIsCollapsed) return;
    const atCaret = () => { if (field.selectionIsCollapsed && field.position === caret) setPhoneKeyboard(true); };
    const y = /^y\s*=/.test(text()) && field.getElementInfo(1)?.bounds;
    if (y && e.clientX >= y.left - 4 && e.clientX <= y.right + 2) { if (!second) field.selection = { ranges: [[0, 1]] }; }
    else { if (isBlank(text())) toEnd(); atCaret(); }   // дотик до самого курсора викликає клавіатуру телефону
  }, { capture: true });   // справжній click редактор далі не пускає
  field.addEventListener('focusout', () => { if (!text().trim()) { reset(); update(); } });
  // вставляємо самі: простий текст (sin(x), sqrt(x), |x|, x²) перекладаємо у формулу; ціле рівняння — замість «y =»
  field.addEventListener('paste', e => {
    const pasted = e.clipboardData?.getData('text/plain');
    if (!pasted) return;
    e.preventDefault();
    e.stopImmediatePropagation();
    pasteFormula(pasted, field);
  }, { capture: true });
}

// те, що можна налаштувати лише після появи поля на сторінці
function setUp(field) {
  if (caretStyle && 'adoptedStyleSheets' in field.shadowRoot) {
    field.shadowRoot.adoptedStyleSheets = [...field.shadowRoot.adoptedStyleSheets, caretStyle];
  } else {
    const style = document.createElement('style');
    style.textContent = caretCss;
    field.shadowRoot.append(style);
  }
  field.menuItems = [];
  if (phoneKeyboard()) sinkOf(field).setAttribute('inputmode', 'url');
  for (const type of ['blur', 'focusout']) field.shadowRoot.addEventListener(type, e => {
    if (phoneKeyboard() && e.relatedTarget === $('phoneInput')) e.stopImmediatePropagation();
  }, { capture: true });
  field.inlineShortcuts = {};
  field.onExport = (_, latex) => latex;   // копіюємо саму формулу, без $$ навколо
  field.smartSuperscript = false;   // інакше курсор вискакує зі степеня після першої цифри, і x^10 не набрати
}

function activate(field) {
  active = field;
  for (const r of rows) r.box.classList.toggle('active', r.field === field);
}

// Літери вводимо самі: працює і українська розкладка (х, а, с, к… та клавіша X = «ч»)
const MODULUS = '\\left|#0\\right|';
const LOOKALIKE = { х: 'x', у: 'y', а: 'a', с: 'c', е: 'e', і: 'i', к: 'k', м: 'm', о: 'o', р: 'p', т: 't' };
const SIGNS = { '*': '\\cdot ', '|': MODULUS };   // у зошиті множення — крапка, а не зірочка
function onKey(e, field) {
  if (e.key === 'Backspace') eraseLonePower(field);
  const sign = SIGNS[e.key];
  if (sign) {
    e.preventDefault();
    e.stopImmediatePropagation();
    typed = [];
    insert(sign, field);
    return;
  }
  if (e.key === 'Shift') return;
  if (e.ctrlKey || e.metaKey || e.altKey || !/^\p{L}$/u.test(e.key)) { typed = []; return; }
  e.preventDefault();
  e.stopImmediatePropagation();
  const key = e.key.toLowerCase(), latin = /^[a-z]$/.test(key);
  const place = latin ? key : /^Key[A-Z]$/.test(e.code) ? e.code[3].toLowerCase() : '';
  typeLetter(key, place, field);
}
function typeLetter(key, place, field) {
  const letter = /^[a-z]$/.test(key) ? key : LOOKALIKE[key] || place;
  if (typeName(letter, place, field)) return;
  if (!letter) flash(t('latinOnly'));
  else insert(letter, field);
}

// sin, cos, ln… можна набрати літерами. Поки назва не закінчена, літери стоять у формулі
// як сталі; щойно вона склалася — замінюємо їх на функцію. typed — літери, набрані підряд:
// letter — що вставили, place — латинська літера на тій самій клавіші (для української розкладки).
// arc… стоять першими: arcsin закінчується на sin, arctg — на ctg і tg
const NAMES = {
  arcsin: '\\arcsin', arccos: '\\arccos', arcctg: '\\arcctg', arccot: '\\arcctg', arctg: '\\arctg', arctan: '\\arctg',
  sin: '\\sin', cos: '\\cos', ctg: '\\ctg', cot: '\\ctg', tg: '\\tg', tan: '\\tg', ln: '\\ln', lg: '\\lg', log: '\\log',
};
const ENGLISH_NAMES = { ...NAMES, ctg: '\\cot', cot: '\\cot', tg: '\\tan', tan: '\\tan',
  arcctg: ARCCOT, arccot: ARCCOT, arctg: '\\arctan', arctan: '\\arctan' };
let typed = [];
function typeName(letter, place, field) {
  typed.push({ letter, place });
  const words = ['letter', 'place'].map(kind => typed.map(t => t[kind] || ' ').join(''));
  const name = Object.keys(NAMES).find(n => words.some(w => w.endsWith(n)));   // ctg стоїть раніше за tg
  if (!name) return false;
  for (let n = 1; n < name.length; n++) field.executeCommand('deleteBackward');
  typed = [];
  insert(call((english() ? ENGLISH_NAMES : NAMES)[name]), field);
  return true;
}
// Кнопка arc: натиснув її, наступна з sin, cos, tg, ctg вставляє обернену функцію
const ARC = { '\\sin': '\\arcsin', '\\cos': '\\arccos', '\\tg': '\\arctg', '\\ctg': '\\arcctg', '\\tan': '\\arctan', '\\cot': ARCCOT };
let arcMode = false;
function setArc(on) {
  arcMode = on;
  $('keys').classList.toggle('arc', on);
  for (const b of $('keys').querySelectorAll('.key.trig')) {
    b.dataset.name ??= b.textContent;
    b.textContent = (on ? 'arc' : '') + b.dataset.name;
  }
  $('keys').querySelector('.key.arc')?.setAttribute('aria-pressed', on);
}
const trig = name => () => { const latex = call(arcMode ? ARC[name] : name); setArc(false); insert(latex); };
// Степінь до того, що перед курсором. Одразу після назви функції — до самої назви: sin²(x), sin⁻¹(x)
const FUNCTION_BEFORE = /(\\(?:arc)?(?:sin|cos|tg|ctg|tan|cot)|\\ln|\\lg|\\operatorname\{(?:\\mathrm\{)?[a-z]+\}?\})$/;
const powerKey = exponent => () => {
  const name = active && active.getValue(0, active.position, 'latex').match(FUNCTION_BEFORE);
  if (!name) return insert(`#@^${exponent}`);
  active.executeCommand('deleteBackward');
  insert(`${name[1]}^${exponent}`);
};
const call = name => name === '\\log' ? '\\log_{#?}\\left(#0\\right)' : `${name}\\left(#0\\right)`;

let flashTimer;
function flash(text) {
  $('message').textContent = text;
  clearTimeout(flashTimer);
  flashTimer = setTimeout(() => { $('message').textContent = ''; }, 3500);
}

// ---------- конструктор ----------
function insert(latex, field = active) {
  field.insert(latex, { insertionMode: 'replaceSelection', selectionMode: 'placeholder', focus: !phoneKeyboard() });
  update();
  keepCaretVisible(field);
}
// Стерли основу, а степінь лишився першим у рядку: Backspace до нього вже не дістає, тому прибираємо самі
function eraseLonePower(field) {
  const latex = field.getValue('latex'), rest = latex.replace(/^\^(\{[^{}]*\}|.)/, '');
  if (field.position !== 0 || !field.selectionIsCollapsed || rest === latex) return;
  field.setValue(rest, { silenceNotifications: true });
  field.position = 0;
  update();
}
function command(name) {
  if (name === 'deleteBackward') eraseLonePower(active);
  if (!phoneKeyboard()) active.focus();
  active.executeCommand(name);
  update();
}

let usedConstants = new Set();
function newConstant() {
  const free = NEXT_CONSTANTS.find(c => !usedConstants.has(c));
  if (free) insert(free); else flash(t('noFreeLetters'));
}

const BOX = '<i class="sq"></i>';
// Кнопки: [вигляд, що вставити або зробити, ключ напису (i18n.js), клас]. Ключ із буквою — ['variable', 'x'].
// Англійською — tan і cot замість tg і ctg, крапка замість коми.
const KEYS = () => [
  [['<em>x</em>', 'x', ['variable', 'x'], 'main'], ['<em>y</em>', 'y', ['variable', 'y'], 'main'],
    ...CONSTANTS.map(c => [`<em>${c}</em>`, c, ['constant', c], 'const']),
    ['a–z', () => setPhoneKeyboard(true), 'phoneKeyboard', 'const phone'],
    [`<span class="long">${t('newConstantShort')}</span><span class="short"></span>`, newConstant, 'newConstant', 'const new']],
  [['=', '=', 'equals'], ['+', '+', 'add'], ['−', '-', 'subtract'], ['·', '\\cdot ', 'multiply'],
    [`<span class="frac">${BOX}<b></b>${BOX}</span>`, '\\frac{#0}{#?}', 'fraction']],
  [[`${BOX}<sup>2</sup>`, powerKey('2'), 'square'], [`${BOX}<sup>${BOX}</sup>`, powerKey('{#?}'), 'power'],
    [`√<span class="rad">${BOX}</span>`, '\\sqrt{#0}', 'sqrt'],
    [`<sup class="deg">3</sup>√<span class="rad">${BOX}</span>`, '\\sqrt[3]{#0}', 'cbrt'],
    [`( ${BOX} )`, '\\left(#0\\right)', 'brackets'], [`| ${BOX} |`, MODULUS, 'abs']],
  'break',   // функції — з нового рядка, разом із логарифмами
  [['arc', () => setArc(!arcMode), 'arc', 'arc'],
    ['sin', trig('\\sin'), 'sin', 'trig'], ['cos', trig('\\cos'), 'cos', 'trig'],
    ...(english() ? [['tan', trig('\\tan'), 'tan', 'trig'], ['cot', trig('\\cot'), 'cot', 'trig']]
      : [['tg', trig('\\tg'), 'tan', 'trig'], ['ctg', trig('\\ctg'), 'cot', 'trig']])],
  [['ln', call('\\ln'), 'ln'], ['lg', call('\\lg'), 'lg'], [`log<sub>${BOX}</sub>`, call('\\log'), 'log']],
  [[`<em>e</em><sup>${BOX}</sup>`, 'e^{#?}', 'exp'], ['<em>e</em>', 'e', 'e'], ['π', '\\pi ', 'pi']],
  [...[...'1234567890'].map(d => [d, d, d]), english() ? ['.', '.', 'decimal'] : [',', '{,}', 'decimal']],
  [['←', () => command('moveToPreviousChar'), 'left'], ['→', () => command('moveToNextChar'), 'right'],
    ['⌫', () => command('deleteBackward'), 'erase']],
];
// На телефоні кнопки стоять сіткою: ці — завжди на місці, решта — на сторінках 123 / abc / sin
const PHONE_ORDER = ['x', 'y', 'newConstant', 'add', 'subtract', 'multiply', 'fraction', 'erase',
  'square', 'power', 'sqrt', 'cbrt', 'brackets', 'abs', 'left', 'right'];
const phonePage = id => /^\d$|decimal|equals/.test(id) ? '123' : /constant|phoneKeyboard/.test(id) ? 'abc' : 'sin';
function makeKeys() {
  $('keys').replaceChildren();
  for (const group of KEYS()) {
    if (group === 'break') { $('keys').append(el('div', 'break')); continue; }
    const box = el('div', 'group');
    for (const [html, action, label, cls] of group) {
      const [key, letter] = Array.isArray(label) ? label : [label], id = key === 'variable' ? letter : key;
      const title = /^\d$/.test(key) ? key : t(key, letter);
      const b = el('button', 'key ' + (cls || ''));
      b.innerHTML = html;
      b.title = title;
      const place = PHONE_ORDER.indexOf(id);
      if (place < 0) b.dataset.page = phonePage(id);
      b.style.setProperty('--order', place >= 0 ? place : id === 'equals' ? 51 : 50);
      b.setAttribute('aria-label', title);
      b.onpointerdown = b.onmousedown = e => e.preventDefault();   // курсор лишається у формулі
      b.onclick = () => {
        typed = [];
        if (!/\b(arc|trig)\b/.test(cls)) setArc(false);   // arc, а потім інша кнопка — передумали
        return typeof action === 'string' ? insert(action) : action();
      };
      box.append(b);
    }
    $('keys').append(box);
  }
  // перемикачі сторінок — видно лише на телефоні
  const pages = el('div', 'pages');
  for (const page of ['123', 'abc', 'sin']) {
    const b = el('button', 'key', page);
    b.dataset.to = page;
    b.setAttribute('aria-label', t({ 123: 'pageDigits', abc: 'pageLetters', sin: 'pageFunctions' }[page]));
    b.onpointerdown = b.onmousedown = e => e.preventDefault();
    b.onclick = () => { $('keys').dataset.page = page; };
    pages.append(b);
  }
  $('keys').append(pages);
  arcMode = false;   // кнопки нові — режим arc скинуто
}

function showTab(tab) {
  $('panel').dataset.tab = tab;
  $('tabFormulas').setAttribute('aria-pressed', tab === 'formulas');
  $('tabSliders').setAttribute('aria-pressed', tab === 'sliders');
}
// Телефон: кнопки можна сховати — тоді графік більший. Дотик до формули повертає їх
function showKeys(shown) {
  if (phoneKeyboard()) setPhoneKeyboard(false);
  $('panel').dataset.keys = shown ? 'shown' : 'hidden';
  $('keysToggle').setAttribute('aria-pressed', shown);
  if (!shown) active?.blur();
  else if (active) requestAnimationFrame(() => active.closest('.row').scrollIntoView({ block: 'nearest' }));
}
// ---------- клавіатура самого телефону ----------
// Пише вона у сховане поле phoneInput, а ми переносимо літери у формулу. Поле формули при цьому
// «думає», що курсор і далі в ньому (подію blur до нього не пускаємо), тому курсор видно.
const phoneKeyboard = () => $('panel').dataset.keys === 'phone';
const sinkOf = field => field.shadowRoot.querySelector('[part=keyboard-sink]');
let lowest = 0;
function setPhoneKeyboard(on) {
  // поля формул звичайно просять клавіатуру не показувати; url — клавіатура без підказок слів
  for (const r of rows) sinkOf(r.field).setAttribute('inputmode', on ? 'url' : 'none');
  if (on) {
    if (!active.hasFocus()) active.focus();
    $('panel').dataset.keys = 'phone';
    lowest = innerHeight;
    toPhoneInput();
  } else {
    $('panel').dataset.keys = 'shown';
    $('phoneInput').blur();
    active?.focus();
  }
  showTyping();
}
// Телефон не каже, яку клавішу натиснуто, а просто змінює текст. Тому порівнюємо його до і після.
// SPARE — запас, щоб було що стирати.
const SPARE = '    ';
let phoneText = SPARE;
function resetPhoneInput() {
  $('phoneInput').value = phoneText = SPARE;
  $('phoneInput').setSelectionRange(SPARE.length, SPARE.length);
}
function toPhoneInput() { typed = []; resetPhoneInput(); $('phoneInput').focus({ preventScroll: true }); showTyping(); }
// курсор у формулі видно й тоді, коли набираємо клавіатурою телефону
function showTyping() {
  for (const r of rows) r.field.classList.toggle('typing', phoneKeyboard() && r.field === active);
}
function readPhoneInput() {
  const now = $('phoneInput').value;
  let same = 0;
  while (same < phoneText.length && phoneText[same] === now[same]) same++;
  const erased = phoneText.length - same, added = now.slice(same);
  phoneText = now;
  if (erased) typed = [];
  for (let n = 0; n < erased; n++) command('deleteBackward');
  // вставка з буфера клавіатури телефону приходить цілим шматком: формулу вставляємо цілою
  if (added.length > 2 || (added.length > 1 && /[\\{}^=()|]/.test(added))) { typed = []; pasteFormula(added, active); return; }
  for (const char of added) typeChar(char, active);
}
$('phoneInput').oninput = e => { readPhoneInput(); if (!e.isComposing) resetPhoneInput(); };
$('phoneInput').addEventListener('compositionend', () => { readPhoneInput(); resetPhoneInput(); });
$('phoneInput').onkeydown = e => {
  const move = { ArrowLeft: 'moveToPreviousChar', ArrowRight: 'moveToNextChar' }[e.key];
  if (move) { e.preventDefault(); command(move); }
  if (e.key === 'Enter') { e.preventDefault(); showKeys(true); }
};
// Сховали її кнопкою «назад» — сторінка знову висока: повертаємо наші кнопки
let lastWidth = innerWidth;
window.addEventListener('resize', () => {
  if (innerWidth !== lastWidth) { lastWidth = innerWidth; lowest = innerHeight; return; }   // телефон повернули — це не клавіатура
  if (!phoneKeyboard()) return;
  lowest = Math.min(lowest, innerHeight);
  if (innerHeight > lowest + 120) showKeys(true);
});
const PHONE_SIGNS = { '×': '\\cdot ', '•': '\\cdot ', '÷': '/', ':': '/', '−': '-', '–': '-', '√': '\\sqrt{#0}', 'π': '\\pi ', '²': '#@^2', '³': '#@^3' };
function typeChar(char, field) {
  if (!char.trim()) return;
  if (SIGNS[char] || PHONE_SIGNS[char]?.length > 1) { typed = []; insert(SIGNS[char] || PHONE_SIGNS[char], field); }
  else if (/\p{L}/u.test(char)) typeLetter(char.toLowerCase(), '', field);
  else { typed = []; field.executeCommand(['typedText', PHONE_SIGNS[char] || char, { simulateKeystroke: true }]); update(); }
}

// ---------- дотики до формули ----------
// Як у звичайних полях телефону: провести пальцем — формула їде вбік; утримати — виділення
// (не відпускаючи, тягни — виділення росте), а потім меню «Вирізати / Копіювати / Вставити / Вибрати все».
const contentOf = field => field.shadowRoot.querySelector('[part=content]');
// курсор тримаємо подалі від країв, щоб він не ховався під хрестиком
function keepCaretVisible(field) {
  requestAnimationFrame(() => {
    const box = contentOf(field), caret = field.shadowRoot.querySelector('.ML__caret, .ML__text-caret');
    if (!box || !caret || gesture?.field === field) return;
    const r = box.getBoundingClientRect(), x = caret.getBoundingClientRect().left, margin = Math.min(40, r.width / 4);
    if (x > r.right - margin) box.scrollLeft += x - (r.right - margin);
    else if (x < r.left + margin) box.scrollLeft -= r.left + margin - x;
  });
}
let gesture = null, gestureEnd = 0;
const justGestured = () => performance.now() - gestureEnd < 500;
function touchField(field) {
  field.addEventListener('pointerdown', e => {
    if (e.pointerType !== 'touch' || !e.isPrimary) return;
    hideEditMenu();
    const g = gesture = { field, id: e.pointerId, x: e.clientX, y: e.clientY, mode: 'wait',
      scroll: contentOf(field).scrollLeft, ranges: field.selection.ranges };
    g.timer = setTimeout(() => startSelecting(g), 500);
  }, { capture: true });
  field.addEventListener('contextmenu', e => e.preventDefault());   // своє меню замість меню браузера
}
// рух пальця перехоплюємо раніше за редактор: сам він на дотик виділяв би
window.addEventListener('pointermove', e => {
  const g = gesture;
  if (!g || e.pointerId !== g.id) return;
  e.stopImmediatePropagation();
  const dx = e.clientX - g.x;
  if (g.mode === 'wait' && Math.hypot(dx, e.clientY - g.y) > 8) { clearTimeout(g.timer); g.mode = 'pan'; }
  if (g.mode === 'pan') contentOf(g.field).scrollLeft = g.scroll - dx;
  if (g.mode === 'select') selectTo(g, e.clientX, e.clientY);
}, true);
for (const type of ['pointerup', 'pointercancel']) window.addEventListener(type, e => {
  const g = gesture;
  if (!g || e.pointerId !== g.id) return;
  clearTimeout(g.timer);
  if (g.mode === 'wait') { gesture = null; return; }   // звичайний дотик — його обробляє редактор
  gestureEnd = performance.now();
  setTimeout(() => {
    if (g.mode === 'pan') {
      // редактор переставив курсор під палець — повертаємо, а формулу лишаємо там, куди її посунули
      const scroll = contentOf(g.field).scrollLeft;
      g.field.selection = { ranges: g.ranges };
      requestAnimationFrame(() => { contentOf(g.field).scrollLeft = scroll; gesture = null; });
    } else {
      gesture = null;
      showEditMenu(g.field, g.x);
    }
  });
}, true);
function startSelecting(g) {
  g.mode = 'select';
  navigator.vibrate?.(20);
  const at = g.field.getOffsetFromPoint(g.x, g.y);
  if (at < 0 || isBlank(g.field.getValue('latex'))) return;
  // утримання виділяє знак під пальцем (у тексті було б слово)
  g.anchor = at > 0 ? [at - 1, at] : [0, Math.min(1, g.field.lastOffset)];
  g.field.selection = { ranges: [g.anchor] };
}
function selectTo(g, x, y) {
  if (!g.anchor) return;
  const box = contentOf(g.field), r = box.getBoundingClientRect();
  if (x > r.right - 24) box.scrollLeft += 8; else if (x < r.left + 24) box.scrollLeft -= 8;   // біля краю формула підкручується
  const to = g.field.getOffsetFromPoint(x, y);
  if (to < 0) return;
  g.field.selection = { ranges: [[Math.min(g.anchor[0], to), Math.max(g.anchor[1], to)]] };
}

function hideEditMenu() { if ($('editMenu')) $('editMenu').hidden = true; }
function showEditMenu(field, x) {
  let menu = $('editMenu');
  if (!menu) {
    menu = el('div');
    menu.id = 'editMenu';
    menu.setAttribute('role', 'menu');
    document.body.append(menu);
    document.addEventListener('pointerdown', e => { if (!menu.contains(e.target)) hideEditMenu(); }, true);
  }
  const selected = !field.selectionIsCollapsed;
  const all = selected && (() => { const [[a, b]] = field.selection.ranges; return Math.min(a, b) === 0 && Math.max(a, b) === field.lastOffset; })();
  const items = [];
  if (selected) items.push(['cut', async () => { if (await copySelection(field)) { insert('', field); } }],
    ['copy', () => copySelection(field)]);
  items.push(['paste', () => pasteClipboard(field)]);
  if (!all && !isBlank(field.getValue('latex'))) items.push(['selectAll', () => { field.executeCommand('selectAll'); showEditMenu(field, x); }]);
  menu.replaceChildren(...items.map(([name, action]) => {
    const b = el('button', '', t(name));
    b.setAttribute('role', 'menuitem');
    b.onpointerdown = b.onmousedown = e => e.preventDefault();   // фокус лишається, де був
    b.onclick = () => { hideEditMenu(); action(); };
    return b;
  }));
  menu.hidden = false;
  // над рядком, а як не вміщається — під ним
  const r = field.getBoundingClientRect(), w = menu.offsetWidth, h = menu.offsetHeight;
  menu.style.left = Math.max(4, Math.min(x - w / 2, innerWidth - w - 4)) + 'px';
  menu.style.top = (r.top - h - 8 > 4 ? r.top - h - 8 : r.bottom + 8) + 'px';
}
async function copySelection(field) {
  const [[a, b]] = field.selection.ranges;
  const text = field.getValue(Math.min(a, b), Math.max(a, b), 'latex');
  try { await navigator.clipboard.writeText(text); return true; } catch { /* нижче — старий спосіб */ }
  const area = el('textarea');
  area.value = text;
  area.readOnly = true;
  area.style.cssText = 'position:fixed;top:0;left:0;opacity:0';
  document.body.append(area);
  area.select();
  const ok = document.execCommand('copy');
  area.remove();
  if (phoneKeyboard()) toPhoneInput();
  if (!ok) flash(t('copyFailed'));
  return ok;
}
async function pasteClipboard(field) {
  let text;
  try { text = await navigator.clipboard.readText(); } catch { flash(t('pasteFailed')); return; }
  if (text.trim()) pasteFormula(text, field);
}
function pasteFormula(text, field) {
  const latex = plainToLatex(text);
  if (!latex) return;
  if (isBlank(field.getValue('latex')) && latex.includes('=')) field.executeCommand('selectAll');   // ціле рівняння — замість «y =»
  insert(latex, field);
}
// Формула, скопійована з чату, сайту чи Word: sin(x), sqrt(x+1), |x|, x², x^-2, 2*x, log2(x) → LaTeX
const PLAIN_FUNCTIONS = ['sqrt', 'cbrt', 'abs', 'exp', 'arcsin', 'arccos', 'arctan', 'arctg', 'arccot', 'arcctg',
  'asin', 'acos', 'atan', 'acot', 'sin', 'cos', 'tan', 'tg', 'cot', 'ctg', 'ln', 'lg', 'log'];
const SUPERSCRIPT = { '⁰': '0', '¹': '1', '²': '2', '³': '3', '⁴': '4', '⁵': '5', '⁶': '6', '⁷': '7', '⁸': '8', '⁹': '9', '⁻': '-' };
function plainToLatex(text) {
  const s = text.trim().replace(/^\$+|\$+$/g, '').trim();
  if (/\\[a-zA-Z]/.test(s)) return s;   // уже LaTeX — скопійовано з цієї ж програми
  return convertPlain(s
    .replace(/[⁰¹²³⁴⁵⁶⁷⁸⁹⁻]+/g, m => `^(${[...m].map(c => SUPERSCRIPT[c]).join('')})`)
    .replace(/\*\*/g, '^').replace(/[×·∙*]/g, '·').replace(/÷/g, '/').replace(/[−–]/g, '-')
    .replace(/√/g, 'sqrt').replace(/∛/g, 'cbrt').replace(/π/g, 'pi').replace(/\[/g, '(').replace(/]/g, ')'));
}
function convertPlain(s) {
  let out = '', i = 0, bar = false;
  const spaces = () => { while (s[i] === ' ') i++; };
  const inside = () => {   // i стоїть на «(»: вміст дужок, i — після «)»
    const start = i + 1;
    let depth = 0;
    do { if (s[i] === '(') depth++; else if (s[i] === ')') depth--; i++; } while (i < s.length && depth > 0);
    return convertPlain(s.slice(start, depth > 0 ? i : i - 1));
  };
  const next = pattern => { const m = pattern.exec(s.slice(i)); if (m) i += m[0].length; return m?.[0]; };
  const argument = () => {   // sin x, sqrt(x+1)
    spaces();
    if (s[i] === '(') return inside();
    const m = next(/^(\d+([.,]\d+)?|pi|[a-zA-Z])/);
    return m ? convertPlain(m) : '#0';
  };
  const power = () => {   // після ^
    spaces();
    if (s[i] === '(') return `^{${inside()}}`;
    const m = next(/^-?(\d+([.,]\d+)?|[a-zA-Z])/);
    return m ? `^{${convertPlain(m)}}` : '^{#?}';
  };
  const tan = english() ? '\\tan' : '\\tg', cot = english() ? '\\cot' : '\\ctg';
  const arctan = english() ? '\\arctan' : '\\arctg', arccot = english() ? ARCCOT : '\\arcctg';
  const named = { tan, tg: tan, cot, ctg: cot, asin: '\\arcsin', acos: '\\arccos',
    arctan, arctg: arctan, atan: arctan, arccot, arcctg: arccot, acot: arccot };
  while (i < s.length) {
    const c = s[i];
    if (/[a-zA-Z]/.test(c)) {
      if (s.startsWith('pi', i)) { out += '\\pi '; i += 2; continue; }
      const name = PLAIN_FUNCTIONS.find(n => s.startsWith(n, i));
      if (!name) { out += c; i++; continue; }   // окремі букви — змінні й сталі
      i += name.length;
      const degree = s[i] === '^' ? (i++, power()) : '';   // sin^2(x)
      const base = name === 'log' ? (s[i] === '_' ? (i++, argument()) : next(/^\d+/) || '') : '';
      const arg = argument();
      out += {
        sqrt: `\\sqrt{${arg}}`, cbrt: `\\sqrt[3]{${arg}}`, abs: `\\left|${arg}\\right|`, exp: `e^{${arg}}`,
        log: base ? `\\log_{${base}}\\left(${arg}\\right)` : `\\lg\\left(${arg}\\right)`,
      }[name] ?? `${named[name] || '\\' + name}${degree}\\left(${arg}\\right)`;
      continue;
    }
    i++;
    if (c === '(') { i--; out += `\\left(${inside()}\\right)`; }
    else if (c === '^') out += power();
    else if (c === '|') { out += bar ? '\\right|' : '\\left|'; bar = !bar; }
    else if (c === '·') out += '\\cdot ';
    else out += c;
  }
  return out;
}

$('keysToggle').onclick = () => {
  const shown = $('panel').dataset.keys === 'shown' && $('panel').dataset.tab === 'formulas';
  showTab('formulas');
  showKeys(!shown);
};
$('tabFormulas').onclick = () => showTab('formulas');
$('tabSliders').onclick = () => showTab('sliders');

// ---------- бігунки ----------
const formatValue = v => formatNumber(v, { maximumSignificantDigits: 15 });
function parseValue(text) {
  const raw = text.replace(/\s/g, '').replace(/[−–]/g, '-');
  // кома — десяткова, як і у формулах; лише англійське 1,234.5 — це тисячі
  const clean = english() && /^-?\d{1,3}(,\d{3})+(\.\d*)?$/.test(raw) ? raw.replace(/,/g, '') : raw.replace(',', '.');
  return clean === '' ? NaN : Number(clean);
}

function makeSlider(name) {
  const box = el('div', 'slider');
  const range = el('input');
  Object.assign(range, { type: 'range', min: -10, max: 10, step: 0.1 });
  const input = el('input', 'value');
  input.type = 'text';
  const zero = el('button', 'zero', '0');
  // поза межами −10…10 повзунок стоїть скраю, а рахуємо зі справжнім числом
  const set = v => { values[name] = v; range.value = v; input.value = formatValue(v); redraw(); };
  range.oninput = () => set(Number(range.value));
  range.addEventListener('pointerdown', () => { plot.held = true; });
  for (const type of ['pointerup', 'pointercancel', 'change']) range.addEventListener(type, () => { plot.held = false; plot.draw(); });
  const commit = () => {
    const v = parseValue(input.value);
    if (Number.isFinite(v)) set(v); else { flash(t('notNumber')); set(values[name]); }
  };
  input.onchange = commit;
  input.onkeydown = e => { if (e.key === 'Enter') { commit(); input.select(); } };
  input.onfocus = () => input.select();
  // колесо мишки над бігунком або числом: одна клацанка — крок 0,1 (тачпад шле дрібні кроки, тому їх складаємо)
  let wheel = 0;
  const turn = e => {
    e.preventDefault();
    wheel -= e.deltaY * (e.deltaMode === 1 ? 33 : e.deltaMode === 2 ? 300 : 1);
    const steps = Math.trunc(wheel / 100);
    if (!steps) return;
    wheel -= steps * 100;
    // з 1,37 угору — до 1,4, а не одразу до 1,5
    const tenths = values[name] * 10, start = steps > 0 ? Math.floor(tenths + 1e-9) : Math.ceil(tenths - 1e-9);
    set((start + steps) / 10);
  };
  for (const target of [range, input]) target.addEventListener('wheel', turn, { passive: false });
  zero.onclick = () => set(0);
  const head = el('div', 'head');
  head.append(el('em', '', name), el('span', '', '='), input, zero);
  const scale = el('div', 'scale');
  scale.append(el('span', '', '−10'), el('span', '', '0'), el('span', '', '10'));
  box.append(head, range, scale);
  box.relabel = () => {
    range.setAttribute('aria-label', t('slider', name));
    input.setAttribute('aria-label', t('value', name));
    input.title = t('valueTitle');
    zero.title = t('zero', name);
    input.value = formatValue(values[name]);
  };
  set(1);
  box.relabel();
  box.set = set;
  return box;
}

// ---------- оновлення ----------
function update() {
  const used = new Set(), bases = new Set();
  for (const row of rows) {
    const latex = row.field.getValue('latex');
    row.empty = isBlank(latex);
    row.compiled = null;
    row.hint.textContent = '';
    if (row.empty) continue;
    try {
      row.compiled = compileEquation(latex);
      row.compiled.constants.forEach(c => used.add(c));
      row.compiled.bases.forEach(c => bases.add(c));
    } catch (e) {
      if (!(e instanceof FormulaError || e instanceof RangeError)) throw e;   // RangeError — тисячі вкладених дужок
      row.hint.textContent = e instanceof RangeError ? t('tooDeep') : t(e.message);
      // бігунки не зникають, поки формулу дописують
      for (const c of latex.replace(/\\operatorname\{[^}]*\}|\\[a-zA-Z]+/g, '')) if (isConstant(c)) used.add(c);
      for (const [, c] of latex.matchAll(/\\log_\{?([a-z])/g)) bases.add(c);
    }
  }
  if (!rows.length || !rows[rows.length - 1].empty) {
    const row = addRow();
    row.empty = true;
    placeRows();
    row.box.scrollIntoView({ block: 'nearest' });
  }
  if (!rows.some(r => r.field === active)) activate(rows[0].field);
  placeRows();

  usedConstants = used;
  document.querySelector('.key.new .short').textContent = (NEXT_CONSTANTS.find(c => !used.has(c)) || '');
  for (const name of 'abcdefghijklmnopqrstuvwz') {
    if (used.has(name)) {
      if (!sliders[name]) sliders[name] = makeSlider(name);
      // log з основою 1 не існує, тому основа з'являється зі значенням 2
      if (bases.has(name) && !sliders[name].isConnected && !validBase(values[name])) sliders[name].set(2);
      $('sliders').append(sliders[name]);
    } else if (sliders[name]) sliders[name].remove();
  }
  $('noSliders').hidden = used.size > 0;
  const slidersLabel = used.size ? t('tabSlidersCount', used.size) : t('tabSliders');
  $('tabSliders').querySelector('.long').textContent = $('tabSliders').title = slidersLabel;
  $('tabSliders').setAttribute('aria-label', slidersLabel);
  redraw();
}

function redraw() {
  for (const { compiled, hint } of rows) {
    if (!compiled) continue;
    const bad = compiled.bases.find(c => !validBase(values[c]));
    hint.textContent = bad ? t('base', bad) : '';
  }
  // формула з помилкою — червона; на телефоні напис сховано (він закривав формулу), лишається підказкою
  for (const row of rows) {
    row.box.classList.toggle('bad', !!row.hint.textContent);
    row.box.title = row.hint.textContent;
  }
  // y^2 = x — це дві криві одного кольору: по одній на кожен розв'язок
  plot.curves = rows.filter(r => r.visible && r.compiled).flatMap(({ color, compiled }, row) =>
    curvesOf(compiled, values).map(curve => ({ ...curve, color, row })))
    .reverse();   // хто вище у списку, той малюється останнім, тобто поверх
  plot.draw();
}

// ---------- налаштування ----------
for (const gear of document.querySelectorAll('.gear')) gear.onclick = () => {
  for (const input of $('settings').querySelectorAll('input')) {
    // перемикач увімкнено — це перший варіант у CHOICES
    input.checked = settings[input.name] === (input.type === 'checkbox' ? CHOICES[input.name][0] : input.value);
  }
  $('settings').showModal();
};
// на комп'ютері назва програми вгорі відкриває те саме вікно: там внизу — автор і ліцензія
$('brandName').onclick = () => document.querySelector('#brand .gear').click();
$('settings').addEventListener('change', ({ target: { type, name, value, checked } }) =>
  changeSetting(name, type === 'checkbox' ? CHOICES[name][checked ? 0 : 1] : value));
for (const dialog of document.querySelectorAll('dialog')) {
  dialog.addEventListener('click', e => { if (e.target === dialog) dialog.close(); });   // клік повз вікно
}

$('home').onclick = () => plot.reset();
// кнопки «Точки» та «Осі» на графіку і ті самі пункти в налаштуваннях — одне й те саме
const showSwitches = () => {
  for (const name of ['points', 'axes']) $(name).setAttribute('aria-pressed', settings[name] === CHOICES[name][0]);
};
for (const name of ['points', 'axes']) {
  $(name).onclick = () => changeSetting(name, CHOICES[name].find(choice => choice !== settings[name]));
}
window.addEventListener('settings', showSwitches);
showSwitches();
$('zoomIn').onclick = () => plot.zoom(1 / 1.4);
$('zoomOut').onclick = () => plot.zoom(1.4);
for (const e of document.querySelectorAll('.version')) e.textContent = 'v' + APP_VERSION;

// ---------- мова ----------
function translateRow(row) {
  row.eye.title = t('showCurve');
  row.eye.setAttribute('aria-label', row.eye.title);
  row.field.setAttribute('aria-label', t('formula'));
  row.remove.title = t('removeRow');
  row.remove.setAttribute('aria-label', row.remove.title);
  row.grip.title = t('gripTitle');
  row.grip.setAttribute('aria-label', t('grip'));
}
let shownLanguage = null;
function translate() {
  if (settings.lang === shownLanguage) return;
  const before = shownLanguage && TEXTS[shownLanguage].defaultName;
  shownLanguage = settings.lang;
  MathfieldElement.decimalSeparator = english() ? '.' : ',';
  translatePage();
  if (!$('fileName').value || $('fileName').value === before) $('fileName').value = t('defaultName');
  makeKeys();
  for (const row of rows) translateRow(row);
  for (const slider of Object.values(sliders)) slider.relabel();
  if (rows.length) update();
}
translate();
window.addEventListener('settings', translate);
// шрифти вантажимо одразу: інакше перший корінь вимірюється ще без них і виділення з'їжджає
const fontsReady = Promise.allSettled([...document.fonts].map(f => f.load()));
Promise.all([customElements.whenDefined('math-field'), fontsReady]).then(() => {
  update();
  if ($('lesson').textContent.trim()) showLesson(readLesson($('lesson').textContent));   // сторінку збережено разом з уроком
  rows[0].field.focus();
  if (ANDROID) startAndroid(); else startAutosave();
});
