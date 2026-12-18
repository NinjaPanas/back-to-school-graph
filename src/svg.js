// Instead of canvas: the same drawing commands, but the result is a vector SVG picture.
// Only what Plot uses is here.
class SvgContext {
  constructor() { this.parts = []; this.d = ''; }
  static n(v) { return String(Math.round(v * 100) / 100); }
  beginPath() { this.d = ''; }
  moveTo(x, y) { this.d += `M${SvgContext.n(x)} ${SvgContext.n(y)}`; }
  lineTo(x, y) { this.d += `${this.d ? 'L' : 'M'}${SvgContext.n(x)} ${SvgContext.n(y)}`; }
  closePath() { this.d += 'Z'; }
  arc(x, y, r) {   // only a full circle
    const { n } = SvgContext;
    this.d += `M${n(x - r)} ${n(y)}A${r} ${r} 0 1 1 ${n(x + r)} ${n(y)}A${r} ${r} 0 1 1 ${n(x - r)} ${n(y)}Z`;
  }
  stroke() {
    if (!this.d || this.strokeStyle === 'transparent') return;
    this.parts.push(`<path d="${this.d}" fill="none" ${this.pen()}/>`);
  }
  fill() {
    if (!this.d || this.fillStyle === 'transparent') return;
    this.parts.push(`<path d="${this.d}" fill="${this.fillStyle}"/>`);
  }
  pen() {
    return `stroke="${this.strokeStyle}" stroke-width="${this.lineWidth}" stroke-linecap="${this.lineCap || 'butt'}" stroke-linejoin="${this.lineJoin || 'miter'}"`;
  }
  strokeText(text, x, y) { if (this.strokeStyle !== 'transparent') this.text(text, x, y, `fill="none" ${this.pen()}`); }
  fillText(text, x, y) { this.text(text, x, y, `fill="${this.fillStyle}"`); }
  text(text, x, y, paint) {
    const { n } = SvgContext, [, italic, size, family] = this.font.match(/^(italic )?(\d+)px (.*)$/);
    const anchor = { left: 'start', center: 'middle', right: 'end' }[this.textAlign];
    const drop = { top: 0.82, middle: 0.35, bottom: -0.22 }[this.textBaseline] * size;   // Word does not know dominant-baseline
    const safe = text.replace(/&/g, '&amp;').replace(/</g, '&lt;');
    this.parts.push(`<text x="${n(x)}" y="${n(y + drop)}" font-family="${family}" font-size="${size}"${italic ? ' font-style="italic"' : ''} text-anchor="${anchor}" ${paint}>${safe}</text>`);
  }
  toString(w, h, background) {
    const size = `width="${w}" height="${h}"`;
    return `<svg xmlns="http://www.w3.org/2000/svg" ${size} viewBox="0 0 ${w} ${h}">\n` +
      `<clipPath id="frame"><rect ${size}/></clipPath>\n` +
      (background === 'transparent' ? '' : `<rect ${size} fill="${background}"/>\n`) +
      `<g clip-path="url(#frame)">\n${this.parts.join('\n')}\n</g>\n</svg>\n`;
  }
}
