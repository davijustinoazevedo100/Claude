/* Procedural nature for the Pomar spot: wind field, grass, seedlings, orchard trees and particles.
   Geometry is seeded once; every frame rebuilds path data from t, so the motion is deterministic
   (any frame can be rendered on its own) and every leaf and blade moves with the same breeze. */

function RNG(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6D2B79F5) >>> 0;
    let x = s;
    x = Math.imul(x ^ (x >>> 15), x | 1);
    x ^= x + Math.imul(x ^ (x >>> 7), x | 61);
    return ((x ^ (x >>> 14)) >>> 0) / 4294967296;
  };
}

const clamp01 = v => (v < 0 ? 0 : v > 1 ? 1 : v);
const easeOut = u => 1 - Math.pow(1 - clamp01(u), 3);
const easeBack = (u, s = 1.6) => { u = clamp01(u) - 1; return 1 + (s + 1) * u * u * u + s * u * u; };
const R1 = v => Math.round(v * 10) / 10;

/* breeze blowing to the right with gusts that roll across the frame (≈ -0.2 … 0.85) */
function wind(x, t) {
  const gust = 0.8 + 0.2 * Math.sin(t * 0.31 + 1.9);
  const wave = 0.55 * Math.sin(t * 1.1 - x * 0.0042) + 0.28 * Math.sin(t * 2.03 - x * 0.0093 + 1.3)
    + 0.12 * Math.sin(t * 3.3 - x * 0.017 + 0.5);
  return (0.3 + 0.5 * wave) * gust;
}

/* ---------------------------------------------------------------- defs helpers */
function linGrad(id, stops, { x1 = 0, y1 = 0, x2 = 0, y2 = 1, units } = {}) {
  const g = el('linearGradient', { id, x1, y1, x2, y2, gradientUnits: units }, DEFS);
  for (const [o, c, a = 1] of stops) el('stop', { offset: o, 'stop-color': c, 'stop-opacity': a }, g);
  return `url(#${id})`;
}
function radGrad(id, stops, { cx = 0.5, cy = 0.5, r = 0.5, fx, fy, units } = {}) {
  const g = el('radialGradient', { id, cx, cy, r, fx, fy, gradientUnits: units }, DEFS);
  for (const [o, c, a = 1] of stops) el('stop', { offset: o, 'stop-color': c, 'stop-opacity': a }, g);
  return `url(#${id})`;
}
function blurFilter(id, sd, pad = '-40%') {
  const f = el('filter', { id, x: pad, y: pad, width: '180%', height: '180%', 'color-interpolation-filters': 'sRGB' }, DEFS);
  el('feGaussianBlur', { stdDeviation: sd }, f);
  return `url(#${id})`;
}

/* ---------------------------------------------------------------- shapes */
/* pointed leaf from base (bx,by) at angle a, length L, half-width w; curl bends the tip sideways */
function leafD(bx, by, a, L, w, curl = 0) {
  const c = Math.cos(a), s = Math.sin(a), k = curl * L;
  const X = (u, v) => R1(bx + u * c - v * s), Y = (u, v) => R1(by + u * s + v * c);
  return `M${R1(bx)} ${R1(by)}C${X(L * .22, -w)} ${Y(L * .22, -w)} ${X(L * .72, -w * .8 + k * .5)} ${Y(L * .72, -w * .8 + k * .5)} ${X(L, k)} ${Y(L, k)}`
    + `C${X(L * .72, w * .8 + k * .5)} ${Y(L * .72, w * .8 + k * .5)} ${X(L * .22, w)} ${Y(L * .22, w)} ${R1(bx)} ${R1(by)}Z`;
}
/* midrib line of the same leaf */
function veinD(bx, by, a, L, curl = 0) {
  const c = Math.cos(a), s = Math.sin(a), k = curl * L;
  return `M${R1(bx + L * .1 * c)} ${R1(by + L * .1 * s)}Q${R1(bx + L * .55 * c - k * .3 * s)} ${R1(by + L * .55 * s + k * .3 * c)} ${R1(bx + L * .85 * c - k * .8 * s)} ${R1(by + L * .85 * s + k * .8 * c)}`;
}
const circleD = (x, y, r) => `M${R1(x - r)} ${R1(y)}a${R1(r)} ${R1(r)} 0 1 0 ${R1(2 * r)} 0a${R1(r)} ${R1(r)} 0 1 0 ${R1(-2 * r)} 0Z`;

/* filled stroke of varying width along a cubic bezier; wFn(u) gives the width at u ∈ [0,1] */
function taperD(p0, p1, p2, p3, wFn, n = 12) {
  const A = [], B = [];
  for (let i = 0; i <= n; i++) {
    const u = i / n, v = 1 - u;
    const x = v * v * v * p0[0] + 3 * v * v * u * p1[0] + 3 * v * u * u * p2[0] + u * u * u * p3[0];
    const y = v * v * v * p0[1] + 3 * v * v * u * p1[1] + 3 * v * u * u * p2[1] + u * u * u * p3[1];
    const dx = 3 * v * v * (p1[0] - p0[0]) + 6 * v * u * (p2[0] - p1[0]) + 3 * u * u * (p3[0] - p2[0]);
    const dy = 3 * v * v * (p1[1] - p0[1]) + 6 * v * u * (p2[1] - p1[1]) + 3 * u * u * (p3[1] - p2[1]);
    const len = Math.hypot(dx, dy) || 1, w = wFn(u) / 2;
    A.push(`${R1(x - dy / len * w)} ${R1(y + dx / len * w)}`);
    B.push(`${R1(x + dy / len * w)} ${R1(y - dx / len * w)}`);
  }
  return `M${A.join('L')}L${B.reverse().join('L')}Z`;
}
function bezierAt(p0, p1, p2, p3, u) {
  const v = 1 - u;
  return [v * v * v * p0[0] + 3 * v * v * u * p1[0] + 3 * v * u * u * p2[0] + u * u * u * p3[0],
    v * v * v * p0[1] + 3 * v * v * u * p1[1] + 3 * v * u * u * p2[1] + u * u * u * p3[1]];
}

/* y of the top edge of a ground path, as a lookup over x */
function groundFn(pathEl, x0 = -300, x1 = 2300) {
  const L = pathEl.getTotalLength(), pts = [];
  for (let i = 0; i <= 1600; i++) { const p = pathEl.getPointAtLength(L * i / 1600); pts.push(p); }
  const step = 4, n = Math.ceil((x1 - x0) / step), ys = new Float32Array(n + 1);
  for (let i = 0; i <= n; i++) {
    const x = x0 + i * step;
    let best = 1e9;
    for (const p of pts) if (Math.abs(p.x - x) < step * 1.5 && p.y < best) best = p.y;
    ys[i] = best;
  }
  for (let i = 0; i <= n; i++) if (ys[i] > 1e8) ys[i] = ys[i - 1] || 0;
  return x => { const f = (x - x0) / step, i = Math.max(0, Math.min(n - 1, Math.floor(f))); return ys[i] + (ys[i + 1] - ys[i]) * (f - i); };
}

/* ---------------------------------------------------------------- grass */
class Grass {
  constructor(parent, { seed = 1, x0 = -40, x1 = 1960, count = 400, ground, h = [10, 30], w = [2, 4], colors, lean = 0.08, stiff = 1, sortByHeight = false }) {
    const rnd = RNG(seed);
    this.paths = colors.map(c => el('path', { fill: c }, parent));
    this.blades = [];
    for (let i = 0; i < count; i++) {
      const hh = h[0] + (h[1] - h[0]) * Math.pow(rnd(), 1.4);
      this.blades.push({ x: x0 + rnd() * (x1 - x0), h: hh, w: w[0] + (w[1] - w[0]) * rnd(), ci: Math.floor(rnd() * colors.length),
        ph: rnd() * 6.283, lean: lean + (rnd() - 0.5) * 0.5, k: 0.7 + rnd() * 0.6 });
    }
    if (sortByHeight) this.blades.sort((a, b) => b.h - a.h);
    Object.assign(this, { x0, x1, span: x1 - x0, ground, stiff });
  }
  draw(t, { scroll = 0, amp = 1, grow = 1 } = {}) {
    const parts = this.paths.map(() => []);
    for (const b of this.blades) {
      const x = scroll ? this.x0 + ((((b.x - scroll - this.x0) % this.span) + this.span) % this.span) : b.x;
      const hgt = b.h * grow;
      if (hgt < 0.8) continue;
      const y = this.ground(x);
      const th = b.lean + amp * (wind(x + scroll, t) * 0.62 * b.k / this.stiff + 0.07 * Math.sin(t * 2.6 + b.ph));
      const tx = x + Math.sin(th) * hgt, ty = y - Math.cos(th) * hgt;
      const cx = x + Math.sin(th * 0.4) * hgt * 0.55, cy = y - Math.cos(th * 0.4) * hgt * 0.55, w = b.w;
      parts[b.ci].push(`M${R1(x - w)} ${R1(y + 2)}Q${R1(cx - w * 0.4)} ${R1(cy)} ${R1(tx)} ${R1(ty)}Q${R1(cx + w * 0.4)} ${R1(cy)} ${R1(x + w)} ${R1(y + 2)}Z`);
    }
    this.paths.forEach((p, i) => p.setAttribute('d', parts[i].join('')));
  }
}

/* ---------------------------------------------------------------- seedlings (two-leaf sprouts) */
class Seedlings {
  constructor(parent, { stem = '#04813F', dark = '#06A34E', light = '#3FBF6E', vein = '#A7E3BD', veins = true } = {}) {
    this.stemEl = el('path', { fill: stem }, parent);
    this.darkEl = el('path', { fill: dark }, parent);
    this.lightEl = el('path', { fill: light }, parent);
    this.veinEl = veins ? el('path', { fill: 'none', stroke: vein, 'stroke-width': 2, 'stroke-linecap': 'round', opacity: 0.85 }, parent) : null;
    this.list = [];
  }
  add(x, y, h, { lean = 0, seed = 1, flex = 1 } = {}) {
    const r = RNG(seed);
    const s = { x, y, h, lean, flex, ph: r() * 6.283, g: 0, open: 0, la: 0.9 + r() * 0.25, ra: 0.85 + r() * 0.3, ls: 0.85 + r() * 0.3 };
    this.list.push(s);
    return s;
  }
  draw(t) {
    const st = [], dk = [], lt = [], vn = [];
    for (const s of this.list) {
      if (s.g <= 0.001) continue;
      const h = s.h * s.g, w = wind(s.x, t);
      const bend = s.h * (s.lean + s.flex * (0.3 * w + 0.045 * Math.sin(t * 2.3 + s.ph)));
      const p0 = [s.x, s.y], p3 = [s.x + bend * s.g, s.y - h];
      const p1 = [s.x, s.y - h * 0.4], p2 = [s.x + bend * 0.55 * s.g, s.y - h * 0.75];
      const w0 = Math.max(2.4, s.h * 0.075);
      st.push(taperD(p0, p1, p2, p3, u => w0 * (1 - 0.45 * u), 8));
      if (s.open > 0.001) {
        const tan = Math.atan2(p3[1] - p2[1], p3[0] - p2[0]);
        const flut = 0.09 * Math.sin(t * 3.7 + s.ph) + 0.22 * w;
        const L = s.h * 0.56 * s.open * s.ls, Lr = L * 1.12;
        const aL = tan - s.la + flut, aR = tan + s.ra + flut * 1.2;
        dk.push(leafD(p3[0], p3[1], aL, L, L * 0.3, -0.12));
        lt.push(leafD(p3[0], p3[1], aR, Lr, Lr * 0.3, 0.12));
        if (this.veinEl && s.h > 50) { vn.push(veinD(p3[0], p3[1], aL, L, -0.12)); vn.push(veinD(p3[0], p3[1], aR, Lr, 0.12)); }
      }
    }
    this.stemEl.setAttribute('d', st.join(''));
    this.darkEl.setAttribute('d', dk.join(''));
    this.lightEl.setAttribute('d', lt.join(''));
    if (this.veinEl) this.veinEl.setAttribute('d', vn.join(''));
  }
}

/* ---------------------------------------------------------------- orchard tree */
const PAL = {
  orchard: { tones: ['#0A5430', '#117A3E', '#1F9A4C', '#55BF6F'], blob: '#0B5F34', blobLight: '#0F7339', fruitShadow: '#083F22' },
  second: { tones: ['#17723F', '#20904D', '#3AAC61', '#7ACF8F'], blob: '#18773F', blobLight: '#20894A' },
  far: { tones: ['#6BBA8A', '#82C99D', '#9CD8B2', '#BDE8CB'], blob: '#73C092', blobLight: '#86CBA0' },
  road: { tones: ['#4FA674', '#62B886', '#7CC99B', '#A7DDB9'], blob: '#56AD7B', blobLight: '#66B989' },
};

class Tree {
  constructor(parent, o) {
    Object.assign(this, { seed: 1, h: 220, R: 260, clusters: 13, leaves: 70, leafLen: 26, leafW: 9, lean: 8, pal: PAL.orchard,
      bark: 'url(#bark)', barkDark: '#4A2E1B', shadow: 0.2, branches: 7, sway: 1, dx: 0, grow: 1, barkLines: true }, o);
    const rnd = RNG(this.seed);
    this.g = el('g', {}, parent);
    if (this.filter) this.g.setAttribute('filter', this.filter);
    this.shadowEl = el('ellipse', { cx: this.x, cy: this.y + 3, rx: this.R * 0.9, ry: this.R * 0.085, fill: '#0A3A1F', opacity: this.shadow }, this.g);
    if (this.shadowBlur) this.shadowEl.setAttribute('filter', this.shadowBlur);
    this.branchEl = el('path', { fill: this.barkDark }, this.g);
    this.trunkEl = el('path', { fill: this.bark }, this.g);
    this.barkEl = this.barkLines ? el('path', { fill: 'none', stroke: this.barkDark, 'stroke-width': Math.max(1.2, this.R * 0.011), opacity: 0.4, 'stroke-linecap': 'round' }, this.g) : null;
    const R = this.R;
    this.ccx = this.x + this.lean; this.ccy = this.y - this.h - R * 0.48;
    const pts = [];
    for (let i = 0; i < this.clusters; i++) {
      let best = null;
      for (let k = 0; k < 40; k++) {
        const a = rnd() * Math.PI * 2, rr = Math.sqrt(rnd());
        const px = Math.cos(a) * rr * R * 0.8, py = Math.sin(a) * rr * R * (Math.sin(a) < 0 ? 0.66 : 0.4);
        const dm = pts.length ? Math.min(...pts.map(p => Math.hypot(p.px - px, p.py - py))) : 1e9;
        if (!best || dm > best.dm) best = { px, py, dm };
      }
      pts.push(best);
    }
    const L = [-0.55, -0.83];                                     // light from the upper left
    this.cl = pts.map(p => {
      const rc = R * (0.34 + 0.12 * rnd()), dn = Math.hypot(p.px / R, p.py / R);
      const c = { px: p.px, py: p.py, rc, dn, ph: rnd() * 6.283, delay: dn * 0.42 + rnd() * 0.12, leaves: [] };
      const cl = (L[0] * p.px + L[1] * p.py) / R;
      c.blobFill = cl > 0.15 ? this.pal.blobLight : this.pal.blob;
      const n = Math.round(this.leaves * (0.8 + 0.4 * rnd()));
      for (let j = 0; j < n; j++) {
        const ang = rnd() * Math.PI * 2, r = rc * (0.18 + 0.9 * Math.pow(rnd(), 0.42));
        const lx = Math.cos(ang) * r, ly = Math.sin(ang) * r * 0.92;
        const light = 0.95 * (L[0] * (p.px + lx) + L[1] * (p.py + ly)) / R + 0.55 * (L[0] * lx + L[1] * ly) / rc + (rnd() - 0.5) * 0.55 - 0.25 * (p.py > R * 0.15 ? 1 : 0);
        const tone = light > 0.72 ? 3 : light > 0.12 ? 2 : light > -0.5 ? 1 : 0;
        c.leaves.push({ lx, ly, a: ang + (rnd() - 0.5) * 1.3, L: this.leafLen * (0.75 + 0.5 * rnd()), w: this.leafW * (0.75 + 0.5 * rnd()),
          curl: (rnd() - 0.5) * 0.5, ph: rnd() * 6.283, tone });
      }
      return c;
    });
    this.cl.sort((a, b) => b.dn - a.dn);                           // outer clusters first, centre of the crown in front
    this.cl.forEach(c => {
      c.g = el('g', {}, this.g);
      c.blobEl = el('path', { fill: c.blobFill }, c.g);
      c.toneEls = this.pal.tones.map(col => el('path', { fill: col }, c.g));
      if (this.snow && c.py < -this.R * 0.05) c.capEl = el('path', { fill: this.snow }, c.g);
    });
    const inner = [...this.cl].sort((a, b) => a.dn - b.dn).slice(0, this.branches);
    this.br = inner.map(c => ({ c, u: 0.72 + rnd() * 0.25, w: 0.75 }));
    const low = this.cl.filter(c => c.py > -R * 0.35);
    if (low.length > 2 && this.limbs !== false) {
      const L1 = low.reduce((a, b) => (b.px < a.px ? b : a)), L2 = low.reduce((a, b) => (b.px > a.px ? b : a));
      this.br.unshift({ c: L1, u: 0.5, w: 1.25 }, { c: L2, u: 0.56, w: 1.15 });
    }
    this.fruitAnchors = [];
  }
  trunkGeom(t, G) {
    const tg = easeOut(G / 0.45), bend = wind(this.x, t) * 2.5 * this.sway;
    const R = this.R, x = this.x + this.dx, y = this.y;
    const top = [x + this.lean + bend, y - (this.h + R * 0.3) * tg];
    return { p0: [x, y], p1: [x - R * 0.05, y - this.h * 0.38 * tg], p2: [x + this.lean * 1.3 + bend * 0.4, y - this.h * 0.72 * tg], p3: top, tg };
  }
  /* displaced centre of cluster c at time t */
  clusterXY(c, t) {
    const R = this.R, hf = 0.55 - c.py / R, w = wind(this.x + this.dx + c.px, t);
    const ox = this.sway * (w * (4 + 8 * hf) + 2 * Math.sin(t * 1.35 + c.ph));
    const oy = this.sway * (1.2 * Math.sin(t * 1.8 + c.ph * 1.7) - Math.abs(w) * 1.3 * hf);
    return [this.ccx + this.dx + c.px + ox, this.ccy + c.py + oy];
  }
  swayAt(px, py, t, ph = 0) {
    const R = this.R, hf = 0.55 - py / R, w = wind(this.x + this.dx + px, t);
    return [this.ccx + this.dx + px + this.sway * (w * (4 + 8 * hf) + 2 * Math.sin(t * 1.35 + ph)),
      this.ccy + py + this.sway * (1.2 * Math.sin(t * 1.8 + ph * 1.7) - Math.abs(w) * 1.3 * hf)];
  }
  /* fruit anchors: pick clusters in the lower and front part of the crown */
  makeAnchors(n, seed = 5) {
    const rnd = RNG(seed);
    const cand = [...this.cl].filter(c => c.py > -this.R * 0.5).sort((a, b) => a.dn - b.dn);
    const minD = this.R * 0.24;
    for (let i = 0; i < n; i++) {
      let best = null;
      for (let k = 0; k < 60; k++) {
        const c = cand[Math.floor(rnd() * Math.min(cand.length, n + 3))];
        const a = rnd() * Math.PI * 2, r = c.rc * (0.15 + 0.45 * rnd());
        const A = { c, ox: Math.cos(a) * r, oy: Math.sin(a) * r * 0.8 + c.rc * 0.15 };
        const ax = c.px + A.ox, ay = c.py + A.oy;
        const dm = Math.min(1e9, ...this.fruitAnchors.map(F => Math.hypot(F.c.px + F.ox - ax, F.c.py + F.oy - ay)));
        if (!best || dm > best.dm) best = { A, dm };
        if (dm > minD * 1.3) break;
      }
      this.fruitAnchors.push(best.A);
    }
    return this.fruitAnchors;
  }
  anchorXY(k, t) {
    const A = this.fruitAnchors[k], [x, y] = this.clusterXY(A.c, t);
    return [x + A.ox, y + A.oy];
  }
  update(t) {
    const G = this.grow;
    const { p0, p1, p2, p3, tg } = this.trunkGeom(t, G);
    if (tg <= 0.001) {
      this.trunkEl.setAttribute('d', ''); this.branchEl.setAttribute('d', '');
      if (this.barkEl) this.barkEl.setAttribute('d', '');
      this.cl.forEach(c => { c.blobEl.setAttribute('d', ''); c.toneEls.forEach(e => e.setAttribute('d', '')); if (c.capEl) c.capEl.setAttribute('d', ''); });
      this.shadowEl.setAttribute('opacity', 0);
      return;
    }
    const R = this.R, wB = R * 0.17, wT = R * 0.078;
    const trunkW = u => wT + (wB - wT) * Math.pow(1 - u, 1.4) + wB * 0.55 * Math.pow(Math.max(0, 0.13 - u) / 0.13, 2);
    this.trunkEl.setAttribute('d', taperD(p0, p1, p2, p3, trunkW, 16));
    if (this.barkEl) {
      const lines = [];
      for (const off of [-0.22, 0.12, 0.3]) {
        const a = bezierAt(p0, p1, p2, p3, 0.12), b = bezierAt(p0, p1, p2, p3, 0.5), c = bezierAt(p0, p1, p2, p3, 0.8);
        lines.push(`M${R1(a[0] + off * wB)} ${R1(a[1])}Q${R1(b[0] + off * wB * 0.7)} ${R1(b[1])} ${R1(c[0] + off * wT)} ${R1(c[1])}`);
      }
      this.barkEl.setAttribute('d', lines.join(''));
    }
    this.shadowEl.setAttribute('opacity', this.shadow * tg);
    this.shadowEl.setAttribute('cx', R1(this.x + this.dx + wind(this.x, t) * 6));
    const brs = [];
    for (const b of this.br) {
      const gC = clamp01((G - b.c.delay) / 0.5);
      if (gC <= 0) continue;
      const s = bezierAt(p0, p1, p2, p3, b.u), [ex, ey] = this.clusterXY(b.c, t);
      const e = [s[0] + (ex - s[0]) * easeOut(gC), s[1] + (ey - s[1]) * easeOut(gC)];
      const d = Math.hypot(e[0] - s[0], e[1] - s[1]);
      brs.push(taperD(s, [s[0], s[1] - d * 0.35], [e[0] - (e[0] - s[0]) * 0.2, e[1] + d * 0.25], e, u => wT * b.w * (1 - u) + 2.2, 10));
    }
    this.branchEl.setAttribute('d', brs.join(''));
    for (const c of this.cl) {
      const gC = easeBack((G - c.delay) / 0.5, 1.4);
      if (gC <= 0.001) { c.blobEl.setAttribute('d', ''); c.toneEls.forEach(e => e.setAttribute('d', '')); if (c.capEl) c.capEl.setAttribute('d', ''); continue; }
      const [cx, cy] = this.clusterXY(c, t), spread = 0.5 + 0.5 * gC, wv = wind(cx, t);
      c.blobEl.setAttribute('d', circleD(cx, cy, c.rc * 0.72 * gC));
      const parts = [[], [], [], []];
      for (const l of c.leaves) {
        const jx = 1.1 * Math.sin(t * 3.4 + l.ph), jy = 0.9 * Math.sin(t * 2.9 + l.ph * 1.3);
        const a = l.a + 0.15 * Math.sin(t * 4.6 + l.ph) + 0.25 * wv;
        parts[l.tone].push(leafD(cx + l.lx * spread + jx, cy + l.ly * spread + jy, a, l.L * gC, l.w * gC, l.curl));
      }
      c.toneEls.forEach((e, i) => e.setAttribute('d', parts[i].join('')));
      if (c.capEl) {
        const r = c.rc * 0.8 * gC, k = c.ph;
        c.capEl.setAttribute('d', `M${R1(cx - r * 0.92)} ${R1(cy - r * 0.3)}A${R1(r)} ${R1(r)} 0 0 1 ${R1(cx + r * 0.92)} ${R1(cy - r * 0.3)}`
          + `Q${R1(cx + r * 0.55)} ${R1(cy - r * (0.05 + 0.08 * Math.sin(k)))} ${R1(cx + r * 0.18)} ${R1(cy - r * 0.22)}`
          + `Q${R1(cx - r * 0.2)} ${R1(cy - r * (0.02 + 0.1 * Math.cos(k)))} ${R1(cx - r * 0.5)} ${R1(cy - r * 0.16)}Q${R1(cx - r * 0.75)} ${R1(cy - r * 0.12)} ${R1(cx - r * 0.92)} ${R1(cy - r * 0.3)}Z`);
      }
    }
  }
}

/* ---------------------------------------------------------------- particles */
/* leaves detaching and tumbling down with the breeze */
class FallingLeaves {
  constructor(parent, { seed = 3, n = 8, x: [x0, x1], y: [y0, y1], t: [t0, t1], life = 4, size = 22, colors = ['#127F40', '#3BAA5C'], speed = 1 }) {
    const rnd = RNG(seed);
    this.paths = colors.map(c => el('path', { fill: c }, parent));
    this.list = [...Array(n)].map((_, i) => ({ ts: t0 + (t1 - t0) * (i + rnd() * 0.8) / n, x: x0 + rnd() * (x1 - x0), y: y0 + rnd() * (y1 - y0),
      vx: (70 + rnd() * 80) * speed, vy: (45 + rnd() * 50) * speed, ph: rnd() * 6.283, sp: 1.5 + rnd() * 2, ci: i % colors.length, L: size * (0.8 + rnd() * 0.4) }));
    this.life = life;
  }
  draw(t, { alpha = 1 } = {}) {
    const parts = this.paths.map(() => []);
    for (const f of this.list) {
      const u = t - f.ts;
      if (u < 0 || u > this.life) continue;
      const x = f.x + f.vx * u + 30 * Math.sin(u * 1.3 + f.ph), y = f.y + f.vy * u + 14 * Math.sin(u * 2.1 + f.ph);
      const flip = Math.cos(u * f.sp + f.ph), a = u * f.sp * 0.7 + f.ph;
      const s = Math.min(1, u * 3, (this.life - u) * 2) * alpha;
      if (s <= 0.01) continue;
      parts[f.ci].push(leafD(x - Math.cos(a) * f.L / 2, y - Math.sin(a) * f.L / 2, a, f.L * s, f.L * 0.3 * Math.max(0.15, Math.abs(flip)) * s));
    }
    this.paths.forEach((p, i) => p.setAttribute('d', parts[i].join('')));
  }
}

/* floating pollen / dust motes in the sunlight */
class Motes {
  constructor(parent, { seed = 9, n = 40, box: [x0, y0, x1, y1], r = [1.5, 3.5], color = '#FFE9C9', opacity = 0.7, filter }) {
    const rnd = RNG(seed);
    this.el = el('path', { fill: color, opacity }, parent);
    if (filter) this.el.setAttribute('filter', filter);
    this.list = [...Array(n)].map(() => ({ x: rnd(), y: rnd(), r: r[0] + (r[1] - r[0]) * rnd(), vx: 8 + rnd() * 18, vy: -(4 + rnd() * 10), ph: rnd() * 6.283 }));
    Object.assign(this, { x0, y0, w: x1 - x0, h: y1 - y0 });
  }
  draw(t, alpha = 1) {
    if (alpha <= 0.01) { this.el.setAttribute('d', ''); return; }
    const out = [];
    for (const m of this.list) {
      const x = this.x0 + ((m.x * this.w + m.vx * t + 12 * Math.sin(t * 0.7 + m.ph)) % this.w + this.w) % this.w;
      const y = this.y0 + ((m.y * this.h + m.vy * t + 10 * Math.sin(t * 0.9 + m.ph * 2)) % this.h + this.h) % this.h;
      const r = m.r * (0.6 + 0.4 * Math.sin(t * 1.7 + m.ph)) * alpha;
      if (r > 0.2) out.push(circleD(x, y, r));
    }
    this.el.setAttribute('d', out.join(''));
  }
}

/* distant birds gliding and flapping */
class Birds {
  constructor(parent, { seed = 4, n = 3, t0 = 2.5, y = 330, color = '#24543A' } = {}) {
    const rnd = RNG(seed);
    this.el = el('path', { fill: 'none', stroke: color, 'stroke-width': 2.6, 'stroke-linecap': 'round', 'stroke-linejoin': 'round', opacity: 0.55 }, parent);
    this.list = [...Array(n)].map((_, i) => ({ ts: t0 + i * 0.45 + rnd() * 0.3, y: y + rnd() * 30 - i * 22, s: 11 + rnd() * 5, v: 150 + rnd() * 40, ph: rnd() * 6.283, x: -120 - i * 70 }));
  }
  draw(t) {
    const out = [];
    for (const b of this.list) {
      const u = t - b.ts;
      if (u < 0) continue;
      const x = b.x + b.v * u, y = b.y + 8 * Math.sin(u * 1.4 + b.ph) - u * 6;
      if (x > 2100) continue;
      const f = Math.sin(u * 9 + b.ph), s = b.s;
      out.push(`M${R1(x - s)} ${R1(y - f * s * 0.5)}Q${R1(x - s * 0.45)} ${R1(y - s * 0.35 - f * s * 0.35)} ${R1(x)} ${R1(y)}Q${R1(x + s * 0.45)} ${R1(y - s * 0.35 - f * s * 0.35)} ${R1(x + s)} ${R1(y - f * s * 0.5)}`);
    }
    this.el.setAttribute('d', out.join(''));
  }
}

/* soft out-of-focus light discs */
class Bokeh {
  constructor(parent, { seed = 12, n = 26, fill, box: [x0, y0, x1, y1] }) {
    const rnd = RNG(seed);
    this.list = [...Array(n)].map(() => {
      const r = 18 + Math.pow(rnd(), 1.6) * 110;
      return { el: el('circle', { r: R1(r), fill, opacity: 0 }, parent), x: x0 + rnd() * (x1 - x0), y: y0 + rnd() * (y1 - y0), r, o: 0.05 + rnd() * 0.16, vy: -(6 + rnd() * 14), ph: rnd() * 6.283 };
    });
    this.h = y1 - y0; this.y0 = y0;
  }
  draw(t, alpha) {
    for (const b of this.list) {
      const y = this.y0 + (((b.y - this.y0 + b.vy * t) % this.h) + this.h) % this.h;
      b.el.setAttribute('cx', R1(b.x + 18 * Math.sin(t * 0.4 + b.ph)));
      b.el.setAttribute('cy', R1(y));
      b.el.setAttribute('opacity', (b.o * alpha * (0.75 + 0.25 * Math.sin(t * 0.8 + b.ph))).toFixed(3));
    }
  }
}

/* ---------------------------------------------------------------- winter */
/* falling snow; one path per layer, flakes drift with the breeze */
class Snow {
  constructor(parent, { seed = 21, n = 160, box: [x0, y0, x1, y1] = [-60, -60, 1980, 1140], r = [1.5, 4], v = [40, 90], color = '#FFFFFF', opacity = 0.9, filter, drift = 1 }) {
    const rnd = RNG(seed);
    this.el = el('path', { fill: color, opacity }, parent);
    if (filter) this.el.setAttribute('filter', filter);
    this.list = [...Array(n)].map(() => ({ x: rnd(), y: rnd(), r: r[0] + (r[1] - r[0]) * Math.pow(rnd(), 1.5), v: v[0] + (v[1] - v[0]) * rnd(), ph: rnd() * 6.283, a: 10 + rnd() * 26 }));
    Object.assign(this, { x0, y0, w: x1 - x0, h: y1 - y0, drift });
  }
  draw(t, { alpha = 1, scroll = 0, rise = 0 } = {}) {
    if (alpha <= 0.01) { this.el.setAttribute('d', ''); return; }
    const out = [];
    for (const f of this.list) {
      const y = this.y0 + ((f.y * this.h + f.v * t - rise) % this.h + this.h) % this.h;
      const x = this.x0 + ((f.x * this.w + this.drift * (t * 22 + wind(f.x * 1920, t) * 30) + f.a * Math.sin(t * 0.9 + f.ph) - scroll) % this.w + this.w) % this.w;
      out.push(circleD(x, y, f.r * alpha));
    }
    this.el.setAttribute('d', out.join(''));
  }
}

/* twinkling stars, a few with cross-shaped glints */
class Stars {
  constructor(parent, { seed = 31, n = 140, box: [x0, y0, x1, y1], color = '#FFFFFF' }) {
    const rnd = RNG(seed);
    this.dots = el('path', { fill: color }, parent);
    this.glints = el('path', { fill: color }, parent);
    this.list = [...Array(n)].map((_, i) => ({ x: x0 + rnd() * (x1 - x0), y: y0 + rnd() * (y1 - y0), r: 0.6 + Math.pow(rnd(), 3) * 2.4, ph: rnd() * 6.283, sp: 1 + rnd() * 2.5, big: i % 17 === 0 }));
  }
  draw(t, alpha = 1) {
    const d = [], g = [];
    for (const s of this.list) {
      const k = (0.55 + 0.45 * Math.sin(t * s.sp + s.ph)) * alpha;
      if (k <= 0.02) continue;
      d.push(circleD(s.x, s.y, s.r * k));
      if (s.big) {
        const L = 9 * k, w = 1.1 * k;
        g.push(`M${R1(s.x - L)} ${R1(s.y)}L${R1(s.x)} ${R1(s.y - w)}L${R1(s.x + L)} ${R1(s.y)}L${R1(s.x)} ${R1(s.y + w)}Z`
          + `M${R1(s.x)} ${R1(s.y - L)}L${R1(s.x + w)} ${R1(s.y)}L${R1(s.x)} ${R1(s.y + L)}L${R1(s.x - w)} ${R1(s.y)}Z`);
      }
    }
    this.dots.setAttribute('d', d.join(''));
    this.glints.setAttribute('d', g.join(''));
  }
}

/* string of Christmas bulbs: colour groups twinkle out of phase, each with a soft glow */
const BULBS = ['#FFE7A3', '#FF5A4E', '#FFC23D', '#FF9B3D'];
class Lights {
  constructor(parent, { r = 5, glow = 'url(#blur6)', colors = BULBS, wire = '#1C3A2A' } = {}) {
    this.wire = el('path', { fill: 'none', stroke: wire, 'stroke-width': 1.6, opacity: 0.8 }, parent);
    this.glowEls = colors.map(c => el('path', { fill: c, filter: glow }, parent));
    this.bulbEls = colors.map(c => el('path', { fill: c }, parent));
    Object.assign(this, { r, colors });
  }
  /* pts: [[x,y],...] along the wire; on: 0..1 overall brightness; reveal: fraction of bulbs shown */
  draw(pts, t, { on = 1, reveal = 1, wireD = null } = {}) {
    const n = pts.length, k = Math.floor(n * reveal);
    const bulbs = this.colors.map(() => []), glows = this.colors.map(() => []);
    for (let i = 0; i < k; i++) {
      const ci = i % this.colors.length, [x, y] = pts[i];
      bulbs[ci].push(circleD(x, y + this.r * 0.4, this.r));
      glows[ci].push(circleD(x, y + this.r * 0.4, this.r * 2.6));
    }
    this.bulbEls.forEach((e, i) => { e.setAttribute('d', bulbs[i].join('')); e.setAttribute('opacity', (0.45 + 0.55 * on * (0.7 + 0.3 * Math.sin(t * 2.2 + i * 1.6))).toFixed(3)); });
    this.glowEls.forEach((e, i) => { e.setAttribute('d', glows[i].join('')); e.setAttribute('opacity', (on * (0.55 + 0.35 * Math.sin(t * 2.2 + i * 1.6))).toFixed(3)); });
    if (wireD !== null) this.wire.setAttribute('d', wireD);
  }
}
/* points along a sagging wire between a and b */
function swag(a, b, sag, step = 34) {
  const n = Math.max(2, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / step)), pts = [];
  for (let i = 0; i <= n; i++) { const u = i / n; pts.push([a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u + sag * 4 * u * (1 - u)]); }
  return pts;
}
const polyD = pts => pts.length ? 'M' + pts.map(p => `${R1(p[0])} ${R1(p[1])}`).join('L') : '';

/* snowy fir tree built from jagged tiers; origin = base of the trunk */
function firTree(parent, x, y, h, { dark = '#0E4430', mid = '#155A3D', snow = '#EEF5FA', lights = false, seed = 1 } = {}) {
  const rnd = RNG(seed), g = el('g', {}, parent), w = h * 0.36;
  el('rect', { x: x - h * 0.03, y: y - h * 0.12, width: h * 0.06, height: h * 0.14, fill: '#3B2A20' }, g);
  const tiers = 4, bulbs = [];
  for (let i = 0; i < tiers; i++) {
    const ty = y - h * 0.1 - i * h * 0.21, tw = w * (1 - i * 0.2), top = ty - h * 0.36;
    const teeth = 5, seg = 2 * tw / teeth;
    let d = `M${R1(x)} ${R1(top)}L${R1(x + tw)} ${R1(ty)}`;
    for (let k = 0; k < teeth; k++) {
      const px = x + tw - k * seg;
      d += `L${R1(px - seg * 0.5)} ${R1(ty + h * 0.04)}L${R1(px - seg)} ${R1(ty - h * 0.02 * rnd())}`;
    }
    el('path', { d: d + 'Z', fill: i % 2 ? mid : dark }, g);
    el('path', { d: `M${R1(x)} ${R1(top)}L${R1(x + tw * 0.4)} ${R1(top + h * 0.15)}Q${R1(x + tw * 0.2)} ${R1(top + h * 0.12)} ${R1(x)} ${R1(top + h * 0.16)}Q${R1(x - tw * 0.22)} ${R1(top + h * 0.11)} ${R1(x - tw * 0.42)} ${R1(top + h * 0.15)}Z`, fill: snow, opacity: 0.95 }, g);
    el('path', { d: `M${R1(x + tw * 0.95)} ${R1(ty - h * 0.005)}Q${R1(x)} ${R1(ty - h * 0.05)} ${R1(x - tw * 0.95)} ${R1(ty - h * 0.005)}`, fill: 'none', stroke: snow, 'stroke-width': Math.max(1.5, h * 0.018), 'stroke-linecap': 'round', opacity: 0.7 }, g);
    if (lights) for (let k = 0; k < 4; k++) bulbs.push([x + tw * (k / 3 * 1.4 - 0.7), ty - h * 0.02]);
  }
  return { g, bulbs };
}
