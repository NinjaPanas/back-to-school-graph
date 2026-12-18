const ARCCOT = '\\operatorname{arccot}';   // arccot in English: MathLive has no command of its own for it
// The screen: the «y =» rows, the formula buttons, the sliders.
const COLORS = Array.from({ length: 10 }, (_, i) => `--curve-${i}`);   // the colours themselves are in style.css
const $ = id => document.getElementById(id);
const el = (tag, cls, text) => {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text !== undefined) e.textContent = text;
  return e;
};

MathfieldElement.fontsDirectory = null;   // the fonts are already inside the page
MathfieldElement.soundsDirectory = null;

const plot = new Plot($('plot'));
const values = {};       // constants: one letter — one value for all the rows
const sliders = {};
const rows = [];
let active = null;       // the field the buttons type into

// The root, brackets, fraction and power that hold the cursor are bold and blue.
// Boldness is drawn as an outline: the glyph width stays the same and the formula does not jump.
let caretStyle = null, caretCss = '';
{
  // the cursor or a selected empty box is inside, but the item itself is not selected as a whole
  const inside = ':has(.ML__caret, .ML__selected):not(.ML__selected, .ML__selected *)';
  const line = '> .ML__vlist-t > .ML__vlist-r > .ML__vlist > span >';
  // .ML__focused — the field has focus; .typing — focus is in the hidden field for the phone keyboard,
  // but the cursor and the highlight are still shown as if focused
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
  // first rule: the selection and the boxes follow our theme, not just the system one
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
try { caretStyle = new CSSStyleSheet(); caretStyle.replaceSync(caretCss); } catch { caretStyle = null; }   // Safari before 16.4 — see setUp

// ---------- rows ----------
function paintRow(row, color) {
  row.color = color;
  row.box.style.setProperty('--c', `var(${color})`);
}
// colour palette next to a row's dot
function showPalette(row) {
  let box = $('palette');
  if (!box) {
    box = el('div');
    box.id = 'palette';
    box.setAttribute('role', 'dialog');
    document.body.append(box);
    // a touch anywhere else closes the palette
    document.addEventListener('pointerdown', e => { if (!box.hidden && !box.contains(e.target)) box.hidden = true; }, true);
    document.addEventListener('keydown', e => { if (e.key === 'Escape') box.hidden = true; });
  }
  box.setAttribute('aria-label', t('curveColor'));
  box.replaceChildren(...COLORS.map((color, i) => {
    const b = el('button');
    b.style.setProperty('--c', `var(${color})`);
    b.setAttribute('aria-label', `${t('curveColor')} ${i + 1}`);
    b.setAttribute('aria-pressed', color === row.color);
    b.onpointerdown = b.onmousedown = e => e.preventDefault();   // the cursor stays in the formula
    b.onclick = () => { paintRow(row, color); box.hidden = true; redraw(); };
    return b;
  }));
  box.hidden = false;
  // below the dot, or above it if there is no room below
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
  // short tap — hide/show the curve; long tap or right click — choose a colour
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
  row.hint.onclick = () => flash(row.hint.textContent);   // on a phone the text is hidden, only the «!» is shown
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

// The grip: drag a row up or down. The top row is the top curve on the graph.
// The elements themselves are not moved (the formula field would lose its cursor), only their order changes.
function makeGrip(row) {
  const grip = el('button', 'grip');
  const swap = step => {
    const from = rows.indexOf(row), to = from + step;
    if (from < 0 || to < 0 || to >= rows.length - 1) return false;   // the last, empty row stays at the bottom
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
    e.preventDefault();   // the cursor stays in the formula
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
    if (phoneKeyboard()) setTimeout(toPhoneInput);   // the phone keyboard stays open
  });
  field.addEventListener('pointerdown', () => { typed = []; });
  field.addEventListener('input', update);
  field.addEventListener('selection-change', () => keepCaretVisible(field));
  touchField(field);
  field.addEventListener('keydown', e => onKey(e, field), { capture: true });
  return field;
}
// Every row starts with «y =», but it is an ordinary part of the formula: it can be selected, copied, changed
function startWithY(field) {
  const text = () => field.getValue('latex');
  const toEnd = () => { field.position = field.lastOffset; };
  const reset = () => { field.setValue('y=', { silenceNotifications: true }); toEnd(); };
  const ySelected = () => { const [[a, b]] = field.selection.ranges; return Math.min(a, b) === 0 && Math.max(a, b) === 1; };
  reset();
  // the first touch on y selects it, so a button (square, root…) applies to it; the second one places the cursor
  let second = false, caret = null;
  field.addEventListener('pointerdown', e => {
    second = field.hasFocus() && ySelected();
    // phone: where the cursor was before the touch (null — it was not here or the buttons are hidden)
    const ready = e.pointerType === 'touch' && $('keysToggle').offsetWidth && $('panel').dataset.keys === 'shown';
    caret = ready && active === field && field.selectionIsCollapsed ? field.position : null;
  }, { capture: true });
  field.addEventListener('click', e => {
    if (!e.isTrusted) return;   // on a touch the editor adds a click of its own
    if (justGestured()) return;   // this was not a tap but a finger scroll or a selection
    if ($('panel').dataset.keys === 'hidden') showKeys(true);
    if (phoneKeyboard()) setTimeout(toPhoneInput);
    if (!field.selectionIsCollapsed) return;
    const atCaret = () => { if (field.selectionIsCollapsed && field.position === caret) setPhoneKeyboard(true); };
    const y = /^y\s*=/.test(text()) && field.getElementInfo(1)?.bounds;
    if (y && e.clientX >= y.left - 4 && e.clientX <= y.right + 2) { if (!second) field.selection = { ranges: [[0, 1]] }; }
    else { if (isBlank(text())) toEnd(); atCaret(); }   // a tap on the cursor itself brings up the phone keyboard
  }, { capture: true });   // the editor does not pass the real click on
  field.addEventListener('focusout', () => { if (!text().trim()) { reset(); update(); } });
  // we paste ourselves: plain text (sin(x), sqrt(x), |x|, x²) is turned into a formula; a whole equation replaces «y =»
  field.addEventListener('paste', e => {
    const pasted = e.clipboardData?.getData('text/plain');
    if (!pasted) return;
    e.preventDefault();
    e.stopImmediatePropagation();
    pasteFormula(pasted, field);
  }, { capture: true });
}

// what can be set up only once the field is on the page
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
  field.onExport = (_, latex) => latex;   // copy the formula itself, without $$ around it
  field.smartSuperscript = false;   // otherwise the cursor jumps out of the exponent after the first digit and x^10 cannot be typed
}

function activate(field) {
  active = field;
  for (const r of rows) r.box.classList.toggle('active', r.field === field);
}

// We type letters ourselves: the Ukrainian layout works too (х, а, с, к… and the X key = «ч»)
const MODULUS = '\\left|#0\\right|';
const LOOKALIKE = { х: 'x', у: 'y', а: 'a', с: 'c', е: 'e', і: 'i', к: 'k', м: 'm', о: 'o', р: 'p', т: 't' };
const SIGNS = { '*': '\\cdot ', '|': MODULUS };   // in an exercise book multiplication is a dot, not an asterisk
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

// sin, cos, ln… can be typed with letters. Until the name is complete, the letters stand in the formula
// as constants; as soon as it is complete, they are replaced by the function. typed — letters typed in a row:
// letter — what was inserted, place — the Latin letter on the same key (for the Ukrainian layout).
// arc… come first: arcsin ends in sin, arctg in ctg and tg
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
  const name = Object.keys(NAMES).find(n => words.some(w => w.endsWith(n)));   // ctg comes before tg
  if (!name) return false;
  for (let n = 1; n < name.length; n++) field.executeCommand('deleteBackward');
  typed = [];
  insert(call((english() ? ENGLISH_NAMES : NAMES)[name]), field);
  return true;
}
// The arc button: press it, and the next of sin, cos, tg, ctg inserts the inverse function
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
// A power applies to what is before the cursor. Right after a function name — to the name itself: sin²(x), sin⁻¹(x)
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

// ---------- formula buttons ----------
function insert(latex, field = active) {
  field.insert(latex, { insertionMode: 'replaceSelection', selectionMode: 'placeholder', focus: !phoneKeyboard() });
  update();
  keepCaretVisible(field);
}
// The base was erased but the power is left first in the row: Backspace no longer reaches it, so we remove it ourselves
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
// Buttons: [look, what to insert or do, label key (i18n.js), class]. A key with a letter — ['variable', 'x'].
// In English — tan and cot instead of tg and ctg, a point instead of a comma.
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
  'break',   // functions start a new row, together with the logarithms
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
// On a phone the buttons stand in a grid: these are always in place, the rest are on the pages 123 / abc / sin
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
      b.onpointerdown = b.onmousedown = e => e.preventDefault();   // the cursor stays in the formula
      b.onclick = () => {
        typed = [];
        if (!/\b(arc|trig)\b/.test(cls)) setArc(false);   // arc, then another button — changed one's mind
        return typeof action === 'string' ? insert(action) : action();
      };
      box.append(b);
    }
    $('keys').append(box);
  }
  // page switches — visible only on a phone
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
  arcMode = false;   // new buttons — arc mode is reset
}

function showTab(tab) {
  $('panel').dataset.tab = tab;
  $('tabFormulas').setAttribute('aria-pressed', tab === 'formulas');
  $('tabSliders').setAttribute('aria-pressed', tab === 'sliders');
}
// Phone: the buttons can be hidden, and the graph gets bigger. Touching a formula brings them back
function showKeys(shown) {
  if (phoneKeyboard()) setPhoneKeyboard(false);
  $('panel').dataset.keys = shown ? 'shown' : 'hidden';
  $('keysToggle').setAttribute('aria-pressed', shown);
  if (!shown) active?.blur();
  else if (active) requestAnimationFrame(() => active.closest('.row').scrollIntoView({ block: 'nearest' }));
}
// ---------- the phone's own keyboard ----------
// It types into the hidden field phoneInput, and we move the letters into the formula. The formula field
// meanwhile «thinks» the cursor is still in it (we do not let the blur event reach it), so the cursor is visible.
const phoneKeyboard = () => $('panel').dataset.keys === 'phone';
const sinkOf = field => field.shadowRoot.querySelector('[part=keyboard-sink]');
let lowest = 0;
function setPhoneKeyboard(on) {
  // formula fields normally ask for no keyboard; url — a keyboard without word suggestions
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
// The phone does not say which key was pressed, it just changes the text. So we compare it before and after.
// SPARE — a reserve, so that there is something to erase.
const SPARE = '    ';
let phoneText = SPARE;
function resetPhoneInput() {
  $('phoneInput').value = phoneText = SPARE;
  $('phoneInput').setSelectionRange(SPARE.length, SPARE.length);
}
function toPhoneInput() { typed = []; resetPhoneInput(); $('phoneInput').focus({ preventScroll: true }); showTyping(); }
// the cursor in the formula is visible also while typing with the phone keyboard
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
  // a paste from the phone keyboard's clipboard arrives as one piece: we paste the formula whole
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
// Hidden with the «back» button — the page is tall again: bring our buttons back
let lastWidth = innerWidth;
window.addEventListener('resize', () => {
  if (innerWidth !== lastWidth) { lastWidth = innerWidth; lowest = innerHeight; return; }   // the phone was turned — this is not the keyboard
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

// ---------- touches on a formula ----------
// As in ordinary phone fields: swipe — the formula moves sideways; hold — selection
// (keep holding and drag — the selection grows), and then the menu «Cut / Copy / Paste / Select all».
const contentOf = field => field.shadowRoot.querySelector('[part=content]');
// keep the cursor away from the edges so it does not hide under the cross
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
  field.addEventListener('contextmenu', e => e.preventDefault());   // our own menu instead of the browser's
}
// finger movement is caught before the editor: on a touch it would select by itself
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
  if (g.mode === 'wait') { gesture = null; return; }   // an ordinary tap — the editor handles it
  gestureEnd = performance.now();
  setTimeout(() => {
    if (g.mode === 'pan') {
      // the editor moved the cursor under the finger — put it back, and leave the formula where it was scrolled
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
  // holding selects the character under the finger (in text it would be a word)
  g.anchor = at > 0 ? [at - 1, at] : [0, Math.min(1, g.field.lastOffset)];
  g.field.selection = { ranges: [g.anchor] };
}
function selectTo(g, x, y) {
  if (!g.anchor) return;
  const box = contentOf(g.field), r = box.getBoundingClientRect();
  if (x > r.right - 24) box.scrollLeft += 8; else if (x < r.left + 24) box.scrollLeft -= 8;   // near the edge the formula scrolls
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
    b.onpointerdown = b.onmousedown = e => e.preventDefault();   // focus stays where it was
    b.onclick = () => { hideEditMenu(); action(); };
    return b;
  }));
  menu.hidden = false;
  // above the row, or below it if there is no room
  const r = field.getBoundingClientRect(), w = menu.offsetWidth, h = menu.offsetHeight;
  menu.style.left = Math.max(4, Math.min(x - w / 2, innerWidth - w - 4)) + 'px';
  menu.style.top = (r.top - h - 8 > 4 ? r.top - h - 8 : r.bottom + 8) + 'px';
}
async function copySelection(field) {
  const [[a, b]] = field.selection.ranges;
  const text = field.getValue(Math.min(a, b), Math.max(a, b), 'latex');
  try { await navigator.clipboard.writeText(text); return true; } catch { /* below — the old way */ }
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
  if (isBlank(field.getValue('latex')) && latex.includes('=')) field.executeCommand('selectAll');   // a whole equation replaces «y =»
  insert(latex, field);
}
// A formula copied from a chat, a website or Word: sin(x), sqrt(x+1), |x|, x², x^-2, 2*x, log2(x) → LaTeX
const PLAIN_FUNCTIONS = ['sqrt', 'cbrt', 'abs', 'exp', 'arcsin', 'arccos', 'arctan', 'arctg', 'arccot', 'arcctg',
  'asin', 'acos', 'atan', 'acot', 'sin', 'cos', 'tan', 'tg', 'cot', 'ctg', 'ln', 'lg', 'log'];
const SUPERSCRIPT = { '⁰': '0', '¹': '1', '²': '2', '³': '3', '⁴': '4', '⁵': '5', '⁶': '6', '⁷': '7', '⁸': '8', '⁹': '9', '⁻': '-' };
function plainToLatex(text) {
  const s = text.trim().replace(/^\$+|\$+$/g, '').trim();
  if (/\\[a-zA-Z]/.test(s)) return s;   // already LaTeX — copied from this same program
  return convertPlain(s
    .replace(/[⁰¹²³⁴⁵⁶⁷⁸⁹⁻]+/g, m => `^(${[...m].map(c => SUPERSCRIPT[c]).join('')})`)
    .replace(/\*\*/g, '^').replace(/[×·∙*]/g, '·').replace(/÷/g, '/').replace(/[−–]/g, '-')
    .replace(/√/g, 'sqrt').replace(/∛/g, 'cbrt').replace(/π/g, 'pi').replace(/\[/g, '(').replace(/]/g, ')'));
}
function convertPlain(s) {
  let out = '', i = 0, bar = false;
  const spaces = () => { while (s[i] === ' ') i++; };
  const inside = () => {   // i stands on «(»: the contents of the brackets, i — after «)»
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
  const power = () => {   // after ^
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
      if (!name) { out += c; i++; continue; }   // single letters — variables and constants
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

// ---------- sliders ----------
const formatValue = v => formatNumber(v, { maximumSignificantDigits: 15 });
function parseValue(text) {
  const raw = text.replace(/\s/g, '').replace(/[−–]/g, '-');
  // a comma is the decimal sign, as in formulas; only English 1,234.5 means thousands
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
  // outside −10…10 the slider stands at the edge, but the real number is used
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
  // mouse wheel over a slider or a number: one click — a step of 0.1, beyond 10 a step of 1
  // (a touchpad sends small steps, so they are added up)
  let wheel = 0;
  const turn = e => {
    e.preventDefault();
    wheel -= e.deltaY * (e.deltaMode === 1 ? 33 : e.deltaMode === 2 ? 300 : 1);
    const steps = Math.trunc(wheel / 100);
    if (!steps) return;
    wheel -= steps * 100;
    let v = values[name];
    for (let n = 0; n < Math.abs(steps); n++) {
      const up = steps > 0, away = up ? v >= 0 : v <= 0;
      // from 100 down to 10 by whole numbers, then by tenths; from 9.9 up to 10, then 11, 12…
      const unit = Math.abs(v) > 10 + 1e-9 || (Math.abs(v) >= 10 - 1e-9 && away) ? 1 : 0.1;
      // from 1.37 upwards — to 1.4, not straight to 1.5
      const k = v / unit, start = up ? Math.floor(k + 1e-9) : Math.ceil(k - 1e-9);
      v = Math.round((start + (up ? 1 : -1)) * unit * 10) / 10;
    }
    set(v);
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

// ---------- updating ----------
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
      if (!(e instanceof FormulaError || e instanceof RangeError)) throw e;   // RangeError — thousands of nested brackets
      row.hint.textContent = e instanceof RangeError ? t('tooDeep') : t(e.message);
      // sliders do not disappear while a formula is being finished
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
      // log to base 1 does not exist, so the base appears with the value 2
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
  // a formula with an error is red; on a phone the text is hidden (it covered the formula), it stays as a tooltip
  for (const row of rows) {
    row.box.classList.toggle('bad', !!row.hint.textContent);
    row.box.title = row.hint.textContent;
  }
  // y^2 = x is two curves of one colour: one for each solution
  plot.curves = rows.filter(r => r.visible && r.compiled).flatMap(({ color, compiled }, row) =>
    curvesOf(compiled, values).map(curve => ({ ...curve, color, row })))
    .reverse();   // the higher in the list, the later it is drawn, that is, on top
  plot.draw();
}

// ---------- settings ----------
for (const gear of document.querySelectorAll('.gear')) gear.onclick = () => {
  for (const input of $('settings').querySelectorAll('input')) {
    // a switch that is on — the first option in CHOICES
    input.checked = settings[input.name] === (input.type === 'checkbox' ? CHOICES[input.name][0] : input.value);
  }
  $('settings').showModal();
};
// on a computer the program name at the top opens the same window: the author and licence are at its bottom
$('brandName').onclick = () => document.querySelector('#brand .gear').click();
$('settings').addEventListener('change', ({ target: { type, name, value, checked } }) =>
  changeSetting(name, type === 'checkbox' ? CHOICES[name][checked ? 0 : 1] : value));
for (const dialog of document.querySelectorAll('dialog')) {
  dialog.addEventListener('click', e => { if (e.target === dialog) dialog.close(); });   // a click outside the window
}

// ---------- the guide, inside the program: works without internet ----------
// It opens over the program, the formulas stay as they were. Back: the button, Esc, or Android's Back (androidBack).
// Closed and opened again, it is where it was left.
$('guideLink').onclick = e => {
  e.preventDefault();
  $('settings').close();
  $('guide').showModal();
  $('guideBack').focus({ preventScroll: true });
};
$('guideBack').onclick = () => $('guide').close();
// «see section 3»: within the guide, without touching the page's address
$('guideText').addEventListener('click', e => {
  const link = e.target.closest('a[href^="#"]');
  if (!link) return;
  e.preventDefault();
  const article = $('guideText').querySelector(`article[lang="${settings.lang}"]`);
  article.querySelector(`[id="${CSS.escape(decodeURIComponent(link.hash.slice(1)))}"]`)?.scrollIntoView();
});

$('home').onclick = () => plot.reset();
// the «Points» and «Axes» buttons on the graph and the same items in the settings are one and the same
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

// ---------- language ----------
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
// load the fonts at once: otherwise the first root is measured without them and the selection shifts
const fontsReady = Promise.allSettled([...document.fonts].map(f => f.load()));
Promise.all([customElements.whenDefined('math-field'), fontsReady]).then(() => {
  update();
  if ($('lesson').textContent.trim()) showLesson(readLesson($('lesson').textContent));   // the page was saved together with a lesson
  rows[0].field.focus();
  if (ANDROID) startAndroid(); else startAutosave();
});
