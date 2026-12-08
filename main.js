/* Shovon v4 — scroll-driven launch page */
{
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const $ = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => [...c.querySelectorAll(s)];
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const ease = t => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;

  /* ---------- synthetic MRI ---------- */
  function makeNoise(seed) {
    let s = seed; const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
    const P = new Uint8Array(512), p = [...Array(256).keys()].sort(() => r() - .5);
    for (let i = 0; i < 512; i++) P[i] = p[i & 255];
    const V = new Float32Array(256).map(() => r()), f = t => t * t * (3 - 2 * t);
    const n2 = (x, y) => { const xi = Math.floor(x), yi = Math.floor(y), u = f(x - xi), v = f(y - yi);
      const a = V[P[(xi & 255) + P[yi & 255]]], b = V[P[((xi + 1) & 255) + P[yi & 255]]], c = V[P[(xi & 255) + P[(yi + 1) & 255]]], d = V[P[((xi + 1) & 255) + P[(yi + 1) & 255]]];
      return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v; };
    return (x, y) => n2(x, y) * .6 + n2(x * 2.1, y * 2.1) * .3 + n2(x * 4.3, y * 4.3) * .1;
  }
  // labels: 0 bg, 1 skull, 2 WM, 3 GM, 4 CSF, 5 edema, 6 enhancing, 7 core
  function labels(n, { b = 1, t = 1, seed = 3, pred = false } = {}) {
    const nz = makeNoise(seed), nt = makeNoise(pred ? 99 : 41), L = new Uint8Array(n * n);
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
      const u = (i / n) * 2 - 1, v = (j / n) * 2 - 1, k = j * n + i, th = Math.atan2(v, u);
      const rr = Math.hypot(u / (.8 * b), v / (.95 * b)), edge = .96 + (nz(Math.cos(th) * 2 + 5, Math.sin(th) * 2 + 5) - .5) * .06;
      if (rr > edge) continue;
      if (rr > edge - .07) { L[k] = 1; continue; }
      if (rr > edge - .1) { L[k] = 4; continue; }
      let lab = 2; const cort = (edge - .1 - rr) * b, s = nz(u * 7 + 11, v * 7 + 3);
      if (cort < .14 || (cort < .3 && s > .56)) lab = 3;
      if (cort < .05 && s > .62) lab = 4;
      if (b > .8) {
        const c = Math.cos(.3), sn = Math.sin(.3);
        const a1 = (u + .11) * c + v * sn, w1 = v * c - (u + .11) * sn, a2 = (u - .11) * c - v * sn, w2 = v * c + (u - .11) * sn;
        if ((a1 / .055) ** 2 + ((w1 + .02) / .2) ** 2 < 1 || (a2 / .055) ** 2 + ((w2 + .02) / .2) ** 2 < 1) lab = 4;
      }
      if (Math.abs(u) < .012 && (v < -.55 * b || v > .6 * b)) lab = 4;
      if (t > .05) {
        const dx = u - .34 - (pred ? .025 : 0), dy = v + .12 + (pred ? .015 : 0), d = Math.hypot(dx, dy) / (.2 * t), sh = pred ? .92 : 1;
        const ed = d / (1 + (nt(dx * 4 + 7, dy * 4 + 2) - .5) * .9), co = d / (1 + (nt(dx * 6 + 1, dy * 6 + 9) - .5) * .5);
        if (ed < 1.75 * sh) lab = 5; if (co < sh) lab = 6; if (co < .62 * sh) lab = 7;
      }
      L[k] = lab;
    }
    return L;
  }
  const TONE = { t1: [0, 190, 205, 140, 38, 112, 128, 62], t1ce: [0, 200, 200, 138, 42, 116, 250, 50], t2: [0, 80, 105, 150, 245, 222, 178, 236], flair: [0, 70, 118, 150, 26, 248, 205, 140] };
  function render(L, n, mod) {
    const c = document.createElement('canvas'); c.width = c.height = n; const x = c.getContext('2d'), im = x.createImageData(n, n), tn = TONE[mod], nz = makeNoise(7);
    for (let k = 0; k < n * n; k++) { let g = tn[L[k]]; if (L[k]) g = g * (.9 + nz((k % n) / (n / 6), ((k / n) | 0) / (n / 6)) * .2) + (Math.random() - .5) * 16; im.data[k * 4] = im.data[k * 4 + 1] = im.data[k * 4 + 2] = g; im.data[k * 4 + 3] = L[k] ? 255 : 0; }
    x.putImageData(im, 0, 0);
    const o = document.createElement('canvas'); o.width = o.height = n; const ox = o.getContext('2d'); ox.filter = `blur(${n / 230}px)`; ox.drawImage(c, 0, 0); return o;
  }
  const COL = { 5: [48, 209, 88], 6: [255, 214, 10], 7: [255, 55, 95] };
  function overlay(L, n, a = .45) {
    const c = document.createElement('canvas'); c.width = c.height = n; const x = c.getContext('2d'), im = x.createImageData(n, n);
    for (let j = 1; j < n - 1; j++) for (let i = 1; i < n - 1; i++) { const k = j * n + i, l = L[k]; if (l < 5) continue;
      const e = L[k - 1] !== l || L[k + 1] !== l || L[k - n] !== l || L[k + n] !== l; im.data.set([...COL[l], e ? 255 : a * 255], k * 4); }
    x.putImageData(im, 0, 0); return c;
  }
  const put = (canvas, ...layers) => { const s = canvas.width = canvas.height = canvas.clientWidth * Math.min(devicePixelRatio || 1, 2) || 256; const x = canvas.getContext('2d'); layers.forEach(l => l && x.drawImage(l, 0, 0, s, s)); };

  /* ---------- 1 · hero brain stack ---------- */
  const brain = $('#brain'), NS = innerWidth < 700 ? 16 : 22, mid = (NS - 1) / 2;
  const stackEl = document.createElement('div'); stackEl.className = 'brain__stack'; brain.appendChild(stackEl);
  const slices = [];
  for (let i = 0; i < NS; i++) {
    const z = (i / (NS - 1)) * 2 - 1, b = Math.sqrt(Math.max(0, 1 - z * z * .82)), t = Math.sqrt(Math.max(0, 1 - ((z - .1) / .5) ** 2));
    const L = labels(128, { b, t, seed: 3 + (i % 4) });
    const el = document.createElement('div'); el.className = 'slice';
    const base = render(L, 128, 'flair'); base.className = 'base';
    el.appendChild(base);
    let ov = null; if (t > .05) { ov = overlay(L, 128); ov.className = 'ov'; el.appendChild(ov); }
    stackEl.appendChild(el); slices.push({ el, z, ov, i });
  }

  /* ---------- 3 · missing sequence assets ---------- */
  const GT = labels(256), PR = labels(256, { pred: true }), PR2 = labels(256, { pred: true, t: .93 });
  const big = { flair: render(GT, 256, 'flair'), t2: render(GT, 256, 't2'), t1: render(GT, 256, 't1'), t1ce: render(GT, 256, 't1ce') };
  const ovPR = overlay(PR, 256), ovPR2 = overlay(PR2, 256);
  const drawSeq = () => $$('#seqrow canvas').forEach(c => put(c, big[c.dataset.m]));
  let flairGone = null;
  function drawPanes(gone) {
    if (gone === flairGone) return; flairGone = gone;
    const img = gone ? big.t2 : big.flair;
    put($('#pBase'), img, gone ? null : ovPR); put($('#pDrop'), img, gone ? ovPR2 : ovPR);
    const bt = $('#baseTxt'); bt.textContent = gone ? 'No tumor found' : 'Tumor found'; bt.className = gone ? 'bad' : '';
  }
  const dots = $('#dots'); dots.innerHTML = '<i></i>'.repeat(95); const dotEls = $$('i', dots);
  const order = []; { let s = 5; const seen = new Set(); while (order.length < 47) { s = (s * 16807) % 2147483647; const k = s % 95; if (!seen.has(k)) { seen.add(k); order.push(k); } } }

  /* ---------- 4 · bento field ---------- */
  function drawField() {
    const c = $('#field'), w = c.clientWidth, h = c.clientHeight; if (!w) return;
    const dpr = Math.min(devicePixelRatio || 1, 2); c.width = w * dpr; c.height = h * dpr; const x = c.getContext('2d');
    let s = 21; const r = () => (s = (s * 16807) % 2147483647) / 2147483647; const nz = makeNoise(77);
    const F = 200, off = document.createElement('canvas'); off.width = off.height = F; const ox = off.getContext('2d'), im = ox.createImageData(F, F), fld = new Uint8Array(F * F);
    const blob = (cx, cy, rad, l) => { for (let j = cy - rad; j <= cy + rad; j++) for (let i = cx - rad; i <= cx + rad; i++) if (i >= 0 && j >= 0 && i < F && j < F && (i - cx) ** 2 + (j - cy) ** 2 <= rad * rad * (.75 + r() * .5)) fld[j * F + i] = l; };
    for (let row = 14; row < F; row += 36) for (let q = 6 + r() * 8; q < F; q += 13 + r() * 5) for (let l = 0; l < 4; l++) blob(q + (r() - .5) * 9 | 0, row + (r() - .5) * 9 | 0, 2 + r() * 3 | 0, 1);
    for (let k = 0; k < 60; k++) blob(r() * F | 0, r() * F | 0, 2 + r() * 2 | 0, r() > .5 ? 2 : 3);
    const C = [[34, 18, 40], [41, 151, 255], [191, 90, 242], [255, 55, 95]];
    for (let k = 0; k < F * F; k++) { const v = .8 + nz((k % F) / 12, ((k / F) | 0) / 12) * .4; im.data.set([...C[fld[k]].map(q => q * v), 255], k * 4); }
    ox.putImageData(im, 0, 0); x.imageSmoothingEnabled = true; const S = Math.max(c.width, c.height); x.drawImage(off, (c.width - S) / 2, (c.height - S) / 2, S, S);
  }

  /* ---------- scroll engine ---------- */
  const pins = $$('[data-pin]');
  const prog = el => { const r = el.getBoundingClientRect(); return clamp(-r.top / (r.height - innerHeight)); };
  const seg = (p, a, b, f = .05, last = false) => clamp((p - a) / f) * (last ? 1 : 1 - clamp((p - b) / f));
  const lines = $$('.hero__line'), sub = $('.hero__sub'), hint = $('.hero__hint');
  const nums = $$('.num'), heads = $$('.mh'), flairFig = $('.seqrow .flair'), panes = $('#panes'), gain = $('#gain');

  function frame() {
    const W = brain.clientWidth;
    // hero
    let p = reduce ? .7 : prog(pins[0]);
    const turn = ease(clamp(p / .5)), spread = ease(clamp((p - .08) / .5));
    stackEl.style.transform = `rotateX(${lerp(0, 62, turn)}deg) rotateZ(${lerp(0, -30, turn)}deg) scale(${lerp(1, .86, turn)})`;
    const gap = W * lerp(.002, .02, spread), ovO = clamp((p - .5) / .15), peel = ease(clamp((p - .5) / .18));
    slices.forEach(s => {
      s.el.style.transform = `translateZ(${(s.i - mid) * gap}px)`;
      let op = Math.abs(s.i - mid) < 1 ? 1 : clamp((p - .04 - Math.abs(s.i - mid) / NS * .3) / .08);
      if (s.z > .2) op *= 1 - peel * .88;
      s.el.style.opacity = op;
      if (s.ov) s.ov.style.opacity = ovO;
    });
    lines[0].style.opacity = 1 - clamp((p - .1) / .1); lines[0].style.transform = `translateY(${-clamp((p - .1) / .1) * 40}px)`;
    const o1 = seg(p, .28, .56), o2 = seg(p, .64, 1, .06, true);
    lines[1].style.opacity = o1; lines[1].style.transform = `translateY(${(1 - o1) * 30}px)`;
    lines[2].style.opacity = o2; lines[2].style.transform = `translateY(${(1 - o2) * 30}px)`;
    sub.style.opacity = hint.style.opacity = 1 - clamp(p / .06);

    // numbers
    p = prog(pins[1]);
    nums.forEach((el, k) => { const c = .2 + k * .3, d = (p - c) / .3, o = reduce ? (k === 0 ? 1 : 0) : 1 - clamp((Math.abs(d) - .3) / .22);
      el.style.opacity = o; el.style.transform = `translateY(${-d * 70}px) scale(${1 - Math.abs(d) * .12})`; });

    // missing sequence
    p = prog(pins[2]);
    const hs = [[0, .22], [.24, .48], [.5, .74], [.76, 1]];
    heads.forEach((h, k) => { const o = k === 0 ? 1 - clamp((p - .22) / .05) : seg(p, hs[k][0], hs[k][1], .05, k === 3); h.style.opacity = o; h.style.transform = `translateY(${(1 - o) * 24}px)`; });
    const f = clamp((p - .26) / .12);
    flairFig.style.transform = `translateY(${f * 140}px) rotate(${f * 28}deg)`; flairFig.style.opacity = 1 - f;
    drawPanes(f > .5);
    const po = 1 - clamp((p - .48) / .05); panes.style.opacity = po; panes.style.transform = `scale(${.96 + po * .04})`;
    dots.style.opacity = seg(p, .5, .74);
    const nMiss = Math.round(clamp((p - .53) / .16) * 47); dotEls.forEach((d, i) => d.classList.remove('miss')); for (let k = 0; k < nMiss; k++) dotEls[order[k]].classList.add('miss');
    const go = clamp((p - .78) / .06); gain.style.opacity = go; gain.style.transform = `translateY(${(1 - go) * 40}px)`;

    requestAnimationFrame(frame);
  }

  /* ---------- reveal tiles ---------- */
  const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), { threshold: .2 });
  $$('.tile').forEach((t, i) => { t.style.transitionDelay = (i % 4) * 80 + 'ms'; io.observe(t); });

  /* ---------- carousel ---------- */
  const track = $('#track'), step = () => track.querySelector('.card').offsetWidth + 18;
  $('#prev').addEventListener('click', () => track.scrollBy({ left: -step(), behavior: 'smooth' }));
  $('#next').addEventListener('click', () => track.scrollBy({ left: step(), behavior: 'smooth' }));
  track.addEventListener('keydown', e => { if (e.key === 'ArrowRight') track.scrollBy({ left: step(), behavior: 'smooth' }); if (e.key === 'ArrowLeft') track.scrollBy({ left: -step(), behavior: 'smooth' }); });
  track.tabIndex = 0;

  /* ---------- nav ---------- */
  $('#burger').addEventListener('click', () => document.body.classList.toggle('menu-open'));
  $$('.nav__links a').forEach(a => a.addEventListener('click', () => document.body.classList.remove('menu-open')));

  /* ---------- go ---------- */
  const redraw = () => { drawSeq(); flairGone = null; drawField(); };
  addEventListener('resize', redraw);
  redraw();
  requestAnimationFrame(frame);
}
