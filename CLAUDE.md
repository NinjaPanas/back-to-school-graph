# Back to School Graph (B2SG) — notes for Claude Code

Function graphs for school: type a formula, see the graph. One offline HTML file
(`B2SG.<version>.html`) plus an Android app that wraps the same page. Public repository:
https://github.com/NinjaPanas/back-to-school-graph, licence GPL-3.0-or-later, author NinjaPanas,
written together with Claude (Anthropic).

## Languages

- The program UI: Ukrainian and English (`src/i18n.js`); the language is a setting.
  Default: Ukrainian if the system languages include Ukrainian, otherwise English.
  In English the functions are tan/cot and the decimal sign is a point; in Ukrainian tg/ctg and a comma.
- **Public texts are only in English and Ukrainian**: the UI, commits, tags, release notes, README, guide, comments.
- **English first** in every bilingual public text: README, guides, release notes, commit messages,
  language switchers. Code comments are English only.

## Versions, commits, releases

- Every change to the program bumps `VERSION` in `build.py` (0.3.22 → 0.3.23). The version is in the
  built file name, so an old copy is never confused with a new one.
- Each version is one commit plus a tag `v<version>`. Commit messages: English, optionally followed by
  a short Ukrainian line. End with the Co-Authored-By line for Claude.
- Changes to docs or tools only (no change to the built HTML) do not bump the version.
- **Pushing and releasing happen only when the owner says so.** A release:
  1. `.venv/Scripts/python build.py` and `.venv/Scripts/python build_apk.py` (the APK build also rebuilds the HTML);
  2. regenerate **all** guide pictures and compare them with the old ones (see below);
  3. `git push origin main` and the tags;
  4. `gh release create v<version> B2SG.<version>.html B2SG.<version>.apk --notes-file …`
     (English first, then Ukrainian);
  5. check that the Pages workflow succeeded and `/app/` shows the new `APP_VERSION`.
- Android `versionCode` = major·10000 + minor·100 + fix (0.3.22 → 322).

## Secrets

- `android/key.jks` and `android/key.txt` sign the APK. Never commit, print, publish or send them
  (they are in `.gitignore`). Without them a new APK will not install over the old one.
- `build_apk.py` **creates a new key if none exists** — on a fresh computer copy the old key in first.

## Layout

- `src/` — the program: `index.html` (with `/*NAME*/` placeholders), `style.css`, `settings.js`,
  `i18n.js`, `formula.js` (LaTeX → functions), `implicit.js` (curves F(x, y) = 0), `points.js`
  (crossings and tangencies), `plot.js`, `svg.js`, `files.js` (lessons, pictures, examples), `app.js`.
- `vendor/mathlive/` — MathLive 0.111.4 and the KaTeX fonts; `build.py` inlines everything into one file.
- `android/` — the WebView shell (`MainActivity.java`, manifest, icons); `build_apk.py` builds it with
  aapt2/javac/d8/apksigner, no Gradle. It finds the Android SDK by itself (ANDROID_HOME etc.).
- `docs/` — the guide: `index.md` (English, the main one) and `uk.md` (Ukrainian; the name is the
  language code, keep it); pictures in `docs/img/en` and `docs/img/uk`; `_includes/head-custom.html`
  gives the site the logo as its tab icon.
- `examples/` — example lessons (`.b2s`); the built-in examples list is `EXAMPLES` in `src/files.js`,
  their names are the `ex_*` keys in `i18n.js`.
- `.github/workflows/pages.yml` — GitHub Pages: the guide from `docs`, and `/app/` = the HTML of the
  latest release. Runs on changes to `docs`, on a new release and by hand.

## The guide

- **Changing how the program behaves means changing the guide in the same commit**, in both languages.
- **Before every release regenerate all guide pictures**, even if the change "does not touch" them, and
  look at what changed: an old screenshot (another version number, a missing button) confuses readers.
  `.venv/Scripts/python tools/guide_shots.py docs/img/en en` and `… docs/img/uk uk`, then the same with `cut`
  (the two heart pictures). Needs Google Chrome and Pillow.
- Pillow and Markdown live in the project's own `.venv` (not in Git): run `build.py`, `build_apk.py` and the guide
  scripts with `.venv/Scripts/python`.
  On a fresh computer: `python -m venv .venv` and `.venv/Scripts/python -m pip install -r tools/requirements.txt`.
- `tools/cdp.py` drives headless Chrome on port 9377. Always terminate the Chrome you start: a leftover
  one keeps old formulas and settings and makes later tests and pictures wrong (`cdp.py` now refuses
  a busy port).

## Decisions worth knowing

- **The guide is inside the program too** (since 0.4.0): `build.py` turns `docs/index.md` and `docs/uk.md` into HTML
  (Python-Markdown) with the pictures as small WebP, into `<dialog id="guide">`. Parts between
  `<!-- not in the program: from here -->` and `<!-- … to here -->` are only for the site. The build fails if a
  `#link` in the guide points to a missing section. A lesson saved as HTML carries the guide too (~2.2 MB).

- `sin⁻¹(x)` is arcsin (also cos, tg/tan, ctg/cot); `sin(x)⁻¹` is 1/sin x; `ln⁻¹` etc. show a hint.
- Axis numbers are drawn over the curves with a background halo and may hide a bit of a curve; this is
  intended (the Axes button puts them under the curves).
- `+ 0·√(…)` cuts a curve to a region (the heart example): where the root does not exist, the curve is
  not drawn.
- Mouse wheel over a slider: steps of 1 beyond ±10, steps of 0.1 closer to zero.
- An equation that holds for every y at some x (`y=x^2y` at x = ±1, `x^2y=x^2` at x = 0) gets vertical lines
  there: `quadraticBranches` returns them as `vertical` ({xOnly, check}).
- **Checking a line on x = 0 or y = 0 in a screenshot:** put the axes under the curves first
  (`changeSetting('axes','bottom')`), or the axis hides the line (or seems to be it).
- Opening an example over existing formulas asks `confirm()`, which stops a headless page: in tests set
  `window.confirm = () => true` first.
- Square brackets (`\lbrack`, `[`) are ordinary brackets (`tokenize`), except the degree in `\sqrt[3]{…}`.
- The Android app is full screen (since 0.4.2): `hideBars()` in `MainActivity.java`, again on every window focus;
  a swipe from the edge shows the bars for a moment. The frame around the WebView keeps the page clear of the camera.
  Touches that start within 16 px of the screen edge do not move the graph (`fromEdge` in `plot.js`).
  No setting and no word in the guide: the owner's decision, it is ordinary Android behaviour.
- Known small issues: Google Play would need targetSdk 35 and edge-to-edge.
