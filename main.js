/* Shovon v3 — synthetic MRI, lens and figures */
{
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const $ = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => [...c.querySelectorAll(s)];
  const N = 256;

  /* ---------- seeded value noise ---------- */
  function makeNoise(seed) {
    const P = new Uint8Array(512), r = (() => { let s = seed; return () => (s = (s * 16807) % 2147483647) / 2147483647; })();
    const p = [...Array(256).keys()].sort(() => r() - .5);
    for (let i = 0; i < 512; i++) P[i] = p[i & 255];
    const V = new Float32Array(256).map(() => r());
    const f = t => t * t * (3 - 2 * t);
    const n2 = (x, y) => { const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi;
      const a = V[P[(xi & 255) + P[yi & 255]]], b = V[P[((xi + 1) & 255) + P[yi & 255]]], c = V[P[(xi & 255) + P[(yi + 1) & 255]]], d = V[P[((xi + 1) & 255) + P[(yi + 1) & 255]]];
      const u = f(xf), v = f(yf); return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v; };
    return (x, y) => (n2(x, y) * .6 + n2(x * 2.1, y * 2.1) * .3 + n2(x * 4.3, y * 4.3) * .1);
  }

  /* ---------- label map: 0 bg,1 skull,2 WM,3 GM,4 CSF,5 edema,6 enhancing,7 core ---------- */
  function buildLabels({ seed = 3, tScale = 1, tx = .34, ty = -.12, pred = false } = {}) {
    const nz = makeNoise(seed), nt = makeNoise(pred ? 99 : 41), L = new Uint8Array(N * N);
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
      const u = (i / N) * 2 - 1, v = (j / N) * 2 - 1, k = j * N + i;
      const th = Math.atan2(v, u), rr = Math.hypot(u / .8, v / .95);
      const edge = .96 + (nz(Math.cos(th) * 2 + 5, Math.sin(th) * 2 + 5) - .5) * .06;
      if (rr > edge) continue;
      if (rr > edge - .07) { L[k] = 1; continue; }
      if (rr > edge - .1) { L[k] = 4; continue; }
      let lab = 2;
      const cort = edge - .1 - rr, s = nz(u * 7 + 11, v * 7 + 3);
      if (cort < .14 || (cort < .3 && s > .56)) lab = 3;
      if (cort < .05 && s > .62) lab = 4;
      const vl = ((u + .11) * Math.cos(.3) + v * Math.sin(.3)), vw = (v * Math.cos(.3) - (u + .11) * Math.sin(.3));
      const vr = ((u - .11) * Math.cos(-.3) + v * Math.sin(-.3)), vw2 = (v * Math.cos(-.3) - (u - .11) * Math.sin(-.3));
      if ((vl / .055) ** 2 + ((vw + .02) / .2) ** 2 < 1 || (vr / .055) ** 2 + ((vw2 + .02) / .2) ** 2 < 1) lab = 4;
      if (Math.abs(u) < .012 && (v < -.55 || v > .6)) lab = 4;
      const dx = u - tx - (pred ? .025 : 0), dy = v - ty + (pred ? .015 : 0), d = Math.hypot(dx, dy) / (.2 * tScale);
      const ed = d / (1 + (nt(dx * 4 + 7, dy * 4 + 2) - .5) * .9), co = d / (1 + (nt(dx * 6 + 1, dy * 6 + 9) - .5) * .5);
      const sh = pred ? .92 : 1;
      if (ed < 1.75 * sh) lab = 5;
      if (co < 1 * sh) lab = 6;
      if (co < .62 * sh) lab = 7;
      L[k] = lab;
    }
    return L;
  }

  const TONE = {
    t1:    [0, 190, 205, 140, 38, 112, 128, 62],
    t1ce:  [0, 200, 200, 138, 42, 116, 250, 50],
    t2:    [0, 80, 105, 150, 245, 222, 178, 236],
    flair: [0, 70, 118, 150, 26, 248, 205, 140]
  };
  function render(L, mod, seed = 7) {
    const c = document.createElement('canvas'); c.width = c.height = N;
    const x = c.getContext('2d'), im = x.createImageData(N, N), t = TONE[mod], nz = makeNoise(seed);
    for (let k = 0; k < N * N; k++) {
      const i = k % N, j = (k / N) | 0;
      let g = t[L[k]];
      if (L[k]) g = g * (.9 + nz(i / 40, j / 40) * .2) + (Math.random() - .5) * 18;
      im.data[k * 4] = im.data[k * 4 + 1] = im.data[k * 4 + 2] = g; im.data[k * 4 + 3] = 255;
    }
    x.putImageData(im, 0, 0);
    const s = document.createElement('canvas'); s.width = s.height = N; const sx = s.getContext('2d');
    sx.filter = 'blur(1.1px)'; sx.drawImage(c, 0, 0); return s;
  }
  const COL = { 5: [47, 211, 143], 6: [255, 201, 64], 7: [255, 90, 95] };
  function overlay(L, alpha = .38) {
    const c = document.createElement('canvas'); c.width = c.height = N;
    const x = c.getContext('2d'), im = x.createImageData(N, N);
    for (let j = 1; j < N - 1; j++) for (let i = 1; i < N - 1; i++) {
      const k = j * N + i, l = L[k]; if (l < 5) continue;
      const e = L[k - 1] !== l || L[k + 1] !== l || L[k - N] !== l || L[k + N] !== l;
      const [r, g, b] = COL[l]; im.data.set([r, g, b, e ? 255 : alpha * 255], k * 4);
    }
    x.putImageData(im, 0, 0); return c;
  }

  const GT = buildLabels(), PR = buildLabels({ pred: true });
  function contour(L) { const c = document.createElement('canvas'); c.width = c.height = N; const x = c.getContext('2d'), im = x.createImageData(N, N);
    for (let j = 1; j < N - 1; j++) for (let i = 1; i < N - 1; i++) { const k = j * N + i, a = L[k] >= 5; if (a && (L[k - 1] < 5 || L[k + 1] < 5 || L[k - N] < 5 || L[k + N] < 5)) im.data.set([255, 255, 255, 255], k * 4); }
    x.putImageData(im, 0, 0); return c; }
  const gtLine = contour(GT);
  const imgs = {}; ['t1', 't1ce', 't2', 'flair'].forEach(m => imgs[m] = render(GT, m));
  const ovPred = overlay(PR);

  /* ---------- hero lens ---------- */
  const stage = $('#stage'), cv = $('#scan'), ctx = cv.getContext('2d'), ro = $('#readout'), diceEl = $('#dice'), diceLab = $('#diceLabel');
  let mod = 'flair', W = 0, dpr = 1, lens = { x: .62, y: .44, on: false }, target = { x: .62, y: .44 }, lastMove = 0;
  function size() { dpr = Math.min(devicePixelRatio || 1, 2); W = stage.clientWidth; cv.width = cv.height = W * dpr; draw(); }
  function diceAt(cx, cy, r) {
    let p = 0, g = 0, pg = 0; const r2 = r * r;
    for (let j = Math.max(0, cy - r | 0); j < Math.min(N, cy + r + 1); j++) for (let i = Math.max(0, cx - r | 0); i < Math.min(N, cx + r + 1); i++) {
      if ((i - cx) ** 2 + (j - cy) ** 2 > r2) continue; const k = j * N + i, a = PR[k] >= 5, b = GT[k] >= 5; p += a; g += b; pg += a && b;
    }
    return g + p < 30 ? null : (2 * pg) / (p + g);
  }
  function draw() {
    const S = W * dpr; if (!S) return;
    ctx.imageSmoothingEnabled = true; ctx.clearRect(0, 0, S, S); ctx.drawImage(imgs[mod], 0, 0, S, S);
    const R = Math.max(70, W * .2) * dpr, Z = 1.45, lx = lens.x * S, ly = lens.y * S;
    ctx.save(); ctx.beginPath(); ctx.arc(lx, ly, R, 0, Math.PI * 2); ctx.clip();
    ctx.translate(lx, ly); ctx.scale(Z, Z); ctx.translate(-lx, -ly);
    ctx.drawImage(imgs[mod], 0, 0, S, S); ctx.drawImage(ovPred, 0, 0, S, S); ctx.drawImage(gtLine, 0, 0, S, S); ctx.restore();
    ctx.beginPath(); ctx.arc(lx, ly, R, 0, Math.PI * 2); ctx.lineWidth = 2 * dpr; ctx.strokeStyle = 'rgba(233,237,242,.9)'; ctx.stroke();
    ctx.beginPath(); ctx.arc(lx, ly, R + 6 * dpr, -.6, .6); ctx.strokeStyle = 'rgba(255,201,64,.9)'; ctx.lineWidth = 3 * dpr; ctx.stroke();
    const d = diceAt(lens.x * N, lens.y * N, (R / Z) / S * N);
    diceEl.textContent = d == null ? 'No tumor' : d.toFixed(2); diceLab.textContent = d == null ? 'in this area' : 'Dice in lens';
    const rx = Math.min(W - 120, lens.x * W + R / dpr * .72), ry = Math.max(6, lens.y * W - R / dpr * .95);
    ro.style.transform = `translate(${rx}px,${ry}px)`; ro.classList.add('on');
  }
  const pt = e => { const r = stage.getBoundingClientRect(); return { x: Math.min(1, Math.max(0, (e.clientX - r.left) / r.width)), y: Math.min(1, Math.max(0, (e.clientY - r.top) / r.height)) }; };
  stage.addEventListener('pointermove', e => { target = pt(e); lastMove = performance.now(); });
  stage.addEventListener('pointerdown', e => { target = pt(e); lastMove = performance.now(); });
  let t0 = performance.now();
  function tick(t) {
    if (!reduce && t - lastMove > 2600) { const a = (t - t0) / 2600; target = { x: .66 + Math.cos(a) * .2, y: .44 + Math.sin(a) * .2 }; }
    const k = reduce ? 1 : .18, nx = lens.x + (target.x - lens.x) * k, ny = lens.y + (target.y - lens.y) * k;
    if (Math.abs(nx - lens.x) + Math.abs(ny - lens.y) > .0004) { lens.x = nx; lens.y = ny; draw(); }
    requestAnimationFrame(tick);
  }
  $$('.chip').forEach(b => b.addEventListener('click', () => { mod = b.dataset.mod; $$('.chip').forEach(x => x.classList.toggle('is-on', x === b)); draw(); }));
  new ResizeObserver(size).observe(stage);
  requestAnimationFrame(tick);

  /* ---------- Figure 1: missing FLAIR ---------- */
  const cB = $('#cBase'), cD = $('#cDrop'), dots = $('#dots'), dotsCap = $('#dotsCap');
  const ovPredSmall = overlay(buildLabels({ pred: true, tScale: .93 }), .42);
  const ovFull = overlay(PR, .42);
  // 95 patients; 47 marked as missed (positions are illustrative, the count is measured)
  const missSet = new Set(); { let s = 5; while (missSet.size < 47) { s = (s * 16807) % 2147483647; missSet.add(s % 95); } }
  dots.innerHTML = Array.from({ length: 95 }, () => '<i></i>').join('');
  const dotEls = $$('i', dots);
  let flair = true;
  function drawPanel(c, withMask, ov) {
    const s = c.clientWidth * dpr; if (!s) return; c.width = c.height = s; const x = c.getContext('2d');
    x.drawImage(imgs[flair ? 'flair' : 't2'], 0, 0, s, s); if (withMask) x.drawImage(ov, 0, 0, s, s);
  }
  function fig1() {
    drawPanel(cB, flair, ovFull); drawPanel(cD, true, flair ? ovFull : ovPredSmall);
    $('#flairTag').classList.toggle('off', !flair);
    const bn = $('#baseNote'); bn.textContent = flair ? 'Finds the tumor' : 'Finds nothing in this example'; bn.className = flair ? '' : 'bad';
    $('#dropNote').textContent = flair ? 'Finds the tumor' : 'Still outlines the tumor';
    dotEls.forEach((d, i) => { d.className = flair ? '' : (missSet.has(i) ? 'miss' : 'hit'); d.style.transitionDelay = reduce ? '0s' : (i * 6) + 'ms'; });
    dotsCap.innerHTML = flair ? 'Each dot is one BraTS-Africa patient. Switch to <em>FLAIR missing</em> to see where the baseline fails.'
      : 'Without FLAIR, the baseline found <strong>no tumor in 47 of 95</strong> African patients. Dot positions are illustrative.';
  }
  $$('[data-flair]').forEach(b => b.addEventListener('click', () => { flair = b.dataset.flair === '1'; $$('[data-flair]').forEach(x => x.classList.toggle('is-on', x === b)); fig1(); }));
  new ResizeObserver(fig1).observe(cB);

  /* ---------- Figure 2: slice stack ---------- */
  const stackImgs = [.82, 1, .9].map((sc, i) => { const l = buildLabels({ seed: 3 + i, tScale: sc }); const im = render(l, 't1ce', 7 + i); const c = document.createElement('canvas'); c.width = c.height = N; const x = c.getContext('2d'); x.drawImage(im, 0, 0); if (i === 1) x.drawImage(overlay(l, .3), 0, 0); return c; });
  ['s0', 's1', 's2'].forEach((id, i) => { const c = $('#' + id); c.width = c.height = N; c.getContext('2d').drawImage(stackImgs[i], 0, 0); });
  const stack = $('#stack');
  new IntersectionObserver(es => es.forEach(e => stack.classList.toggle('open', e.isIntersecting && matchMedia('(hover: none)').matches)), { threshold: .6 }).observe(stack);

  /* ---------- Figure 3: multispectral field ---------- */
  const F = 220, field = new Uint8Array(F * F); // 0 soil, 1 maize, 2 weed A, 3 weed B
  { let s = 21; const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
    const blob = (cx, cy, rad, lab) => { for (let j = cy - rad; j <= cy + rad; j++) for (let i = cx - rad; i <= cx + rad; i++) if (i >= 0 && j >= 0 && i < F && j < F && (i - cx) ** 2 + (j - cy) ** 2 <= rad * rad * (.75 + r() * .5)) field[j * F + i] = lab; };
    for (let row = 18; row < F; row += 44) for (let x = 8 + r() * 10; x < F; x += 15 + r() * 6) { const c = row + (r() - .5) * 4; for (let l = 0; l < 4; l++) blob(x + (r() - .5) * 10 | 0, c + (r() - .5) * 10 | 0, 3 + r() * 3 | 0, 1); }
    for (let n = 0; n < 70; n++) blob(r() * F | 0, r() * F | 0, 2 + r() * 3 | 0, r() > .5 ? 2 : 3); }
  const nf = makeNoise(77), cF = $('#cField');
  const BAND = {
    rgb: [[118, 92, 64], [58, 128, 48], [86, 142, 54], [98, 120, 44]],
    re: [[70, 70, 70], [170, 170, 170], [150, 150, 150], [140, 140, 140]],
    nir: [[60, 40, 40], [250, 70, 70], [230, 80, 80], [215, 90, 90]]
  };
  const MASK = [null, [63, 208, 201], [255, 201, 64], [255, 90, 95]];
  let band = 'rgb', showMask = false;
  function fig3() {
    const c = document.createElement('canvas'); c.width = c.height = F; const x = c.getContext('2d'), im = x.createImageData(F, F);
    for (let k = 0; k < F * F; k++) { const i = k % F, j = (k / F) | 0, l = field[k], v = .85 + nf(i / 14, j / 14) * .3;
      let [r, g, b] = BAND[band][l].map(q => q * v);
      if (showMask && l) { const m = MASK[l]; r = r * .35 + m[0] * .65; g = g * .35 + m[1] * .65; b = b * .35 + m[2] * .65; }
      im.data.set([r, g, b, 255], k * 4); }
    x.putImageData(im, 0, 0);
    const s = cF.clientWidth * dpr; cF.width = cF.height = s; const fx = cF.getContext('2d'); fx.imageSmoothingEnabled = true; fx.drawImage(c, 0, 0, s, s);
  }
  $$('[data-band]').forEach(b => b.addEventListener('click', () => { band = b.dataset.band; $$('[data-band]').forEach(x => x.classList.toggle('is-on', x === b)); fig3(); }));
  $('#maskBtn').addEventListener('click', e => { showMask = !showMask; e.currentTarget.setAttribute('aria-pressed', showMask); fig3(); });
  new ResizeObserver(fig3).observe(cF);

  /* ---------- publications filter ---------- */
  $$('[data-filter]').forEach(t => t.addEventListener('click', () => {
    $$('[data-filter]').forEach(x => x.classList.toggle('is-on', x === t));
    $$('.pub').forEach(p => p.classList.toggle('is-hidden', !(t.dataset.filter === 'all' || p.dataset.type === t.dataset.filter)));
  }));

  /* ---------- nav ---------- */
  const nav = $('#nav'), links = $$('.nav__links a');
  $('#burger').addEventListener('click', () => document.body.classList.toggle('menu-open'));
  links.forEach(a => a.addEventListener('click', () => document.body.classList.remove('menu-open')));
  const secs = links.map(a => $(a.getAttribute('href')));
  addEventListener('scroll', () => {
    nav.classList.toggle('is-scrolled', scrollY > 30);
    let a = -1; secs.forEach((s, i) => { if (s.getBoundingClientRect().top < innerHeight * .4) a = i; });
    links.forEach((l, i) => l.classList.toggle('is-active', i === a));
  }, { passive: true });
}
