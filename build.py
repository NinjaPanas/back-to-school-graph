"""Builds the program from the src files into one HTML file that works without the internet.

Run:  python build.py
"""
import base64
import re
from pathlib import Path

NAME, SHORT, VERSION = "Back to School Graph", "B2SG", "0.3.25"

ROOT = Path(__file__).parent
SRC = ROOT / "src"
MATHLIVE = ROOT / "vendor" / "mathlive"


def read(path):
    return path.read_text(encoding="utf-8")


def script(text):
    return text.replace("</script", "<\\/script")


def fonts():
    def embed(match):
        data = base64.b64encode((MATHLIVE / match[1]).read_bytes()).decode()
        return f"url(data:font/woff2;base64,{data})"

    return re.sub(r"url\((fonts/[^)]+)\)", embed, read(MATHLIVE / "mathlive-fonts.css"))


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
    }
    page = re.sub(r"/\*(" + "|".join(parts) + r")\*/", lambda m: parts[m[1]], read(SRC / "index.html"))
    out = ROOT / f"{SHORT}.{VERSION}.html"   # the version in the name, so an old copy is not confused with a new one
    out.write_text(page, encoding="utf-8", newline="\n")
    print(f"{out}  {out.stat().st_size / 1e6:.1f} MB")


if __name__ == "__main__":
    build()
