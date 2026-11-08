// Act 3 (2:00–3:00): IAC — plugins for AI.
//   2:00  "Introducing IAC", outline crops, plugin staircase -> solid icons, plugged into IAC,
//         a wall of plugins rolling by, lockup
//   2:24  someone using IAC (screen only): command bar, plugin list, one command that runs
//         Figma -> Gmail -> Slack, then a burst of quick commands across more plugins
//   2:54  "Anything with Gravity.Ai"
(function () {
  const F = window.FX;
  const { clamp01, lerp, seg, spring } = F;
  let ctx, G, T, E, U;
  const W = 1920, H = 1080;
  const NAME = 'IAC', NAME_LONG = 'Introducional AI Commands';   // change here to rename
  const TAGLINE = ['Anything', `with ${F.BRAND}`];
  const PLUGINS = [
    { key: 'figma', name: 'Figma', desc: 'Design files' },
    { key: 'gmail', name: 'Gmail', desc: 'Email' },
    { key: 'slack', name: 'Slack', desc: 'Team messages' },
    { key: 'notion', name: 'Notion', desc: 'Docs and notes' },
    { key: 'calendar', name: 'Calendar', desc: 'Events and meetings' },
    { key: 'drive', name: 'Drive', desc: 'Files and folders' },
    { key: 'spotify', name: 'Spotify', desc: 'Music' },
    { key: 'youtube', name: 'YouTube', desc: 'Video' },
  ];
  const PI = Object.fromEntries(PLUGINS.map((p, i) => [p.key, i]));
  const glyph = (k) => G.plugins[k];
  const I = {}, D = {}, Z = {};
  const SEQ3 = { crops: [] };

  // ================================================================== INTRO
  function setupIntro() {
    const a = T.iac;
    Object.assign(I, {
      t0: a, title: a + 0.3, sub: a + 1.4, grow: a + 3.0, splits: [a + 5.0, a + 6.25, a + 7.25], fan: a + 7.75,
      conv: [a + 10.0, a + 9.75, a + 9.5, a + 9.25], more: a + 10.5, ring: a + 11.7, text: a + 13.0,
      wall: a + 16.0, lockup: a + 20.0, collapse: a + 23.3,
    });
    ctx.font = '1000px IDR'; ctx.letterSpacing = '0px';
    const q = ctx.measureText('/');
    const sx = (-q.actualBoundingBoxLeft + q.actualBoundingBoxRight) / 2000, sy = (-q.actualBoundingBoxAscent + q.actualBoundingBoxDescent) / 2000;
    const rad = Math.PI / 180;
    SEQ3.crops = [
      { t0: I.grow, draw: F.markCrop(G.iac), vx: -0.13, vy: -0.25, span: 0.34, rot: -12 * rad, zoom: 0.03 },
      { t0: I.splits[0], draw: F.glyphCrop('/'), vx: sx, vy: sy, span: 0.55, rot: 0 },
      { t0: I.splits[1], draw: F.markCrop(glyph('figma')), vx: 0.1, vy: 0.0, span: 0.42, rot: 0 },
      { t0: I.splits[2], draw: F.markCrop(glyph('gmail')), vx: 0.0, vy: -0.05, span: 0.5, rot: 8 * rad },
    ];
    T.pops.push(...I.conv, I.more, I.more + 0.12, I.more + 0.24, I.more + 0.36);
    T.whooshes.push(I.grow, ...I.splits, I.fan, I.ring, I.wall, I.lockup, I.collapse);
    T.i3 = { ...I };
  }

  function title(t) {
    if (t < I.t0 || t > I.grow + 1.3) return;
    ctx.save();
    let a = 1;
    if (t >= I.grow) { F.wipeClip(SEQ3, t); a = F.wipeAlpha(SEQ3, t); }
    if (a > 0) {
      ctx.globalAlpha = a;
      const k = 210 * spring(t - I.t0, 1.9, 0.36);
      F.shape(G.iac, W / 2, 405, k, 'fill', 0.25 * (1 - E.outCubic(seg(t, I.t0, I.t0 + 0.6))));
      if (t >= I.title) F.textLine(['Introducing', NAME], W / 2, 700, F.TITLE, { gaps: [0, F.gapClose(t, I.title, F.TITLE)], alpha: a });
      if (t >= I.sub) {
        const s = E.outCubic(seg(t, I.sub, I.sub + 0.6));
        F.textLine([NAME_LONG], W / 2, 792 + (1 - s) * 12, 38, { alpha: a * s });
      }
    }
    ctx.restore();
  }

  // staircase of plugin panels -> solid icons in a row -> plugged around the IAC piece
  const ROW_GAP = 188, ICON = 116;
  const slotX = (j) => W / 2 + (j - 3.5) * ROW_GAP;
  const SLOTS = { figma: 2, gmail: 3, slack: 4, notion: 5, calendar: 0, drive: 1, spotify: 6, youtube: 7 };
  function family(t) {
    if (t < I.fan || t > I.wall + 0.1) return;
    const keys = ['figma', 'gmail', 'slack', 'notion'];
    const step = 145, size = 243;
    const pFan = seg(t, I.fan + 0.04, I.fan + 0.42);
    const sc = 1 - 0.15 * E.ioCubic(seg(t, I.fan + 0.4, I.conv[0] + 0.2));
    const slide = E.ioCubic(seg(t, I.conv[3], I.conv[0] + 0.3)) * 60;
    for (let i = 0; i < 4; i++) {
      if (t >= I.conv[i]) continue;
      const p = E.outQuart(clamp01((pFan - (3 - i) * 0.08) / 0.76));
      const cx = W / 2 + (i - 1.5) * step * p * sc - slide, cy = H / 2 - (i - 1.5) * step * p * sc + slide;
      const s = lerp(560, size, p) * sc;
      const c = { t0: I.fan, zoom: 0.04, draw: F.markCrop(glyph(keys[i])), vx: 0.06, vy: 0.04, span: 0.78 };
      F.panel(cx - s / 2, cy - s / 2, s, s, F.cropArt(c, t));
    }
    // ring geometry (after I.ring) and its later shrink for the tagline / exit
    const pr = E.ioCubic(seg(t, I.ring, I.ring + 0.75));
    const up = E.ioCubic(seg(t, I.text - 0.7, I.text + 0.05));
    const out = E.inBack(seg(t, I.wall - 0.4, I.wall), 1.6);
    const rs = lerp(1, 0.62, up) * (1 - out), ry = lerp(H / 2, 395, up);
    const R = 330;
    const ringPos = (j) => { const an = -Math.PI / 2 + j * Math.PI / 4 + E.ioCubic(seg(t, I.ring, I.wall)) * 0.35; return [W / 2 + Math.cos(an) * R * rs, ry + Math.sin(an) * R * rs]; };
    const order = ['figma', 'gmail', 'slack', 'notion', 'calendar', 'drive', 'spotify', 'youtube'];
    // spokes
    if (pr > 0 && rs > 0.01) {
      order.forEach((k, j) => {
        const g = E.outCubic(seg(t, I.ring + 0.45 + j * 0.05, I.ring + 0.85 + j * 0.05));
        if (g <= 0) return;
        const [x, y] = ringPos(j), an = Math.atan2(y - ry, x - W / 2);
        const r0 = 128 * rs, r1 = (R - 72) * rs;
        const x0 = W / 2 + Math.cos(an) * r0, y0 = ry + Math.sin(an) * r0;
        const x1 = lerp(x0, W / 2 + Math.cos(an) * r1, g), y1 = lerp(y0, ry + Math.sin(an) * r1, g);
        ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.lineWidth = 2; ctx.strokeStyle = '#000'; ctx.stroke();
        ctx.beginPath(); ctx.arc(x1, y1, 4 * g, 0, Math.PI * 2); ctx.fillStyle = '#000'; ctx.fill();
      });
    }
    // the IAC piece in the middle
    if (t >= I.ring + 0.38 && rs > 0.01) {
      const k = 236 * spring(t - I.ring - 0.38, 2.2, 0.36) * rs;
      F.shape(G.iac, W / 2, ry, k, 'fill');
    }
    // icons
    order.forEach((k, j) => {
      const i0 = keys.indexOf(k);
      let x, y, sz = ICON;
      if (i0 >= 0) {
        if (t < I.conv[i0]) return;
        const p = E.outQuart(seg(t, I.conv[i0], I.conv[i0] + 0.42));
        const fx = W / 2 + (i0 - 1.5) * step * sc - slide, fy = H / 2 - (i0 - 1.5) * step * sc + slide;
        x = lerp(fx, slotX(SLOTS[k]), p); y = lerp(fy, H / 2, p);
        sz *= lerp(0.75, 1, E.outBack(seg(t, I.conv[i0], I.conv[i0] + 0.3))) * (1 + 0.12 * Math.sin(Math.PI * seg(t, I.conv[i0], I.conv[i0] + 0.3)));
      } else {
        const tj = I.more + [0, 0.12, 0.24, 0.36][['calendar', 'drive', 'spotify', 'youtube'].indexOf(k)];
        if (t < tj) return;
        const p = E.outQuart(seg(t, tj, tj + 0.5));
        const from = SLOTS[k] < 4 ? -200 : W + 200;
        x = lerp(from, slotX(SLOTS[k]), p); y = H / 2;
      }
      if (pr > 0) { const [rx, ryy] = ringPos(j); x = lerp(x, rx, pr); y = lerp(y, ryy, pr); sz *= lerp(1, 0.9, pr) * rs; }
      if (sz > 1) F.shape(glyph(k), x, y, sz, 'fill');
    });
    // tagline under the ring
    if (t >= I.text + 0.05 && t < I.wall) {
      const a = 1 - seg(t, I.wall - 0.4, I.wall - 0.1);
      F.textLine(['Plugins', 'for your AI.'], W / 2, 812, F.TITLE, { gaps: [0, F.gapClose(t, I.text + 0.05, F.TITLE)], alpha: a });
    }
  }

  // wall of plugins rolling by
  const EXTRA = [['Code', 'code'], ['Docs', 'doc'], ['Search', 'search'], ['Charts', 'chart'], ['Images', 'image'], ['Web', 'globe'], ['Mail', 'mail']];
  function chip(x, cy, item, s = 1) {
    const [name, path] = item;
    U.font(28 * s, 'UIM');
    const w = (ctx.measureText(name).width + 96) * 1;
    U.pill(x, cy - 38 * s, w, 76 * s, { fill: '#ffffff', stroke: '#000000' });
    F.shape(path, x + 40 * s, cy, 40 * s, 'fill');
    U.text(name, x + 72 * s, cy, 28 * s, { face: 'UIM' });
    return w;
  }
  function wall(t) {
    if (t < I.wall - 0.1 || t > I.lockup + 0.3) return;
    const all = [...PLUGINS.map((p) => [p.name, glyph(p.key)]), ...EXTRA.map(([n, k]) => [n, G.icons[k]])];
    const rows = [0, 1, 2, 3].map((r) => all.slice(r * 4).concat(all.slice(0, r * 4)));
    const pin = E.outQuart(seg(t, I.wall - 0.1, I.wall + 0.6)), pout = E.inQuart(seg(t, I.lockup - 0.45, I.lockup));
    rows.forEach((items, r) => {
      const dir = r % 2 ? 1 : -1, y = 270 + r * 180;
      // measure one cycle
      let cyc = 0; const ws = items.map((it) => { U.font(28, 'UIM'); const w = ctx.measureText(it[0]).width + 96; cyc += w + 28; return w; });
      const speed = 150 + r * 25;
      let off = ((t - I.wall) * speed * dir) % cyc; if (off > 0) off -= cyc;
      const enter = (1 - pin) * 1400 * -dir + pout * 1400 * dir;
      let x = off - cyc + enter;
      ctx.save(); ctx.globalAlpha *= clamp01(pin * 1.5) * (1 - pout);
      while (x < W + cyc) {
        items.forEach((it, i) => { if (x + ws[i] > -10 && x < W + 10) chip(x, y, it); x += ws[i] + 28; });
      }
      ctx.restore();
    });
  }

  function lockup(t) {
    if (t < I.lockup || t > I.collapse + 0.5) return;
    const col = E.inBack(seg(t, I.collapse, I.collapse + 0.45), 1.8);
    const s = 1 - col;
    if (s <= 0.002) return;
    const size = 150, mk = 150, gap = 50;
    const w = F.measure(NAME, size);
    const x0 = W / 2 - (mk + gap + w) / 2, cy = H / 2 - 20;
    ctx.save();
    const push = 1 + 0.03 * E.ioCubic(seg(t, I.lockup + 0.6, I.collapse));
    ctx.translate(W / 2, cy); ctx.scale(s * push, s * push); ctx.translate(-W / 2, -cy);
    F.shape(G.iac, x0 + mk / 2, cy, mk * spring(t - I.lockup, 2.3, 0.33), 'fill');
    ctx.save();
    const r = x0 + mk / 2; ctx.beginPath(); ctx.rect(r, 0, W - r, H); ctx.clip();
    const q = E.outExpo(seg(t, I.lockup + 0.08, I.lockup + 0.85));
    F.font(size); ctx.letterSpacing = `${lerp(0.08, -0.015, q) * size}px`;
    ctx.fillStyle = '#000'; ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
    ctx.fillText(NAME, x0 + mk + gap + (1 - q) * -110, cy + (F.CAP * size) / 2);
    ctx.restore();
    const a = E.outCubic(seg(t, I.lockup + 0.75, I.lockup + 1.3));
    F.textLine(['by', F.BRAND], x0 + mk + gap + 6, cy + 104 + (1 - a) * 14, 40, { anchor: 'left', alpha: a });
    ctx.restore();
  }

  function intro(t) {
    if (t < I.t0 || t > I.collapse + 0.6) return;
    title(t);
    if (t >= I.grow && t < I.fan) F.drawSequence(SEQ3, t);
    family(t);
    wall(t);
    lockup(t);
  }

  // ================================================================== DEMO (someone using IAC)
  const BAR = { x: 470, y: 228, w: 980, h: 78 };
  const LIST = { x: 470, y: 318, w: 980, row: 66, rows: 6 };
  const CARDS = [{ x: 260, y: 380, w: 440, h: 500 }, { x: 740, y: 380, w: 440, h: 500 }, { x: 1220, y: 380, w: 440, h: 500 }];
  const GRID = [0, 1, 2, 3, 4, 5].map((i) => ({ x: 260 + (i % 3) * 480, y: 404 + Math.floor(i / 3) * 266, w: 440, h: 240 }));
  function setupDemo() {
    const a = T.demo3, d = D;
    d.t0 = a; d.out = a + 29.0;
    d.cmdK = a + 1.3; d.open = a + 1.45;
    d.slash = a + 2.2;
    d.down = [0, 1, 2, 3, 4, 5, 6].map((i) => a + 2.8 + i * 0.34);
    d.esc = a + 5.35;
    d.cmd = 'Export the hero from Figma, email it to Ana and post it in #design.';
    d.type = U.typeTimes(d.cmd, a + 5.65, 101, 15.5);
    const at = (word) => d.type[d.cmd.indexOf(word) + word.length - 1] + 0.05;
    d.detect = [at('Figma'), at('email'), at('#design')];
    d.enter = U.last(d.type) + 0.45;
    const R = d.enter + 0.1; d.R = R;
    d.cards = [R + 0.15, R + 0.27, R + 0.39];
    d.fig = { select: R + 1.0, scan: [R + 1.4, R + 2.4], file: R + 2.5, done: R + 3.0 };
    d.link1 = [R + 3.0, R + 3.5];
    d.mail = { to: U.typeTimes('Ana', R + 3.6, 5, 18), subj: U.typeTimes('New hero', R + 3.9, 6, 20), body: U.typeTimes("Hi Ana, here's the new hero. Thoughts?", R + 4.4, 7, 30), send: R + 5.6, done: R + 6.0 };
    d.link2 = [R + 6.0, R + 6.4];
    d.slack = { msg: R + 6.8, react: [R + 7.5, R + 7.9, R + 8.2], done: R + 8.6 };
    d.sum1 = R + 8.8;
    d.M0 = R + 9.6;
    d.quick = [
      ['/cal', 'endar book a design review on Friday at 10', 'calendar'],
      ['/not', "ion summarize today's meeting notes", 'notion'],
      ['/dri', 've share the brand folder with Ana', 'drive'],
      ['/spo', 'tify play deep focus', 'spotify'],
      ['/you', 'tube find the keynote clip at 12:40', 'youtube'],
    ].map(([pre, rest, key], k) => {
      const t0 = d.M0 + 0.6 + k * 1.42;
      const typeT = U.typeTimes(pre, t0, 200 + k, 14);
      const tab = U.last(typeT) + 0.22, enter = tab + 0.32;
      return { pre, rest, key, typeT, tab, enter, card: enter + 0.08 };
    });
    d.summary = U.last(d.quick).card + 0.55;
    d.keycaps = [
      { t: d.cmdK, keys: ['⌘', 'K'] }, ...d.down.map((tt) => ({ t: tt, keys: ['↓'] })), { t: d.esc, keys: ['esc'] },
      { t: d.enter, keys: ['↵'] }, ...d.quick.flatMap((q) => [{ t: q.tab, keys: ['tab'] }, { t: q.enter, keys: ['↵'] }]),
    ];
    // sound cues
    T.keys.push(d.slash, ...d.type, ...d.quick.flatMap((q) => q.typeT));
    T.keys3 = d.keycaps.map((k) => k.t);
    T.softKeys.push(...d.mail.to, ...d.mail.subj, ...d.mail.body);
    T.pops.push(d.open, d.slash + 0.05, ...d.detect, ...d.cards, d.fig.file, d.slack.msg, ...d.slack.react, d.sum1, ...d.quick.map((q) => q.card), d.summary);
    T.whooshes.push(a, d.link1[0], d.link2[0], d.mail.send, d.M0, d.out);
    T.scans.push(d.fig.select, ...d.down);
    T.checks.push(d.fig.done, d.mail.done, d.slack.done);
    T.checks3 = d.quick.map((q) => q.card + 0.35);
    T.sends.push(d.enter);
    T.d3 = { R, enter: d.enter, sum1: d.sum1, M0: d.M0, summary: d.summary, out: d.out, scan: d.fig.scan };
  }

  function keycaps(t) {
    for (const kc of D.keycaps) {
      if (t < kc.t - 0.15 || t > kc.t + 0.65) continue;
      const a = clamp01((t - kc.t + 0.15) / 0.12) * (1 - clamp01((t - kc.t - 0.4) / 0.25));
      const press = Math.sin(Math.PI * clamp01((t - kc.t + 0.02) / 0.2));
      const ws = kc.keys.map((k) => Math.max(58, U.width(k, 24, 'UIM') + 34));
      let x = W / 2 - (ws.reduce((s, w) => s + w, 0) + 10 * (ws.length - 1)) / 2;
      ctx.save(); ctx.globalAlpha *= a;
      kc.keys.forEach((k, i) => {
        const w = ws[i], h = 50, y = 1022 + press * 3;
        U.pill(x, y - h / 2, w, h, { r: 10, fill: press > 0.3 ? '#000000' : '#ffffff', stroke: '#000000' });
        U.text(k, x + w / 2, y, 24, { face: 'UIM', align: 'center', color: press > 0.3 ? '#ffffff' : '#000000' });
        x += w + 10;
      });
      ctx.restore();
    }
  }
  function dots() {
    ctx.fillStyle = '#e9e9e9';
    for (let y = U.WIN.y + U.BAR + 26; y < U.WIN.y + U.WIN.h; y += 34) for (let x = U.WIN.x + 26; x < U.WIN.x + U.WIN.w; x += 34) ctx.fillRect(x - 1.5, y - 1.5, 3, 3);
  }
  function topBar(t) {
    const cy = U.WIN.y + U.BAR / 2;
    U.hline(U.WIN.x, U.WIN.x + U.WIN.w, U.WIN.y + U.BAR, U.C.line);
    F.shape(G.iac, U.WIN.x + 46, cy, 30, 'fill');
    U.text(NAME, U.WIN.x + 72, cy, 23, { face: 'UIM' });
    const x = U.WIN.x + 72 + U.width(NAME, 23, 'UIM') + 16;
    const w = 34 + U.width(F.BRAND, 17) + 16;
    U.pill(x, cy - 15, w, 30, { stroke: U.C.guide });
    F.shape(G.gravity, x + 20, cy, 17, 'fill');
    U.text(F.BRAND, x + 34, cy, 17, { color: '#555555' });
    for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.arc(U.WIN.x + U.WIN.w - 70 + i * 13, cy, 2.8, 0, Math.PI * 2); ctx.fillStyle = '#000'; ctx.fill(); }
  }

  function commandBar(t, d) {
    if (t < d.open) return;
    const s = spring(t - d.open, 2.6, 0.42), a = clamp01((t - d.open) / 0.12);
    ctx.save(); ctx.globalAlpha *= a;
    const cx = BAR.x + BAR.w / 2, cy = BAR.y + BAR.h / 2;
    ctx.translate(cx, cy); ctx.scale(lerp(0.94, 1, Math.min(1, s)), lerp(0.94, 1, Math.min(1, s))); ctx.translate(-cx, -cy);
    U.pill(BAR.x, BAR.y, BAR.w, BAR.h, { r: 22, fill: '#ffffff', stroke: '#000000' });
    F.shape(G.iac, BAR.x + 42, cy, 30, 'fill');
    // what the bar shows
    let str = '', ghost = '', caretT = d.open;
    if (t >= d.slash && t < d.esc) { str = '/'; caretT = d.slash; }
    else if (t >= d.type[0] && t < d.M0) { const n = U.typedN(d.type, t); str = d.cmd.slice(0, n); caretT = n ? d.type[n - 1] : d.esc; if (t >= d.enter) str = d.cmd; }
    else if (t >= d.M0) {
      for (const q of d.quick) {
        if (t < q.typeT[0]) break;
        const n = U.typedN(q.typeT, t);
        str = q.pre.slice(0, n); caretT = q.typeT[n - 1];
        if (n === q.pre.length) ghost = q.rest;
        if (t >= q.tab) { str = q.pre + q.rest; ghost = ''; caretT = q.tab; }
        if (t >= q.enter + 0.3) { str = ''; ghost = ''; caretT = q.enter + 0.3; }
      }
    }
    const fs = 24, tx = BAR.x + 78;
    if (!str) U.text(t >= d.M0 ? 'Type a command' : 'Type a command or / for plugins', tx, cy, fs, { color: U.C.sub });
    else {
      // keep the end of a long command visible
      U.font(fs); let shown = str;
      const maxW = BAR.w - 78 - 40 - (t >= d.detect[0] && t < d.M0 ? 330 : 0);
      while (ctx.measureText(shown).width > maxW) shown = shown.slice(1);
      if (shown !== str) shown = '…' + shown.slice(1);
      U.text(shown, tx, cy, fs);
      if (ghost) U.text(ghost, tx + U.width(shown, fs), cy, fs, { color: '#b0b0b0' });
      str = shown;
    }
    if (U.caretVisible(t, caretT) && !(t > d.enter && t < d.M0)) { ctx.fillStyle = '#000'; ctx.fillRect(tx + (str ? U.width(str, fs) + 2 : 0), cy - 15, 2, 30); }
    // detected plugins as chips at the right of the bar
    if (t < d.M0) {
      const ks = ['figma', 'gmail', 'slack'];
      const ws = ks.map((k) => U.width(PLUGINS[PI[k]].name, 17, 'UIM') + 50);
      let x = BAR.x + BAR.w - 22 - ws.reduce((a, b) => a + b, 0) - 8 * (ks.length - 1);
      ks.forEach((k, i) => {
        const td = d.detect[i], w = ws[i], name = PLUGINS[PI[k]].name;
        if (t < td) { x += w + 8; return; }
        const p = E.outBack(seg(t, td, td + 0.3));
        ctx.save(); ctx.globalAlpha *= clamp01(p);
        U.pill(x, cy - 18, w, 36, { fill: '#000000' });
        ctx.save(); ctx.translate(x + 20, cy); ctx.scale(1, 1);
        ctx.fillStyle = '#fff'; ctx.scale(18, 18); ctx.fill(glyph(k), 'evenodd'); ctx.restore();
        U.text(name, x + 36, cy, 17, { face: 'UIM', color: '#ffffff' });
        ctx.restore();
        x += w + 8;
      });
    }
    ctx.restore();
    // plugin list
    if (t >= d.slash + 0.05 && t < d.esc + 0.25) {
      const p = E.outQuart(seg(t, d.slash + 0.05, d.slash + 0.35)), q = 1 - seg(t, d.esc, d.esc + 0.22);
      const hRows = LIST.rows * LIST.row;
      let hi = 0; for (const td of d.down) if (t >= td) hi++;
      hi = Math.min(hi, PLUGINS.length - 1);
      const scroll = Math.max(0, hi - (LIST.rows - 2)) * LIST.row;
      const prevScroll = Math.max(0, hi - 1 - (LIST.rows - 2)) * LIST.row;
      const sp = E.ioCubic(seg(t, d.down[Math.max(0, hi - 1)], d.down[Math.max(0, hi - 1)] + 0.22));
      const so = hi > 0 ? lerp(prevScroll, scroll, sp) : 0;
      ctx.save(); ctx.globalAlpha *= p * q;
      const h = hRows * p + 16;
      U.pill(LIST.x, LIST.y, LIST.w, h, { r: 18, fill: '#ffffff', stroke: '#000000' });
      ctx.save(); F.rr(LIST.x, LIST.y, LIST.w, h, 18); ctx.clip();
      PLUGINS.forEach((pl, i) => {
        const y = LIST.y + 8 + i * LIST.row - so;
        const hiP = i === hi ? E.outCubic(seg(t, hi ? d.down[hi - 1] : d.slash, (hi ? d.down[hi - 1] : d.slash) + 0.15)) : 0;
        if (i === hi) U.pill(LIST.x + 8, y + 3, LIST.w - 16, LIST.row - 6, { r: 13, fill: '#000000' });
        const col = i === hi ? '#ffffff' : '#000000';
        ctx.save(); ctx.translate(LIST.x + 46, y + LIST.row / 2); ctx.scale(34, 34); ctx.fillStyle = col; ctx.fill(glyph(pl.key), 'evenodd'); ctx.restore();
        U.text(pl.name, LIST.x + 84, y + LIST.row / 2, 22, { face: 'UIM', color: col });
        U.text(pl.desc, LIST.x + 84 + U.width(pl.name, 22, 'UIM') + 18, y + LIST.row / 2, 19, { color: i === hi ? '#bdbdbd' : U.C.sub });
        if (i === hi) U.text('↵', LIST.x + LIST.w - 40, y + LIST.row / 2, 22, { color: '#ffffff', align: 'center', alpha: hiP });
      });
      ctx.restore();
      ctx.restore();
    }
  }

  function cardFrame(c, t, t0, key, status, done, g) {
    U.growPanel(c.x, c.y, c.w, c.h, t, t0, () => {
      F.shape(glyph(key), c.x + 34, c.y + 32, 30, 'fill');
      U.text(PLUGINS[PI[key]].name, c.x + 60, c.y + 32, 22, { face: 'UIM' });
      U.text(status, c.x + c.w - 24, c.y + 32, 18, { color: done ? '#000000' : U.C.sub, face: done ? 'UIM' : 'UI', align: 'right' });
      U.hline(c.x, c.x + c.w, c.y + 62, U.C.line);
      g();
    }, { r: 8 });
  }
  function wireframe(x, y, w, h, s = 1) {
    // a tiny landing page: nav, headline, text, button, image
    ctx.save();
    U.pill(x, y, w, h, { r: 6 * s, fill: '#ffffff', stroke: '#cacaca' });
    U.pill(x + 14 * s, y + 14 * s, 26 * s, 8 * s, { fill: '#000000' });
    for (let i = 0; i < 3; i++) U.pill(x + w - (110 - i * 34) * s, y + 15 * s, 24 * s, 6 * s, { fill: '#c4c4c4' });
    U.pill(x + 18 * s, y + 52 * s, w * 0.46, 15 * s, { r: 4 * s, fill: '#000000' });
    U.pill(x + 18 * s, y + 74 * s, w * 0.36, 15 * s, { r: 4 * s, fill: '#000000' });
    U.pill(x + 18 * s, y + 102 * s, w * 0.4, 6 * s, { fill: '#c4c4c4' });
    U.pill(x + 18 * s, y + 114 * s, w * 0.32, 6 * s, { fill: '#c4c4c4' });
    U.pill(x + 18 * s, y + 134 * s, 70 * s, 22 * s, { fill: '#000000' });
    U.pill(x + w * 0.58, y + 46 * s, w * 0.36, h - 64 * s, { r: 8 * s, fill: '#efefef' });
    F.shape(G.icons.image, x + w * 0.76, y + 46 * s + (h - 64 * s) / 2, 34 * s, 'fill');
    ctx.restore();
  }
  function pipeline(t, d) {
    if (t < d.cards[0] || t > d.M0 + 0.7) return;
    const shrink = E.inQuart(seg(t, d.M0, d.M0 + 0.55));
    ctx.save();
    if (shrink > 0) { ctx.globalAlpha *= 1 - shrink; ctx.translate(W / 2, 400); ctx.scale(1 - 0.5 * shrink, 1 - 0.5 * shrink); ctx.translate(-W / 2, -400); }
    // connectors
    const link = (A, B, tl, label) => {
      const p = E.ioCubic(seg(t, tl[0], tl[1]));
      if (p <= 0) return;
      const y = A.y + A.h / 2, x0 = A.x + A.w, x1 = B.x;
      ctx.save(); ctx.setLineDash([8, 8]); ctx.lineWidth = 2; ctx.strokeStyle = '#cacaca';
      ctx.beginPath(); ctx.moveTo(x0, y); ctx.lineTo(x1, y); ctx.stroke(); ctx.restore();
      if (p < 1) { const x = lerp(x0, x1, p); U.pill(x - 9, y - 9, 18, 18, { fill: '#000000' }); }
    };
    // Figma
    const f = d.fig;
    cardFrame(CARDS[0], t, d.cards[0], 'figma', t >= f.done ? 'Exported ✓' : 'Exporting…', t >= f.done, () => {
      const c = CARDS[0], fx = c.x + 30, fy = c.y + 100, fw = c.w - 60, fh = 200;
      U.text('Hero', fx, fy - 26, 16, { color: U.C.sub });
      wireframe(fx, fy, fw, fh, 1.15);
      if (t >= f.select) {
        const sp = E.outCubic(seg(t, f.select, f.select + 0.3));
        ctx.save(); ctx.globalAlpha *= sp; ctx.setLineDash([6, 5]); ctx.lineWidth = 2; ctx.strokeStyle = '#000';
        ctx.strokeRect(fx - 6, fy - 6, fw + 12, fh + 12); ctx.restore();
        for (const [hx, hy] of [[fx - 6, fy - 6], [fx + fw + 6, fy - 6], [fx - 6, fy + fh + 6], [fx + fw + 6, fy + fh + 6]]) { ctx.fillStyle = '#fff'; ctx.fillRect(hx - 5, hy - 5, 10, 10); ctx.lineWidth = 2; ctx.strokeStyle = '#000'; ctx.strokeRect(hx - 5, hy - 5, 10, 10); }
      }
      const sc = seg(t, f.scan[0], f.scan[1]);
      if (sc > 0 && sc < 1) { const y = fy + fh * E.ioCubic(sc); ctx.fillStyle = '#000'; ctx.fillRect(fx - 10, y - 1.5, fw + 20, 3); ctx.save(); ctx.globalAlpha = 0.08; ctx.fillRect(fx, fy, fw, y - fy); ctx.restore(); }
      if (t >= f.file) {
        const p = E.outBack(seg(t, f.file, f.file + 0.35));
        ctx.save(); ctx.globalAlpha *= clamp01(p);
        U.pill(fx, fy + fh + 40, 190, 40, { stroke: '#000000' });
        F.shape(G.icons.image, fx + 26, fy + fh + 60, 20, 'fill');
        U.text('hero.png · 2x', fx + 46, fy + fh + 60, 17);
        ctx.restore();
      }
      U.pill(c.x + 24, c.y + c.h - 24, c.w - 48, 4, { fill: U.C.soft });
      U.pill(c.x + 24, c.y + c.h - 24, (c.w - 48) * E.ioCubic(seg(t, f.select - 0.4, f.done)), 4, { fill: '#000' });
    });
    link(CARDS[0], CARDS[1], d.link1);
    // Gmail
    const m = d.mail;
    if (t >= d.cards[1]) cardFrame(CARDS[1], t, d.cards[1], 'gmail', t >= m.done ? 'Sent ✓' : t >= m.to[0] ? 'Writing…' : 'Waiting…', t >= m.done, () => {
      const c = CARDS[1], x0 = c.x + 28;
      U.text('To', x0, c.y + 100, 17, { color: U.C.sub });
      U.text('Ana'.slice(0, U.typedN(m.to, t)), x0 + 86, c.y + 100, 18, { face: 'UIM' });
      U.text('Subject', x0, c.y + 140, 17, { color: U.C.sub });
      U.text('New hero'.slice(0, U.typedN(m.subj, t)), x0 + 86, c.y + 140, 18, { face: 'UIM' });
      U.hline(x0, c.x + c.w - 28, c.y + 166, U.C.soft);
      const body = "Hi Ana, here's the new hero. Thoughts?";
      const lines = U.wrap(body, c.w - 56, 18);
      let n = U.typedN(m.body, t), off = 0;
      lines.forEach((ln, i) => { const k = Math.max(0, Math.min(ln.length, n - off)); U.text(ln.slice(0, k), x0, c.y + 198 + i * 28, 18); off += ln.length + 1; });
      if (t >= d.link1[1]) {
        const p = E.outBack(seg(t, d.link1[1], d.link1[1] + 0.35));
        ctx.save(); ctx.globalAlpha *= clamp01(p);
        U.pill(x0, c.y + 300, 190, 40, { stroke: '#000000' });
        F.shape(G.icons.image, x0 + 26, c.y + 320, 20, 'fill');
        U.text('hero.png', x0 + 46, c.y + 320, 17);
        ctx.restore();
      }
      const press = Math.sin(Math.PI * seg(t, m.send - 0.02, m.send + 0.18));
      U.pill(c.x + c.w - 28 - 110, c.y + 380, 110 * (1 - 0.05 * press), 44 * (1 - 0.05 * press), { fill: t >= m.send ? '#444444' : '#000000' });
      U.text(t >= m.done ? 'Sent' : 'Send', c.x + c.w - 28 - 55, c.y + 402, 18, { face: 'UIM', color: '#ffffff', align: 'center' });
      const fp = seg(t, m.send, m.send + 0.7);
      if (fp > 0 && fp < 1) { ctx.save(); ctx.globalAlpha *= 1 - fp; U.paperPlane(c.x + c.w - 80 + fp * 120, c.y + 380 - fp * 140, 30, -0.6); ctx.restore(); }
      U.pill(c.x + 24, c.y + c.h - 24, c.w - 48, 4, { fill: U.C.soft });
      U.pill(c.x + 24, c.y + c.h - 24, (c.w - 48) * E.ioCubic(seg(t, m.to[0], m.done)), 4, { fill: '#000' });
    });
    link(CARDS[1], CARDS[2], d.link2);
    // Slack
    const s = d.slack;
    if (t >= d.cards[2]) cardFrame(CARDS[2], t, d.cards[2], 'slack', t >= s.done ? 'Posted ✓' : t >= s.msg ? 'Posting…' : 'Waiting…', t >= s.done, () => {
      const c = CARDS[2], x0 = c.x + 28;
      U.text('# design', x0, c.y + 100, 19, { face: 'UIM' });
      U.text('12 members', c.x + c.w - 28, c.y + 100, 16, { color: U.C.sub, align: 'right' });
      U.hline(x0, c.x + c.w - 28, c.y + 124, U.C.soft);
      if (t >= s.msg) {
        const p = E.outQuart(seg(t, s.msg, s.msg + 0.35)), y = c.y + 150 + (1 - p) * 14;
        ctx.save(); ctx.globalAlpha *= p;
        U.pill(x0, y, 44, 44, { r: 10, fill: '#000000' });
        ctx.save(); ctx.translate(x0 + 22, y + 22); ctx.scale(28, 28); ctx.fillStyle = '#fff'; ctx.fill(G.iac, 'evenodd'); ctx.restore();
        U.text(NAME, x0 + 60, y + 12, 18, { face: 'UIM' });
        U.text('now', x0 + 60 + U.width(NAME, 18, 'UIM') + 10, y + 12, 15, { color: U.C.sub });
        U.text('New hero is up for review.', x0 + 60, y + 38, 18);
        wireframe(x0 + 60, y + 62, 260, 150, 0.85);
        ctx.restore();
        s.react.forEach((tr, i) => {
          if (t < tr) return;
          const q = E.outBack(seg(t, tr, tr + 0.3));
          const n = 1 + s.react.filter((x) => x <= t).length - 1;
          ctx.save(); ctx.globalAlpha *= clamp01(q);
          if (i === 0) { U.pill(x0 + 60, y + 228, 76, 32, { stroke: '#000000' }); U.check(x0 + 82, y + 244, 14, '#000', 2.5); U.text(String(Math.min(3, n + 1)), x0 + 100, y + 244, 16, { face: 'UIM' }); }
          if (i === 1) { U.pill(x0 + 146, y + 228, 76, 32, { stroke: '#cacaca' }); F.shape(G.icons.chart, x0 + 168, y + 244, 18, 'fill'); U.text('2', x0 + 188, y + 244, 16, { face: 'UIM' }); }
          ctx.restore();
        });
      }
      U.pill(c.x + 24, c.y + c.h - 24, c.w - 48, 4, { fill: U.C.soft });
      U.pill(c.x + 24, c.y + c.h - 24, (c.w - 48) * E.ioCubic(seg(t, d.link2[1], s.done)), 4, { fill: '#000' });
    });
    if (t >= d.sum1) {
      const p = E.outCubic(seg(t, d.sum1, d.sum1 + 0.4));
      const label = '3 plugins · 1 command · done in 8.6 s';
      const w = U.width(label, 19, 'UIM') + 64;
      ctx.save(); ctx.globalAlpha *= p;
      U.pill(W / 2 - w / 2, 905, w, 44, { fill: '#000000' });
      U.check(W / 2 - w / 2 + 28, 927, 15, '#ffffff', 2.6);
      U.text(label, W / 2 - w / 2 + 48, 927, 19, { face: 'UIM', color: '#ffffff' });
      ctx.restore();
    }
    ctx.restore();
  }

  function quickCard(i, q, t) {
    const c = GRID[i];
    const done = t >= q.card + 0.35;
    const P = PLUGINS[PI[q.key]];
    const status = done ? 'Done ✓' : 'Running…';
    U.growPanel(c.x, c.y, c.w, c.h, t, q.card, () => {
      F.shape(glyph(q.key), c.x + 32, c.y + 30, 28, 'fill');
      U.text(P.name, c.x + 58, c.y + 30, 20, { face: 'UIM' });
      U.text(status, c.x + c.w - 22, c.y + 30, 17, { color: done ? '#000' : U.C.sub, face: done ? 'UIM' : 'UI', align: 'right' });
      U.hline(c.x, c.x + c.w, c.y + 58, U.C.line);
      const x0 = c.x + 26, y0 = c.y + 78, k = seg(t, q.card + 0.15, q.card + 0.9);
      if (q.key === 'calendar') {
        ['Mon', 'Tue', 'Wed', 'Thu', 'Fri'].forEach((dname, j) => {
          const cx = x0 + j * 78;
          U.text(dname, cx, y0 + 6, 15, { color: U.C.sub });
          U.pill(cx, y0 + 24, 70, 78, { r: 6, stroke: '#ececec' });
        });
        const p = spring(t - q.card - 0.3, 2.4, 0.42);
        if (t > q.card + 0.3) {
          ctx.save(); ctx.globalAlpha *= clamp01((t - q.card - 0.3) / 0.15);
          U.pill(x0 + 4 * 78, y0 + 34 - (1 - Math.min(1, p)) * 20, 70, 46, { r: 6, fill: '#000000' });
          U.text('10:00', x0 + 4 * 78 + 10, y0 + 50, 14, { face: 'UIM', color: '#ffffff' });
          ctx.restore();
          U.text('Design review · Fri 10:00', x0, y0 + 128, 18, { face: 'UIM', alpha: k * 2 });
        }
      } else if (q.key === 'notion') {
        U.text('Meeting notes', x0, y0 + 8, 20, { face: 'UIM' });
        ['Hero ships Friday', 'Ana reviews the copy', 'Next sync: Tuesday'].forEach((ln, j) => {
          const n = Math.floor(clamp01((k - j * 0.25) / 0.35) * ln.length);
          if (n <= 0) return;
          ctx.beginPath(); ctx.arc(x0 + 6, y0 + 50 + j * 34, 3.5, 0, Math.PI * 2); ctx.fillStyle = '#000'; ctx.fill();
          U.text(ln.slice(0, n), x0 + 22, y0 + 50 + j * 34, 18);
        });
      } else if (q.key === 'drive') {
        ctx.save(); ctx.translate(x0 + 40, y0 + 52);
        F.rr(-38, -26, 32, 12, 4); ctx.fillStyle = '#000'; ctx.fill(); F.rr(-38, -20, 76, 52, 7); ctx.fill(); ctx.restore();
        U.text('Brand assets', x0 + 100, y0 + 38, 20, { face: 'UIM' });
        U.text('42 files', x0 + 100, y0 + 66, 16, { color: U.C.sub });
        if (k > 0.4) {
          const p = E.outBack(seg(t, q.card + 0.55, q.card + 0.85));
          ctx.save(); ctx.globalAlpha *= clamp01(p);
          U.pill(x0, y0 + 112, 196, 38, { fill: '#000000' });
          U.check(x0 + 24, y0 + 131, 14, '#fff', 2.5);
          U.text('Shared with Ana', x0 + 42, y0 + 131, 16, { face: 'UIM', color: '#ffffff' });
          ctx.restore();
        }
      } else if (q.key === 'spotify') {
        U.pill(x0, y0, 96, 96, { r: 8, fill: '#000000' });
        for (let j = 0; j < 5; j++) {
          const h = 14 + 26 * Math.abs(Math.sin((t - q.card) * (4 + j) + j));
          U.pill(x0 + 18 + j * 13, y0 + 76 - h, 8, h, { r: 3, fill: '#ffffff' });
        }
        U.text('Deep Focus', x0 + 120, y0 + 24, 20, { face: 'UIM' });
        U.text('Playing on this device', x0 + 120, y0 + 52, 16, { color: U.C.sub });
        const pr = clamp01((t - q.card) / 8);
        U.pill(x0 + 120, y0 + 84, 240, 4, { fill: U.C.soft });
        U.pill(x0 + 120, y0 + 84, 240 * (0.08 + pr), 4, { fill: '#000' });
      } else if (q.key === 'youtube') {
        U.pill(x0, y0, 150, 92, { r: 10, fill: '#000000' });
        ctx.beginPath(); ctx.moveTo(x0 + 66, y0 + 30); ctx.lineTo(x0 + 66, y0 + 62); ctx.lineTo(x0 + 92, y0 + 46); ctx.closePath(); ctx.fillStyle = '#fff'; ctx.fill();
        U.text('Keynote', x0 + 172, y0 + 22, 20, { face: 'UIM' });
        U.text('Jumped to 12:40', x0 + 172, y0 + 50, 16, { color: U.C.sub });
        const p = E.ioCubic(seg(t, q.card + 0.2, q.card + 0.8));
        U.pill(x0, y0 + 122, c.w - 52, 4, { fill: U.C.soft });
        U.pill(x0, y0 + 122, (c.w - 52) * 0.62 * p, 4, { fill: '#000' });
        ctx.beginPath(); ctx.arc(x0 + (c.w - 52) * 0.62 * p, y0 + 124, 8, 0, Math.PI * 2); ctx.fillStyle = '#000'; ctx.fill();
      }
    }, { r: 8 });
  }
  function montage(t, d) {
    if (t < d.M0) return;
    // the first command's plugins, now done, as chips under the bar
    const cp = E.outQuart(seg(t, d.M0 + 0.1, d.M0 + 0.6));
    let x = BAR.x;
    ctx.save(); ctx.globalAlpha *= cp;
    ['figma', 'gmail', 'slack'].forEach((k) => {
      const name = PLUGINS[PI[k]].name, w = U.width(name, 17, 'UIM') + 76;
      U.pill(x, 334, w, 40, { stroke: '#000000', fill: '#ffffff' });
      F.shape(glyph(k), x + 22, 354, 20, 'fill');
      U.text(name, x + 40, 354, 17, { face: 'UIM' });
      U.check(x + w - 22, 354, 14, '#000', 2.5);
      x += w + 10;
    });
    ctx.restore();
    d.quick.forEach((q, i) => { if (t >= q.card) quickCard(i, q, t); });
    if (t >= d.summary) {
      const c = GRID[5];
      U.growPanel(c.x, c.y, c.w, c.h, t, d.summary, () => {
        ctx.fillStyle = '#000'; F.rr(c.x, c.y, c.w, c.h, 8); ctx.fill();
        U.text('All done', c.x + 28, c.y + 44, 22, { face: 'UIM', color: '#ffffff' });
        U.text(`${PLUGINS.length} plugins · 6 commands`, c.x + 28, c.y + 78, 18, { color: '#bdbdbd' });
        PLUGINS.forEach((pl, j) => {
          const a = E.outBack(seg(t, d.summary + 0.2 + j * 0.05, d.summary + 0.45 + j * 0.05));
          if (a <= 0) return;
          ctx.save(); ctx.translate(c.x + 50 + j * 50, c.y + 160); ctx.scale(30 * a, 30 * a); ctx.fillStyle = '#fff'; ctx.fill(glyph(pl.key), 'evenodd'); ctx.restore();
        });
      }, { r: 8, fill: '#000000' });
    }
  }

  function demo(t) {
    const d = D;
    if (!d.t0 || t < d.t0 || t > d.out + 0.6) return;
    U.windowed(t, d.t0, d.out, { x: 960, y: 470 }, () => {
      dots();
      topBar(t);
      pipeline(t, d);
      montage(t, d);
      commandBar(t, d);
    });
    keycaps(t);
  }

  // ================================================================== "Anything with Gravity.Ai"
  function setupFinal() {
    const a = T.anything;
    Object.assign(Z, { t0: a, gather: [a + 2.1, a + 2.9], text: a + 3.05, line: a + 3.9 });
    T.z = { ...Z };
  }
  function final(t) {
    if (t < Z.t0) return;
    const a = Z.t0;
    const up = E.ioCubic(seg(t, Z.gather[1] - 0.1, Z.gather[1] + 0.5));
    const cy = lerp(H / 2, 420, up);
    const push = 1 + 0.025 * E.ioCubic(seg(t, Z.text, a + 6));
    ctx.save(); ctx.translate(W / 2, H / 2); ctx.scale(push, push); ctx.translate(-W / 2, -H / 2);
    // orbiting products / plugins, pulled in by gravity
    const items = [
      (x, y, k) => F.drear(x, y, k * 0.9, {}), (x, y, k) => F.shape(G.iac, x, y, k, 'fill'),
      ...['figma', 'gmail', 'slack', 'notion', 'spotify', 'youtube'].map((key) => (x, y, k) => F.shape(glyph(key), x, y, k, 'fill')),
      ...['code', 'doc'].map((key) => (x, y, k) => F.shape(G.icons[key], x, y, k, 'fill')),
    ];
    const gather = E.inCubic(seg(t, Z.gather[0], Z.gather[1]));
    const appear = (j) => E.outBack(seg(t, a + 0.15 + j * 0.06, a + 0.45 + j * 0.06));
    const spin = (t - a) * 0.9 + gather * 2.2;
    const rings = [250, 330, 410];
    rings.forEach((r) => F.ring(W / 2, cy, r * (1 - gather), clamp01((t - a) / 0.4) * (1 - gather)));
    items.forEach((draw, j) => {
      const r = rings[j % 3] * (1 - gather);
      const an = -Math.PI / 2 + (j / items.length) * Math.PI * 2 + spin * (1 + (j % 3) * 0.25);
      const k = 66 * appear(j) * (1 - gather * 0.85);
      if (k > 1 && t < Z.gather[1]) draw(W / 2 + Math.cos(an) * r, cy + Math.sin(an) * r, k);
    });
    // the Gravity mark: grows in, takes the hit when everything lands
    const pulse = t > Z.gather[1] ? spring(t - Z.gather[1], 2.4, 0.3) : 1;
    const k = 230 * spring(t - a, 1.9, 0.36) * (t > Z.gather[1] ? lerp(1.22, 1, pulse) : 1) * lerp(1, 0.86, up);
    F.shape(G.gravity, W / 2, cy, k, 'fill');
    if (t >= Z.text) F.textLine(TAGLINE, W / 2, 742, 96, { gaps: [0, F.gapClose(t, Z.text, 96)] });
    if (t >= Z.line) {
      const p = E.outCubic(seg(t, Z.line, Z.line + 0.6));
      const items2 = [F.MODEL, '·', F.PRODUCT, '·', NAME];
      F.textLine(items2, W / 2, 846 + (1 - p) * 12, 32, { alpha: p * 0.75 });
    }
    ctx.restore();
  }

  window.IAC = {
    setup() {
      ctx = F.ctx; G = F.G; T = F.T; E = F.E; U = window.UI;
      setupIntro(); setupDemo(); setupFinal();
      for (const k of ['keys', 'softKeys', 'clicks', 'pops', 'whooshes', 'scans', 'checks']) T[k].sort((a, b) => a - b);
    },
    intro, demo, final,
  };
})();
