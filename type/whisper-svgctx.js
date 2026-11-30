/* Whisper · SVG recorder
 * A small stand-in for a Canvas 2D context: whatever the demo draws into it comes out as vector SVG,
 * so an export matches the screen exactly (sample layers, hollow whispers, outlines, overlap).
 * Supports the subset the demo uses. 'xor' compositing (Overlap, AI not in red) becomes two masks. */
(function (root) {
  function n(v) { return Math.round(v * 100) / 100; }
  function esc(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
  function parseColor(c) {   // -> [css colour, alpha]
    if (typeof c !== 'string') return ['#000', 1];
    var m = c.match(/^rgba?\(\s*([\d.]+)\s*,\s*([\d.]+)\s*,\s*([\d.]+)\s*(?:,\s*([\d.]+))?\s*\)$/);
    if (m) return ['rgb(' + m[1] + ',' + m[2] + ',' + m[3] + ')', m[4] == null ? 1 : +m[4]];
    return [c, 1];
  }
  function mul(m, a, b, c, d, e, f) { return [m[0] * a + m[2] * b, m[1] * a + m[3] * b, m[0] * c + m[2] * d, m[1] * c + m[3] * d, m[0] * e + m[2] * f + m[4], m[1] * e + m[3] * f + m[5]]; }

  function SvgCtx(w, h) {
    this.w = w; this.h = h;
    this.fillStyle = '#000'; this.strokeStyle = '#000'; this.lineWidth = 1; this.globalAlpha = 1;
    this.font = '11px monospace'; this.textAlign = 'left'; this.textBaseline = 'alphabetic'; this.lineCap = 'butt'; this.lineJoin = 'miter';
    this.globalCompositeOperation = 'source-over'; this.filter = 'none'; this.shadowBlur = 0; this.shadowColor = 'transparent';
    this._dash = []; this._m = [1, 0, 0, 1, 0, 0]; this._stack = []; this._d = '';
    this._layers = { base: [], xor: [] }; this._defs = []; this._gid = 0; this._group = null;
    this.canvas = { width: w, height: h };
  }
  var P = SvgCtx.prototype;
  P.save = function () { this._stack.push({ fillStyle: this.fillStyle, strokeStyle: this.strokeStyle, lineWidth: this.lineWidth, globalAlpha: this.globalAlpha, font: this.font, textAlign: this.textAlign, textBaseline: this.textBaseline, gco: this.globalCompositeOperation, dash: this._dash.slice(), m: this._m.slice() }); };
  P.restore = function () { var s = this._stack.pop(); if (!s) return; this.fillStyle = s.fillStyle; this.strokeStyle = s.strokeStyle; this.lineWidth = s.lineWidth; this.globalAlpha = s.globalAlpha; this.font = s.font; this.textAlign = s.textAlign; this.textBaseline = s.textBaseline; this.globalCompositeOperation = s.gco; this._dash = s.dash; this._m = s.m; };
  P.setTransform = function (a, b, c, d, e, f) { this._m = [a, b, c, d, e, f]; };
  P.resetTransform = function () { this._m = [1, 0, 0, 1, 0, 0]; };
  P.transform = function (a, b, c, d, e, f) { this._m = mul(this._m, a, b, c, d, e, f); };
  P.translate = function (x, y) { this._m = mul(this._m, 1, 0, 0, 1, x, y); };
  P.rotate = function (r) { var c = Math.cos(r), s = Math.sin(r); this._m = mul(this._m, c, s, -s, c, 0, 0); };
  P.scale = function (x, y) { this._m = mul(this._m, x, 0, 0, y, 0, 0); };
  P.setLineDash = function (d) { this._dash = d || []; };
  P.getLineDash = function () { return this._dash; };
  P.beginPath = function () { this._d = ''; };
  P.moveTo = function (x, y) { this._d += 'M' + n(x) + ' ' + n(y); };
  P.lineTo = function (x, y) { this._d += 'L' + n(x) + ' ' + n(y); };
  P.closePath = function () { this._d += 'Z'; };
  P.bezierCurveTo = function (a, b, c, d, x, y) { this._d += 'C' + [a, b, c, d, x, y].map(n).join(' '); };
  P.quadraticCurveTo = function (a, b, x, y) { this._d += 'Q' + [a, b, x, y].map(n).join(' '); };
  P.rect = function (x, y, w, h) { this._d += 'M' + n(x) + ' ' + n(y) + 'h' + n(w) + 'v' + n(h) + 'h' + n(-w) + 'Z'; };
  P.roundRect = function (x, y, w, h, r) {
    r = Math.max(0, Math.min(typeof r === 'number' ? r : (r && r[0]) || 0, Math.abs(w) / 2, Math.abs(h) / 2));
    if (r < 0.01) return this.rect(x, y, w, h);
    this._d += 'M' + n(x + r) + ' ' + n(y) + 'H' + n(x + w - r) + 'A' + n(r) + ' ' + n(r) + ' 0 0 1 ' + n(x + w) + ' ' + n(y + r) + 'V' + n(y + h - r) + 'A' + n(r) + ' ' + n(r) + ' 0 0 1 ' + n(x + w - r) + ' ' + n(y + h) + 'H' + n(x + r) + 'A' + n(r) + ' ' + n(r) + ' 0 0 1 ' + n(x) + ' ' + n(y + h - r) + 'V' + n(y + r) + 'A' + n(r) + ' ' + n(r) + ' 0 0 1 ' + n(x + r) + ' ' + n(y) + 'Z';
  };
  P.arc = function (cx, cy, r, a0, a1, ccw) {
    if (r <= 0) return;
    var full = Math.abs(a1 - a0) >= Math.PI * 2 - 1e-6;
    if (full) { this._d += 'M' + n(cx + r) + ' ' + n(cy) + 'A' + n(r) + ' ' + n(r) + ' 0 1 0 ' + n(cx - r) + ' ' + n(cy) + 'A' + n(r) + ' ' + n(r) + ' 0 1 0 ' + n(cx + r) + ' ' + n(cy) + 'Z'; return; }
    var x0 = cx + r * Math.cos(a0), y0 = cy + r * Math.sin(a0), x1 = cx + r * Math.cos(a1), y1 = cy + r * Math.sin(a1);
    var sweep = ccw ? 0 : 1, d = ccw ? a0 - a1 : a1 - a0; d = ((d % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI);
    this._d += (this._d ? 'L' : 'M') + n(x0) + ' ' + n(y0) + 'A' + n(r) + ' ' + n(r) + ' 0 ' + (d > Math.PI ? 1 : 0) + ' ' + sweep + ' ' + n(x1) + ' ' + n(y1);
  };
  P.ellipse = function (cx, cy, rx, ry) { this._d += 'M' + n(cx + rx) + ' ' + n(cy) + 'A' + n(rx) + ' ' + n(ry) + ' 0 1 0 ' + n(cx - rx) + ' ' + n(cy) + 'A' + n(rx) + ' ' + n(ry) + ' 0 1 0 ' + n(cx + rx) + ' ' + n(cy) + 'Z'; };
  P.clip = function () {}; P.clearRect = function () {}; P.drawImage = function () {};
  P.createRadialGradient = function (x0, y0, r0, x1, y1, r1) { return { svgGrad: true, x: x1, y: y1, r: r1, stops: [], addColorStop: function (o, c) { this.stops.push([o, c]); } }; };
  P.createLinearGradient = function () { return { svgGrad: true, x: 0, y: 0, r: 1, stops: [], addColorStop: function (o, c) { this.stops.push([o, c]); } }; };
  P.measureText = function (t) { var s = parseFloat((this.font.match(/([\d.]+)px/) || [0, 11])[1]); return { width: String(t).length * s * 0.6 }; };
  P.beginGroup = function (id) { this._group = id; };
  P.endGroup = function () { this._group = null; };
  P._tf = function () { var m = this._m; return (m[0] === 1 && m[1] === 0 && m[2] === 0 && m[3] === 1 && m[4] === 0 && m[5] === 0) ? '' : ' transform="matrix(' + m.map(n).join(' ') + ')"'; };
  P._paint = function (style) {
    if (style && style.svgGrad) {
      var id = 'g' + (++this._gid), s = '<radialGradient id="' + id + '" gradientUnits="userSpaceOnUse" cx="' + n(style.x) + '" cy="' + n(style.y) + '" r="' + n(style.r) + '">';
      style.stops.forEach(function (st) { var pc = parseColor(st[1]); s += '<stop offset="' + n(st[0]) + '" stop-color="' + pc[0] + '" stop-opacity="' + n(pc[1]) + '"/>'; });
      this._defs.push(s + '</radialGradient>'); return ['url(#' + id + ')', 1];
    }
    return parseColor(style);
  };
  P._emit = function (shape, paint) {
    var L = this.globalCompositeOperation === 'xor' ? this._layers.xor : this._layers.base;
    L.push({ shape: shape, paint: paint, group: this._group });
  };
  P.fill = function (rule) {
    if (!this._d) return;
    var pc = this._paint(this.fillStyle), a = this.globalAlpha * pc[1]; if (a < 0.002) return;
    this._emit('<path d="' + this._d + '"' + (rule === 'evenodd' ? ' fill-rule="evenodd"' : '') + this._tf(), ' fill="' + pc[0] + '"' + (a < 0.999 ? ' fill-opacity="' + n(a) + '"' : ''));
  };
  P.stroke = function () {
    if (!this._d) return;
    var pc = this._paint(this.strokeStyle), a = this.globalAlpha * pc[1]; if (a < 0.002) return;
    this._emit('<path d="' + this._d + '"' + this._tf(), ' fill="none" stroke="' + pc[0] + '" stroke-width="' + n(this.lineWidth) + '"' + (a < 0.999 ? ' stroke-opacity="' + n(a) + '"' : '') + (this._dash.length ? ' stroke-dasharray="' + this._dash.join(' ') + '"' : ''));
  };
  P.fillRect = function (x, y, w, h) { var d = this._d; this._d = ''; this.rect(x, y, w, h); this.fill(); this._d = d; };
  P.strokeRect = function (x, y, w, h) { var d = this._d; this._d = ''; this.rect(x, y, w, h); this.stroke(); this._d = d; };
  P.fillText = function (t, x, y) {
    var pc = this._paint(this.fillStyle), a = this.globalAlpha * pc[1];
    var size = (this.font.match(/([\d.]+)px/) || [0, 11])[1], fam = this.font.replace(/^.*?[\d.]+px\s*/, '');
    var anchor = this.textAlign === 'center' ? 'middle' : (this.textAlign === 'right' || this.textAlign === 'end') ? 'end' : 'start';
    this._emit('<text x="' + n(x) + '" y="' + n(y) + '" font-size="' + size + '" font-family="' + esc(fam) + '"' + (anchor !== 'start' ? ' text-anchor="' + anchor + '"' : '') + this._tf(), ' fill="' + pc[0] + '"' + (a < 0.999 ? ' fill-opacity="' + n(a) + '"' : '') + '>' + esc(t) + '</text>');
  };
  function close(s) { return /<\/text>$/.test(s) ? s : s + '/>'; }
  function render(list) {   // consecutive items of one named group share a <g id>
    var out = [], cur = null;
    list.forEach(function (it) {
      if (it.group !== cur) { if (cur) out.push('</g>'); if (it.group) out.push('<g id="' + esc(it.group) + '">'); cur = it.group; }
      out.push(close(it.shape + it.paint));
    });
    if (cur) out.push('</g>');
    return out.join('\n');
  }
  // in a mask, black hides: each shape keeps its own fill or stroke and opacity, only the colour turns black
  // (an outline cuts only along its line; a translucent shape cuts partly, like canvas xor)
  function maskOf(list) { return list.filter(function (it) { return !/^<text/.test(it.shape); }).map(function (it) { return it.shape + it.paint.replace(/ fill="(?!none)[^"]*"/, ' fill="#000"').replace(/ stroke="[^"]*"/, ' stroke="#000"') + '/>'; }).join(''); }
  // viewBox: [x, y, w, h] crop; background: paper colour or null
  P.toSVG = function (o) {
    o = o || {};
    var vb = o.viewBox || [0, 0, this.w, this.h], out = [];
    out.push('<svg xmlns="http://www.w3.org/2000/svg" width="' + n(vb[2]) + '" height="' + n(vb[3]) + '" viewBox="' + vb.map(n).join(' ') + '">');
    var defs = this._defs.slice(), base = this._layers.base, xor = this._layers.xor;
    if (xor.length) {   // xor of two same-colour layers: each is drawn where the other is not
      defs.push('<mask id="not-ai" maskUnits="userSpaceOnUse" x="' + n(vb[0]) + '" y="' + n(vb[1]) + '" width="' + n(vb[2]) + '" height="' + n(vb[3]) + '"><rect x="' + n(vb[0]) + '" y="' + n(vb[1]) + '" width="' + n(vb[2]) + '" height="' + n(vb[3]) + '" fill="#fff"/>' + maskOf(xor) + '</mask>');
      defs.push('<mask id="not-you" maskUnits="userSpaceOnUse" x="' + n(vb[0]) + '" y="' + n(vb[1]) + '" width="' + n(vb[2]) + '" height="' + n(vb[3]) + '"><rect x="' + n(vb[0]) + '" y="' + n(vb[1]) + '" width="' + n(vb[2]) + '" height="' + n(vb[3]) + '" fill="#fff"/>' + maskOf(base) + '</mask>');
    }
    if (defs.length) out.push('<defs>' + defs.join('') + '</defs>');
    if (o.background) out.push('<rect x="' + n(vb[0]) + '" y="' + n(vb[1]) + '" width="' + n(vb[2]) + '" height="' + n(vb[3]) + '" fill="' + o.background + '"/>');
    if (xor.length) {
      out.push('<g id="' + (o.baseName || 'you') + '" mask="url(#not-ai)">' + render(base) + '</g>');
      out.push('<g id="' + (o.xorName || 'ai') + '" mask="url(#not-you)">' + render(xor) + '</g>');
    } else out.push(render(base));
    out.push('</svg>');
    return out.join('\n');
  };
  root.WhisperSvgCtx = SvgCtx;
})(typeof window !== 'undefined' ? window : this);
