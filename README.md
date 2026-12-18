<p align="center"><img src="docs/img/logo.svg" width="112" alt="Back to School Graph logo"></p>

# Back to School Graph

**English** · [Українська](#українська)

Function graphs for school: type a formula and see the graph. The program is a single HTML file that works
offline in any browser on a computer or a phone. There is also an Android app.

**▶ [Open the program](https://ninjapanas.github.io/back-to-school-graph/app/)** — right in the browser, always the latest version.

## Features

- Ordinary functions `y = …` and equations with `y` anywhere: `x² + y² = 9`, `y² = x³ − 3x + 2`, `sin(x²) = sin(y²)`.
- Keys for fractions, powers, roots, absolute value, sin, cos, tan, cot, ln, lg, log and the inverse functions.
- Constants (a, b, c, k…) with sliders: drag one and the graph changes as you watch.
- Intersection, tangency and self-crossing points, with coordinates.
- Saving a lesson (`.b2s`, or an HTML page that opens by itself), pictures in PNG and SVG.
- Ukrainian and English, light and dark themes.

## How to use

- **In the browser:** [open the program](https://ninjapanas.github.io/back-to-school-graph/app/) — this link
  always opens the latest version. On a phone you can add it to the home screen.
- **Offline:** download `B2SG.<version>.html` from the [latest release](../../releases/latest) and open it
  in a browser. It needs no internet; you can copy it to a USB stick or send it to someone.
- **Android:** `B2SG.<version>.apk` is in the same [release](../../releases/latest).

You need a modern browser: Chrome, Edge, Firefox or Safari (iPhone and iPad: iOS 15.4 or later).

**A detailed guide with pictures: [docs/index.md](docs/index.md)**
([as a web page](https://ninjapanas.github.io/back-to-school-graph/)).
The same guide is built into the program: ⚙ Settings → **Guide**, works without internet.

## Building

You need Python 3.

```
python build.py        # builds B2SG.<version>.html from the src folder
python build_apk.py    # also builds the APK (needs Java 17 and the Android SDK, see the top of the file)
```

The script finds the Android SDK by itself; if it does not, set the `ANDROID_HOME` environment variable.

The web pages (the guide and the program at `/app/`) are published by GitHub Actions
(`.github/workflows/pages.yml`): the program there is always the HTML file of the latest release.

## Author and licence

Copyright © 2026 Viktor Zhukov ([NinjaPanas](https://github.com/NinjaPanas)).
Written together with Claude (Anthropic).

Licensed under the [GNU GPL version 3](LICENSE) or later: you may use, change and share the program freely,
but changed versions must stay open under the same licence.

Inside are [MathLive](https://github.com/arnog/mathlive) (MIT, Arno Gourdol) and the
[KaTeX](https://github.com/KaTeX/KaTeX) fonts (MIT, Khan Academy); their licences are kept in the program and in `vendor/`.

---

## Українська

Графіки функцій для школи: пишеш формулу — бачиш графік. Програма — один файл HTML, працює без інтернету
в будь-якому браузері на комп'ютері й телефоні. Є й застосунок для Android.

**▶ [Відкрити програму](https://ninjapanas.github.io/back-to-school-graph/app/)** — одразу в браузері, завжди найновіша версія.

### Що вміє

- Звичайні функції `y = …` і рівняння з `y` будь-де: `x² + y² = 9`, `y² = x³ − 3x + 2`, `sin(x²) = sin(y²)`.
- Кнопки для дробів, степенів, коренів, модуля, sin, cos, tg, ctg, ln, lg, log та обернених функцій.
- Сталі (a, b, c, k…) з бігунками: тягнеш — графік змінюється на очах.
- Точки перетину, дотику й самоперетину — з координатами.
- Збереження уроку (`.b2s` або сторінка HTML, що відкривається сама), картинки PNG і SVG.
- Українська та англійська мови, світла й темна теми.

### Як користуватися

- **У браузері:** [відкрий програму](https://ninjapanas.github.io/back-to-school-graph/app/) — за цим посиланням
  завжди найновіша версія. На телефоні її можна додати на головний екран.
- **Без інтернету:** завантаж файл `B2SG.<версія>.html` з [останнього випуску](../../releases/latest) і відкрий
  його в браузері. Інтернет йому не потрібен; файл можна скопіювати на флешку чи надіслати.
- **Android:** `B2SG.<версія>.apk` лежить у тому ж [випуску](../../releases/latest).

Потрібен сучасний браузер: Chrome, Edge, Firefox або Safari (iPhone та iPad — з iOS 15.4).

**Докладна інструкція з картинками — [docs/uk.md](docs/uk.md)**
([як вебсторінка](https://ninjapanas.github.io/back-to-school-graph/uk.html)).
Та сама інструкція є й у самій програмі: ⚙ Налаштування → **Інструкція**, працює без інтернету.

### Як зібрати самому

Потрібен Python 3.

```
python build.py        # збирає B2SG.<версія>.html з папки src
python build_apk.py    # збирає ще й APK (потрібні Java 17 та Android SDK, див. початок файлу)
```

Android SDK скрипт шукає сам; якщо не знайде — вкажи шлях у змінній `ANDROID_HOME`.

Вебсторінки (інструкцію і програму за адресою `/app/`) викладає GitHub Actions (`.github/workflows/pages.yml`):
програма там — завжди файл HTML з останнього випуску.

### Автор і ліцензія

Copyright © 2026 Viktor Zhukov ([NinjaPanas](https://github.com/NinjaPanas)).
Програму написано разом із Claude (Anthropic).

Ліцензія — [GNU GPL версії 3](LICENSE) або новішої: програмою можна вільно користуватися, змінювати
й поширювати її, але змінені версії теж мають бути відкритими під цією ліцензією.

Усередині використано [MathLive](https://github.com/arnog/mathlive) (MIT, Arno Gourdol) і шрифти
[KaTeX](https://github.com/KaTeX/KaTeX) (MIT, Khan Academy) — їхні ліцензії збережено в програмі та в `vendor/`.
