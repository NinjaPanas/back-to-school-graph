"""Builds the program from the src files into one HTML file that works without the internet.

Run:  .venv/Scripts/python build.py   (needs Pillow and Markdown: tools/requirements.txt)
"""
import base64
import re
from pathlib import Path

NAME, SHORT, VERSION = "Back to School Graph", "B2SG", "0.4.0"

ROOT = Path(__file__).parent
SRC = ROOT / "src"
MATHLIVE = ROOT / "vendor" / "mathlive"
DOCS = ROOT / "docs"


def read(path):
    return path.read_text(encoding="utf-8")


def script(text):
    return text.replace("</script", "<\\/script")


def fonts():
    def embed(match):
        data = base64.b64encode((MATHLIVE / match[1]).read_bytes()).decode()
        return f"url(data:font/woff2;base64,{data})"

    return re.sub(r"url\((fonts/[^)]+)\)", embed, read(MATHLIVE / "mathlive-fonts.css"))


def slug(text, separator="-"):
    """A heading's anchor, as GitHub makes it: «8. Equations, not just y = …» → 8-equations-not-just-y--"""
    return re.sub(r"[^\w\- ]", "", text.lower()).replace(" ", separator)


def picture(path, width):
    """A guide picture for the program: WebP at normal sharpness (the site keeps the sharp PNG)."""
    import io
    from PIL import Image   # Pillow, in the project's .venv
    image = Image.open(path).convert("RGB")
    size = int(width) if width else image.width // 2   # the screenshots are taken at double sharpness
    image = image.resize((size, round(image.height * size / image.width)), Image.LANCZOS)
    data = io.BytesIO()
    image.save(data, "WEBP", quality=80)
    return "data:image/webp;base64," + base64.b64encode(data.getvalue()).decode()


def guide(name):
    """The guide (docs/index.md or docs/uk.md) as HTML for the program, the pictures inside."""
    import markdown   # Python-Markdown, in the project's .venv
    text = read(DOCS / name)
    text = re.sub(r"<!-- not in the program: from here -->.*?<!-- not in the program: to here -->\n?", "", text, flags=re.S)
    # Python-Markdown wants 4 spaces for a nested list, GitHub is happy with 2
    lines, code = [], False
    for line in text.split("\n"):
        code ^= line.startswith("```")
        indent = len(line) - len(line.lstrip(" "))
        lines.append(line if code else " " * indent + line)
    html = markdown.markdown("\n".join(lines), extensions=["tables", "fenced_code", "sane_lists", "toc"],
                             extension_configs={"toc": {"slugify": slug}})

    def image(match):
        width = re.search(r'width="(\d+)"', match[0])
        return match[0].replace(match[1], picture(DOCS / match[1], width and width[1]))

    html = re.sub(r"<code>([^<]*)</code>", lambda m: "<code>" + m[1].replace("\\|", "|") + "</code>", html)   # `\|` in a table
    html = re.sub(r"<p>(<p [^>]*>.*?</p>)</p>", r"\1", html, flags=re.S)   # HTML inside a list item: no extra <p>
    html = re.sub(r'<img [^>]*src="(img/[^"]+)"[^>]*>', image, html)
    html = re.sub(r'<a href="(https?://[^"]+)"', r'<a href="\1" target="_blank" rel="noopener"', html)
    ids = set(re.findall(r' id="([^"]+)"', html))
    broken = [link for link in re.findall(r'href="#([^"]+)"', html) if link not in ids]
    assert not broken, f"{name}: links to missing sections: {broken}"
    assert "src=\"img/" not in html and ".md\"" not in html, f"{name}: a picture or a link to the site was left"
    return html


def build():
    licence = "/* MathLive\n" + read(MATHLIVE / "LICENSE.txt") + "*/\n"
    # formula fonts — from KaTeX (MIT)
    katex = "/* KaTeX fonts\n" + read(MATHLIVE / "fonts" / "LICENSE-KaTeX.txt") + "*/\n"
    logo = base64.b64encode(read(SRC / "logo.svg").encode()).decode()
    parts = {
        "LOGO": "data:image/svg+xml;base64," + logo,
        "FONTS": katex + fonts(),
        "STYLE": read(SRC / "style.css"),
        "MATHLIVE": licence + script(read(MATHLIVE / "mathlive.min.js")),
        "NAME": NAME,
        "VERSION": VERSION,
        "SETTINGS": script(read(SRC / "settings.js")),
        "I18N": script(read(SRC / "i18n.js")),
        "FORMULA": script(read(SRC / "formula.js")),
        "IMPLICIT": script(read(SRC / "implicit.js")),
        "POINTS": script(read(SRC / "points.js")),
        "SVG": script(read(SRC / "svg.js")),
        "PLOT": script(read(SRC / "plot.js")),
        "FILES": script(read(SRC / "files.js")),
        "APP": script(read(SRC / "app.js")),
        "GUIDE_EN": guide("index.md"),
        "GUIDE_UK": guide("uk.md"),
    }
    page = re.sub(r"/\*(" + "|".join(parts) + r")\*/", lambda m: parts[m[1]], read(SRC / "index.html"))
    out = ROOT / f"{SHORT}.{VERSION}.html"   # the version in the name, so an old copy is not confused with a new one
    out.write_text(page, encoding="utf-8", newline="\n")
    print(f"{out}  {out.stat().st_size / 1e6:.1f} MB")


if __name__ == "__main__":
    build()
