// Saving: a lesson (.b2s or a ready HTML page) and a picture of the graph (PNG, SVG).
// A .b2s file is JSON text: formulas, constants, scale.
const LESSON_FORMAT = 1;
const LESSON_TAG = ['<script type="application/json" id="lesson">', '</' + 'script>'];   // see index.html

function currentLesson() {
  return {
    format: 'b2s', version: LESSON_FORMAT, program: APP_VERSION,
    rows: rows.filter(r => !r.empty).map(r => ({
      formula: r.field.getValue('latex'), color: COLORS.indexOf(r.color), visible: r.visible,
    })),
    constants: Object.fromEntries([...usedConstants].sort().map(name => [name, values[name]])),
    view: { x: plot.cx, y: plot.cy, half: plot.half },
  };
}

class LessonError extends Error {}
// The text of a .b2s file or of an HTML page saved by this program (even by an older version)
function readLesson(text) {
  let json = text;
  const start = text.indexOf(LESSON_TAG[0]);
  if (start >= 0) {
    const from = start + LESSON_TAG[0].length;
    json = text.slice(from, text.indexOf(LESSON_TAG[1], from));
    if (!json.trim()) throw new LessonError(t('noLesson'));
  }
  let lesson;
  try { lesson = JSON.parse(json); } catch { throw new LessonError(t('notLesson')); }
  if (lesson?.format !== 'b2s' || !Array.isArray(lesson.rows)) throw new LessonError(t('notLesson'));
  if (lesson.version > LESSON_FORMAT) throw new LessonError(t('newer'));
  // the file may have been damaged or edited by hand: take only what makes sense, and check before erasing anything
  lesson.rows = lesson.rows.filter(r => r && typeof r === 'object' && typeof r.formula === 'string');
  if (!lesson.constants || typeof lesson.constants !== 'object') lesson.constants = {};
  return lesson;
}

function showLesson(lesson) {
  for (const row of rows.splice(0)) row.box.remove();
  for (const { formula, color, visible } of lesson.rows) {
    if (typeof formula !== 'string') continue;
    const row = addRow();
    paintRow(row, COLORS[color] || row.color);
    if (visible === false) toggleRow(row);
    row.field.setValue(formula, { silenceNotifications: true });
  }
  active = null;
  update();
  for (const [name, value] of Object.entries(lesson.constants || {})) {
    if (usedConstants.has(name) && Number.isFinite(value)) sliders[name].set(value);
  }
  const { x, y, half } = lesson.view || {};
  // the same limits as when zooming with the mouse
  const limit = (value, low, high) => Math.min(high, Math.max(low, value));
  if ([x, y, half].every(Number.isFinite) && half > 0) Object.assign(plot, { cx: limit(x, -1e9, 1e9), cy: limit(y, -1e9, 1e9), half: limit(half, 1e-3, 1e9) });
  plot.draw();
  remember();
}

// What is already saved: to warn when opening another file would erase the work. The scale does not count
const work = () => { const { rows, constants } = currentLesson(); return JSON.stringify({ rows, constants }); };
let savedWork = null;
const remember = () => { savedWork = work(); };

async function openFile(file) {
  if (!file) return;
  try {
    const lesson = readLesson(await file.text());
    if (rows.some(r => !r.empty) && work() !== savedWork && !confirm(t('replace'))) return;
    showLesson(lesson);
    $('fileName').value = file.name.replace(/\.[^.]*$/, '');
    $('files').close();
  } catch (e) {
    if (!(e instanceof LessonError)) throw e;
    fileMessage(e.message);
  }
}

// ---------- writing ----------
// ANDROID exists only in the app: there the system writes the file, because there are no downloads as in a browser
const ANDROID = window.AndroidApp;
async function download(content, extension, type) {
  const name = $('fileName').value.trim().replace(/[\\/:*?"<>|]/g, '_') || t('defaultName');
  const blob = content instanceof Blob ? content : new Blob([content], { type });
  if (ANDROID) return saveOnAndroid(name + extension, blob);
  const link = document.createElement('a');
  link.href = URL.createObjectURL(blob);
  link.download = name + extension;
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 60000);
  fileMessage(t('downloaded', link.download));
  return true;
}
let androidSaved;   // the system's answer: true — written
async function saveOnAndroid(name, blob) {
  const base64 = await new Promise(done => {
    const reader = new FileReader();
    reader.onload = () => done(reader.result.split(',')[1]);
    reader.readAsDataURL(blob);
  });
  const saved = await new Promise(done => { androidSaved = done; ANDROID.save(name, blob.type || 'application/octet-stream', base64); });
  fileMessage(t(saved ? 'saved' : 'notSaved'));
  return saved;
}
const lessonText = () => JSON.stringify(currentLesson(), null, 2);

async function saveLesson() {
  if (await download(lessonText() + '\n', '.b2s', 'application/octet-stream')) remember();
}

// A copy of the program itself, with the lesson inside
function lessonPage() {
  const from = PAGE.indexOf(LESSON_TAG[0]) + LESSON_TAG[0].length, to = PAGE.indexOf(LESSON_TAG[1], from);
  return PAGE.slice(0, from) + lessonText().replace(/</g, '\\u003c') + PAGE.slice(to);
}
async function savePage() {
  if (await download(lessonPage(), '.html', 'text/html')) remember();
}

function savePicture(kind) {
  const transparent = $('transparent').checked;
  if (kind === 'svg') download(plot.svg(transparent), '.svg', 'image/svg+xml');
  else plot.png(transparent).then(blob => blob ? download(blob, '.png') : fileMessage(t('notSaved')));   // the picture failed — say so
}

// ---------- examples ----------
// Ready lessons in the «Examples…» list: [constants, [x, y, half] of the view, [formula, colour], …].
// Their names are in i18n.js (ex_ + the key).
// The order: first the plain school graphs, the more curious the lower.
const EXAMPLES = {
  line: [{ k: 0.5, b: 1 }, [0, 0, 6], ['y=kx+b', 0]],
  parabola: [{ a: 1, b: 2, c: -3 }, [0, 0, 6], ['y=a\\left(x-b\\right)^2+c', 0]],
  sine: [{ a: 2, k: 1, b: 0 }, [0, 0, 7], ['y=a\\sin\\left(kx+b\\right)', 0]],
  hyperbola: [{ k: 4 }, [0, 0, 8], ['y=\\frac{k}{x}', 0]],
  circle: [{ a: 1, b: 2, r: 3 }, [0, 0, 7], ['\\left(x-a\\right)^2+\\left(y-b\\right)^2=r^2', 0]],
  ellipse: [{ a: 5, b: 3 }, [0, 0, 6], ['\\frac{x^2}{a^2}+\\frac{y^2}{b^2}=1', 0]],
  diamond: [{ a: 4 }, [0, 0, 6], ['\\left|x\\right|+\\left|y\\right|=a', 0]],
  sinCos: [{}, [0, 0, 8], ['\\sin\\left(x\\right)=\\cos\\left(y\\right)', 0]],
  squares: [{}, [0, 0, 4], ['\\sin\\left(\\pi x\\right)\\sin\\left(\\pi y\\right)=0', 1]],
  rose: [{ a: 3 }, [0, 0, 4], ['\\left(x^2+y^2\\right)^3=4a^2x^2y^2', 1]],
  trifolium: [{ a: 3 }, [-0.5, 0, 3.5], ['\\left(x^2+y^2\\right)\\left(y^2+x\\left(x+a\\right)\\right)=4axy^2', 2]],
  lemniscate: [{ a: 2 }, [0, 0, 4], ['\\left(x^2+y^2\\right)^2=2a^2\\left(x^2-y^2\\right)', 0]],
  cassini: [{ a: 2, c: 2.1 }, [0, 0, 4], ['\\left(x^2+y^2\\right)^2-2a^2\\left(x^2-y^2\\right)=c^4-a^4', 0]],
  folium: [{ a: 1 }, [0, 0, 3], ['x^3+y^3=3axy', 0]],
  limacon: [{ a: 1.5, b: 1.5 }, [2.5, 0, 4.5], ['\\left(x^2+y^2-2ax\\right)^2=b^2\\left(x^2+y^2\\right)', 1]],
  astroid: [{ a: 4 }, [0, 0, 5], ['\\sqrt[3]{x^2}+\\sqrt[3]{y^2}=\\sqrt[3]{a^2}', 0]],
  heart: [{}, [0, 0.1, 1.5], ['\\left(x^2+y^2-1\\right)^3=x^2y^3', 1]],
  smile: [{ a: 1 }, [0, 0, 5],
    ['x^2+y^2=16', 3], ['\\left(x+2\\right)^2+\\left(y-1\\right)^2=\\frac{1}{4}', 0],
    ['\\left(x-2\\right)^2+\\left(y-1\\right)^2=\\frac{1}{4}', 0], ['y=a\\left(\\frac{x^2}{4}-1\\right)-1+0\\cdot\\sqrt{4-x^2}', 1]],
  heartSine: [{ a: 0.6, k: 6 }, [0, 0.1, 1.5],
    ['\\left(x^2+y^2-1\\right)^3=x^2y^3', 1], ['y=a\\sin\\left(kx\\right)+0\\cdot\\sqrt{x^2y^3-\\left(x^2+y^2-1\\right)^3}', 0]],
  heartBeat: [{ k: 30 }, [0, 0.4, 1.4],
    ['y=\\sqrt[3]{x^2}+\\sqrt{1-x^2}', 1], ['y=\\sqrt[3]{x^2}-\\sqrt{1-x^2}', 1],
    ['y=\\sqrt[3]{x^2}+\\sqrt{1-x^2}\\sin\\left(kx\\right)', 0]],
  ball: [{}, [1.3, 0.6, 1.4], ['y=\\frac{\\left|\\sin\\left(x^x\\right)\\right|}{2^{\\frac{x^x-\\frac{\\pi}{2}}{\\pi}}}', 4]],
  sineInSine: [{ a: 2 }, [0, 0, 5], ['y=\\sin\\left(a\\sin\\left(a\\sin\\left(a\\sin\\left(x\\right)\\right)\\right)\\right)', 0]],
};
for (const name in EXAMPLES) {
  const option = document.createElement('option');
  option.value = name;
  option.dataset.t = 'ex_' + name;
  option.textContent = t(option.dataset.t);
  $('examples').append(option);
}
$('examples').onchange = () => {
  const name = $('examples').value;
  $('examples').value = '';
  if (!EXAMPLES[name]) return;
  if (rows.some(r => !r.empty) && work() !== savedWork && !confirm(t('replaceExample'))) return;
  const [constants, [x, y, half], ...list] = EXAMPLES[name];
  showLesson({ rows: list.map(([formula, color]) => ({ formula, color, visible: true })), constants, view: { x, y, half } });
  $('fileName').value = t('ex_' + name);
  $('files').close();
};

// ---------- the «File» window ----------
let fileMessageTimer;
function fileMessage(text) {
  if (!$('files').open) return flash(text);   // a file was dropped onto the page
  $('fileMessage').textContent = text;
  clearTimeout(fileMessageTimer);
  fileMessageTimer = setTimeout(() => { $('fileMessage').textContent = ''; }, 6000);
}
for (const b of document.querySelectorAll('.file')) b.onclick = () => { $('fileMessage').textContent = ''; $('files').showModal(); };
$('open').onclick = () => $('picker').click();
// no filter on a phone: unknown .b2s files could not be chosen there
if (!matchMedia('(pointer: coarse)').matches) $('picker').accept = '.b2s,.html';
$('picker').onchange = () => { openFile($('picker').files[0]); $('picker').value = ''; };
$('saveLesson').onclick = saveLesson;
$('savePage').onclick = savePage;
$('savePng').onclick = () => savePicture('png');
$('saveSvg').onclick = () => savePicture('svg');
$('fileName').onkeydown = e => { if (e.key === 'Enter') e.preventDefault(); };   // otherwise the window closes
// a file can simply be dropped onto the page
window.addEventListener('dragover', e => { if (e.dataTransfer.types.includes('Files')) e.preventDefault(); });
window.addEventListener('drop', e => {
  if (!e.dataTransfer.files.length) return;
  e.preventDefault();
  openFile(e.dataTransfer.files[0]);
});

// ---------- only in the Android app ----------
// The «back» button: closes the window, then hides the buttons; false — the app may exit
function androidBack() {
  const dialog = document.querySelector('dialog[open]');
  if (dialog) { dialog.close(); return true; }
  if ($('keys').offsetHeight && $('keysToggle').offsetWidth) { showKeys(false); return true; }
  return false;
}
// The system may close a minimised app to free memory: we remember the work and bring it back
function startAndroid() {
  const unfinished = localStorage.getItem('b2sg-unfinished');
  const keep = () => localStorage.setItem('b2sg-unfinished', lessonText());
  document.addEventListener('visibilitychange', keep);
  setInterval(keep, 2000);   // when the theme changes, the system restarts the window without warning
  if (ANDROID.restoring() && unfinished) { showLesson(readLesson(unfinished)); savedWork = null; }
  ANDROID.ready();
}

// Autosave in the browser: the tab or browser was closed — next time the formulas come back.
// A page with a saved lesson has its own place, so its edits do not mix with the main program.
function startAutosave() {
  const embedded = $('lesson').textContent.trim();
  const key = 'b2sg-autosave' + (embedded ? '-' + hashText(embedded) : '');
  let stored = null;
  try { stored = JSON.parse(localStorage.getItem(key)); } catch { /* nothing there or damaged */ }
  if (stored?.lesson) {
    try {
      const before = work();
      showLesson(readLesson(stored.lesson));
      if (!stored.saved) savedWork = null;   // opening another file will warn again
      if (work() !== before) flash(t('restored'));
    } catch (e) {
      if (!(e instanceof LessonError)) throw e;
    }
  }
  let last = '';
  const keep = () => {
    const state = JSON.stringify({ lesson: lessonText(), saved: work() === savedWork });
    if (state === last) return;
    last = state;
    try { localStorage.setItem(key, state); } catch { /* storage is full or forbidden — no autosave */ }
  };
  document.addEventListener('visibilitychange', keep);
  window.addEventListener('pagehide', keep);
  setInterval(keep, 2000);
}
function hashText(text) {
  let h = 5381;
  for (let i = 0; i < text.length; i++) h = (h * 33 + text.charCodeAt(i)) | 0;
  return (h >>> 0).toString(36);
}
