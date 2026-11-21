/* Pomar Distribuidora · comercial de Natal (60 s).
   Same engine as main.js: one paused GSAP timeline tweens plain state objects (nodes), and the
   nature in js/nature.js is rebuilt every frame from t. window.__seek(t) renders any instant.
   Music: an original arrangement of "Noite Feliz" (public domain), 3/4 at 78 BPM, 26 bars = 60 s. */
(async function () {
  gsap.registerPlugin(DrawSVGPlugin, CustomEase);

  const W = 1920, H = 1080, DUR = 60;
  const BEAT = 60 / 78, BAR = BEAT * 3;
  const bar = (n, beat = 0) => (n - 1) * BAR + beat * BEAT;

  // geometry of the ORIGINAL logo resampled 1.25x (tools/logo_parts.py → logo-geo.json)
  const LOGO = { size: 559, ox: 271.17, oy: 250.72, or: 84.83, stem: [178.75, 275, 273.75, 425],
    leafTop: { base: [178.75, 248.75] }, leafBottom: { base: [171.25, 268.75] }, crescent: { a0: -75.3, a1: 76.1 } };
  const LX = 681, LY = 150;
  const OX = LX + LOGO.ox, OY = LY + LOGO.oy;
  const X = { gold: '#FFC23D', cream: '#FFF4E2', red: '#B3172B', snow: '#EEF5FA' };

  await Promise.all([...['400', '500', '600', '700'].map(w => document.fonts.load(`${w} 64px Outfit`)), document.fonts.load('64px "Great Vibes"')]);
  await document.fonts.ready;

  const svg = document.getElementById('stage');
  const defs = el('defs', {}, svg); setDefs(defs);
  const bgRect = el('rect', { width: W, height: H, fill: '#07162B' }, svg);
  const world = el('g', {}, svg);
  const top = el('g', {}, svg);
  const vignette = N(svg);
  el('rect', { width: W, height: H, fill: radGrad('vig', [[0, '#020812', 0], [0.55, '#020812', 0], [1, '#020812', 0.42]], { r: 0.75 }) }, vignette.el);
  const tl = gsap.timeline({ paused: true, defaults: { ease: 'power3.out' } });
  const CUES = { treeRows: [], ceia: [] };
  CustomEase.create('soft', 'M0,0 C0.36,0 0.12,1 1,1');
  CustomEase.create('swing', 'M0,0 C0.62,0 0.18,1 1,1');

  const blur1 = blurFilter('blur1', 1.2), blur2 = blurFilter('blur2', 2.4), blur4 = blurFilter('blur4', 4), blur6 = blurFilter('blur6', 6),
    blur14 = blurFilter('blur14', 14), blur30 = blurFilter('blur30', 30, '-80%');
  el('linearGradient', { id: 'bark', x1: 0, y1: 0, x2: 1, y2: 0 }, defs).innerHTML =
    '<stop offset="0" stop-color="#6E5A4C"/><stop offset="0.4" stop-color="#4E3C31"/><stop offset="1" stop-color="#2C211B"/>';
  const snowCap = linGrad('snowCap', [[0, '#FFFFFF'], [1, '#D2E1ED']]);
  const PN = { tones: ['#0A3526', '#114B35', '#1B6446', '#3D8962'], blob: '#0C3B2A', blobLight: '#114832' };
  const PNF = { tones: ['#1C4542', '#24544D', '#2F645B', '#447A6E'], blob: '#1F4A46', blobLight: '#26554E' };
  const glowWarm = radGrad('glowWarm', [[0, '#FFC46B', 0.7], [0.35, '#FFAA45', 0.32], [1, '#FF9A2E', 0]]);

  /* ---------------------------------------------------------------- helpers */
  function scene(parent, o = 0) {
    const n = N(parent, { x: W / 2, y: H / 2, o });
    n.w = el('g', { transform: `translate(${-W / 2},${-H / 2})` }, n.el);
    return n;
  }
  function camera(parent, init) {
    const n = N(parent, Object.assign({ x: W / 2, y: H / 2 }, init));
    n.w = el('g', { transform: `translate(${-W / 2},${-H / 2})` }, n.el);
    return n;
  }
  function textLine(parent, str, { x, y, size = 92, weight = 600, fill = C.ink, anchor = 'middle', dot = X.gold, ls = 0, family = 'Outfit, sans-serif' } = {}) {
    const g = el('g', {}, parent);
    const cid = uid('tc');
    const cp = el('clipPath', { id: cid }, defs);
    const inner = el('g', { 'clip-path': `url(#${cid})` }, g);
    const sp = size * 0.26, words = [];
    let cx = 0;
    for (const w of str.split(' ')) {
      const n = N(inner, { y: size * 1.3 });
      const t = el('text', { 'font-family': family, 'font-weight': weight, 'font-size': size, fill, 'letter-spacing': ls }, n.el);
      if (dot && /[.!]$/.test(w)) {
        t.appendChild(document.createTextNode(w.slice(0, -1)));
        el('tspan', { fill: dot }, t).textContent = w.slice(-1);
      } else t.textContent = w;
      const wl = t.getComputedTextLength();
      words.push({ n, t, off: cx }); cx += wl + sp;
    }
    const total = cx - sp;
    const x0 = anchor === 'middle' ? x - total / 2 : anchor === 'end' ? x - total : x;
    for (const w of words) { w.t.setAttribute('x', x0 + w.off); w.t.setAttribute('y', y); }
    el('rect', { x: x0 - size, y: y - size * 1.1, width: total + size * 2, height: size * 1.52 }, cp);
    return { g, words: words.map(w => w.n), size, x0, width: total };
  }
  const showWords = (ln, t, dur = 1.1, stagger = 0.075) => tl.to(ln.words, { y: 0, duration: dur, ease: 'power4.out', stagger }, t);
  const hideWords = (ln, t, dur = 0.65, stagger = 0.045) => tl.to(ln.words, { y: -ln.size * 1.45, duration: dur, ease: 'power3.in', stagger }, t);
  const star5 = (R, r) => { let d = ''; for (let i = 0; i < 10; i++) { const a = i / 10 * Math.PI * 2 - Math.PI / 2, k = i % 2 ? r : R; d += `${i ? 'L' : 'M'}${R1(Math.cos(a) * k)},${R1(Math.sin(a) * k)}`; } return d + 'Z'; };
  function sparkle(parent, size = 1) {
    const n = N(parent, { s: 0 });
    el('circle', { r: 120 * size, fill: glowWarm }, n.el);
    const rays = N(n.el);
    for (let i = 0; i < 4; i++) el('path', { d: `M0,${-150 * size} L${6 * size},0 L0,${150 * size} L${-6 * size},0 Z`, fill: '#FFF3CF', opacity: 0.75, transform: `rotate(${i * 45})` }, rays.el);
    n.rays = rays;
    return n;
  }
  function wreath(parent, x, y, r) {
    const g = el('g', { transform: `translate(${x},${y})` }, parent);
    for (let i = 0; i < 16; i++) leaf(g, { x: Math.cos(i / 16 * 6.283) * r, y: Math.sin(i / 16 * 6.283) * r, len: r * 0.75, w: r * 0.22, rot: i / 16 * 360 + 100, fill: i % 2 ? '#0E6B38' : '#13894A', vein: null });
    for (const a of [0.4, 2.1, 3.6, 5.0]) el('circle', { cx: Math.cos(a) * r, cy: Math.sin(a) * r, r: r * 0.13, fill: '#E3263A' }, g);
    el('path', { d: `M0,${r * 0.9} l${-r * 0.5},${-r * 0.3} l0,${r * 0.6} Z M0,${r * 0.9} l${r * 0.5},${-r * 0.3} l0,${r * 0.6} Z`, fill: '#D41E34' }, g);
    el('circle', { cx: 0, cy: r * 0.9, r: r * 0.14, fill: '#A8132A' }, g);
    return g;
  }
  function ornament(parent, x, y, r, color, shade) {
    const n = N(parent, { x, y });
    n.string = stroke(`M0,${-r - 10} L0,-900`, '#B49A6A', 2, n.el, { opacity: 0.9 });
    n.ball = N(n.el);
    el('circle', { r, fill: color }, n.ball.el);
    n.deco = N(n.ball.el);
    el('path', { d: `M${-r},0 A${r},${r} 0 0 0 ${r},0 A${r * 1.05},${r * 0.75} 0 0 1 ${-r},0 Z`, fill: shade, opacity: 0.5 }, n.deco.el);
    shine(n.deco.el, -r * 0.35, -r * 0.4, r * 0.24, r * 0.14, -35, 0.55);
    n.cap = N(n.el);
    el('rect', { x: -r * 0.28, y: -r - 12, width: r * 0.56, height: 16, rx: 4, fill: linGrad(uid('cap'), [[0, '#F6D98A'], [1, '#B98B2E']], { x1: 0, y1: 0, x2: 1, y2: 0 }) }, n.cap.el);
    el('circle', { cx: 0, cy: -r - 14, r: 5, fill: 'none', stroke: '#C9A24E', 'stroke-width': 2.5 }, n.cap.el);
    return n;
  }

  /* ================================================================ S1–S2 · Noite no pomar (0–23 s) */
  const s1 = scene(world, 1);
  const cam1 = camera(s1.w);
  const tilt = N(cam1.w, { y: 760 });
  const T = tilt.el;
  el('rect', { x: -500, y: -1400, width: 2920, height: 2900, fill: linGrad('skyN', [[0, '#040C1D'], [0.4, '#0A1C37'], [0.64, '#143651'], [0.8, '#245463'], [1, '#2C6068']]) }, T);
  const stars1 = new Stars(T, { seed: 31, n: 230, box: [-120, -1320, 2040, 560] });
  const moon = N(T, { x: 1730, y: 120 });
  el('circle', { r: 320, fill: radGrad('moonGlow', [[0, '#FFF1D0', 0.4], [0.3, '#DCE6EC', 0.12], [1, '#DCE6EC', 0]]) }, moon.el);
  el('circle', { r: 56, fill: radGrad('moonDisc', [[0, '#FFFCF2'], [1, '#F1E3C4']], { fx: 0.4, fy: 0.38 }) }, moon.el);
  for (const [cx, cy, r] of [[-16, -10, 9], [14, 12, 7], [8, -22, 5]]) el('circle', { cx, cy, r, fill: '#C9B48A', opacity: 0.16 }, moon.el);
  // far snowy hills with a sleeping village
  const farP = el('path', { d: 'M-300,700 C100,630 400,640 760,672 C1100,702 1400,620 1800,640 C2000,650 2150,660 2250,670 L2250,1300 L-300,1300 Z',
    fill: linGrad('farSnow', [[0, '#A7C0D4'], [1, '#7E9CB4']]) }, T);
  const gFar = groundFn(farP);
  for (let i = 0; i < 26; i++) { const x = -60 + i * 80 + ((i * 37) % 30); if (x > 300 && x < 520) continue; firTree(T, x, gFar(x) + 6, 46 + ((i * 29) % 30), { dark: '#163A42', mid: '#1C4650', snow: '#C9DAE6', seed: i }); }
  const village = el('g', {}, T);
  for (const [x0, n] of [[330, 6], [1520, 5]]) for (let k = 0; k < n; k++) {
    const x = x0 + k * 30 + (k % 2) * 6, y = gFar(x) - 6 - (k % 3) * 5;
    el('rect', { x: x - 11, y: y - 18, width: 22, height: 18, fill: '#2B3E4A' }, village);
    el('path', { d: `M${x - 14},${y - 18} L${x},${y - 30} L${x + 14},${y - 18} Z`, fill: '#E3EDF4' }, village);
    el('rect', { x: x - 4, y: y - 13, width: 7, height: 7, fill: '#FFC46B' }, village);
    el('circle', { cx: x, cy: y - 10, r: 12, fill: '#FFB347', opacity: 0.35, filter: blur4 }, village);
  }
  const snowBack = new Snow(T, { seed: 21, n: 170, box: [-60, -1300, 1980, 1140], r: [1.1, 2.6], v: [26, 56], opacity: 0.75 });
  // middle hill with a few snowy orange trees
  const midP = el('path', { d: 'M-300,820 C200,760 600,770 1000,800 C1400,830 1700,770 2250,790 L2250,1300 L-300,1300 Z', fill: linGrad('midSnow', [[0, '#DCE8F1'], [1, '#B6CADA']]) }, T);
  stroke('M-300,820 C200,760 600,770 1000,800 C1400,830 1700,770 2250,790', '#FFFFFF', 3, T, { opacity: 0.55 });
  const gMid = groundFn(midP);
  const midTrees = [[150, 92, 1.0], [420, 74, 0.9], [1690, 88, 1.0], [1890, 70, 0.9]].map(([x, R, k], i) =>
    new Tree(T, { x, y: gMid(x) + 6, h: R * 0.82, R, seed: 120 + i, clusters: 9, leaves: 22, leafLen: 15, leafW: 5.5, lean: 3, pal: PNF,
      shadow: 0.1, branches: 3, barkLines: false, snow: snowCap, sway: 0.5 * k }));
  // front knoll and the hero orange tree
  const frontP = el('path', { d: 'M-300,930 C300,880 700,890 1100,905 C1500,920 1800,890 2250,900 L2250,1300 L-300,1300 Z', fill: linGrad('frontSnow', [[0, '#F2F7FB'], [1, '#C8DAE7']]) }, T);
  const glitter = new Stars(T, { seed: 32, n: 70, box: [-100, 930, 2020, 1080], color: '#FFFFFF' });
  const treeGlow = N(T, { x: 1150, y: 600, o: 0 });
  el('circle', { r: 560, fill: radGrad('treeGlow', [[0, '#FFB858', 0.42], [0.4, '#FF9C38', 0.16], [1, '#FF9C38', 0]]) }, treeGlow.el);
  const treeA = new Tree(T, { x: 1150, y: 918, h: 225, R: 240, seed: 7, clusters: 15, leaves: 80, leafLen: 27, leafW: 9.5, lean: 8, pal: PN,
    shadowBlur: blur14, shadow: 0.28, snow: snowCap, sway: 0.75 });
  treeA.makeAnchors(9, 31);
  const garland = new Lights(T, { r: 5.5, glow: blur6, wire: '#0C2A1E' });
  const swagsRel = [[[-0.62, -0.42], [0.52, -0.16], 0.12], [[-0.8, 0.0], [0.74, 0.2], 0.14], [[-0.72, 0.38], [0.64, 0.52], 0.1]]
    .map(([a, b, sag]) => swag([a[0] * 240, a[1] * 240], [b[0] * 240, b[1] * 240], sag * 240, 30));
  const glowL = el('g', {}, T);
  const fruitL = el('g', {}, T);
  const fruits = treeA.fruitAnchors.map((a, i) => {
    const g = N(glowL, { s: 0 }); el('circle', { r: 64, fill: glowWarm }, g.el);
    const f = treeFruit(fruitL, 0, 0, 30, true); f.s = 1; f.k = i; f.glow = g;
    return f;
  });
  const topPy = Math.min(...treeA.cl.map(c => c.py - c.rc * 0.95));
  const star1 = N(T, { s: 0 });
  const starSpark = sparkle(star1.el, 1);
  el('path', { d: star5(50, 21), fill: linGrad('starG', [[0, '#FFF3B0'], [0.5, '#FFD34A'], [1, '#E8A21B']]), stroke: '#FFE58A', 'stroke-width': 3, 'stroke-linejoin': 'round' }, star1.el);
  const lightsK = { reveal: 0, on: 0 };
  const frontBank = el('path', { d: 'M-300,1010 C200,975 600,990 960,1000 C1300,1010 1600,985 2250,995 L2250,1400 L-300,1400 Z', fill: linGrad('bank1', [[0, '#FFFFFF'], [1, '#D5E3EE']]) }, T);
  for (const [x, h] of [[90, 120], [1830, 140], [1650, 80]]) firTree(T, x, 1040, h, { dark: '#0C3A2A', mid: '#124A36', seed: x });
  const snowFront = new Snow(s1.w, { seed: 22, n: 70, r: [2.6, 5.6], v: [60, 115], opacity: 0.85, filter: blur2 });
  const snowK = { a: 0 }, starsK = { a: 0 };
  const h1 = textLine(s1.w, 'O Natal chegou ao pomar.', { x: 960, y: 205, size: 96, fill: X.cream });
  const h2a = textLine(s1.w, 'Cada fruta', { x: 150, y: 470, size: 108, anchor: 'start', fill: X.cream });
  const h2b = textLine(s1.w, 'vira enfeite.', { x: 150, y: 590, size: 108, anchor: 'start', fill: X.gold });

  tl.to(starsK, { a: 1, duration: 3, ease: 'sine.inOut' }, 0.2);
  tl.to(snowK, { a: 1, duration: 3, ease: 'sine.inOut' }, 0.8);
  tl.to(tilt, { y: 0, duration: 4.9, ease: 'power2.inOut' }, bar(3) - 0.2);
  showWords(h1, 7.4);
  hideWords(h1, 12.3);
  const ZOOM = 1.4, crownY = treeA.ccy;
  tl.to(cam1, { x: 1300 - ZOOM * (1150 - 960), y: 600 - ZOOM * (crownY - 540), s: ZOOM, duration: 5.6, ease: 'power2.inOut' }, 12.3);
  tl.to(lightsK, { reveal: 1, duration: 3.8, ease: 'none' }, bar(7));
  const ON = bar(9);
  tl.to(lightsK, { on: 1, duration: 0.35, ease: 'power2.out' }, ON);
  tl.to(treeGlow, { o: 1, duration: 1.2, ease: 'sine.out' }, ON);
  fruits.forEach((f, i) => tl.to(f.glow, { s: 1, duration: 0.6, ease: 'back.out(2)' }, ON + 0.08 + i * 0.07));
  tl.to(star1, { s: 1, duration: 0.9, ease: 'back.out(2.2)' }, bar(10) - 0.12);
  tl.to(starSpark, { s: 1, duration: 0.5, ease: 'power2.out' }, bar(10) - 0.05);
  showWords(h2a, 19.0); showWords(h2b, 19.35);
  hideWords(h2a, 22.1); hideWords(h2b, 22.2);
  CUES.lightsOn = ON; CUES.star = bar(10);

  /* ---- S2 → S3: the star's glow floods the frame */
  const flash = N(top, { x: 1300, y: 210, s: 0 });
  el('circle', { r: 60, fill: radGrad('flashG', [[0, '#FFF7DE', 1], [0.55, '#FFE2A0', 1], [0.8, '#FFC95E', 0.7], [1, '#FFC23D', 0]]) }, flash.el);
  const SW3 = bar(11);
  tl.to(flash, { s: 62, duration: 0.75, ease: 'power2.in' }, SW3 - 0.72);
  tl.set(s1, { o: 0 }, SW3);
  tl.to(flash, { o: 0, duration: 0.9, ease: 'sine.out' }, SW3 + 0.03);

  /* ================================================================ S3 · Árvore de frutas (23–32 s) */
  const s3 = scene(world);
  el('rect', { width: W, height: H, fill: radGrad('bg3', [[0, '#106038'], [0.55, '#0A4528'], [1, '#05261A']], { cx: 0.64, cy: 0.5, r: 0.78 }) }, s3.w);
  const bokG = new Bokeh(s3.w, { seed: 41, n: 26, fill: radGrad('bokGold', [[0, '#FFE6A8', 0.9], [0.55, '#FFC23D', 0.4], [1, '#FFC23D', 0]]), box: [0, -120, 1920, 1200] });
  const bokR = new Bokeh(s3.w, { seed: 42, n: 9, fill: radGrad('bokRed', [[0, '#FFB0A0', 0.8], [0.55, '#E8453A', 0.35], [1, '#E8453A', 0]]), box: [0, -120, 1920, 1200] });
  const snow3 = new Snow(s3.w, { seed: 43, n: 90, r: [1.2, 3.2], v: [30, 70], opacity: 0.55 });
  const TX = 1330;
  const coneGlow = N(s3.w, { x: TX, y: 640, o: 0 });
  el('circle', { r: 520, fill: radGrad('coneGlow', [[0, '#FFC46B', 0.35], [0.5, '#FFB347', 0.12], [1, '#FFB347', 0]]) }, coneGlow.el);
  const baseCrate = N(s3.w, { x: TX, y: 1240 });
  crate(baseCrate.el, { w: 300, h: 120 });
  const firN = N(s3.w, { x: TX, y: 960, sy: 0 });
  const FH = 760, firW = FH * 0.36;
  firTree(el('g', { transform: `translate(${-TX},-960)` }, firN.el), TX, 960, FH, { dark: '#11683A', mid: '#168046', snow: '#2E9C5E', seed: 5 });
  const tiers = [0, 1, 2, 3].map(i => ({ ty: 960 - FH * 0.1 - i * FH * 0.21, tw: firW * (1 - i * 0.2) }));
  const coneG = el('g', {}, s3.w);
  const kinds = ['laranja', 'maca', 'uva', 'pera', 'morango', 'kiwi', 'cereja', 'limao', 'laranja', 'maca', 'uva', 'morango'];
  const rowsDef = [[0, 40, 5, 0.72], [0, 150, 3, 0.5], [1, 40, 4, 0.7], [1, 150, 2, 0.42], [2, 40, 3, 0.66], [3, 40, 2, 0.6]];
  const rnd3 = RNG(77);
  const coneFruits = [];
  let kk = 0;
  rowsDef.forEach(([ti, up, n, spread], i) => {
    const { ty, tw } = tiers[ti], y = ty - up, sc = 0.44 - ti * 0.03, land0 = bar(11, 1) + i * BEAT;
    CUES.treeRows.push(land0);
    for (let j = 0; j < n; j++) {
      const x = n === 1 ? TX : TX - tw * spread + j * (2 * tw * spread / (n - 1));
      const f = N(coneG, { x: TX + (rnd3() - 0.5) * 2200, y: 1250 + rnd3() * 200, s: 0, r: (rnd3() - 0.5) * 120 });
      f.spin = N(f.el); ART[kinds[kk++ % kinds.length]](f.spin.el);
      const t = land0 - 0.75 + j * 0.05;
      tl.to(f, { s: sc, duration: 0.5, ease: 'power2.out' }, t);
      tl.to(f, { x, duration: 0.75, ease: 'power2.out' }, t);
      tl.to(f, { y: y + (j % 2) * 10, duration: 0.75, ease: 'back.out(1.5)' }, t);
      tl.to(f, { r: (rnd3() - 0.5) * 16, duration: 0.75, ease: 'power2.out' }, t);
      f.ph = rnd3() * 6.283; f.land = t + 0.75;
      coneFruits.push(f);
    }
  });
  const coneLights = new Lights(s3.w, { r: 6, glow: blur6, wire: '#08301C' });
  const conePts = [];
  for (let i = 0; i < 3; i++) {
    const A = tiers[i], B = tiers[i + 1];
    const a0 = [i % 2 ? TX + A.tw * 0.86 : TX - A.tw * 0.86, A.ty - 95], b0 = [i % 2 ? TX - B.tw * 0.86 : TX + B.tw * 0.86, B.ty - 95];
    conePts.push(...swag(a0, b0, 34, 32));
  }
  const coneK = { reveal: 0, on: 0 };
  const topStar = N(s3.w, { x: TX, y: -220, s: 0.66 });
  const topSpark = sparkle(topStar.el, 1.1);
  ART.carambola(N(topStar.el).el);
  const l1 = textLine(s3.w, 'Frutas, verduras e legumes', { x: 140, y: 430, size: 50, weight: 500, fill: '#BFE6CC', anchor: 'start' });
  const l2 = textLine(s3.w, 'fresquinhos para', { x: 140, y: 545, size: 100, fill: X.cream, anchor: 'start' });
  const l3 = textLine(s3.w, 'a sua ceia.', { x: 140, y: 660, size: 100, fill: X.gold, anchor: 'start' });
  const bok3 = { a: 0 };

  tl.set(s3, { o: 1 }, SW3);
  tl.set(bgRect, { attr: { fill: '#05261A' } }, SW3);
  tl.to(bok3, { a: 1, duration: 2, ease: 'sine.inOut' }, SW3);
  tl.to(coneGlow, { o: 1, duration: 3, ease: 'sine.inOut' }, SW3 + 0.5);
  tl.to(baseCrate, { y: 1018, duration: 0.9, ease: 'soft' }, SW3 + 0.05);
  tl.to(firN, { sy: 1, duration: 1.1, ease: 'back.out(1.4)' }, SW3 + 0.2);
  showWords(l1, 24.0); showWords(l2, 24.3); showWords(l3, 24.6);
  tl.to(coneK, { reveal: 1, duration: 1.7, ease: 'none' }, bar(13));
  tl.to(coneK, { on: 1, duration: 0.35, ease: 'power2.out' }, bar(13, 2));
  tl.to(topStar, { y: tiers[3].ty - FH * 0.36 + 6, duration: 0.85, ease: 'back.out(1.6)' }, bar(14) - 0.7);
  tl.to(topSpark, { s: 1, duration: 0.5, ease: 'power2.out' }, bar(14) - 0.05);
  CUES.coneLights = bar(13, 2); CUES.topStar = bar(14) + 0.1;
  hideWords(l1, 31.2); hideWords(l2, 31.25); hideWords(l3, 31.3);

  /* ---- S3 → S4: a snowy pine passes right in front of the camera */
  const pine = N(top, { x: 2700, y: 0 });
  el('rect', { x: 0, y: -100, width: 2600, height: 1300, fill: '#061611' }, pine.el);
  firTree(pine.el, 0, 1500, 1700, { dark: '#061611', mid: '#0A1F17', snow: '#DDE8F0', seed: 3 });
  firTree(pine.el, 2600, 1450, 1650, { dark: '#061611', mid: '#0A1F17', snow: '#DDE8F0', seed: 4 });
  const SW4 = bar(15);
  tl.to(pine, { x: -3500, duration: 1.9, ease: 'sine.inOut' }, SW4 - 0.95);
  tl.set(s3, { o: 0 }, SW4);

  /* ================================================================ S4 · Levamos o Natal até você (32–41.5 s) */
  const s4 = scene(world);
  const cam4 = camera(s4.w);
  const C4 = cam4.w;
  el('rect', { width: W, height: H, fill: linGrad('sky4', [[0, '#050F24'], [0.45, '#0F2A46'], [0.75, '#22506A'], [1, '#2D6270']]) }, C4);
  const stars4 = new Stars(C4, { seed: 33, n: 150, box: [0, 0, 1920, 620] });
  const moon4 = N(C4, { x: 1740, y: 130 });
  el('circle', { r: 260, fill: 'url(#moonGlow)' }, moon4.el);
  el('circle', { r: 48, fill: 'url(#moonDisc)' }, moon4.el);
  const far4 = N(C4);
  let fd = 'M-960,720';
  for (let x = -960; x < 2900; x += 480) fd += ` Q${x + 240},${x % 960 === 0 ? 620 : 668} ${x + 480},720`;
  el('path', { d: fd + ' L2900,1100 L-960,1100 Z', fill: linGrad('far4', [[0, '#9FB9CE'], [1, '#7A98B1']]) }, far4.el);
  // town: houses and lit firs sliding past
  const TOWN_SPAN = 3000;
  const townG = el('g', {}, C4);
  const townLights = new Lights(C4, { r: 4.2, glow: blur4, wire: '#1A1A1A' });
  const walls = ['#7C4E3A', '#56707F', '#9A7A50', '#6A5674', '#7F5B45'], roofs = ['#3A2626', '#2D3A44', '#3E2F25', '#33283A', '#2F2A28'];
  function house(parent, x, y, w, h, k) {
    const g = el('g', {}, parent), bulbs = [];
    const rh = h * 0.55;
    el('rect', { x: x - w / 2, y: y - h, width: w, height: h, fill: walls[k % 5] }, g);
    el('rect', { x: x + w * 0.18, y: y - h, width: w * 0.32, height: h, fill: '#000', opacity: 0.12 }, g);
    el('rect', { x: x + w * 0.18, y: y - h - rh * 0.9, width: w * 0.12, height: rh * 0.6, fill: '#4A3A34' }, g);
    el('rect', { x: x + w * 0.16, y: y - h - rh * 0.95, width: w * 0.16, height: 12, rx: 6, fill: '#F4F8FB' }, g);
    el('path', { d: `M${x - w / 2 - 22},${y - h + 2} L${x},${y - h - rh} L${x + w / 2 + 22},${y - h + 2} Z`, fill: roofs[k % 5] }, g);
    el('path', { d: `M${x - w / 2 - 26},${y - h + 4} L${x},${y - h - rh - 10} L${x + w / 2 + 26},${y - h + 4} L${x + w / 2 + 12},${y - h + 14} Q${x + w * 0.3},${y - h + 2} ${x + w * 0.2},${y - h - rh * 0.25} L${x},${y - h - rh + 14} L${x - w * 0.22},${y - h - rh * 0.2} Q${x - w * 0.32},${y - h + 6} ${x - w / 2 - 10},${y - h + 14} Z`, fill: '#F2F7FB' }, g);
    const ww = w * 0.2, wh = h * 0.3;
    for (const wx of k % 2 ? [x - w * 0.27, x + w * 0.27] : [x - w * 0.28, x, x + w * 0.28]) {
      el('rect', { x: wx - ww * 0.9, y: y - h * 0.72 - wh * 0.3, width: ww * 1.8, height: wh * 1.6, fill: '#FFB347', opacity: 0.4, filter: blur14 }, g);
      el('rect', { x: wx - ww / 2, y: y - h * 0.72, width: ww, height: wh, fill: linGrad(uid('win'), [[0, '#FFE7A8'], [1, '#FFB04A']]) }, g);
      stroke(`M${wx},${y - h * 0.72} L${wx},${y - h * 0.72 + wh} M${wx - ww / 2},${y - h * 0.72 + wh / 2} L${wx + ww / 2},${y - h * 0.72 + wh / 2}`, '#5A3A22', 3, g);
      el('rect', { x: wx - ww / 2 - 4, y: y - h * 0.72 + wh - 2, width: ww + 8, height: 7, rx: 3, fill: '#F2F7FB' }, g);
    }
    if (k % 3 === 0) wreath(g, x - w * 0.02, y - h * 0.3, 13);
    for (let i = 0; i <= 8; i++) bulbs.push([x - w / 2 - 20 + i * (w / 2 + 20) / 8, y - h + 6 - i * (rh - 4) / 8]);
    for (let i = 1; i <= 8; i++) bulbs.push([x + i * (w / 2 + 20) / 8, y - h - rh + 6 + i * (rh - 4) / 8]);
    return { g, bulbs };
  }
  const town = [];
  for (let i = 0; i < 9; i++) {
    const x0 = -200 + i * (TOWN_SPAN / 9), g = el('g', {}, townG);
    if (i % 3 === 2) {
      const f = firTree(g, x0, 862, 170 + (i % 2) * 30, { dark: '#0D3A2A', mid: '#124A36', lights: true, seed: i });
      town.push({ x0, g, bulbs: f.bulbs });
    } else town.push(Object.assign({ x0 }, house(g, x0, 864, 210 + (i % 3) * 30, 150 + (i % 2) * 24, i)));
  }
  // the house where the truck stops (its window is where the camera goes)
  const heroHouse = N(C4);
  const HH = house(heroHouse.el, 0, 866, 300, 210, 1);
  const heroLights = new Lights(heroHouse.el, { r: 4.6, glow: blur4, wire: '#1A1A1A' });
  const WIN = [-300 * 0.28, 866 - 210 * 0.72 + 210 * 0.15];       // centre of its left window
  el('rect', { x: -10, y: 862, width: W + 20, height: 30, fill: '#E8F1F7' }, C4);
  el('rect', { x: -10, y: 885, width: W + 20, height: 105, fill: linGrad('road4', [[0, '#A9BDCD'], [1, '#8199AD']]) }, C4);
  const tracks = N(C4);
  for (let x = -200; x < 2300; x += 140) for (const y of [918, 958]) el('rect', { x, y, width: 90 + (x % 3) * 10, height: 7, rx: 3, fill: '#6F879B', opacity: 0.55 }, tracks.el);
  const LAMP_SPAN = 2240;
  const lamps = [0, 1, 2, 3].map(i => {
    const n = N(C4); const x0 = 260 + i * 560;
    el('path', { d: 'M-70,-150 L70,-150 L190,105 L-190,105 Z', transform: 'translate(0,-150)', fill: linGrad(uid('cone'), [[0, '#FFDFA0', 0.32], [1, '#FFDFA0', 0]]), filter: blur6 }, n.el);
    el('rect', { x: -6, y: -300, width: 12, height: 300, rx: 5, fill: '#1C262C' }, n.el);
    el('path', { d: 'M0,-298 Q0,-322 30,-322 L36,-322', fill: 'none', stroke: '#1C262C', 'stroke-width': 8 }, n.el);
    el('circle', { cx: 36, cy: -308, r: 150, fill: radGrad(uid('lg'), [[0, '#FFE3A6', 0.55], [0.3, '#FFD089', 0.18], [1, '#FFD089', 0]]) }, n.el);
    el('path', { d: 'M20,-322 L52,-322 L46,-300 L26,-300 Z', fill: '#26343C' }, n.el);
    el('circle', { cx: 36, cy: -300, r: 9, fill: '#FFF1C9' }, n.el);
    el('rect', { x: 18, y: -330, width: 36, height: 9, rx: 4, fill: '#F2F7FB' }, n.el);
    n.x0 = x0; n.y = 990;
    return n;
  });
  const trk = xmasTruck(C4, -800, 968);
  trk.n.s = 0.95;
  const bank4 = N(C4);
  el('path', { d: (() => { let d = 'M-300,1010'; for (let x = -300; x <= 2700; x += 150) d += ` Q${x + 75},${985 + (x % 300 === 0 ? -10 : 8)} ${x + 150},1008`; return d + ' L2700,1200 L-300,1200 Z'; })(), fill: linGrad('bank4', [[0, '#FFFFFF'], [1, '#CFDEEA']]) }, bank4.el);
  for (let x = -200; x < 2600; x += 380) firTree(bank4.el, x, 1090, 120 + (x % 3) * 20, { dark: '#0B3427', mid: '#104231', seed: x + 9 });
  const snow4a = new Snow(C4, { seed: 51, n: 150, r: [1.2, 2.8], v: [30, 60], opacity: 0.8 });
  const snow4b = new Snow(s4.w, { seed: 52, n: 60, r: [2.8, 6], v: [60, 110], opacity: 0.85, filter: blur2 });
  const warm4 = N(top, { o: 0 });
  el('rect', { width: W, height: H, fill: '#FFC87A' }, warm4.el);
  const h4 = textLine(s4.w, 'Levamos o Natal até você.', { x: 960, y: 190, size: 96, fill: X.cream });

  // speed profile: cruise, then brake to a stop in front of the house
  const V = 430, T0 = SW4 - 0.3, TB = 38.7, TS = 40.4;
  const dist = [];
  for (let i = 0, d = 0; i <= 6000; i++) {
    const t = T0 + i / 600;
    const v = t < TB ? V : t < TS ? V * (1 - ((t - TB) / (TS - TB)) ** 2 * (3 - 2 * (t - TB) / (TS - TB))) : 0;
    dist.push(d); d += v / 600;
  }
  const driveD = t => { if (t <= T0) return 0; const f = Math.min(dist.length - 1, (t - T0) * 600), i = Math.floor(f); return dist[i] + (dist[Math.min(dist.length - 1, i + 1)] - dist[i]) * (f - i); };
  const D_END = driveD(42), HX0 = 1480 + 0.75 * D_END;
  const TRUCK_X = 760;

  tl.set(s4, { o: 1 }, SW4);
  tl.set(bgRect, { attr: { fill: '#07162B' } }, SW4);
  tl.to(trk.n, { x: TRUCK_X, duration: 2.6, ease: 'power3.out' }, SW4 - 0.1);
  showWords(h4, 33.7);
  hideWords(h4, 39.6);
  tl.to(trk.brake, { o: 1, duration: 0.3, ease: 'none' }, TB);
  tl.to(trk.brake, { o: 0.5, duration: 0.4, ease: 'none' }, TS + 0.2);
  // camera flies into the lit window of the house
  const ZW = 3.4, wxs = HX0 - 0.75 * D_END + WIN[0], wys = WIN[1];
  tl.to(cam4, { x: 960 - ZW * (wxs - 960), y: 540 - ZW * (wys - 540), s: ZW, duration: 1.3, ease: 'power2.in' }, 40.25);
  tl.to(warm4, { o: 1, duration: 0.55, ease: 'power1.in' }, 41.0);
  const SW5 = bar(19);
  tl.set(s4, { o: 0 }, SW5);
  tl.to(warm4, { o: 0, duration: 0.9, ease: 'sine.out' }, SW5 + 0.02);
  CUES.truckIn = SW4; CUES.truckStop = TS;

  /* ================================================================ S5 · A ceia (41.5–50.8 s) */
  const s5 = scene(world);
  const cam5 = camera(s5.w);
  const C5 = cam5.w;
  el('rect', { width: W, height: H, fill: linGrad('wall5', [[0, '#2C150B'], [0.5, '#4C2614'], [1, '#2A140A']]) }, C5);
  // window with the snowy night outside
  const winG = el('g', {}, C5);
  el('rect', { x: 150, y: 90, width: 470, height: 400, rx: 10, fill: linGrad('night5', [[0, '#0A1D38'], [1, '#2A5A6C']]) }, winG);
  const wclip = uid('wc');
  el('rect', { x: 150, y: 90, width: 470, height: 400 }, el('clipPath', { id: wclip }, defs));
  const winSnowG = el('g', { 'clip-path': `url(#${wclip})` }, winG);
  el('circle', { cx: 520, cy: 170, r: 30, fill: 'url(#moonDisc)' }, winSnowG);
  for (let x = 140; x < 640; x += 70) firTree(winSnowG, x, 520, 110 + (x % 3) * 18, { dark: '#123A33', mid: '#18463D', snow: '#D3E2EC', seed: x });
  const snow5 = new Snow(winSnowG, { seed: 61, n: 60, box: [140, 80, 630, 500], r: [1.4, 3.2], v: [30, 60], opacity: 0.9 });
  stroke('M385,90 L385,490 M150,290 L620,290', '#5A3A24', 14, winG);
  el('rect', { x: 150, y: 90, width: 470, height: 400, rx: 10, fill: 'none', stroke: '#6B4529', 'stroke-width': 22 }, winG);
  el('rect', { x: 130, y: 488, width: 510, height: 24, rx: 6, fill: '#7A5032' }, winG);
  wreath(winG, 385, 290, 46);
  const bok5 = new Bokeh(C5, { seed: 62, n: 22, fill: radGrad('bok5', [[0, '#FFE3A6', 0.9], [0.55, '#FFB347', 0.4], [1, '#FFB347', 0]]), box: [650, -60, 1920, 620] });
  const tree5 = el('g', { filter: blur2 }, C5);
  const f5 = firTree(tree5, 1660, 780, 600, { dark: '#0C3A2A', mid: '#114A35', snow: '#1A5A40', lights: true, seed: 8 });
  const tree5Lights = new Lights(tree5, { r: 7, glow: blur6, wire: '#0A2A1E' });
  // table
  el('path', { d: 'M-200,640 L2120,640 L2300,1100 L-380,1100 Z', fill: linGrad('cloth', [[0, '#F6ECDD'], [1, '#DCC9AC']]) }, C5);
  el('path', { d: 'M780,640 L1140,640 L1330,1100 L590,1100 Z', fill: linGrad('runner', [[0, '#B51D2C'], [1, '#86111F']]) }, C5);
  stroke('M786,640 L598,1100 M1134,640 L1322,1100', '#E8B54A', 5, C5, { opacity: 0.8 });
  for (const x of [60, 1860]) { const g = el('g', {}, C5); for (let i = 0; i < 9; i++) leaf(g, { x, y: 880, len: 70, w: 9, rot: -180 + i * 22 + (x > 960 ? 0 : 0), fill: i % 2 ? '#0E6B38' : '#13894A', vein: null }); }
  for (const [x, y, r, c, sh] of [[120, 905, 30, '#C8172E', '#8A0E1F'], [190, 935, 24, '#E8B54A', '#B07F1E'], [1800, 905, 30, '#E8B54A', '#B07F1E'], [1740, 940, 22, '#C8172E', '#8A0E1F']]) {
    el('circle', { cx: x, cy: y, r, fill: c }, C5); el('path', { d: `M${x - r},${y} A${r},${r} 0 0 0 ${x + r},${y} Z`, fill: sh, opacity: 0.45 }, C5); shine(C5, x - r * 0.35, y - r * 0.4, r * 0.24, r * 0.14, -35, 0.5);
  }
  const plateY = 780;
  el('ellipse', { cx: 960, cy: plateY + 22, rx: 330, ry: 66, fill: '#1A0A04', opacity: 0.3, filter: blur14 }, C5);
  el('ellipse', { cx: 960, cy: plateY, rx: 315, ry: 78, fill: linGrad('plate', [[0, '#FFFFFF'], [1, '#D9DEE2']]) }, C5);
  el('ellipse', { cx: 960, cy: plateY - 6, rx: 258, ry: 56, fill: '#EEF1F3' }, C5);
  const dish = [['abacaxi', 960, 560, 1.3], ['uva', 790, 662, 1.05], ['pera', 715, 712, 0.8], ['maca', 1170, 672, 0.82], ['laranja', 1075, 690, 0.8],
    ['laranja', 870, 716, 0.8], ['laranja', 1235, 728, 0.72], ['laranja', 990, 740, 0.82], ['kiwi', 775, 772, 0.62], ['cereja', 1130, 760, 0.72], ['morango', 900, 790, 0.62], ['morango', 1050, 800, 0.6]];
  const dishN = dish.map(([k, x, y, s], i) => {
    const n = N(C5, { x, y: y - 900, s, o: 1 }); ART[k](n.el);
    const t = bar(19, 1) + i * BEAT * 0.5;
    tl.to(n, { y, duration: 0.6, ease: 'bounce.out' }, t - 0.6);
    CUES.ceia.push(t - 0.25);
    return n;
  });
  const candles = [[470, 760], [1450, 760]].map(([x, y]) => {
    const n = N(C5, { x, y });
    el('ellipse', { cx: 0, cy: 18, rx: 60, ry: 14, fill: '#1A0A04', opacity: 0.3, filter: blur6 }, n.el);
    el('path', { d: 'M-46,14 Q0,30 46,14 L34,-4 Q0,6 -34,-4 Z', fill: linGrad(uid('br'), [[0, '#F3D07A'], [1, '#A77A22']], { x1: 0, y1: 0, x2: 1, y2: 0 }) }, n.el);
    el('rect', { x: -9, y: -70, width: 18, height: 70, fill: '#B88E35' }, n.el);
    el('rect', { x: -22, y: -250, width: 44, height: 186, rx: 6, fill: linGrad(uid('cd'), [[0, '#FFF8EA'], [0.6, '#F3E4C6'], [1, '#D9C29A']], { x1: 0, y1: 0, x2: 1, y2: 0 }) }, n.el);
    stroke('M0,-250 L0,-262', '#2B1A10', 3, n.el);
    n.glow = el('circle', { cx: 0, cy: -290, r: 240, fill: radGrad(uid('cg'), [[0, '#FFD58A', 0.55], [0.3, '#FFB347', 0.18], [1, '#FFB347', 0]]) }, n.el);
    n.flame = N(n.el, { x: 0, y: -262 });
    el('path', { d: 'M0,0 C-14,-12 -12,-34 0,-58 C12,-34 14,-12 0,0 Z', fill: linGrad(uid('fl'), [[0, '#FFF6D0'], [0.5, '#FFD15A'], [1, '#FF8A1F']], { x1: 0, y1: 1, x2: 0, y2: 0 }) }, n.flame.el);
    el('path', { d: 'M0,-4 C-6,-10 -5,-22 0,-32 C5,-22 6,-10 0,-4 Z', fill: '#FFFFFF', opacity: 0.7 }, n.flame.el);
    return n;
  });
  const h5 = textLine(s5.w, 'Uma ceia cheia de sabor.', { x: 1270, y: 260, size: 90, fill: X.cream });
  const bok5K = { a: 0 };
  tl.set(s5, { o: 1 }, SW5);
  tl.to(bok5K, { a: 1, duration: 1.5, ease: 'sine.inOut' }, SW5);
  tl.to(cam5, { s: 1.06, y: 520, duration: 9.3, ease: 'sine.inOut' }, SW5);
  showWords(h5, 42.6);
  hideWords(h5, 49.5);

  /* ---- S5 → S6: the candle light opens onto the greeting card */
  const SW6 = bar(23);
  const bloom = N(top, { x: 0, y: 0, s: 0 });
  el('circle', { r: 50, fill: radGrad('bloomG', [[0, C.paper, 1], [0.6, C.paper, 1], [0.82, '#FFE7B5', 0.8], [1, '#FFD58A', 0]]) }, bloom.el);
  tl.to(bloom, { s: 70, duration: 0.8, ease: 'power2.in' }, SW6 - 0.78);
  tl.set(s5, { o: 0 }, SW6);
  tl.set(bloom, { o: 0 }, SW6 + 0.05);
  tl.to(vignette, { o: 0, duration: 0.6, ease: 'sine.inOut' }, SW6 - 0.5);

  /* ================================================================ S6 · Feliz Natal + logo original (50.8–60 s) */
  const s6 = scene(world);
  el('rect', { width: W, height: H, fill: C.paper }, s6.w);
  const endCard = N(s6.w, { x: 960, y: 540 });
  const ec = el('g', { transform: 'translate(-960,-540)' }, endCard.el);
  // pine garland across the top (kept above the logo image, which starts at y = LY)
  const garG = N(ec, { y: -200 });
  const gy = x => 16 + 92 * Math.sin(Math.PI * (x + 60) / 2040);
  const rndG = RNG(99);
  const needles = [[], [], []];
  for (let i = 0; i < 1500; i++) {
    const x = -60 + rndG() * 2040, y = gy(x) + (rndG() - 0.5) * 46, a = rndG() * Math.PI * 2, L = 16 + rndG() * 22;
    needles[i % 3].push(`M${R1(x)} ${R1(y)}L${R1(x + Math.cos(a) * L)} ${R1(y + Math.sin(a) * L)}`);
  }
  ['#0B4A2C', '#12643A', '#1C7E49'].forEach((c, i) => el('path', { d: needles[i].join(''), stroke: c, 'stroke-width': 3.4, 'stroke-linecap': 'round', fill: 'none' }, garG.el));
  const garLights = new Lights(garG.el, { r: 6, glow: blur6, wire: '#0B3A22' });
  const garPts = [];
  for (let x = -40; x <= 1960; x += 64) garPts.push([x, gy(x) + 10 * Math.sin(x * 0.02)]);
  const hangers = [[170, 36, '#C8172E', '#8A0E1F', 150], [400, 28, '#E8B54A', '#B07F1E', 120], [1520, 30, '#FE6902', '#C24E00', 130], [1760, 36, '#C8172E', '#8A0E1F', 160]]
    .map(([x, r, c, sh, len]) => { const o = ornament(garG.el, x, gy(x) + len, r, c, sh); o.string.setAttribute('d', `M0,${-r - 10} L0,${-len}`); o.ph = x; return o; });
  const corners = [[120, 1], [1800, -1]].map(([x, flip]) => {
    const cn = N(ec, { x, y: 1010, s: 0 });
    const g = el('g', { transform: `scale(${flip},1)` }, cn.el);
    for (let i = 0; i < 7; i++) leaf(g, { x: 0, y: 0, len: 90, w: 22, rot: -170 + i * 22, fill: i % 2 ? '#0E6B38' : '#13894A', vein: '#5FB37A' });
    for (const [bx, by] of [[30, -20], [50, -4], [22, 4]]) el('circle', { cx: bx, cy: by, r: 11, fill: '#D41E34' }, g);
    return cn;
  });
  // three ornaments drop in, then become the parts of the original logo
  const orn = [[820, 330, C.orange, '#C24E00'], [1000, 300, C.green, '#047A3A'], [1150, 350, C.greenShade, '#035C2C']].map(([x, y, c, sh], i) => {
    const o = ornament(ec, x, y - 700, 60, c, sh); o.hy = y; o.i = i; return o;
  });
  const logoG = el('g', { transform: `translate(${LX},${LY})` }, ec);
  const mk = id => el('mask', { id, maskUnits: 'userSpaceOnUse', x: -200, y: -200, width: 1000, height: 1000 }, defs);
  const vf = el('linearGradient', { id: 'vfeather', x1: 0, y1: 0, x2: 0, y2: 1 }, defs);
  el('stop', { offset: 0, 'stop-color': '#fff', 'stop-opacity': 0 }, vf); el('stop', { offset: 1, 'stop-color': '#fff', 'stop-opacity': 1 }, vf);
  const mStem = mk('mStem');
  const stemSolid = el('rect', { x: 0, y: 600, width: 560, height: 700, fill: '#fff' }, mStem);
  const stemFeather = el('rect', { x: 0, y: 560, width: 560, height: 40, fill: 'url(#vfeather)' }, mStem);
  const rf = el('radialGradient', { id: 'rfeather' }, defs);
  el('stop', { offset: 0.78, 'stop-color': '#fff', 'stop-opacity': 1 }, rf); el('stop', { offset: 1, 'stop-color': '#fff', 'stop-opacity': 0 }, rf);
  const leafMask = (id, b) => el('circle', { cx: b[0] + 6, cy: b[1] + 4, r: 0, fill: 'url(#rfeather)' }, mk(id));
  const mLeafT = leafMask('mLeafT', LOGO.leafTop.base), mLeafB = leafMask('mLeafB', LOGO.leafBottom.base);
  const cresSector = el('path', { d: '', fill: '#fff' }, mk('mCres'));
  const part = (name, mask) => {
    const n = N(logoG, { o: mask ? 1 : 0 });
    el('image', { href: `assets/logo/part-${name}.png`, x: 0, y: 0, width: LOGO.size, height: LOGO.size }, el('g', mask ? { mask: `url(#${mask})` } : {}, n.el));
    return n;
  };
  const pStem = part('stem', 'mStem'), pLeafT = part('leafTop', 'mLeafT'), pLeafB = part('leafBottom', 'mLeafB');
  const pCres = part('crescent', 'mCres'), pOrange = part('orange', null);
  const fullLogo = N(logoG, { o: 0 });
  el('image', { href: 'assets/logo/logo-full.png', x: 0, y: 0, width: LOGO.size, height: LOGO.size }, fullLogo.el);
  const rev = { stem: 0, lt: 0, lb: 0, cres: 0 };
  // "Feliz Natal" written left to right
  const fn = el('text', { x: 960, y: 772, 'text-anchor': 'middle', 'font-family': '"Great Vibes", cursive', 'font-size': 150, fill: X.red }, ec);
  fn.textContent = 'Feliz Natal';
  const fnW = fn.getComputedTextLength();
  const hf = el('linearGradient', { id: 'hfeather', x1: 0, y1: 0, x2: 1, y2: 0 }, defs);
  el('stop', { offset: 0, 'stop-color': '#fff', 'stop-opacity': 1 }, hf); el('stop', { offset: 1, 'stop-color': '#fff', 'stop-opacity': 0 }, hf);
  const mWrite = el('mask', { id: 'mWrite', maskUnits: 'userSpaceOnUse', x: 0, y: 0, width: W, height: H }, defs);
  const wSolid = el('rect', { x: 960 - fnW / 2 - 60, y: 560, width: 0, height: 300, fill: '#fff' }, mWrite);
  const wFeather = el('rect', { x: 960 - fnW / 2 - 60, y: 560, width: 90, height: 300, fill: 'url(#hfeather)' }, mWrite);
  fn.setAttribute('mask', 'url(#mWrite)');
  const writeK = { p: 0 };
  const distT = el('text', { x: 973, y: 842, 'text-anchor': 'middle', 'font-family': 'Outfit', 'font-weight': 600, 'font-size': 34, 'letter-spacing': 26, fill: C.greenShade, opacity: 0 }, ec);
  distT.textContent = 'POMAR DISTRIBUIDORA';
  const tag = textLine(ec, 'Boas festas e um próspero Ano Novo!', { x: 960, y: 900, size: 34, weight: 400, fill: C.sub, dot: null });

  tl.set(s6, { o: 1 }, SW6);
  tl.set(bgRect, { attr: { fill: C.paper } }, SW6);
  tl.to(garG, { y: 0, duration: 1.2, ease: 'soft' }, SW6 - 0.1);
  corners.forEach((c, i) => tl.to(c, { s: 1, duration: 0.8, ease: 'back.out(1.8)' }, SW6 + 0.25 + i * 0.12));
  orn.forEach((o, i) => tl.to(o, { y: o.hy, duration: 1.1, ease: 'back.out(1.3)' }, SW6 + 0.1 + i * 0.12));
  const CR = 150, cAng = a => [OX + CR * Math.cos(a * Math.PI / 180), OY + CR * Math.sin(a * Math.PI / 180)];
  const A0 = LOGO.crescent.a0 - 8, A1 = LOGO.crescent.a1 + 6;
  const [c2x, c2y] = cAng(A0);
  const stemBase = [LX + (LOGO.stem[0] + LOGO.stem[2]) / 2, LY + LOGO.stem[3] - 10];
  const M0 = 52.0, MD = 1.3;
  orn.forEach(o => { tl.to(o.string, { opacity: 0, duration: 0.3, ease: 'none' }, M0 - 0.1); tl.to(o.cap, { s: 0, duration: 0.35, ease: 'back.in(2)' }, M0); tl.to(o.deco, { o: 0, duration: MD * 0.8, ease: 'sine.inOut' }, M0 + 0.1); });
  tl.to(orn[0], { x: OX, y: OY, s: LOGO.or / 60, duration: MD, ease: 'power3.inOut' }, M0);
  tl.to(orn[1], { x: c2x, y: c2y, s: 0.34, duration: MD, ease: 'power3.inOut' }, M0 + 0.06);
  tl.to(orn[2], { x: stemBase[0], y: stemBase[1], s: 0.3, duration: MD, ease: 'power3.inOut' }, M0 + 0.12);
  const RV = M0 + MD;
  tl.to(pOrange, { o: 1, duration: 0.3, ease: 'none' }, RV - 0.05);
  tl.set(orn[0], { o: 0 }, RV + 0.3);
  tl.to(rev, { cres: 1, duration: 1.35, ease: 'power2.inOut' }, RV + 0.05);
  tl.to(orn[1], { s: 0, duration: 0.3, ease: 'power2.in' }, RV + 1.1);
  tl.to(rev, { stem: 1, duration: 1.05, ease: 'power2.out' }, RV + 0.12);
  tl.to(orn[2], { s: 0, duration: 0.4, ease: 'power2.in' }, RV + 0.12);
  tl.to(rev, { lt: 1, duration: 0.7, ease: 'power2.out' }, RV + 0.75);
  tl.to(rev, { lb: 1, duration: 0.7, ease: 'power2.out' }, RV + 0.9);
  const DONE = RV + 1.65;
  tl.set(fullLogo, { o: 1 }, DONE);
  tl.set([pStem, pLeafT, pLeafB, pCres, pOrange], { o: 0 }, DONE + 0.02);
  tl.to(writeK, { p: 1, duration: 1.7, ease: 'power1.inOut' }, bar(24, 1.6));
  tl.to(distT, { attr: { 'letter-spacing': 12, x: 966 }, opacity: 1, duration: 1.5, ease: 'power3.out' }, bar(25) - 0.1);
  showWords(tag, bar(25, 1.5), 1.1, 0.07);
  tl.to(endCard, { s: 1.03, duration: DUR - DONE, ease: 'sine.inOut' }, DONE);
  tl.set({}, {}, DUR);
  Object.assign(CUES, { logoDone: DONE, write: bar(24, 1.6), merge: M0, sw3: SW3, sw4: SW4, sw5: SW5, sw6: SW6 });

  /* ================================================================ per-frame procedural state */
  const lerp = (a, b, k) => a + (b - a) * k;
  const wrap = (v, span, off) => ((((v + off) % span) + span) % span) - off;
  function update(t) {
    const vis = n => n.o > 0.002;
    if (vis(s1)) {
      stars1.draw(t, starsK.a);
      snowBack.draw(t, { alpha: snowK.a }); snowFront.draw(t, { alpha: snowK.a });
      glitter.draw(t * 0.7, 0.9);
      midTrees.forEach(tr => tr.update(t));
      treeA.update(t);
      fruits.forEach(f => { const [x, y] = treeA.anchorXY(f.k, t); f.x = x; f.y = y; f.ar = 4 * wind(x, t) - 2; f.glow.x = x; f.glow.y = y; f.glow.as = 0.08 * Math.sin(t * 3 + f.k); });
      const all = [];
      swagsRel.forEach((pts, si) => pts.forEach(([px, py], i) => all.push(treeA.swayAt(px, py, t, si + i * 0.05))));
      garland.draw(all, t, { on: lightsK.on, reveal: lightsK.reveal, wireD: polyD(all.slice(0, Math.floor(all.length * lightsK.reveal))) });
      const [sx, sy] = treeA.swayAt(0, topPy - 26, t, 0.5);
      star1.x = sx; star1.y = sy; star1.ar = 3 * Math.sin(t * 1.3);
      starSpark.rays.r = t * 25; starSpark.as = 0.1 * Math.sin(t * 4);
    }
    if (vis(s3)) {
      bokG.draw(t, bok3.a); bokR.draw(t, bok3.a); snow3.draw(t);
      coneFruits.forEach(f => { f.ay = t > f.land ? 3 * Math.sin(t * 1.8 + f.ph) : 0; f.spin.r = t > f.land ? 3 * Math.sin(t * 1.2 + f.ph) : 0; });
      coneLights.draw(conePts, t, { on: coneK.on, reveal: coneK.reveal, wireD: polyD(conePts.slice(0, Math.floor(conePts.length * coneK.reveal))) });
      topSpark.rays.r = t * 25; topStar.ar = 4 * Math.sin(t * 1.5);
    }
    if (vis(s4)) {
      const d = driveD(t);
      stars4.draw(t);
      far4.x = -((d * 0.08) % 960);
      const bulbs = [];
      town.forEach(h => { const x = wrap(h.x0 - d * 0.35, TOWN_SPAN, 300) - h.x0; h.g.setAttribute('transform', `translate(${R1(x)},0)`); h.bulbs.forEach(([bx, by]) => bulbs.push([bx + x, by])); });
      townLights.draw(bulbs, t, { on: 1 });
      heroHouse.x = HX0 - 0.75 * d;
      heroLights.draw(HH.bulbs, t, { on: 1 });
      tracks.x = -(d % 140);
      lamps.forEach(l => { l.x = wrap(l.x0 - d, LAMP_SPAN, 160); l.y = 888; });
      bank4.x = -((d * 1.3) % 300);
      snow4a.draw(t, { scroll: d * 0.5 }); snow4b.draw(t, { scroll: d * 1.2 });
      const roll = (d + (trk.n.x - TRUCK_X)) / (2 * Math.PI * 54 * trk.n.s) * 360;
      trk.wheels.forEach(w => { w.r = roll; });
      const moving = d < D_END - 1 ? 1 : 0;
      trk.body.ay = moving * (Math.sin(t * 2 * Math.PI * 1.7) * 1.2 + Math.sin(t * 2 * Math.PI * 4.1) * 0.4);
      trk.lights.draw(trk.bulbs, t, { on: 1 });
    }
    if (vis(s5)) {
      bok5.draw(t, bok5K.a); snow5.draw(t);
      tree5Lights.draw(f5.bulbs, t, { on: 1 });
      candles.forEach((c, i) => {
        const fl = Math.sin(t * 13 + i * 2) * 0.5 + Math.sin(t * 23 + i) * 0.3 + Math.sin(t * 7.3 + i * 3) * 0.2;
        c.flame.sy = 1 + 0.08 * fl; c.flame.sx = 1 - 0.05 * fl; c.flame.ar = 3 * Math.sin(t * 5.1 + i);
        c.glow.setAttribute('opacity', (0.85 + 0.15 * fl).toFixed(3));
      });
    }
    if (vis(s6)) {
      garLights.draw(garPts, t, { on: 1, wireD: polyD(garPts) });
      hangers.forEach((o, i) => { o.ar = 4 * Math.sin(t * 1.4 + i * 1.3); });
      orn.forEach(o => { if (t < M0) o.ar = 5 * Math.sin(t * 1.7 + o.i * 1.4) * Math.max(0, 1 - (t - SW6) / 3) ; else o.ar = 0; });
      const x0 = 960 - fnW / 2 - 60, span = fnW + 120, wEdge = x0 - 90 + (span + 90) * writeK.p;
      wSolid.setAttribute('x', R1(x0 - 200)); wSolid.setAttribute("width", R1(Math.max(0, wEdge - (x0 - 200))));
      wFeather.setAttribute("x", R1(wEdge));
      const sTop = LOGO.stem[1] - 30, sBot = LOGO.stem[3] + 48, edge = lerp(sBot, sTop, rev.stem);
      stemSolid.setAttribute('y', edge.toFixed(2)); stemFeather.setAttribute('y', (edge - 40).toFixed(2));
      mLeafT.setAttribute('r', (rev.lt * 110).toFixed(2)); mLeafB.setAttribute('r', (rev.lb * 120).toFixed(2));
      const ang = lerp(A0, A1, rev.cres), cx = LOGO.ox, cy = LOGO.oy, R = 260;
      const a0r = (A0 - 4) * Math.PI / 180, a1r = ang * Math.PI / 180;
      cresSector.setAttribute('d', rev.cres <= 0 ? '' :
        `M${cx},${cy} L${cx + R * Math.cos(a0r)},${cy + R * Math.sin(a0r)} A${R},${R} 0 ${ang - A0 + 4 > 180 ? 1 : 0} 1 ${cx + R * Math.cos(a1r)},${cy + R * Math.sin(a1r)} Z`);
      if (rev.cres > 0 && t < RV + 1.4) { const [x, y] = cAng(lerp(A0, A1, Math.min(1, rev.cres * 1.04))); orn[1].x = x; orn[1].y = y; }
    }
  }

  function seek(t) {
    tl.seek(Math.max(0, Math.min(DUR, t)), false);
    update(t);
    flush();
  }
  window.__seek = seek;
  window.__duration = DUR;
  window.__cues = CUES;
  seek(0);
  window.__ready = true;
  const qs = new URLSearchParams(location.search);
  if (qs.has('t')) seek(parseFloat(qs.get('t')));
  if (qs.has('play')) {
    const audio = new Audio('output/trilha-natal.wav');
    let t0 = null;
    const loop = now => { if (t0 === null) t0 = now; seek(((now - t0) / 1000) % DUR); requestAnimationFrame(loop); };
    document.addEventListener('click', () => { audio.currentTime = 0; audio.play(); t0 = null; });
    requestAnimationFrame(loop);
  }

  /* ---------------------------------------------------------------- the Christmas delivery truck (side view, facing right) */
  function xmasTruck(parent, x, y) {
    const n = N(parent, { x, y });
    const g = n.el;
    el('path', { d: 'M400,-168 L1450,-330 L1450,60 Z', fill: linGrad('beamG', [[0, '#FFF1C9', 0.5], [1, '#FFF1C9', 0]], { x1: 0, y1: 0, x2: 1, y2: 0 }), filter: blur6 }, g);
    el('ellipse', { cx: 820, cy: 10, rx: 420, ry: 30, fill: '#FFF1C9', opacity: 0.3, filter: blur14 }, g);
    el('ellipse', { cx: -70, cy: 8, rx: 540, ry: 20, fill: '#0A1622', opacity: 0.4, filter: blur6 }, g);
    const body = N(g);
    const b = body.el;
    el('rect', { x: -545, y: -112, width: 940, height: 34, rx: 10, fill: '#1F2A31' }, b);
    el('rect', { x: -566, y: -404, width: 692, height: 302, rx: 20, fill: linGrad('boxG', [[0, '#18BA60'], [0.5, '#06A34E'], [1, '#037C3B']]) }, b);
    for (let i = 1; i < 6; i++) el('rect', { x: -566 + i * 115, y: -398, width: 3, height: 268, fill: '#03803D', opacity: 0.5 }, b);
    el('rect', { x: -566, y: -132, width: 692, height: 30, fill: '#046E38' }, b);
    el('rect', { x: -566, y: -140, width: 692, height: 8, fill: C.orange }, b);
    el('rect', { x: -522, y: -374, width: 592, height: 222, rx: 16, fill: C.paper }, b);
    el('image', { href: 'assets/logo/logo-200.png', x: -516, y: -364, width: 200, height: 200 }, b);
    el('text', { x: -300, y: -278, 'font-family': 'Outfit', 'font-weight': 700, 'font-size': 58, 'letter-spacing': 5, fill: C.greenShade }, b).textContent = 'POMAR';
    el('text', { x: -298, y: -240, 'font-family': 'Outfit', 'font-weight': 500, 'font-size': 21, 'letter-spacing': 6.4, fill: C.orange }, b).textContent = 'DISTRIBUIDORA';
    el('text', { x: -298, y: -200, 'font-family': 'Outfit', 'font-weight': 500, 'font-size': 19, fill: C.sub }, b).textContent = 'Frutas · Verduras · Legumes';
    const roofSnow = linGrad('roofSnow', [[0, '#FFFFFF'], [1, '#D4E2EC']]);
    el('path', { d: 'M-572,-398 C-562,-424 -522,-422 -500,-414 C-470,-432 -420,-428 -398,-416 C-360,-434 -300,-430 -280,-416 C-240,-432 -180,-430 -160,-414 C-120,-434 -60,-428 -40,-415 C0,-432 60,-430 80,-416 C100,-426 130,-422 132,-400 Z', fill: roofSnow }, b);
    el('rect', { x: -574, y: -204, width: 12, height: 50, rx: 4, fill: '#7A0F12' }, b);
    const brake = N(b, { o: 0.5 });
    el('rect', { x: -577, y: -204, width: 14, height: 50, rx: 4, fill: '#FF3B30' }, brake.el);
    el('ellipse', { cx: -580, cy: -180, rx: 46, ry: 56, fill: '#FF3B30', opacity: 0.4, filter: blur6 }, brake.el);
    // cab
    el('path', { d: 'M136,-100 L136,-320 Q136,-340 160,-340 L302,-340 Q328,-340 344,-316 L400,-224 Q416,-198 416,-166 L416,-100 Z',
      fill: linGrad('cabG', [[0, '#FF9A4A'], [0.45, '#FE6902'], [1, '#D05000']]) }, b);
    el('path', { d: 'M142,-336 C152,-356 192,-354 212,-348 C242,-360 292,-358 307,-346 C322,-352 338,-344 340,-332 Z', fill: roofSnow }, b);
    el('path', { d: 'M170,-314 L300,-314 Q316,-314 326,-298 L368,-230 L170,-230 Z', fill: linGrad('winG', [[0, '#86B0D0'], [1, '#294866']]) }, b);
    el('path', { d: 'M198,-314 L236,-314 L188,-230 L170,-230 L170,-264 Z', fill: '#FFFFFF', opacity: 0.22 }, b);
    stroke('M164,-214 L164,-104 M164,-214 L376,-214', '#B94700', 3, b, { opacity: 0.7 });
    el('rect', { x: 184, y: -198, width: 34, height: 8, rx: 4, fill: '#B94700' }, b);
    wreath(b, 296, -160, 27);
    el('rect', { x: 406, y: -276, width: 9, height: 50, rx: 4, fill: '#1F2A31' }, b);
    el('rect', { x: 413, y: -268, width: 24, height: 42, rx: 6, fill: '#26343C' }, b);
    el('rect', { x: 390, y: -112, width: 48, height: 36, rx: 8, fill: '#26343C' }, b);
    el('rect', { x: 400, y: -172, width: 18, height: 32, rx: 6, fill: '#FFF6D8' }, b);
    el('circle', { cx: 410, cy: -156, r: 34, fill: '#FFF1C9', opacity: 0.55, filter: blur6 }, b);
    el('rect', { x: -20, y: -108, width: 120, height: 36, rx: 12, fill: linGrad('tankG', [[0, '#D6DEE3'], [1, '#7D8A92']]) }, b);
    for (const ax of [-440, -300, 302]) el('path', { d: `M${ax - 66},-52 A66,66 0 0 1 ${ax + 66},-52 Z`, fill: '#141B20' }, b);
    el('rect', { x: -224, y: -104, width: 16, height: 60, rx: 3, fill: '#141B20' }, b);
    const lights = new Lights(b, { r: 5, glow: blur4, wire: '#0B2A1A' });
    const bulbs = [];
    for (let i = 0; i < 6; i++) bulbs.push(...swag([-560 + i * 115, -394], [-560 + (i + 1) * 115, -394], 14, 24).slice(i ? 1 : 0));
    bulbs.push(...swag([140, -330], [338, -330], 10, 26).slice(1));
    const wheels = [];
    for (const wx of [-440, -300, 302]) {
      const w = el('g', { transform: `translate(${wx},-52)` }, g);
      el('circle', { r: 56, fill: '#161D22' }, w);
      el('circle', { r: 49, fill: 'none', stroke: '#2C3940', 'stroke-width': 5, 'stroke-dasharray': '7 6' }, w);
      el('circle', { r: 33, fill: radGrad(uid('rim'), [[0, '#EEF2F4'], [1, '#9AA6AD']]) }, w);
      const spin = N(w);
      for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2; el('circle', { cx: Math.cos(a) * 20, cy: Math.sin(a) * 20, r: 5, fill: '#6C7A82' }, spin.el); }
      el('circle', { r: 10, fill: '#5A666D' }, w);
      wheels.push(spin);
    }
    return { n, body, wheels, brake, lights, bulbs };
  }
})();
