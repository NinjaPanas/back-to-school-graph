# Back to School Graph — how to use it

<!-- not in the program: from here -->
<p align="center"><img src="img/logo.svg" width="96" alt="Back to School Graph logo"></p>

**English** · [Українська](uk.md)
<!-- not in the program: to here -->

Back to School Graph draws graphs of functions: type a formula and the graph appears at once. It works
offline in a browser on a computer or a phone, and there is also an Android app.

<!-- not in the program: from here -->
**▶ [Open the program](https://ninjapanas.github.io/back-to-school-graph/app/)** — right in the browser, always the latest version.
To use it without internet, download the HTML file or the Android app from the
[latest release](https://github.com/NinjaPanas/back-to-school-graph/releases/latest).
<!-- not in the program: to here -->

**Contents**

1. [What is where](#1-what-is-where)
2. [Typing a formula](#2-typing-a-formula)
3. [Formula buttons](#3-formula-buttons)
4. [Several formulas, colours, order](#4-several-formulas-colours-order)
5. [Constants and sliders](#5-constants-and-sliders)
6. [Moving and zooming the graph](#6-moving-and-zooming-the-graph)
7. [Special points](#7-special-points)
8. [Equations, not just y = …](#8-equations-not-just-y--)
9. [When a formula turns red](#9-when-a-formula-turns-red)
10. [Saving a lesson and a picture](#10-saving-a-lesson-and-a-picture)
11. [Settings](#11-settings)
12. [Good to know](#12-good-to-know)

---

## 1. What is where

### On a computer

![The program on a computer](img/en/desktop.png)

1. **Program name**, the **File** button (open, save, picture) and **⚙ settings**.
2. **Formula rows.** Each formula has its own row and its own curve in its own colour.
   The last row is always empty: start typing in it and a new empty row appears below.
3. **Formula buttons** — fractions, powers, roots, functions, digits.
4. **Constants** — sliders for the letters a, b, c, k… used in the formulas.
5. **The graph.**
6. **Graph buttons:** points, axes, zoom in, zoom out, reset view.

### On a phone

<p align="center"><img src="img/en/phone.png" width="320" alt="The program on a phone"></p>

1. **The graph.**
2. **Tabs:** **Formulas** and **Sliders**, the ⌨ button (hide or show the formula buttons — the graph
   gets bigger), 💾 **File** and **⚙ settings**.
3. **Formula rows.**
4. **Formula buttons.**
5. **Graph buttons:** ◉ points, axes, +, −, ↺ reset view.

Turn the phone sideways and the tabs become a column between the formulas and the graph.

**A tablet held upright** looks the same as a phone, only bigger: the graph on top, the formulas and buttons
below it, and the ⌨ button hides the buttons. Held sideways, a tablet looks like a computer.

---

## 2. Typing a formula

Tap a row (or click it) and type with the buttons below. The graph is drawn while you type.

**Example: y = 1/x**

1. An empty row already says `y =`.
2. Press the **fraction** button — a fraction with two empty boxes appears.
3. Press **1** — it goes into the numerator.
4. Press **→** to move to the denominator and type **x**.

<p align="center">
  <img src="img/en/phone-typing.png" width="280" alt="Typing a fraction: the denominator is still empty">
  &nbsp;&nbsp;
  <img src="img/en/phone-typed.png" width="280" alt="The formula is finished and the graph has appeared">
</p>

**Left:** the denominator is still empty — the row has a red frame with a red **!** on the right, and
there is no graph yet: the program is waiting for you to fill in the box. **Right:** x is in the
denominator, the formula is complete and the graph of y = 1/x has appeared above it.

> **Empty boxes** are the places you still have to fill: the numerator and denominator of a fraction,
> an exponent, what goes under a root. Move between them with **←** and **→**.

### With a computer keyboard

On a computer you can simply type:

| You type | You get |
|---|---|
| `x^2` | x² (after `^` the cursor goes into the exponent; **→** leaves it) |
| `1/x` | the fraction 1/x |
| `*` | the multiplication dot · |
| `\|` | absolute value \|…\| |
| `[` `]` | square brackets — they work like ordinary ones: `2[x + 1]` = 2(x + 1) |
| `sin`, `cos`, `tan`, `cot`, `ln`, `lg`, `log` | the function, brackets included |
| `arcsin`, `arccos`, `arctan`, `arccot` | the inverse function |

You do not have to switch the keyboard layout: if you type with a Cyrillic layout by mistake, the program
takes the Latin letter from the same key.

### On a phone — the program's own buttons

Not all the buttons fit on a phone screen, so they are split into three pages. The top two rows
(x, y, signs, fraction, powers, roots, brackets, absolute value, arrows) are always there; the bottom two
rows change with the **123**, **abc** and **sin** buttons:

| | |
|---|---|
| **123** — digits, decimal point, = | ![Page 123](img/en/phone-keys-123.png) |
| **abc** — constant letters and the **a–z** button | ![Page abc](img/en/phone-keys-abc.png) |
| **sin** — functions, logarithms, e, π | ![Page sin](img/en/phone-keys-sin.png) |

The **a–z** button opens the phone's own keyboard: use it to type any letter or a whole formula as text.
The ⌨ button on the tabs brings the program's buttons back.

### Select, copy, paste (phone)

- **Swipe** along a long formula to scroll it.
- **Touch and hold** a formula to start selecting; move your finger to select more.
  A menu appears: **Cut**, **Copy**, **Paste**, **Select all**.
- You can also paste plain text, such as `y = sin(x) + x^2` or `y = sqrt(x)`:
  the program turns it into a formula.

---

## 3. Formula buttons

![Buttons on a computer](img/en/desktop-keys.png)

| Button | What it does | Example |
|---|---|---|
| **x**, **y** | variables | `y = x` |
| **a**, **b**, **c** … | constants — each gets a slider ([section 5](#5-constants-and-sliders)) | `y = kx + c` |
| **+ constant** | inserts the next free letter | |
| **=** | equals sign | |
| **+**, **−**, **·** | add, subtract, multiply | `y = 2·x − 1` |
| **fraction** | a fraction with a numerator and a denominator | `y = 1/x` |
| **□²** | square of what stands before the cursor | `y = x²` |
| **□^□** | any power | `y = 2ˣ`, `y = x³` |
| **√□**, **∛□** | square root and cube root | `y = √x` |
| **( □ )** | brackets | `y = (x − 1)²` |
| **\| □ \|** | absolute value | `y = \|x\|` |
| **sin**, **cos**, **tan**, **cot** | trigonometric functions | `y = sin(x)` |
| **arc** | inverse functions: press **arc**, then **arcsin**, **arccos**, **arctan** or **arccot** (details below) | `y = arcsin(x)` |
| **ln**, **lg**, **log□** | natural, base 10, any base | `y = log₂(x)` |
| **e□**, **e**, **π** | exponential, the numbers e and π | `y = eˣ` |
| **←**, **→**, **⌫** | cursor left, cursor right, delete | |

Hover the mouse over a button to see what it does.

### Inverse functions: arcsin, arccos, arctan, arccot

There are two ways to type them.

**Way 1 — the arc button.** Press **arc** — it turns blue, and the sin, cos, tan and cot buttons next to it
become **arcsin**, **arccos**, **arctan** and **arccot**. Pick one and the buttons go back to normal.
Changed your mind? Press **arc** again or any other button.

| Normal buttons (phone, page **sin**) | After pressing **arc** |
|---|---|
| ![Buttons before arc](img/en/phone-keys-sin.png) | ![Buttons after arc](img/en/phone-keys-arc.png) |

The same on a computer:

![Buttons on a computer after pressing arc](img/en/desktop-keys-arc.png)

**Way 2 — writing sin⁻¹(x), as on a calculator.** You can also write an inverse function the way calculators
and many textbooks do.
What matters is **where the −1 stands**:

| You write | It means |
|---|---|
| **sin⁻¹(x)** — the power on the function name | **arcsine**, the same as arcsin(x) |
| **sin(x)⁻¹** or **(sin x)⁻¹** — the power on the bracket | **1 / sin(x)** |
| **sin²(x)** — another power on the name | **(sin x)²**, sine squared |

In the same way cos⁻¹, tan⁻¹ and cot⁻¹ are arccos, arctan and arccot.

**To type sin⁻¹(x) with the buttons:** **sin** → **←** (the cursor leaves the brackets and stands right
after sin) → **□^□** → **−** **1** → **→** **→** (back into the brackets) → **x**. **sin²(x)** is typed
the same way, only with **□²** instead of **□^□**.

**With a computer keyboard:** type `sin`, press **←**, then `^-1`, press **→** twice and type `x`.

<p align="center"><img src="img/en/ex-arcsin.png" width="300" alt="Graph of y = arcsin(x)"></p>
<p align="center">y = arcsin(x) and y = sin⁻¹(x) give the same graph.</p>

**What about logarithms?** −1 is not used with them — the program tells you what to write instead:

| Function | Its inverse |
|---|---|
| ln x | eˣ (the **e□** button) |
| lg x | 10ˣ |
| logₐ x | aˣ |

---

## 4. Several formulas, colours, order

<p align="center"><img src="img/en/palette.png" width="360" alt="Choosing a curve colour"></p>

- **The coloured dot** before a formula:
  - a short tap **hides** the curve (the dot becomes hollow) or shows it again;
  - **touch and hold** (on a computer — right-click) to **choose a colour** out of ten.
- **⠿ on the left** — drag it to move the row. The top row is drawn above the lower ones.
- **×** on the right — delete the row.

---

## 5. Constants and sliders

Any letter in a formula other than x and y is a **constant**: a, b, c, d, k, l, m, n, p, q, r. Each one
gets a **slider**. Drag it and the graph changes as you watch.

<p align="center"><img src="img/en/slider-one.png" width="360" alt="The slider for the constant k"></p>

- **The slider** goes from −10 to 10 in steps of 0.1.
- **The number box** takes any number, even beyond the slider: 0.25, 100, −3.7.
- **The 0 button** sets the constant to zero.
- On a computer the mouse wheel over a slider changes the number by 0.1, and above 10 (or below −10) by 1:
  from 100 you get down to 10 in whole steps, then go on in tenths.

On a phone the sliders are on the **Sliders** tab; the number in brackets says how many there are.

<p align="center"><img src="img/en/phone-sliders.png" width="300" alt="The Sliders tab on a phone"></p>

**Example: the line y = kx + c.** k is the slope of the line, c is where it crosses the y axis.

<p align="center">
  <img src="img/en/slider-a.png" width="300" alt="k = 0.5, c = −1">
  &nbsp;&nbsp;
  <img src="img/en/slider-b.png" width="300" alt="k = 2, c = 1">
</p>
<p align="center">Left: k = 0.5, c = −1. Right: k = 2, c = 1.</p>

Try these too: `y = a·x²`, `y = (x − p)² + q`, `y = a·sin(k·x)`, `x² + y² = r`.

---

## 6. Moving and zooming the graph

| | Computer | Phone |
|---|---|---|
| Move | drag with the mouse | drag with a finger |
| Zoom in / out | mouse wheel (around the mouse pointer) or **+** / **−** | two fingers or **+** / **−** |
| Back to the start (−10 to 10) | **Reset view** | **↺** |

The scale is always the same on x and y, so a circle looks like a circle, not an oval.

**The grid.** The numbers stand on "round" values — 1, 2, 5, 10, 20… The slightly thicker lines are the
ones with numbers. A coarser grid can be chosen in the settings ([section 11](#11-settings)).

---

## 7. Special points

The program finds these points and marks them with dots:

- where curves cross the axes;
- where curves cross each other;
- **tangency points**, where curves touch — they are **red**;
- points where a curve crosses itself.

**Tap a point** (or hover the mouse over it) to see its coordinates.

<p align="center">
  <img src="img/en/points.png" width="300" alt="Coordinates of a crossing point">
  &nbsp;&nbsp;
  <img src="img/en/touch.png" width="300" alt="A tangency point">
</p>
<p align="center">Left: a parabola and a line cross. Right: the line y = 2x − 1 touches the parabola y = x² at (1, 1).</p>

- **≈** before the coordinates means the numbers are rounded: here the exact value is (1 + √17)/2 = 2.56155…
- Zoom in and you get more digits.
- The **Points** button (◉ on a phone) hides and shows the points.

---

## 8. Equations, not just y = …

You can write not only `y = …` but any equation with x and y — the program draws every point where it holds.

| | | |
|---|---|---|
| ![Circle](img/en/ex-circle.png) | ![Diamond](img/en/ex-abs.png) | ![Heart](img/en/ex-heart.png) |
| **x² + y² = 9** — a circle of radius 3 | **\|x\| + \|y\| = 4** — a square standing on its corner | **(x² + y² − 1)³ = x²y³** — a heart |
| ![Folium of Descartes](img/en/ex-folium.png) | ![sin x = cos y](img/en/ex-sin.png) | ![Square root](img/en/ex-sqrt.png) |
| **x³ + y³ = 3xy** — the folium of Descartes | **sin(x) = cos(y)** — a grid of lines | **y = √x** — only x ≥ 0 |

More to try: `y = log₂(x)`, `x = y²`, `y² = x³ − 3x + 2`, `x·y = 1`, `y = |x − 2| − 1`.

<p align="center"><img src="img/en/ex-log.png" width="300" alt="Graph of y = log₂(x)"></p>

### A product equal to zero: squares

<p align="center"><img src="img/en/ex-squares.png" width="300" alt="The squares sin(πx)·sin(πy) = 0"></p>

**sin(πx)·sin(πy) = 0** draws a grid of squares (**File** → **Examples…** → **Squares**). Why?

- A product is 0 when **at least one** factor is 0.
- sin(πx) = 0 when x is a whole number: x = …, −2, −1, 0, 1, 2, … These are vertical lines.
- sin(πy) = 0 when y is a whole number. These are horizontal lines.
- So the equation holds on both sets of lines at once, and together they make the squares.
  (The lines x = 0 and y = 0 are there too, they lie under the axes.)

The same trick draws several curves in one row: **(y − x)(y + x) = 0** is the two lines y = x and y = −x,
and **(x² + y² − 4)(y − x²) = 0** is a circle and a parabola together.

### A curve inside another one: a sine inside the heart

<p align="center"><img src="img/en/ex-heart-sine.png" width="300" alt="A sine wave drawn only inside the heart"></p>

Copy these two lines one by one and paste each into its own empty row (Ctrl+V, or hold your finger on a phone — see section 2). The program turns them into formulas itself:

```
(x^2 + y^2 - 1)^3 = x^2 y^3
```
```
y = a sin(kx) + 0*sqrt(x^2 y^3 - (x^2 + y^2 - 1)^3)
```

Then set the sliders: **a = 0.6** (the height of the waves), **k = 6** (how many waves). Or simply open the ready lesson: [heart-sine.b2s](https://github.com/NinjaPanas/back-to-school-graph/raw/main/examples/heart-sine.b2s) (**File** → **Open…**), or choose it in **File** → **Examples…**.

**How it works.** Inside the heart (x² + y² − 1)³ is smaller than x²y³, so the expression under the root x²y³ − (x² + y² − 1)³ is positive; outside it is negative, and a square root of a negative number does not exist. The root is multiplied by 0, so it adds nothing to the sine — but where the root does not exist, the whole formula does not exist either, and the sine is not drawn there. In short, `+ 0·√(…)` works like scissors: the curve stays only where the expression under the root is ≥ 0.

The same trick works for any curve and any region: `y = sin(x) + 0·√(4 − x² − y²)` is a sine only inside the circle of radius 2. To draw only **outside** the heart, swap the two parts under the root: `√((x² + y² − 1)³ − x²y³)`.

### A sine fitted into a heart: beats

<p align="center"><img src="img/en/ex-heart-beat.png" width="300" alt="A sine wave that runs from the bottom edge of the heart to the top edge"></p>

Here the sine is not cut — it stretches and shrinks with the heart and touches both edges in every wave.
In physics this is called **beats**: a fast wave inside a slow "envelope", y = A(x)·sin(kx). The wave swings
between +A(x) and −A(x).

For this we need a heart whose top and bottom are written as y = …:

```
y = cbrt(x^2) + sqrt(1 - x^2)
```
```
y = cbrt(x^2) - sqrt(1 - x^2)
```

The middle of this heart is ∛(x²), and half of its height is √(1 − x²). So the sine inside it is

```
y = cbrt(x^2) + sqrt(1 - x^2) sin(kx)
```

- **√(1 − x²)** is the envelope: the height of the waves follows the heart;
- **∛(x²)** lifts the waves to the middle of the heart;
- the slider **k** is how many waves (the picture has k = 30).

Or open the ready lesson: [heart-beat.b2s](https://github.com/NinjaPanas/back-to-school-graph/raw/main/examples/heart-beat.b2s), or choose it in **File** → **Examples…**.

---

## 9. When a formula turns red

If a formula cannot be drawn, its row gets a **red** frame.

- **On a computer** the row says what is wrong:

  ![A row with an error hint](img/en/error-desktop.png)

- **On a phone** there is a red **!** instead. Tap it and the program shows the hint.

Common hints:

| Hint | What to do |
|---|---|
| Fill in the empty boxes | something is missing in a fraction, power or root |
| A bracket is not closed | a bracket is missing |
| Add an = sign / Only one = sign is allowed | a formula needs exactly one = sign |
| I do not understand this | an unknown letter or sign; constants are only a, b, c, d, k, l, m, n, p, q, r |
| Base … must be greater than 0 and not equal to 1 | the base of the logarithm is wrong |
| The inverse of ln x is eˣ… | ln⁻¹, lg⁻¹, log⁻¹ are not used — see [section 3](#3-formula-buttons) |

---

## 10. Saving a lesson and a picture

The **File** button (💾 on a phone):

<p align="center"><img src="img/en/phone-file.png" width="340" alt="The File window"></p>

- **Examples…** — ready lessons to open and play with: a heart with a sine inside, a sine fitted into a heart, a smiley, a line, a parabola,
  a sine wave, a hyperbola, a circle and a diamond with sliders, slanted lines sin x = cos y, squares,
  a rose, the lemniscate, the folium of Descartes.
- **Name** — the file will be called this.
- **Save the lesson** — all the formulas, constants and the visible part of the graph:
  - **.b2s** — a small file for this program. Open it later with **Open…**;
  - **HTML** — a page that opens by itself in any browser, even where the program is not installed.
    Handy for sending to students.
- **Save a picture of the graph** — for an exercise book, a presentation or a test:
  - **PNG** — an ordinary picture;
  - **SVG** — a vector picture, sharp at any size;
  - **Transparent background** — no white background.
  The picture is always light, even if the program uses the dark theme.

**The program remembers your formulas by itself.** Close it, open it again — the formulas are still there
(you will see "Your formulas from last time are back"). Still, save a lesson you want to keep.

---

## 11. Settings

<p align="center"><img src="img/en/phone-settings.png" width="340" alt="The Settings window"></p>

- **Grid: Fine or Coarse.**

  <p align="center">
    <img src="img/en/grid-fine.png" width="260" alt="Fine grid">
    &nbsp;&nbsp;
    <img src="img/en/grid-coarse.png" width="260" alt="Coarse grid">
  </p>
  <p align="center">Left: fine. Right: coarse.</p>

- **Theme:** as in the system, light or dark.
- **Language:** Ukrainian or English. In Ukrainian the functions are tg and ctg instead of tan and cot,
  and the decimal sign is a comma.
- On a computer there are two more switches: **Axes and numbers above the graphs** and
  **Intersection and tangency points** (the same as the **Axes** and **Points** buttons under the graph).
- At the bottom: about the program — version, author, licence, and links to this **Guide** and to the project on **GitHub**.
  The guide opens right in the program, in the program's language, and works without internet (the pictures there are
  a little smaller). Back to the graph: the **← Back to the graph** button, **Esc** on a computer, or the **Back**
  button on Android. The link at the top of the guide opens the full version on the website.

---

## 12. Good to know

- The program is a single HTML file and needs no internet. You can copy it to a USB stick or send it.
- It needs a modern browser: Chrome, Edge, Firefox or Safari (iPhone and iPad with iOS 15.4 or later).
- The Android app is the `.apk` file in
  [Releases](https://github.com/NinjaPanas/back-to-school-graph/releases).
- Found a bug or have an idea? Write in
  [Issues](https://github.com/NinjaPanas/back-to-school-graph/issues).

Author: [NinjaPanas](https://github.com/NinjaPanas). Written together with Claude (Anthropic).
Licence: GNU GPL version 3 or later.
