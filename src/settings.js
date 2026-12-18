// Settings and theme. Runs before the page appears, so that it does not flash light.
const CHOICES = { axes: ['top', 'bottom'], points: ['show', 'hide'], theme: ['system', 'light', 'dark'], lang: ['uk', 'en'], grid: ['fine', 'coarse'] };   // the first one is the default
const settings = Object.fromEntries(Object.entries(CHOICES).map(([name, options]) => [name, options[0]]));
// language: Ukrainian if it (or Russian) is among the phone's or computer's languages, otherwise English
settings.lang = navigator.languages.some(l => /^(uk|ru|be)\b/i.test(l)) ? 'uk' : 'en';
try {   // the browser may forbid saving — then we just start with the defaults
  const saved = JSON.parse(localStorage.getItem('b2sg-settings')) || {};
  for (const name in CHOICES) if (CHOICES[name].includes(saved[name])) settings[name] = saved[name];
} catch { /* without saved settings */ }

const systemDark = matchMedia('(prefers-color-scheme: dark)');
function applySettings() {
  const dark = settings.theme === 'dark' || (settings.theme === 'system' && systemDark.matches);
  document.documentElement.dataset.theme = dark ? 'dark' : 'light';
  document.querySelector('meta[name=theme-color]').content = dark ? '#12161c' : '#f3f5f8';
  window.dispatchEvent(new Event('settings'));
}
function changeSetting(name, value) {
  settings[name] = value;
  try { localStorage.setItem('b2sg-settings', JSON.stringify(settings)); } catch { /* works until the page is closed */ }
  applySettings();
}
systemDark.addEventListener('change', applySettings);
applySettings();
