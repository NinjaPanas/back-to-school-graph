// Налаштування і тема. Виконується ще до появи сторінки, щоб вона не блимала світлим.
const CHOICES = { axes: ['top', 'bottom'], points: ['show', 'hide'], theme: ['system', 'light', 'dark'], lang: ['uk', 'en'], grid: ['fine', 'coarse'] };   // перше — за замовчуванням
const settings = Object.fromEntries(Object.entries(CHOICES).map(([name, options]) => [name, options[0]]));
// мова: українська, якщо вона (або російська) є серед мов телефону чи комп'ютера, інакше англійська
settings.lang = navigator.languages.some(l => /^(uk|ru|be)\b/i.test(l)) ? 'uk' : 'en';
try {   // браузер може не дозволити зберігати — тоді просто починаємо зі звичайних
  const saved = JSON.parse(localStorage.getItem('b2sg-settings')) || {};
  for (const name in CHOICES) if (CHOICES[name].includes(saved[name])) settings[name] = saved[name];
} catch { /* без збережених налаштувань */ }

const systemDark = matchMedia('(prefers-color-scheme: dark)');
function applySettings() {
  const dark = settings.theme === 'dark' || (settings.theme === 'system' && systemDark.matches);
  document.documentElement.dataset.theme = dark ? 'dark' : 'light';
  document.querySelector('meta[name=theme-color]').content = dark ? '#12161c' : '#f3f5f8';
  window.dispatchEvent(new Event('settings'));
}
function changeSetting(name, value) {
  settings[name] = value;
  try { localStorage.setItem('b2sg-settings', JSON.stringify(settings)); } catch { /* діє до закриття сторінки */ }
  applySettings();
}
systemDark.addEventListener('change', applySettings);
applySettings();
