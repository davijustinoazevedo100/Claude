/* Pomar Distribuidora · comercial de 60 s em motion graphics.
   One paused GSAP timeline tweens plain state objects (nodes); flush() writes them to SVG.
   window.__seek(t) renders any instant deterministically, so frames can be captured one by one. */
(async function () {
  gsap.registerPlugin(DrawSVGPlugin, CustomEase);

  const W = 1920, H = 1080, DUR = 60;
  const BEAT = 60 / 120, BAR = BEAT * 4, E8 = BEAT / 2;     // music: 120 BPM, 4/4 (1 bar = 2 s)
  const bar = (n, beat = 0) => (n - 1) * BAR + beat * BEAT;

  // geometry of the ORIGINAL logo resampled 1.25x (tools/logo_parts.py → logo-geo.json)
  const LOGO = { size: 559, ox: 271.17, oy: 250.72, or: 84.83, stem: [178.75, 275, 273.75, 425],
    leafTop: { base: [178.75, 248.75], tip: [122.5, 196.25] }, leafBottom: { base: [171.25, 268.75], tip: [93.75, 302.5] },
    crescent: { a0: -75.3, a1: 76.1, r0: 111.5, r1: 194.6 } };
  const LX = 681, LY = 152;                                   // logo image top-left on the end card
  const OX = LX + LOGO.ox, OY = LY + LOGO.oy;                  // orange circle centre on screen

  await Promise.all(['400', '500', '600', '700'].map(w => document.fonts.load(`${w} 64px Outfit`)));
  await document.fonts.ready;

  const svg = document.getElementById('stage');
  const defs = el('defs', {}, svg); setDefs(defs);
  const bgRect = el('rect', { width: W, height: H, fill: C.paper }, svg);
  const world = el('g', {}, svg);
  const top = el('g', {}, svg);                                // transition layers above the scenes
  const vignette = N(svg);
  el('rect', { width: W, height: H, fill: radGrad('vig', [[0, '#2B2418', 0], [0.6, '#2B2418', 0], [1, '#2B2418', 0.13]], { r: 0.75 }), 'pointer-events': 'none' }, vignette.el);
  const tl = gsap.timeline({ paused: true, defaults: { ease: 'power3.out' } });
  const CUES = { sprouts: [], sproutsBack: [], fruits: [], drops: [], pins: [] };   // exported for the soundtrack

  CustomEase.create('soft', 'M0,0 C0.36,0 0.12,1 1,1');      // long, silky deceleration
  CustomEase.create('swing', 'M0,0 C0.62,0 0.18,1 1,1');

  /* scene root with a pivot at the frame centre, so scenes can drift / push in */
  function scene(parent, o = 0) {
    const n = N(parent, { x: W / 2, y: H / 2, o });
    n.w = el('g', { transform: `translate(${-W / 2},${-H / 2})` }, n.el);
    return n;
  }

  /* headline split into words that rise through a clipping line */
  function textLine(parent, str, { x, y, size = 92, weight = 600, fill = C.ink, anchor = 'middle', dot = C.orange, ls = 0 } = {}) {
    const g = el('g', {}, parent);
    const cid = uid('tc');
    const cp = el('clipPath', { id: cid }, defs);
    const inner = el('g', { 'clip-path': `url(#${cid})` }, g);
    const sp = size * 0.26, words = [];
    let cx = 0;
    for (const w of str.split(' ')) {
      const n = N(inner, { y: size * 1.3 });
      const t = el('text', { 'font-family': 'Outfit, sans-serif', 'font-weight': weight, 'font-size': size, fill, 'letter-spacing': ls }, n.el);
      if (dot && /[.]$/.test(w)) {
        t.appendChild(document.createTextNode(w.slice(0, -1)));
        el('tspan', { fill: dot }, t).textContent = '.';
      } else t.textContent = w;
      const wl = t.getComputedTextLength();
      words.push({ n, t, off: cx, wl }); cx += wl + sp;
    }
    const total = cx - sp;
    const x0 = anchor === 'middle' ? x - total / 2 : anchor === 'end' ? x - total : x;
    for (const w of words) { w.t.setAttribute('x', x0 + w.off); w.t.setAttribute('y', y); }
    el('rect', { x: x0 - size, y: y - size * 1.1, width: total + size * 2, height: size * 1.52 }, cp);
    return { g, words: words.map(w => w.n), size, x0, width: total, spans: words.map(w => [x0 + w.off, w.wl]) };
  }
  const showWords = (ln, t, dur = 1.1, stagger = 0.075) => tl.to(ln.words, { y: 0, duration: dur, ease: 'power4.out', stagger }, t);
  const hideWords = (ln, t, dur = 0.65, stagger = 0.045) => tl.to(ln.words, { y: -ln.size * 1.45, duration: dur, ease: 'power3.in', stagger }, t);

  /* orange brush underline, drawn on with DrawSVG */
  function swash(parent, x1, x2, y, w = 9) {
    const d = `M${R1(x1)},${y} C${R1(x1 + (x2 - x1) * 0.3)},${y + 9} ${R1(x1 + (x2 - x1) * 0.7)},${y - 5} ${R1(x2)},${y + 1}`;
    return stroke(d, C.orange, w, parent, { opacity: 0.95 });
  }
  /* warm light leak sweeping across a transition (screen-blended) */
  const leakL = el('g', { style: 'mix-blend-mode:screen' }, svg);
  function leak(t0, dur, x0, x1, y, color = '#FFB868', r = 700, peak = 0.5) {
    const n = N(leakL, { x: x0, y, o: 0 });
    el('circle', { r, fill: radGrad(uid('lk'), [[0, color, 0.95], [0.4, color, 0.4], [1, color, 0]]) }, n.el);
    tl.to(n, { x: x1, duration: dur, ease: 'sine.inOut' }, t0);
    tl.to(n, { o: peak, duration: dur * 0.4, ease: 'sine.out' }, t0);
    tl.to(n, { o: 0, duration: dur * 0.6, ease: 'sine.in' }, t0 + dur * 0.4);
    return n;
  }

  function yOnPath(path, x) {
    const L = path.getTotalLength();
    let best = null;
    for (let i = 0; i <= 800; i++) {
      const p = path.getPointAtLength(L * i / 800);
      if (p.y > 1200) continue;
      if (!best || Math.abs(p.x - x) < Math.abs(best.x - x)) best = p;
    }
    return best.y;
  }

  /* shared filters */
  const blur1 = blurFilter('blur1', 1.4), blur2 = blurFilter('blur2', 2.4), blur6 = blurFilter('blur6', 6), blur14 = blurFilter('blur14', 14);
  el('linearGradient', { id: 'bark', x1: 0, y1: 0, x2: 1, y2: 0 }, defs).innerHTML =
    '<stop offset="0" stop-color="#9A6E48"/><stop offset="0.38" stop-color="#7A5233"/><stop offset="1" stop-color="#4C3020"/>';
  el('linearGradient', { id: 'barkFar', x1: 0, y1: 0, x2: 1, y2: 0 }, defs).innerHTML =
    '<stop offset="0" stop-color="#9E8A72"/><stop offset="1" stop-color="#7C6A55"/>';

  /* ================================================================ S1 · Tudo começa no campo (0–10 s) */
  const s1 = scene(world, 1);
  const s1cam = N(s1.w, { x: 960, y: 590 });
  const s1w = el('g', { transform: 'translate(-960,-590)' }, s1cam.el);
  el('rect', { x: -300, y: -300, width: 2520, height: 1700, fill: linGrad('sky1', [[0, C.paper], [0.42, '#FAF6F1'], [0.58, '#FFEAD9'], [1, '#FFE0C8']]) }, s1w);
  const glow = N(s1w, { x: 960, y: 590, s: 0.2, o: 0 });
  el('circle', { r: 560, fill: radGrad('sunGlow', [[0, '#FFB27A', 0.6], [0.3, '#FFC59A', 0.36], [0.65, '#FFDCC2', 0.14], [1, '#FFE6D3', 0]]) }, glow.el);
  const rays = N(s1w, { x: 960, y: 590, o: 0 });
  const rayFill = radGrad('rayG', [[0, '#FFD3B0', 0.55], [0.5, '#FFE1C9', 0.18], [1, '#FFE6D3', 0]], { cx: 0, cy: 0, r: 980, units: 'userSpaceOnUse' });
  for (let i = 0; i < 18; i++) {
    const a = i / 18 * Math.PI * 2, d = 0.07 + (i % 3) * 0.025;
    el('path', { d: `M0,0 L${R1(Math.cos(a - d) * 980)},${R1(Math.sin(a - d) * 980)} L${R1(Math.cos(a + d) * 980)},${R1(Math.sin(a + d) * 980)} Z`, fill: rayFill }, rays.el);
  }
  const sun1 = N(s1w, { x: 960, y: 700, s: 0 });
  el('circle', { r: 130, fill: C.orange }, sun1.el);
  const birds = new Birds(s1w, { t0: 2.6, y: 410 });
  const horizon = stroke('M160,700 L1760,700', C.greenShade, 4, s1w);

  const hillDefs = [
    { d: 'M-200,690 C150,600 520,610 880,664 C1240,718 1560,600 2120,646 L2120,1300 L-200,1300 Z', g: ['#DDF2E3', '#BCE2C9'], rim: '#F6FDF8',
      grass: { colors: ['#B9E2C7', '#A9D9BA'], h: [5, 15], count: 300, w: [1.4, 2.6] } },
    { d: 'M-200,790 C220,700 600,708 980,768 C1320,822 1620,724 2120,748 L2120,1300 L-200,1300 Z', g: ['#8FD5A9', '#57B47F'], rim: '#D2F2DE',
      grass: { colors: ['#74C696', '#5EB783', '#86CFA2'], h: [7, 22], count: 420, w: [1.6, 3] } },
    { d: 'M-200,896 C260,816 700,830 1010,872 C1320,914 1640,846 2120,862 L2120,1300 L-200,1300 Z', g: ['#1BAE57', '#06863C'], rim: '#6FDB98',
      grass: { colors: ['#0E9A49', '#16A852', '#078A3E', '#2DB863'], h: [12, 38], count: 620, w: [2, 3.8] } },
  ];
  const hills = hillDefs.map((h, i) => {
    const n = N(s1w, { y: 560 });
    n.path = el('path', { d: h.d, fill: linGrad(`hill${i}`, [[0, h.g[0]], [0.45, h.g[1]], [1, h.g[1]]]) }, n.el);
    stroke(h.d.split(' L')[0], h.rim, 3, n.el, { opacity: 0.75 });
    n.ground = groundFn(n.path);
    n.grass = new Grass(n.el, Object.assign({ seed: 40 + i, ground: x => n.ground(x) + 1, lean: 0.12 }, h.grass));
    return n;
  });
  // crops: a row of small seedlings on the middle hill, big cued sprouts and their neighbours on the front hill
  const crops = new Seedlings(hills[1].el, { stem: '#1E8E4D', dark: '#0E7A3C', light: '#2FA85A', veins: false });
  const cropList = [];
  for (let i = 0; i < 24; i++) {
    const x = 90 + i * 76 + ((i * 37) % 23), s = crops.add(x, hills[1].ground(x) + 16, 30 + ((i * 53) % 14), { seed: 100 + i, lean: 0.06 });
    s.t = 5.0 + (x / 1920) * 2.6 + ((i * 7) % 5) * 0.06; cropList.push(s);
  }
  const sprouts = new Seedlings(hills[2].el, { stem: '#056B33', dark: '#077A3A', light: '#24A453', vein: '#9FE2B8' });
  const big = [200, 480, 770, 1090, 1390, 1700].map((x, i) => sprouts.add(x, hills[2].ground(x) + 10, 96, { seed: 200 + i, lean: (i % 2 ? 0.08 : -0.04), flex: 0.85 }));
  const small = [];
  for (let i = 0; i < 12; i++) {
    const x = 70 + i * 160 + ((i * 41) % 50), s = sprouts.add(x, hills[2].ground(x) + 22, 38 + ((i * 29) % 18), { seed: 300 + i, lean: 0.05 });
    s.t = 5.3 + (x / 1920) * 2.4; small.push(s);
  }
  for (const [dy, op] of [[58, 0.22], [118, 0.18], [190, 0.15]]) {
    let d = '';
    for (let x = -200; x <= 2120; x += 40) d += `${x === -200 ? 'M' : 'L'}${x},${R1(hills[2].ground(x) + dy + Math.sin(x * 0.01) * 3)}`;
    stroke(d, '#047A36', 6, hills[2].el, { opacity: op });
  }
  const grass1Front = new Grass(hills[2].el, { seed: 48, x0: -60, x1: 1980, ground: () => 1092, count: 140, h: [40, 140], w: [3, 6.5], colors: ['#056F33', '#077C39', '#045C2B'], lean: 0.1, stiff: 1.2, sortByHeight: true });
  const motes1 = new Motes(s1w, { seed: 9, n: 46, box: [260, 120, 1660, 780], r: [1.4, 3.6], color: '#FFF0DC', opacity: 0.85, filter: blur1 });
  const motesK = { a: 0 };
  const h1 = textLine(s1.w, 'Tudo começa no campo.', { x: 960, y: 250, size: 96 });

  tl.to(sun1, { s: 0.1, duration: 0.8, ease: 'back.out(3)' }, 0.5);
  tl.fromTo(horizon, { drawSVG: '50% 50%' }, { drawSVG: '0% 100%', duration: 1.8, ease: 'power2.inOut' }, 0.95);
  tl.to(sun1, { y: 590, duration: 3.1, ease: 'power2.inOut' }, 2.35);
  tl.to(sun1, { s: 1, duration: 3.1, ease: 'swing' }, 2.35);
  tl.to(glow, { s: 1, o: 1, duration: 3.4, ease: 'soft' }, 2.7);
  tl.to(rays, { o: 0.9, duration: 3.2, ease: 'sine.inOut' }, 3.4);
  tl.to(motesK, { a: 1, duration: 2.5, ease: 'none' }, 3.6);
  hills.forEach((h, i) => tl.to(h, { y: 0, duration: 2.3, ease: 'soft' }, bar(2, 3) + i * 0.3));
  tl.to(horizon, { opacity: 0, duration: 0.6, ease: 'none' }, 4.2);
  showWords(h1, 4.6);
  // big sprouts open on the music grid (8ths); the field follows in a wave
  big.forEach((sp, i) => {
    const t = bar(3, 3) + i * BEAT;
    tl.to(sp, { g: 1, duration: 0.62, ease: 'power2.out' }, t - 0.36);
    tl.to(sp, { open: 1, duration: 0.85, ease: 'back.out(2.1)' }, t - 0.06);
    CUES.sprouts.push(t);
  });
  [0, 1, 2, 3].forEach(i => CUES.sproutsBack.push(bar(3, 3.5) + i * BEAT));
  [...cropList, ...small].forEach(sp => {
    tl.to(sp, { g: 1, duration: 0.7, ease: 'power2.out' }, sp.t);
    tl.to(sp, { open: 1, duration: 0.8, ease: 'back.out(2)' }, sp.t + 0.32);
  });
  tl.to(s1cam, { s: 1.035, duration: 8.4, ease: 'sine.inOut' }, 0);

  /* ---- S1 → S2: the sun becomes the first ripe orange of the orchard */
  const heroLayer = el('g', {}, top);
  const hero = treeFruit(heroLayer, 960, 590, 130, true);
  hero.s = 1; hero.o = 0; hero.top.s = 0;
  const heroFlat = N(hero.el);
  el('circle', { r: 130.5, fill: C.orange }, heroFlat.el);

  hideWords(h1, 8.2);
  tl.to(sun1, { s: 1.06, duration: 0.75, ease: 'sine.inOut' }, 8.45);       // anticipation
  hills.forEach((h, i) => tl.to(h, { y: 700, duration: 1.35, ease: 'power2.in' }, 8.4 + (2 - i) * 0.1));
  tl.to(glow, { s: 0.3, o: 0, duration: 0.9, ease: 'power3.in' }, 8.5);
  tl.to(rays, { o: 0, duration: 0.7, ease: 'none' }, 8.5);
  tl.to(motesK, { a: 0, duration: 0.6, ease: 'none' }, 8.6);
  tl.set(sun1, { o: 0 }, 9.2);
  tl.set(hero, { o: 1, s: 1.06 * 1.035 * (1 + 0.012 * Math.sin(9.2 * 2.1)) }, 9.2);   // same size as sun1 under the S1 push-in
  tl.set(s1, { o: 0 }, 9.95);

  /* ================================================================ S2 · Colhido no ponto certo (10–20 s) */
  const s2 = scene(world);
  const sky2 = N(s2.w, { o: 0 });
  el('rect', { x: -200, y: -200, width: 2320, height: 1500, fill: linGrad('sky2', [[0, '#E9F6EE'], [0.5, '#F4F9EF'], [0.72, '#FFF4E4'], [1, '#FFF1DE']]) }, sky2.el);
  const beams = N(s2.w, { o: 0 });
  const beamFill = linGrad('beam', [[0, '#FFF6DF', 0], [0.5, '#FFF6DF', 0.55], [1, '#FFF6DF', 0]], { x1: 0, y1: 0, x2: 1, y2: 0 });
  for (const [x, w, rot] of [[620, 150, 28], [980, 90, 31], [1300, 210, 27]])
    el('rect', { x: x - w / 2, y: -700, width: w, height: 2300, fill: beamFill, transform: `rotate(${-rot} ${x} 300)` }, beams.el);
  const ground2 = N(s2.w, { y: 340 });
  const gpath = el('path', { d: 'M-60,908 C420,884 900,876 1300,886 C1600,893 1800,900 1980,906 L1980,1140 L-60,1140 Z',
    fill: linGrad('ground2', [[0, '#C3E7CC'], [0.35, '#A8DAB6'], [1, '#86C99B']]) }, ground2.el);
  const g2 = groundFn(gpath);
  for (const [x, y, rx, ry, op] of [[300, 990, 520, 34, 0.12], [1350, 1010, 640, 40, 0.1], [820, 948, 380, 18, 0.1], [1700, 960, 300, 16, 0.1]])
    el('ellipse', { cx: x, cy: y, rx, ry, fill: '#3E9E62', opacity: op, filter: blur14 }, ground2.el);
  const clouds2 = [[380, 170, 1.3], [1050, 120, 0.9], [1640, 210, 1.1]].map(([x, y, k]) => { const c = cloud(sky2.el, x, y, k); c.el.setAttribute('opacity', 0.75); c.el.setAttribute('filter', blur2); return c; });
  const farTrees = [[70, 0.9], [250, 1.05], [455, 0.85], [640, 1], [1540, 0.95], [1890, 1.1]].map(([x, k], i) =>
    new Tree(ground2.el, { x, y: g2(x) + 3, h: 44 * k, R: 62 * k, seed: 60 + i, clusters: 8, leaves: 15, leafLen: 12, leafW: 5, lean: 2, pal: PAL.far,
      bark: 'url(#barkFar)', barkDark: '#7C6A55', shadow: 0.08, branches: 3, barkLines: false, filter: blur2, sway: 0.7 }));
  const grassFar = new Grass(ground2.el, { seed: 70, ground: x => g2(x) + 2, count: 520, h: [4, 12], w: [1.2, 2.4], colors: ['#A2D6B1', '#93CDA4'], lean: 0.1 });
  const grassMid = new Grass(s2.w, { seed: 71, ground: x => 946 + 8 * Math.sin(x * 0.004), count: 420, h: [8, 24], w: [1.6, 3], colors: ['#8DCB9E', '#7DC292', '#9CD5AC'], lean: 0.1 });
  const treeB = new Tree(s2.w, { x: 1712, y: 950, h: 165, R: 160, seed: 21, clusters: 11, leaves: 56, leafLen: 21, leafW: 7.2, lean: -5, pal: PAL.second, grow: 0, shadowBlur: blur6, shadow: 0.16 });
  const treeA = new Tree(s2.w, { x: 1186, y: 960, h: 245, R: 255, seed: 7, clusters: 15, leaves: 82, leafLen: 28, leafW: 9.8, lean: 10, pal: PAL.orchard, grow: 0, shadowBlur: blur14, shadow: 0.24 });
  treeA.makeAnchors(9, 31); treeB.makeAnchors(5, 32);
  const fruitLayer = el('g', {}, s2.w);
  const fallL = new FallingLeaves(s2.w, { seed: 5, n: 9, x: [900, 1480], y: [330, 640], t: [11.2, 18.4], life: 4.6, size: 24, colors: ['#117A3E', '#36A85B'] });
  const grassNear = new Grass(s2.w, { seed: 72, ground: () => 1022, count: 260, h: [14, 36], w: [2, 3.6], colors: ['#4DAE6E', '#3FA262', '#5DBA7B'], lean: 0.12 });
  const crateLayer = el('g', {}, s2.w);
  const grassFront = new Grass(s2.w, { seed: 73, x0: -60, x1: 1980, ground: () => 1092, count: 150, h: [40, 150], w: [3, 6.5], colors: ['#0D7A3A', '#118845', '#09652F'], lean: 0.1, stiff: 1.2, sortByHeight: true });
  const motes2 = new Motes(s2.w, { seed: 19, n: 30, box: [300, 120, 1700, 900], r: [1.2, 3], color: '#FFF4DC', opacity: 0.8, filter: blur1 });
  const fruitsA = treeA.fruitAnchors.map((a, i) => { const f = treeFruit(fruitLayer, 0, 0, 33, i === 0); f.tree = treeA; f.k = i; return f; });
  const fruitsB = treeB.fruitAnchors.map((a, i) => { const f = treeFruit(fruitLayer, 0, 0, 21, false); f.tree = treeB; f.k = i; return f; });
  const h2a = textLine(s2.w, 'Colhido no', { x: 172, y: 478, size: 112, anchor: 'start' });
  const h2b = textLine(s2.w, 'ponto certo.', { x: 172, y: 600, size: 112, anchor: 'start', fill: C.orange, dot: C.orange });
  const crate2 = N(crateLayer, { x: 1186, y: 1330 });
  crate(crate2.el);

  tl.set(s2, { o: 1 }, 8.95);
  tl.to(sky2, { o: 1, duration: 1.1, ease: 'sine.inOut' }, 8.9);
  tl.to(bgRect, { attr: { fill: C.mint }, duration: 1.1, ease: 'sine.inOut' }, 8.9);
  tl.to(ground2, { y: 0, duration: 1.3, ease: 'soft' }, 9.05);
  const grassK = { a: 0 };
  tl.to(grassK, { a: 1, duration: 1.4, ease: 'power2.out' }, 9.4);
  tl.to(treeA, { grow: 1.1, duration: 1.6, ease: 'none' }, 9.3);
  tl.to(treeB, { grow: 1.1, duration: 1.6, ease: 'none' }, 9.55);
  tl.to(beams, { o: 1, duration: 2.5, ease: 'sine.inOut' }, 10.4);
  // the sun travels on a curve and shrinks into the first orange (then rides the branch it landed on)
  const HERO_LAND = 10.55;
  const [hx, hy] = treeA.anchorXY(0, HERO_LAND);
  tl.to(hero, { x: hx, duration: HERO_LAND - 9.2, ease: 'power2.inOut' }, 9.2);
  tl.to(hero, { y: hy, duration: HERO_LAND - 9.2, ease: 'power3.inOut' }, 9.2);
  tl.to(hero, { s: 33 / 130, duration: HERO_LAND - 9.2, ease: 'power3.inOut' }, 9.2);
  tl.to(heroFlat, { o: 0, duration: 0.5, ease: 'none' }, 9.95);
  tl.to(hero.top, { s: 1, duration: 0.6, ease: 'back.out(2.6)' }, 10.25);
  tl.set(hero, { o: 0 }, 10.9);
  tl.set(fruitsA[0], { s: 1 }, 10.9);

  // fruits appear unripe on the beat, then ripen: green -> golden -> orange
  const ripen = [...fruitsA.slice(1), ...fruitsB];
  ripen.forEach((f, i) => {
    const t = bar(6, 1.5) + i * E8;
    CUES.fruits.push(t + 0.06);
    tl.to(f, { s: 1, duration: 0.7, ease: 'back.out(2.4)' }, t);
    const tr = 12.5 + i * 0.16;
    tl.to(f.gold, { o: 1, duration: 0.6, ease: 'sine.inOut' }, tr);
    tl.to(f.ripe, { o: 1, duration: 0.75, ease: 'sine.inOut' }, tr + 0.5);
    f.glintT = tr + 1.0;
  });
  showWords(h2a, 11.1);
  showWords(h2b, 11.45);
  const u2 = swash(s2.w, h2b.x0, h2b.x0 + h2b.width - 18, 628);
  tl.fromTo(u2, { drawSVG: '0%' }, { drawSVG: '100%', duration: 0.6, ease: 'power2.inOut' }, 12.3);
  tl.to(u2, { opacity: 0, duration: 0.4, ease: 'none' }, 18.3);
  const glintEl = el('path', { fill: '#FFF6D6' }, s2.w);
  tl.to(s2, { s: 1.03, duration: 9, ease: 'sine.inOut' }, 10);

  // harvest: oranges drop from their branches into the crate
  tl.to(crate2, { y: 1030, duration: 0.9, ease: 'soft' }, 15.5);
  const lowFirst = fruitsA.slice(1).sort((a, b) => treeA.anchorXY(b.k, 16)[1] - treeA.anchorXY(a.k, 16)[1]).slice(0, 4);
  const drops = [fruitsA[0], ...lowFirst].map((f, i) => [f, 1094 + i * 46]);
  drops.forEach(([f, sx], i) => {
    const land = bar(9, 1) + i * BEAT, t = land - 0.62;         // each orange lands on a beat
    f.hangT = t;
    CUES.drops.push(land);
    const [ax, ay] = treeA.anchorXY(f.k, t);
    tl.fromTo(f, { x: ax }, { x: sx, duration: 0.62, ease: 'sine.inOut', immediateRender: false }, t);
    tl.fromTo(f, { y: ay }, { y: 894 - (i % 2) * 6, duration: 0.62, ease: 'power2.in', immediateRender: false }, t);
    tl.to(f, { r: (i % 2 ? 1 : -1) * 24, duration: 0.62, ease: 'sine.in' }, t);
    tl.to(f, { sy: 0.84, sx: 1.12, duration: 0.07, ease: 'power1.out' }, land);
    tl.to(f, { sy: 1, sx: 1, duration: 0.45, ease: 'back.out(3)' }, land + 0.07);
  });
  hideWords(h2a, 18.25); hideWords(h2b, 18.35);

  /* ---- S2 → S3: a leaf sweeps the frame */
  const wipe = el('g', {}, top);
  const leafPath = (L, w) => `M${-L / 2},0 C${-L * 0.22},${-w} ${L * 0.22},${-w} ${L / 2},0 C${L * 0.22},${w} ${-L * 0.22},${w} ${-L / 2},0 Z`;
  const leafA = N(wipe, { x: -1500, y: 1800, r: -36, o: 0 });
  el('path', { d: leafPath(4200, 1500), fill: C.green }, leafA.el);
  const leafB = N(wipe, { x: -1500, y: 1800, r: -36, o: 0 });
  el('path', { d: leafPath(4600, 1750), fill: C.greenDeep }, leafB.el);
  stroke('M-2100,0 Q0,-60 2100,0', '#0B7443', 18, leafB.el);
  const sweep = { x: 3420, y: -740, duration: 1.6, ease: 'sine.inOut' };
  tl.set(leafA, { o: 1 }, 19.0); tl.to(leafA, sweep, 19.0);
  tl.set(leafB, { o: 1 }, 19.2); tl.to(leafB, sweep, 19.2);
  const COVER = 19.2 + 0.8;                                      // = bar 11
  tl.set(leafA, { o: 0 }, COVER);
  tl.set(s2, { o: 0 }, COVER);
  tl.set(bgRect, { attr: { fill: C.greenDeep } }, COVER);
  tl.set(leafB, { o: 0 }, 20.6);

  /* ================================================================ S3 · Frutas, verduras e legumes (20–30 s) */
  const s3 = scene(world);
  const gl = el('radialGradient', { id: 'glow3' }, defs);
  el('stop', { offset: 0, 'stop-color': '#13854B', 'stop-opacity': 0.85 }, gl);
  el('stop', { offset: 1, 'stop-color': C.greenDeep, 'stop-opacity': 0 }, gl);
  const glow3 = N(s3.w, { x: 960, y: 560, s: 0.6, o: 0 });
  el('circle', { r: 760, fill: 'url(#glow3)' }, glow3.el);
  const bokeh = new Bokeh(s3.w, { seed: 12, n: 24, fill: radGrad('bokehG', [[0, '#D4F7E0', 0.9], [0.55, '#A9E5BF', 0.5], [1, '#A9E5BF', 0]]), box: [0, -120, 1920, 1200] });
  const bokehWarm = new Bokeh(s3.w, { seed: 13, n: 8, fill: radGrad('bokehW', [[0, '#FFD9B5', 0.9], [0.55, '#FFB980', 0.45], [1, '#FFB980', 0]]), box: [0, -120, 1920, 1200] });
  const bokehK = { a: 0 };
  const orbitBack = el('g', {}, s3.w);
  const text3 = el('g', {}, s3.w);
  const orbitFront = el('g', {}, s3.w);
  const h3a = textLine(text3, 'Frutas, verduras e legumes', { x: 960, y: 552, size: 86, fill: '#fff' });
  const h3b = textLine(text3, 'selecionados com cuidado', { x: 960, y: 626, size: 40, weight: 400, fill: '#BDE7CB', ls: 0.5 });
  const items = PRODUCE.map((k, i) => {
    const n = N(orbitBack, { s: 0 });
    const spin = N(n.el);
    ART[k](spin.el);
    const fid = uid('dof');
    const fb = el('feGaussianBlur', { stdDeviation: 0 }, el('filter', { id: fid, x: '-40%', y: '-40%', width: '180%', height: '180%' }, defs));
    return { n, spin, k: 0, i, fid, fb };
  });
  const orbit = { R: 1, cy: 560, sc: 1, spin: 0 };

  tl.set(s3, { o: 1 }, COVER);
  tl.to(glow3, { o: 1, s: 1, duration: 3, ease: 'soft' }, 19.9);
  tl.to(bokehK, { a: 1, duration: 2.5, ease: 'sine.inOut' }, 19.9);
  tl.to(bokehK, { a: 0, duration: 0.8, ease: 'none' }, 28.6);
  items.forEach((it, i) => tl.to(it, { k: 1, duration: 1.7, ease: 'power3.out' }, 19.95 + i * 0.1));
  showWords(h3a, 20.9, 1.1, 0.09);
  showWords(h3b, 21.7, 1.0, 0.07);
  hideWords(h3a, 27.55); hideWords(h3b, 27.6);
  tl.to(orbit, { spin: 1, duration: 1.3, ease: 'power2.in' }, 27.85);
  tl.to(orbit, { R: 0, duration: 1.25, ease: 'power3.in' }, 27.9);
  tl.to(orbit, { cy: 700, sc: 0.42, duration: 1.25, ease: 'power2.in' }, 27.9);

  /* ---- S3 → S4: produce falls into a crate; the crate drops, an iris opens on the road */
  const crate3 = N(top, { x: 960, y: 850, s: 0 });
  crate(crate3.el);
  tl.to(crate3, { s: 1, duration: 0.6, ease: 'back.out(1.8)' }, 28.5);
  items.forEach(it => tl.set(it.n, { o: 0 }, 29.18));
  tl.to(crate3, { y: 1420, duration: 0.65, ease: 'power2.in' }, 29.3);
  tl.to(crate3, { r: 8, duration: 0.65, ease: 'sine.in' }, 29.3);

  /* ================================================================ S4a · Do pomar até você (30–38 s) */
  const s4 = scene(world);
  const irisId = uid('iris');
  const irisClip = el('clipPath', { id: irisId }, defs);
  const irisCircle = el('circle', { cx: 960, cy: 1160, r: 0 }, irisClip);
  const iris = { r: 0 };
  s4.w.setAttribute('clip-path', `url(#${irisId})`);
  const s4a = N(s4.w);
  el('rect', { width: W, height: H, fill: linGrad('sky4', [[0, '#D8EEE2'], [0.5, '#EAF5EC'], [0.78, '#FFF4E4'], [1, '#FFF4E4']]) }, s4a.el);
  const sun4 = N(s4a.el, { x: 1630, y: 196 });
  el('circle', { r: 250, fill: 'url(#sunGlow)' }, sun4.el);
  el('circle', { r: 60, fill: C.orange }, sun4.el);
  const CLOUDX = [240, 820, 1300, 1900];
  const clouds = [[240, 380, 0.85], [820, 352, 0.6], [1300, 418, 0.75], [1900, 366, 0.7]].map(([x, y, s]) => cloud(s4a.el, x, y, s));
  // far hills (tile 960 px)
  const far = N(s4a.el);
  let fd = 'M-960,760';
  for (let x = -960; x < 2900; x += 480) fd += ` Q${x + 240},${x % 960 === 0 ? 640 : 690} ${x + 480},760`;
  el('path', { d: fd + ' L2900,1100 L-960,1100 Z', fill: linGrad('farHill', [[0, '#CDEBD7'], [1, '#B4DFC3']]) }, far.el);
  // orchard trees along the road, swaying while they slide past
  const rowG = el('g', {}, s4a.el);
  const ROW_SPAN = 2600;
  const rowTrees = [...Array(10)].map((_, i) => new Tree(rowG, { x: i * 260 - 300 + ((i * 53) % 60), y: 860, h: 46 + (i % 3) * 9, R: 56 + (i % 3) * 9,
    seed: 80 + i, clusters: 8, leaves: 18, leafLen: 13, leafW: 5.5, lean: 3, pal: PAL.road, bark: 'url(#barkFar)', barkDark: '#6E5C48',
    shadow: 0.12, branches: 3, barkLines: false, sway: 0.8 }));
  el('rect', { x: -10, y: 852, width: W + 20, height: 60, fill: linGrad('verge', [[0, '#B4E2C4'], [1, '#93D2A8']]) }, s4a.el);
  const grassVerge = new Grass(s4a.el, { seed: 90, x0: -60, x1: 2540, ground: () => 862, count: 720, h: [5, 16], w: [1.4, 2.6], colors: ['#9CD6B0', '#86CB9E', '#AEDFBE'], lean: 0.1 });
  el('rect', { x: -10, y: 900, width: W + 20, height: 92, fill: linGrad('road', [[0, '#465850'], [1, '#33413A']]) }, s4a.el);
  el('rect', { x: -10, y: 900, width: W + 20, height: 5, fill: '#61746A' }, s4a.el);
  const dashes = N(s4a.el);
  for (let x = -200; x < 2200; x += 200) el('rect', { x, y: 943, width: 86, height: 8, rx: 4, fill: '#F2F2EC' }, dashes.el);
  el('rect', { x: -10, y: 990, width: W + 20, height: 100, fill: linGrad('field4', [[0, '#13A050'], [1, '#077D39']]) }, s4a.el);
  const grassRoad = new Grass(s4a.el, { seed: 91, x0: -80, x1: 2520, ground: () => 998, count: 560, h: [12, 44], w: [2, 3.8], colors: ['#0B8A40', '#14A050', '#08743A', '#2BB463'], lean: 0.12 });
  const TRUCK_X = 1094;
  const trk = pomarTruck(s4a.el, TRUCK_X, 952, 0.85);
  trk.door.sx = 0.1;                                              // side door open: crates visible inside
  const crate4 = N(trk.cargo, { x: -520, y: -1300, s: 1 });
  crate(crate4.el, { w: 240, h: 120 });
  const h4 = textLine(s4a.el, 'Da Pomar até sua mesa.', { x: 960, y: 196, size: 96 });
  const u4 = (() => { const [a] = h4.spans[3], [b, bw] = h4.spans[4]; return swash(s4a.el, a - 4, b + bw - 22, 222); })();
  const drive = { t0: 31.5, ramp: 1.5, v: 380 };
  const driveDist = t => {
    const u = Math.max(0, Math.min(1, (t - drive.t0) / drive.ramp));
    const ramp = drive.v * drive.ramp * (u * u * u - u * u * u * u / 2);
    return t <= drive.t0 + drive.ramp ? ramp : drive.v * drive.ramp * 0.5 + drive.v * (t - drive.t0 - drive.ramp);
  };

  tl.set(s4, { o: 1 }, 29.3);
  tl.to(iris, { r: 1560, duration: 1.0, ease: 'power3.inOut' }, 29.3);
  tl.set(bgRect, { attr: { fill: C.sky } }, 30.35);
  tl.set(s3, { o: 0 }, 30.35);
  // a crate arcs in through the open side door, the door closes, the truck leaves
  const CL = bar(16, 1);                                          // 30.5
  tl.to(crate4, { x: -35, duration: 0.62, ease: 'power1.out' }, CL - 0.62);
  tl.to(crate4, { y: -250, duration: 0.62, ease: 'power2.in' }, CL - 0.62);
  tl.to(crate4, { s: 0.55, r: 6, duration: 0.62, ease: 'sine.in' }, CL - 0.62);
  tl.to(trk.door, { sx: 1, duration: 0.42, ease: 'power2.inOut' }, CL + 0.18);
  tl.set(crate4, { o: 0 }, CL + 0.62);
  tl.to(trk.body, { y: 6, duration: 0.07, ease: 'power2.out' }, CL + 0.58);
  tl.to(trk.body, { y: 0, duration: 0.8, ease: 'elastic.out(1,0.35)' }, CL + 0.65);
  showWords(h4, 31.35);
  tl.fromTo(u4, { drawSVG: '0%' }, { drawSVG: '100%', duration: 0.55, ease: 'power2.inOut' }, 32.2);
  tl.to(trk.n, { x: TRUCK_X + 90, duration: 5.4, ease: 'sine.inOut' }, 31.8);
  hideWords(h4, 36.9);
  tl.to(u4, { opacity: 0, duration: 0.4, ease: 'none' }, 36.9);
  tl.to(trk.n, { x: 2900, duration: 1.3, ease: 'power2.in' }, 37.1);

  /* ================================================================ S4b · Cuidado em cada entrega (38–43 s) */
  const map = N(s4.w, { y: 1120 });
  el('rect', { width: W, height: H, fill: '#F1F6F2' }, map.el);
  let seed = 7;
  const rnd = () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };
  const colsX = [-40, 150, 360, 600, 820, 1040, 1270, 1480, 1700, 1900];
  const rowsY = [-40, 120, 300, 520, 640, 860, 1000, 1120];
  for (let c = 0; c < colsX.length - 1; c++) for (let r = 0; r < rowsY.length - 1; r++) {
    const x = colsX[c] + 22, y = rowsY[r] + 22, w = colsX[c + 1] - colsX[c] - 44, h = rowsY[r + 1] - rowsY[r] - 44;
    const park = rnd() < 0.14;
    el('rect', { x, y, width: w, height: h, rx: 18, fill: park ? '#CFEAD8' : rnd() < 0.5 ? '#E2ECE5' : '#E8F0EA' }, map.el);
    if (park) for (let k = 0; k < 3; k++) el('circle', { cx: x + w * (0.25 + k * 0.25), cy: y + h * 0.5 + (k % 2 ? -8 : 8), r: Math.min(h, 60) * 0.32, fill: '#9AD6AF' }, map.el);
  }
  const routeD = 'M330,722 C470,722 540,452 760,452 C962,452 968,742 1170,742 C1372,742 1392,432 1592,432';
  el('path', { d: routeD, stroke: '#fff', 'stroke-width': 30, 'stroke-linecap': 'round', fill: 'none' }, map.el);
  const routeBg = stroke(routeD, '#F7D2B6', 10, map.el, { 'stroke-dasharray': '2 16' });
  const route = stroke(routeD, C.orange, 10, map.el);
  const routeLen = route.getTotalLength();
  const rp = { p: 0 };
  const hub = pin(map.el, 330, 722, C.greenShade, C.paper);
  const hubClip = uid('hc');
  el('circle', { cx: 0, cy: -84, r: 31 }, el('clipPath', { id: hubClip }, defs));
  el('image', { href: 'assets/logo/logo-80.png', x: -40, y: -124, width: 80, height: 80, 'clip-path': `url(#${hubClip})` }, hub.el);
  const stops = [[760, 452, 'carrinho', 'Mercados'], [1170, 742, 'talheres', 'Restaurantes'], [1592, 432, 'cesta', 'Hortifrútis']].map(([x, y, ic, label]) => {
    const p = pin(map.el, x, y, C.green);
    ICON[ic](p.icon, C.greenShade);
    const lb = N(map.el, { x, y: y + 52, o: 0 });
    el('text', { x: 0, y: 0, 'text-anchor': 'middle', 'font-family': 'Outfit', 'font-weight': 600, 'font-size': 30, fill: C.ink }, lb.el).textContent = label;
    // route fraction where this stop sits
    let best = 0, bd = 1e9;
    for (let i = 0; i <= 400; i++) { const q = route.getPointAtLength(routeLen * i / 400); const d = Math.hypot(q.x - x, q.y - y); if (d < bd) { bd = d; best = i / 400; } }
    return { p, lb, f: best };
  });
  const dot = N(map.el, { x: 330, y: 722, s: 0 });
  el('circle', { r: 26, fill: C.orange, opacity: 0.25 }, dot.el);
  el('circle', { r: 16, fill: C.orange, stroke: '#fff', 'stroke-width': 5 }, dot.el);
  const hMap = textLine(map.el, 'Cuidado em cada entrega.', { x: 960, y: 196, size: 92 });

  tl.to(s4a, { y: -1120, duration: 1.15, ease: 'power3.inOut' }, 38.0);
  tl.to(map, { y: 0, duration: 1.15, ease: 'power3.inOut' }, 38.0);
  tl.to(hub, { s: 1, duration: 0.7, ease: 'back.out(2)' }, 38.75);
  tl.to(dot, { s: 1, duration: 0.5, ease: 'back.out(2)' }, 39.0);
  showWords(hMap, 39.05);
  const R0 = 39.25, RD = 2.65;
  tl.to(rp, { p: 1, duration: RD, ease: 'sine.inOut' }, R0);
  stops.forEach((st, i) => {
    const ta = R0 + RD * Math.acos(1 - 2 * st.f) / Math.PI;     // sine.inOut inverse
    tl.to(st.p, { s: 1, duration: 0.65, ease: 'back.out(2.2)' }, ta - 0.32);
    CUES.pins.push(ta - 0.24);
    tl.to(st.lb, { o: 1, duration: 0.4, ease: 'none' }, ta - 0.1);
    tl.fromTo(st.lb, { y: st.p.y + 70 }, { y: st.p.y + 52, duration: 0.6, ease: 'power3.out', immediateRender: false }, ta - 0.1);
  });
  hideWords(hMap, 42.25);

  /* ---- map → S5: the travelling dot swells to fill the frame, then becomes the first value */
  const coverL = el('g', {}, top);
  const cover = N(coverL, { x: 1592, y: 432, s: 0 });
  el('circle', { r: 16, fill: C.orange }, cover.el);
  tl.set(cover, { s: 1 }, 42.65);
  tl.set(dot, { o: 0 }, 42.65);
  tl.to(cover, { s: 112, duration: 0.85, ease: 'power2.in' }, 42.65);
  const SWAP5 = bar(22, 3);                                       // 43.5
  tl.set(s4, { o: 0 }, SWAP5);
  tl.to(vignette, { o: 0, duration: 0.9, ease: 'sine.inOut' }, SWAP5);
  tl.set(bgRect, { attr: { fill: C.paper } }, SWAP5);

  /* ================================================================ S5 · Qualidade, frescor, pontualidade (43–48 s) */
  const s5 = scene(world);
  const ICONS5 = {
    selo(p) {
      let d = '';
      for (let i = 0; i < 32; i++) { const a = (i / 32) * Math.PI * 2 - Math.PI / 2, r = i % 2 ? 47 : 55; d += `${i ? 'L' : 'M'}${(Math.cos(a) * r).toFixed(1)},${(Math.sin(a) * r).toFixed(1)}`; }
      return [stroke(d + 'Z', '#fff', 8, p), stroke('M-21,2 L-6,17 L22,-14', '#fff', 10, p)];
    },
    folha(p) {
      return [stroke('M-36,36 C-46,-14 -6,-52 44,-48 C48,0 8,44 -36,36 Z', '#fff', 9, p), stroke('M-36,36 C-10,10 10,-14 30,-34', '#fff', 8, p)];
    },
    caminhao(p) {
      return [stroke('M-54,-24 L10,-24 L10,20 L-54,20 Z M10,-6 L34,-6 L52,10 L52,20 L10,20', '#fff', 8, p),
        stroke('M-41,30 a10,10 0 1 0 20,0 a10,10 0 1 0 -20,0 M25,30 a10,10 0 1 0 20,0 a10,10 0 1 0 -20,0', '#fff', 7, p)];
    },
    relogio(p) {
      const ring = stroke('M0,-52 A52,52 0 1 1 -0.1,-52', '#fff', 9, p);
      const hand = N(p); stroke('M0,0 L0,-34', '#fff', 9, hand.el);
      const hand2 = N(p); stroke('M0,0 L22,0', '#fff', 9, hand2.el);
      el('circle', { r: 7, fill: '#fff' }, p);
      return [ring, null, hand, hand2];
    },
  };
  const vals = [[560, C.orange, 'Qualidade', 'selo'], [960, C.green, 'Frota própria', 'caminhao'], [1360, C.greenShade, 'Entrega rápida', 'relogio']].map(([x, color, word, ic], i) => {
    const n = N(s5.w, { x, y: 470, s: i ? 0 : 1 });
    const disc = el('circle', { r: 120, fill: color }, n.el);
    const icon = N(n.el, { s: 1 });
    const strokes = ICONS5[ic](icon.el);
    const label = textLine(s5.w, word, { x, y: 698, size: 50 });
    return { n, disc, icon, strokes, label, i };
  });
  vals[0].n.o = 0;
  tl.set(s5, { o: 1 }, SWAP5);
  tl.to(cover, { x: 560, y: 470, s: 7.5, duration: 0.5, ease: 'power3.out' }, SWAP5);
  tl.set(cover, { o: 0 }, SWAP5 + 0.5);
  tl.set(vals[0].n, { o: 1 }, SWAP5 + 0.5);
  const land5 = [bar(23), bar(23, 2), bar(24)];
  vals.forEach((v, i) => {
    const t = land5[i];
    if (i) {
      tl.fromTo(v.n, { y: 540 }, { y: 470, duration: 0.8, ease: 'power3.out', immediateRender: false }, t - 0.25);
      tl.to(v.n, { s: 1, duration: 0.75, ease: 'back.out(1.9)' }, t - 0.25);
    }
    const [a, b, hand, hand2] = v.strokes;
    tl.fromTo(a, { drawSVG: '0%' }, { drawSVG: '100%', duration: 0.8, ease: 'power2.inOut' }, t + 0.05);
    if (b) tl.fromTo(b, { drawSVG: '0%' }, { drawSVG: '100%', duration: 0.5, ease: 'power2.out' }, t + 0.55);
    if (hand) {
      tl.set([hand, hand2], { s: 0 }, 0);
      tl.to([hand, hand2], { s: 1, duration: 0.4, ease: 'back.out(2)' }, t + 0.4);
      tl.to(hand, { r: 360, duration: 1.6, ease: 'power2.inOut' }, t + 0.5);
      tl.to(hand2, { r: 30, duration: 1.6, ease: 'power2.inOut' }, t + 0.5);
    }
    showWords(v.label, t + 0.12, 1.0);
  });
  const float5 = { k: 1 };

  /* ---- S5 → logo: the three colours fly into the shapes of the original logo */
  vals.forEach(v => hideWords(v.label, 47.15 + v.i * 0.06));
  vals.forEach(v => tl.to(v.icon, { s: 0, duration: 0.45, ease: 'back.in(2)' }, 47.3 + v.i * 0.05));
  tl.to(float5, { k: 0, duration: 0.6, ease: 'none' }, 47.4);
  const CR = 150, cAng = a => [OX + CR * Math.cos(a * Math.PI / 180), OY + CR * Math.sin(a * Math.PI / 180)];
  const A0 = LOGO.crescent.a0 - 8, A1 = LOGO.crescent.a1 + 6;
  const [c2x, c2y] = cAng(A0);
  const stemBase = [LX + (LOGO.stem[0] + LOGO.stem[2]) / 2, LY + LOGO.stem[3] - 10];
  const M0 = 47.7, MD = 1.5;                                     // logo complete on bar 26, beat 3 (51.0 s)
  tl.to(vals[0].n, { x: OX, y: OY, s: LOGO.or / 120, duration: MD, ease: 'power3.inOut' }, M0);
  tl.to(vals[1].n, { x: c2x, y: c2y, s: 0.17, duration: MD, ease: 'power3.inOut' }, M0 + 0.06);
  tl.to(vals[2].n, { x: stemBase[0], y: stemBase[1], s: 0.15, duration: MD, ease: 'power3.inOut' }, M0 + 0.12);

  /* ================================================================ S6 · logo original + assinatura (49–60 s) */
  const s6 = scene(world);
  const endCard = N(s6.w, { x: 960, y: 540 });
  const ec = el('g', { transform: 'translate(-960,-540)' }, endCard.el);
  const logoG = el('g', { transform: `translate(${LX},${LY})` }, ec);
  const mk = (id) => el('mask', { id, maskUnits: 'userSpaceOnUse', x: -200, y: -200, width: 1000, height: 1000 }, defs);
  // stem: rises from the soil
  const vf = el('linearGradient', { id: 'vfeather', x1: 0, y1: 0, x2: 0, y2: 1 }, defs);
  el('stop', { offset: 0, 'stop-color': '#fff', 'stop-opacity': 0 }, vf);
  el('stop', { offset: 1, 'stop-color': '#fff', 'stop-opacity': 1 }, vf);
  const mStem = mk('mStem');
  const stemSolid = el('rect', { x: 0, y: 600, width: 560, height: 700, fill: '#fff' }, mStem);
  const stemFeather = el('rect', { x: 0, y: 560, width: 560, height: 40, fill: 'url(#vfeather)' }, mStem);
  // leaves: open from where they meet the stem
  const rf = el('radialGradient', { id: 'rfeather' }, defs);
  el('stop', { offset: 0.78, 'stop-color': '#fff', 'stop-opacity': 1 }, rf);
  el('stop', { offset: 1, 'stop-color': '#fff', 'stop-opacity': 0 }, rf);
  const leafMask = (id, b) => { const m = mk(id); return el('circle', { cx: b[0] + 6, cy: b[1] + 4, r: 0, fill: 'url(#rfeather)' }, m); };
  const mLeafT = leafMask('mLeafT', LOGO.leafTop.base), mLeafB = leafMask('mLeafB', LOGO.leafBottom.base);
  // crescent: swept around the orange circle
  const mCres = mk('mCres');
  const cresSector = el('path', { d: '', fill: '#fff' }, mCres);
  const part = (name, mask) => {
    const n = N(logoG, { o: mask ? 1 : 0 });
    const g = el('g', mask ? { mask: `url(#${mask})` } : {}, n.el);
    el('image', { href: `assets/logo/part-${name}.png`, x: 0, y: 0, width: LOGO.size, height: LOGO.size }, g);
    return n;
  };
  const pStem = part('stem', 'mStem'), pLeafT = part('leafTop', 'mLeafT'), pLeafB = part('leafBottom', 'mLeafB');
  const pCres = part('crescent', 'mCres'), pOrange = part('orange', null);
  const fullLogo = N(logoG, { o: 0 });
  el('image', { href: 'assets/logo/logo-full.png', x: 0, y: 0, width: LOGO.size, height: LOGO.size }, fullLogo.el);
  const rev = { stem: 0, lt: 0, lb: 0, cres: 0 };

  const name1 = N(ec, { x: 960, y: 742 });
  const pomarClip = uid('pc');
  el('rect', { x: -400, y: -100, width: 800, height: 128 }, el('clipPath', { id: pomarClip }, defs));
  const pomarIn = N(el('g', { 'clip-path': `url(#${pomarClip})` }, name1.el), { y: 130 });
  el('text', { x: 6, y: 0, 'text-anchor': 'middle', 'font-family': 'Outfit', 'font-weight': 700, 'font-size': 112, 'letter-spacing': 12, fill: C.greenShade }, pomarIn.el).textContent = 'POMAR';
  const distT = el('text', { x: 975, y: 800, 'text-anchor': 'middle', 'font-family': 'Outfit', 'font-weight': 500, 'font-size': 31, 'letter-spacing': 30, fill: C.orange, opacity: 0 }, ec);
  distT.textContent = 'DISTRIBUIDORA';
  const tag = textLine(ec, 'Da Pomar até sua mesa.', { x: 960, y: 886, size: 44, weight: 500, fill: C.sub });
  const uTag = (() => { const [a] = tag.spans[3], [b, bw] = tag.spans[4]; return swash(ec, a - 2, b + bw - 12, 906, 6); })();

  tl.set(s6, { o: 1 }, M0);
  tl.to(pOrange, { o: 1, duration: 0.3, ease: 'none' }, M0 + MD - 0.05);
  tl.set(vals[0].n, { o: 0 }, M0 + MD + 0.3);
  const RV = M0 + MD;                                            // 49.15
  tl.to(rev, { cres: 1, duration: 1.45, ease: 'power2.inOut' }, RV + 0.05);
  tl.to(vals[1].n, { s: 0, duration: 0.35, ease: 'power2.in' }, RV + 1.2);
  tl.to(rev, { stem: 1, duration: 1.15, ease: 'power2.out' }, RV + 0.15);
  tl.to(vals[2].n, { s: 0, duration: 0.4, ease: 'power2.in' }, RV + 0.15);
  tl.to(rev, { lt: 1, duration: 0.75, ease: 'power2.out' }, RV + 0.85);
  tl.to(rev, { lb: 1, duration: 0.75, ease: 'power2.out' }, RV + 1.0);
  const DONE = RV + 1.8;                                         // ≈ 50.95: whole original logo on screen
  tl.set(fullLogo, { o: 1 }, DONE);
  tl.set([pStem, pLeafT, pLeafB, pCres, pOrange], { o: 0 }, DONE + 0.02);
  tl.to(pomarIn, { y: 0, duration: 1.1, ease: 'power4.out' }, DONE + 0.05);
  tl.to(distT, { attr: { 'letter-spacing': 13.5, x: 966.75 }, opacity: 1, duration: 1.6, ease: 'power3.out' }, DONE + 0.35);
  showWords(tag, bar(27, 1), 1.2, 0.09);
  tl.fromTo(uTag, { drawSVG: '0%' }, { drawSVG: '100%', duration: 0.6, ease: 'power2.inOut' }, bar(27, 1) + 0.9);
  tl.to(endCard, { s: 1.035, duration: DUR - DONE - 0.1, ease: 'sine.inOut' }, DONE + 0.1);
  leak(8.8, 2.2, -500, 2300, 420, '#FFB868', 760, 0.45);
  leak(19.0, 1.8, 2300, -400, 300, '#E9FF9A', 700, 0.32);
  leak(29.2, 1.6, -400, 2200, 900, '#FFC27A', 700, 0.4);
  leak(37.9, 1.6, 2300, -300, 200, '#FFE3A8', 620, 0.35);
  leak(42.6, 1.4, 1700, 300, 500, '#FFB15C', 760, 0.42);
  tl.set({}, {}, DUR);                                           // timeline length = 60 s
  Object.assign(CUES, { sunPop: 0.5, hubPin: 38.82, wipe: COVER, cratePop: 28.5, iris: 29.3, crateLand: CL, doorClose: CL + 0.6, truckGo: drive.t0,
    truckExit: 37.1, mapPan: 38.0, cover: SWAP5, coverStart: 42.65, values: land5, merge: M0, logoDone: DONE, tagline: bar(27, 1), wipeStart: 19.0, sunGo: 9.2 });

  /* ================================================================ per-frame procedural state */
  const lerp = (a, b, k) => a + (b - a) * k;
  const arAt = (f, t) => 5 * wind(f.tree.anchorXY(f.k, t)[0], t) - 2 + 2 * Math.sin(t * 1.6 + f.k);
  function update(t) {
    const vis = n => n.o > 0.002;
    if (vis(s1)) {
      sun1.as = 0.012 * Math.sin(t * 2.1);
      rays.r = t * 1.8;
      hills.forEach(h => h.grass.draw(t));
      grass1Front.draw(t);
      crops.draw(t); sprouts.draw(t);
      birds.draw(t);
      motes1.draw(t, motesK.a);
    }
    if (vis(s2)) {
      farTrees.forEach(tr => tr.update(t));
      clouds2.forEach((c, i) => { c.ax = t * (5 + i * 2); });
      grassFar.draw(t);
      grassMid.draw(t, { grow: grassK.a }); grassNear.draw(t, { grow: grassK.a }); grassFront.draw(t, { grow: grassK.a });
      treeB.update(t); treeA.update(t);
      fallL.draw(t);
      motes2.draw(t, sky2.o);
      beams.as = 0;
      for (const f of [...fruitsA, ...fruitsB]) {
        if (f.hangT === undefined || t < f.hangT) {
          const [x, y] = f.tree.anchorXY(f.k, t);
          f.x = x; f.y = y; f.ar = arAt(f, t);
        } else f.ar = arAt(f, f.hangT);
      }
      const gl = [];
      for (const f of ripen) {
        const u = (t - f.glintT) / 0.7;
        if (u <= 0 || u >= 1 || f.s <= 0) continue;
        const k = Math.sin(Math.PI * u) * 15 * (f.tree === treeB ? 0.7 : 1), gx = f.x - 11, gy = f.y - 12;
        gl.push(`M${R1(gx - k)} ${R1(gy)}L${R1(gx)} ${R1(gy - k * 0.18)}L${R1(gx + k)} ${R1(gy)}L${R1(gx)} ${R1(gy + k * 0.18)}Z`
          + `M${R1(gx)} ${R1(gy - k)}L${R1(gx + k * 0.18)} ${R1(gy)}L${R1(gx)} ${R1(gy + k)}L${R1(gx - k * 0.18)} ${R1(gy)}Z`);
      }
      glintEl.setAttribute('d', gl.join(''));
      if (t >= HERO_LAND && t < 10.9) { const [x, y] = treeA.anchorXY(0, t); hero.x = x; hero.y = y; hero.ar = arAt(fruitsA[0], t); }
    }
    // S3 orbit
    const M = items.length;
    const base = -0.55 + t * 0.2 + orbit.spin * 2.4;
    for (const it of items) {
      const th = base + it.i * 2 * Math.PI / M;
      const m = (1 + (1 - it.k) * 1.7) * orbit.R;
      const depth = (Math.sin(th) + 1) / 2;
      it.n.x = 960 + Math.cos(th) * 800 * m;
      it.n.y = orbit.cy + Math.sin(th) * 282 * m;
      it.n.s = (0.64 + 0.4 * depth) * it.k * orbit.sc;
      if (t < 29.18) it.n.o = Math.min(1, it.k * 1.6);
      it.spin.r = Math.sin(t * 0.9 + it.i * 1.7) * 10;
      it.spin.ay = Math.sin(t * 1.3 + it.i) * 5;
      it.depth = depth;
      const sd = Math.max(0, 0.42 - depth) * 9;
      if (sd > 0.25) { it.fb.setAttribute('stdDeviation', sd.toFixed(2)); it.spin.el.setAttribute('filter', `url(#${it.fid})`); }
      else it.spin.el.removeAttribute('filter');
      const want = Math.sin(th) > 0 ? orbitFront : orbitBack;
      if (it.n.el.parentNode !== want) want.appendChild(it.n.el);
    }
    if (vis(s3)) { bokeh.draw(t, bokehK.a); bokehWarm.draw(t, bokehK.a); }
    for (const layer of [orbitBack, orbitFront]) {
      const kids = items.filter(it => it.n.el.parentNode === layer).sort((a, b) => a.depth - b.depth);
      kids.forEach(it => layer.appendChild(it.n.el));
    }
    // S4 drive
    irisCircle.setAttribute('r', iris.r.toFixed(1));
    if (t > 30.6 && iris.r > 1500) s4.w.removeAttribute('clip-path'); else s4.w.setAttribute('clip-path', `url(#${irisId})`);
    const d = driveDist(t);
    far.x = -((d * 0.12) % 960);
    dashes.x = -((d * 1.0) % 200);
    if (vis(s4) && s4a.y > -1100) {
      rowTrees.forEach(tr => { const nx = (((tr.x - d * 0.4 + 300) % ROW_SPAN) + ROW_SPAN) % ROW_SPAN - 300; tr.dx = nx - tr.x; tr.update(t); });
      grassVerge.draw(t, { scroll: d });
      grassRoad.draw(t, { scroll: d * 1.35 });
    }
    clouds.forEach((c, i) => { c.x = (((CLOUDX[i] + 200 - d * 0.05 - t * 6) % 2300) + 2300) % 2300 - 200; });
    const moving = Math.min(1, Math.max(0, (t - drive.t0) / drive.ramp));
    trk.body.ay = moving * (Math.sin(t * 2 * Math.PI * 1.9) * 1.3 + Math.sin(t * 2 * Math.PI * 4.3) * 0.5);
    const roll = (d + (trk.n.x - TRUCK_X)) / (2 * Math.PI * 62 * trk.n.s) * 360;
    trk.wheels.forEach(w => { w.r = roll; });
    sun4.as = 0.015 * Math.sin(t * 1.7);
    // map route
    const p = rp.p;
    route.setAttribute('stroke-dasharray', `${(routeLen * p).toFixed(1)} ${routeLen + 50}`);
    route.setAttribute('opacity', p > 0.002 ? 1 : 0);
    const q = route.getPointAtLength(routeLen * p);
    dot.x = q.x; dot.y = q.y;
    stops.forEach(st => { st.p.ar = 0; });
    // S5 float
    vals.forEach(v => { v.n.ay = float5.k * Math.sin(t * 1.6 + v.i * 1.1) * 5; });
    // logo reveal masks (in logo image pixels)
    const sTop = LOGO.stem[1] - 30, sBot = LOGO.stem[3] + 48;
    const edge = lerp(sBot, sTop, rev.stem);
    stemSolid.setAttribute('y', edge.toFixed(2));
    stemFeather.setAttribute('y', (edge - 40).toFixed(2));
    mLeafT.setAttribute('r', (rev.lt * 110).toFixed(2));
    mLeafB.setAttribute('r', (rev.lb * 120).toFixed(2));
    const ang = lerp(A0, A1, rev.cres);
    const cx = LOGO.ox, cy = LOGO.oy, R = 260;
    const a0r = (A0 - 4) * Math.PI / 180, a1r = ang * Math.PI / 180;
    cresSector.setAttribute('d', rev.cres <= 0 ? '' :
      `M${cx},${cy} L${cx + R * Math.cos(a0r)},${cy + R * Math.sin(a0r)} A${R},${R} 0 ${ang - A0 + 4 > 180 ? 1 : 0} 1 ${cx + R * Math.cos(a1r)},${cy + R * Math.sin(a1r)} Z`);
    if (rev.cres > 0 && t < RV + 1.6) {                      // green dot leads the sweep
      const [x, y] = cAng(lerp(A0, A1, Math.min(1, rev.cres * 1.04)));
      vals[1].n.x = x; vals[1].n.y = y;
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

  // live preview in a normal browser: index.html?play  or  index.html?t=12.5
  const qs = new URLSearchParams(location.search);
  if (qs.has('t')) seek(parseFloat(qs.get('t')));
  if (qs.has('play')) {
    const audio = new Audio('output/trilha-pomar.wav');
    let t0 = null;
    const loop = now => {
      if (t0 === null) t0 = now;
      const t = ((now - t0) / 1000) % DUR;
      seek(t);
      requestAnimationFrame(loop);
    };
    document.addEventListener('click', () => { audio.currentTime = 0; audio.play(); t0 = null; });
    requestAnimationFrame(loop);
  }
})();
