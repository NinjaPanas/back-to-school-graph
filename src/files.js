// Збереження: урок (.b2s або готова сторінка HTML) і картинка графіка (PNG, SVG).
// Файл .b2s — це текст JSON: формули, сталі, масштаб.
const LESSON_FORMAT = 1;
const LESSON_TAG = ['<script type="application/json" id="lesson">', '</' + 'script>'];   // див. index.html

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
// Текст файла .b2s або сторінки HTML, збереженої цією програмою (навіть старішою версією)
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
  // файл могли зіпсувати чи виправити руками: беремо лише те, що має сенс, і перевіряємо до того, як щось стерти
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
  // ті самі межі, що й під час масштабування мишкою
  const limit = (value, low, high) => Math.min(high, Math.max(low, value));
  if ([x, y, half].every(Number.isFinite) && half > 0) Object.assign(plot, { cx: limit(x, -1e9, 1e9), cy: limit(y, -1e9, 1e9), half: limit(half, 1e-3, 1e9) });
  plot.draw();
  remember();
}

// Що вже збережено: щоб попередити, коли відкриття іншого файла зітре роботу. Масштаб не рахуємо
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

// ---------- запис ----------
// ANDROID є лише в застосунку: там файл записує сама система, бо завантажень, як у браузері, немає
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
let androidSaved;   // відповідь системи: true — записано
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

// Копія самої програми, у яку вкладено урок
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
  else plot.png(transparent).then(blob => blob ? download(blob, '.png') : fileMessage(t('notSaved')));   // картинка не вийшла — так і кажемо
}

// ---------- вікно «Файл» ----------
let fileMessageTimer;
function fileMessage(text) {
  if (!$('files').open) return flash(text);   // файл перетягнули на сторінку
  $('fileMessage').textContent = text;
  clearTimeout(fileMessageTimer);
  fileMessageTimer = setTimeout(() => { $('fileMessage').textContent = ''; }, 6000);
}
for (const b of document.querySelectorAll('.file')) b.onclick = () => { $('fileMessage').textContent = ''; $('files').showModal(); };
$('open').onclick = () => $('picker').click();
// на телефоні фільтр не ставимо: там незнайомі файли .b2s не можна було б вибрати
if (!matchMedia('(pointer: coarse)').matches) $('picker').accept = '.b2s,.html';
$('picker').onchange = () => { openFile($('picker').files[0]); $('picker').value = ''; };
$('saveLesson').onclick = saveLesson;
$('savePage').onclick = savePage;
$('savePng').onclick = () => savePicture('png');
$('saveSvg').onclick = () => savePicture('svg');
$('fileName').onkeydown = e => { if (e.key === 'Enter') e.preventDefault(); };   // інакше вікно закриється
// файл можна просто перетягнути на сторінку
window.addEventListener('dragover', e => { if (e.dataTransfer.types.includes('Files')) e.preventDefault(); });
window.addEventListener('drop', e => {
  if (!e.dataTransfer.files.length) return;
  e.preventDefault();
  openFile(e.dataTransfer.files[0]);
});

// ---------- лише в застосунку Android ----------
// Кнопка «назад»: закриває вікно, потім ховає кнопки; false — можна виходити
function androidBack() {
  const dialog = document.querySelector('dialog[open]');
  if (dialog) { dialog.close(); return true; }
  if ($('keys').offsetHeight && $('keysToggle').offsetWidth) { showKeys(false); return true; }
  return false;
}
// Система може закрити згорнутий застосунок, щоб звільнити пам'ять: запам'ятовуємо роботу й повертаємо її
function startAndroid() {
  const unfinished = localStorage.getItem('b2sg-unfinished');
  const keep = () => localStorage.setItem('b2sg-unfinished', lessonText());
  document.addEventListener('visibilitychange', keep);
  setInterval(keep, 2000);   // при зміні теми система перезапускає вікно без попередження
  if (ANDROID.restoring() && unfinished) { showLesson(readLesson(unfinished)); savedWork = null; }
  ANDROID.ready();
}

// Автозбереження в браузері: закрили вкладку чи браузер — наступного разу формули повернуться.
// У сторінки зі збереженим уроком — своє місце, щоб її правки не змішувалися з основною програмою.
function startAutosave() {
  const embedded = $('lesson').textContent.trim();
  const key = 'b2sg-autosave' + (embedded ? '-' + hashText(embedded) : '');
  let stored = null;
  try { stored = JSON.parse(localStorage.getItem(key)); } catch { /* нічого немає або зіпсовано */ }
  if (stored?.lesson) {
    try {
      const before = work();
      showLesson(readLesson(stored.lesson));
      if (!stored.saved) savedWork = null;   // відкриття іншого файла знову попередить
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
    try { localStorage.setItem(key, state); } catch { /* сховище повне або заборонене — без автозбереження */ }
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
