// All the program's texts in two languages. The language is chosen in the settings (settings.lang).
// t('key', a, b) — the text in the current language; {0}, {1} are replaced with a, b.
const TEXTS = {
  uk: {
    docTitle: '{0} — графіки функцій', subtitle: 'Графіки функцій',
    file: 'Файл', fileTitle: 'Відкрити, зберегти, картинка', settings: 'Налаштування',
    tabFormulas: 'Формули', tabSliders: 'Бігунки', tabSlidersCount: 'Бігунки ({0})',
    keysToggleTitle: 'Сховати або показати кнопки', keysToggle: 'Кнопки для формул', phoneInput: 'Набір формули',
    constants: 'Сталі', noSliders: 'Додай у формулу букву, наприклад a або k, і тут з’явиться її бігунок.',
    plot: 'Графік функцій',
    points: 'Точки', pointsTitle: 'Показати або сховати точки перетину й дотику', pointsLabel: 'Точки перетину й дотику',
    axes: 'Осі', axesTitle: 'Осі та цифри поверх графіків або під ними', axesLabel: 'Осі поверх графіків',
    zoomIn: 'Наблизити', zoomOut: 'Віддалити', home: 'Повернути як було', homeTitle: 'Від −10 до 10',
    axesSetting: 'Осі та цифри поверх графіків', pointsSetting: 'Точки перетину й дотику',
    grid: 'Сітка', gridFine: 'Дрібна', gridCoarse: 'Крупна',
    theme: 'Тема', themeSystem: 'Як у системі', themeLight: 'Світла', themeDark: 'Темна', done: 'Готово',
    open: 'Відкрити…', name: 'Назва', defaultName: 'графік',
    saveLesson: 'Зберегти урок', b2sNote: 'малий файл для програми', htmlNote: 'сторінка, відкриється сама',
    savePicture: 'Зберегти картинку графіка', transparent: 'Прозорий фон',
    pngNote: 'звичайна картинка', svgNote: 'векторна, завжди чітка',

    showCurve: 'Показати або сховати криву. Утримуй — вибрати колір', curveColor: 'Колір кривої', restored: 'Повернуто формули з минулого разу', tooDeep: 'Забагато вкладених дужок', whatsWrong: 'Що не так?', author: 'Автор', guide: 'Інструкція', guideBack: '← До графіка', guideOnline: 'Повна версія на сайті', guideUrl: 'https://ninjapanas.github.io/back-to-school-graph/uk.html', madeWith: 'Написано разом із Claude (Anthropic)', about: 'Про програму', cut: 'Вирізати', copy: 'Копіювати', paste: 'Вставити', selectAll: 'Вибрати все',
    pasteFailed: 'Телефон не дав вставити. Спробуй кнопку буфера на клавіатурі телефону', copyFailed: 'Не вдалося скопіювати', formula: 'Формула', removeRow: 'Видалити рядок',
    gripTitle: 'Перетягни: верхній рядок малюється поверх нижніх', grip: 'Перетягнути рядок',
    latinOnly: 'Тут потрібні латинські літери', noFreeLetters: 'Вільних букв більше немає',
    variable: 'Змінна {0}', constant: 'Стала {0}', phoneKeyboard: 'Клавіатура телефону: будь-яка буква',
    newConstant: 'Нова стала: наступна вільна буква', newConstantShort: '+ стала',
    add: 'Додати', subtract: 'Відняти', multiply: 'Помножити', fraction: 'Дріб (поділити)', brackets: 'Дужки',
    square: 'Квадрат', power: 'Степінь', sqrt: 'Квадратний корінь', cbrt: 'Кубічний корінь', abs: 'Модуль',
    sin: 'Синус', cos: 'Косинус', tan: 'Тангенс', cot: 'Котангенс',
    arc: 'Обернена функція: натисни arc, потім sin, cos, tg чи ctg',
    ln: 'Натуральний логарифм', lg: 'Десятковий логарифм', log: 'Логарифм з будь-якою основою',
    exp: 'Експонента', e: 'Число e = 2,718…', pi: 'Число π = 3,14159…',
    decimal: 'Десяткова кома', equals: 'Знак рівності', left: 'Курсор ліворуч', right: 'Курсор праворуч', erase: 'Стерти',
    pageDigits: 'Цифри', pageLetters: 'Букви сталих', pageFunctions: 'Функції',
    slider: 'Бігунок {0}', value: 'Значення {0}', valueTitle: 'Можна вписати будь-яке число, навіть за межами бігунка',
    zero: 'Зробити {0} = 0', notNumber: 'Це не число',
    base: 'Основа {0} має бути більша за 0 і не дорівнювати 1', touch: 'дотик',

    noLesson: 'У цій сторінці немає збережених формул', notLesson: 'Це не файл Back to School',
    newer: 'Файл збережено новішою версією програми',
    replace: 'Поточні формули не збережено. Відкрити файл замість них?',
    replaceExample: 'Поточні формули не збережено. Відкрити приклад замість них?',
    examples: 'Приклади…', examplesLabel: 'Готові приклади',
    ex_heart: 'Серце (x² + y² − 1)³ = x²y³', ex_ball: 'М’ячик, що стрибає дедалі нижче', ex_sineInSine: 'Синус у синусі (майже прямокутна хвиля)',
    ex_heartSine: 'Серце з синусоїдою всередині', ex_heartBeat: 'Синусоїда, вписана в серце (биття)', ex_smile: 'Усмішка (a < 0 — сумна)',
    ex_line: 'Пряма y = kx + b', ex_parabola: 'Парабола y = a(x − b)² + c', ex_sine: 'Синусоїда y = a sin(kx + b)',
    ex_hyperbola: 'Гіпербола y = k/x', ex_circle: 'Коло (x − a)² + (y − b)² = r²',
    ex_diamond: 'Ромб |x| + |y| = a', ex_sinCos: 'Похилі прямі sin x = cos y', ex_squares: 'Клітинка sin(πx)·sin(πy) = 0',
    ex_ellipse: 'Еліпс x²/a² + y²/b² = 1', ex_trifolium: 'Трилисник', ex_cassini: 'Овали Кассіні (c < a — два овали)',
    ex_limacon: 'Равлик Паскаля (b = 2a — кардіоїда)', ex_astroid: 'Астроїда',
    ex_rose: 'Чотирипелюсткова троянда', ex_lemniscate: 'Лемніската Бернуллі', ex_folium: 'Декартів лист',
    downloaded: 'Файл «{0}» — у завантаженнях', saved: 'Збережено', notSaved: 'Не збережено',
    unreadable: 'Не вдалося прочитати файл',

    incomplete: 'Заповни порожні квадратики', oneEquals: 'Знак = має бути один', addEquals: 'Додай знак =',
    unclosed: 'Не закрита дужка', unknown: 'Не розумію цей запис', unfinished: 'Формула не закінчена',
    minusOne: 'Тут −1 не можна: обернена функція — кнопка arc, а 1/… — дріб',
    inverseLog: 'Обернена до ln x — це eˣ, до lg x — 10ˣ, до logₐ x — aˣ', badNumber: 'Неправильне число',
  },
  en: {
    docTitle: '{0} — function graphs', subtitle: 'Function graphs',
    file: 'File', fileTitle: 'Open, save, picture', settings: 'Settings',
    tabFormulas: 'Formulas', tabSliders: 'Sliders', tabSlidersCount: 'Sliders ({0})',
    keysToggleTitle: 'Hide or show the buttons', keysToggle: 'Formula buttons', phoneInput: 'Formula typing',
    constants: 'Constants', noSliders: 'Add a letter such as a or k to a formula, and its slider will appear here.',
    plot: 'Function graph',
    points: 'Points', pointsTitle: 'Show or hide intersection and tangency points', pointsLabel: 'Intersection and tangency points',
    axes: 'Axes', axesTitle: 'Axes and numbers above or below the graphs', axesLabel: 'Axes above the graphs',
    zoomIn: 'Zoom in', zoomOut: 'Zoom out', home: 'Reset view', homeTitle: 'From −10 to 10',
    axesSetting: 'Axes and numbers above the graphs', pointsSetting: 'Intersection and tangency points',
    grid: 'Grid', gridFine: 'Fine', gridCoarse: 'Coarse',
    theme: 'Theme', themeSystem: 'As in the system', themeLight: 'Light', themeDark: 'Dark', done: 'Done',
    open: 'Open…', name: 'Name', defaultName: 'graph',
    saveLesson: 'Save the lesson', b2sNote: 'small file for this program', htmlNote: 'page that opens by itself',
    savePicture: 'Save a picture of the graph', transparent: 'Transparent background',
    pngNote: 'ordinary picture', svgNote: 'vector, always sharp',

    showCurve: 'Show or hide the curve. Hold to choose a colour', curveColor: 'Curve colour', restored: 'Your formulas from last time are back', tooDeep: 'Too many nested brackets', whatsWrong: 'What is wrong?', author: 'Author', guide: 'Guide', guideBack: '← Back to the graph', guideOnline: 'Full version on the website', guideUrl: 'https://ninjapanas.github.io/back-to-school-graph/', madeWith: 'Written together with Claude (Anthropic)', about: 'About', cut: 'Cut', copy: 'Copy', paste: 'Paste', selectAll: 'Select all',
    pasteFailed: 'The phone did not allow pasting. Try the clipboard button on the phone keyboard', copyFailed: 'Could not copy', formula: 'Formula', removeRow: 'Delete the row',
    gripTitle: 'Drag: the top row is drawn above the lower ones', grip: 'Drag the row',
    latinOnly: 'Latin letters are needed here', noFreeLetters: 'No free letters left',
    variable: 'Variable {0}', constant: 'Constant {0}', phoneKeyboard: 'Phone keyboard: any letter',
    newConstant: 'New constant: the next free letter', newConstantShort: '+ constant',
    add: 'Add', subtract: 'Subtract', multiply: 'Multiply', fraction: 'Fraction (divide)', brackets: 'Brackets',
    square: 'Square', power: 'Power', sqrt: 'Square root', cbrt: 'Cube root', abs: 'Absolute value',
    sin: 'Sine', cos: 'Cosine', tan: 'Tangent', cot: 'Cotangent',
    arc: 'Inverse function: press arc, then sin, cos, tan or cot',
    ln: 'Natural logarithm', lg: 'Common logarithm (base 10)', log: 'Logarithm to any base',
    exp: 'Exponential', e: 'Number e = 2.718…', pi: 'Number π = 3.14159…',
    decimal: 'Decimal point', equals: 'Equals sign', left: 'Cursor left', right: 'Cursor right', erase: 'Delete',
    pageDigits: 'Digits', pageLetters: 'Constant letters', pageFunctions: 'Functions',
    slider: 'Slider {0}', value: 'Value of {0}', valueTitle: 'You can type any number, even beyond the slider',
    zero: 'Set {0} = 0', notNumber: 'This is not a number',
    base: 'Base {0} must be greater than 0 and not equal to 1', touch: 'tangency',

    noLesson: 'This page has no saved formulas', notLesson: 'This is not a Back to School file',
    newer: 'The file was saved by a newer version of the program',
    replace: 'The current formulas are not saved. Open the file instead?',
    replaceExample: 'The current formulas are not saved. Open the example instead?',
    examples: 'Examples…', examplesLabel: 'Ready examples',
    ex_heart: 'Heart (x² + y² − 1)³ = x²y³', ex_ball: 'A ball that bounces lower and lower', ex_sineInSine: 'Sine inside sine (almost a square wave)',
    ex_heartSine: 'A heart with a sine inside', ex_heartBeat: 'A sine fitted into a heart (beats)', ex_smile: 'Smiley (a < 0 — sad)',
    ex_line: 'Line y = kx + b', ex_parabola: 'Parabola y = a(x − b)² + c', ex_sine: 'Sine wave y = a sin(kx + b)',
    ex_hyperbola: 'Hyperbola y = k/x', ex_circle: 'Circle (x − a)² + (y − b)² = r²',
    ex_diamond: 'Diamond |x| + |y| = a', ex_sinCos: 'Slanted lines sin x = cos y', ex_squares: 'Squares sin(πx)·sin(πy) = 0',
    ex_ellipse: 'Ellipse x²/a² + y²/b² = 1', ex_trifolium: 'Trifolium', ex_cassini: 'Cassini ovals (c < a — two ovals)',
    ex_limacon: 'Limaçon of Pascal (b = 2a — cardioid)', ex_astroid: 'Astroid',
    ex_rose: 'Four-petal rose', ex_lemniscate: 'Lemniscate of Bernoulli', ex_folium: 'Folium of Descartes',
    downloaded: 'File “{0}” is in Downloads', saved: 'Saved', notSaved: 'Not saved',
    unreadable: 'Could not read the file',

    incomplete: 'Fill in the empty boxes', oneEquals: 'Only one = sign is allowed', addEquals: 'Add an = sign',
    unclosed: 'A bracket is not closed', unknown: 'I do not understand this', unfinished: 'The formula is not finished',
    minusOne: 'A −1 is not allowed here: for the inverse use the arc key, for 1/… a fraction',
    inverseLog: 'The inverse of ln x is eˣ, of lg x is 10ˣ, of logₐ x is aˣ', badNumber: 'Wrong number',
  },
};
const t = (key, ...args) => (TEXTS[settings.lang][key] ?? TEXTS.uk[key] ?? key).replace(/\{(\d)\}/g, (_, n) => args[n]);
const english = () => settings.lang === 'en';
// numbers: in Ukrainian 2,5 and 1 000; in English 2.5 and 1,000
const formatNumber = (v, options) => v.toLocaleString(english() ? 'en' : 'uk', options).replace('-', '−');

// Texts in index.html: data-t — text, data-t-title — tooltip, data-t-label — name for a screen reader
function translatePage() {
  document.documentElement.lang = settings.lang;
  document.title = t('docTitle', APP_NAME);
  for (const e of document.querySelectorAll('[data-t]')) e.textContent = t(e.dataset.t);
  for (const e of document.querySelectorAll('[data-t-title]')) e.title = t(e.dataset.tTitle);
  for (const e of document.querySelectorAll('[data-t-label]')) e.setAttribute('aria-label', t(e.dataset.tLabel));
  // the guide on the website, in the program's language (the one inside the program opens instead, see app.js)
  for (const id of ['guideLink', 'guideOnline']) document.getElementById(id).href = t('guideUrl');
}
