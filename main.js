/* Shovon v6 — dusk over still water */
{
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const coarse = matchMedia('(hover: none), (pointer: coarse)').matches;
  const $ = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => [...c.querySelectorAll(s)];
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const css = n => getComputedStyle(document.documentElement).getPropertyValue(n).trim();
  const mouse = { x: innerWidth / 2, y: innerHeight / 2, nx: 0, ny: 0 };
  addEventListener('pointermove', e => { mouse.x = e.clientX; mouse.y = e.clientY; mouse.nx = e.clientX / innerWidth - .5; mouse.ny = e.clientY / innerHeight - .5; }, { passive: true });

  /* ---------- 1 · segmented headline ---------- */
  const box = $('#heroType'), h1 = $('#headline'), cv = $('#mask'), ctx = cv.getContext('2d'), hint = $('#hint');
  h1.innerHTML = h1.textContent.split(' ').map(w => `<span class="w">${w}</span>`).join(' ');
  const SAK = css('--sakura'), CYA = css('--cyan'), GOLD = css('--gold');
  if (coarse) { hint.textContent = 'Tap the headline to segment it.'; $('#workHint').textContent = 'Three research models and three tools, each with a small moving preview.'; }
  let C = 10, gw = 0, gh = 0, inside = null, edge = null, energy = null, dpr = 1;
  function build() {
    const r = box.getBoundingClientRect(); dpr = Math.min(devicePixelRatio || 1, 2);
    cv.width = r.width * dpr; cv.height = r.height * dpr;
    const fs = parseFloat(getComputedStyle(h1).fontSize); C = Math.max(6, Math.round(fs / 12));
    gw = Math.ceil(r.width / C); gh = Math.ceil(r.height / C);
    const off = document.createElement('canvas'); off.width = Math.ceil(r.width); off.height = Math.ceil(r.height);
    const o = off.getContext('2d'), st = getComputedStyle(h1);
    o.font = `${st.fontWeight} ${st.fontSize} ${st.fontFamily}`;
    $$('.w', h1).forEach(s => { const b = s.getBoundingClientRect(), m = o.measureText(s.textContent), asc = m.fontBoundingBoxAscent || fs * .8, des = m.fontBoundingBoxDescent || fs * .2;
      o.fillText(s.textContent, b.left - r.left, b.top - r.top + (b.height - asc - des) / 2 + asc); });
    const px = o.getImageData(0, 0, off.width, off.height).data;
    inside = new Uint8Array(gw * gh); edge = new Uint8Array(gw * gh); energy = new Float32Array(gw * gh);
    for (let gy = 0; gy < gh; gy++) for (let gx = 0; gx < gw; gx++) { let on = 0, tot = 0;
      for (let y = gy * C; y < Math.min(off.height, gy * C + C); y += 2) for (let x = gx * C; x < Math.min(off.width, gx * C + C); x += 2) { tot++; if (px[(y * off.width + x) * 4 + 3] > 100) on++; }
      inside[gy * gw + gx] = tot && on / tot > .22 ? 1 : 0; }
    for (let k = 0; k < gw * gh; k++) { if (!inside[k]) continue; const gx = k % gw, gy = (k / gw) | 0;
      if (gx === 0 || gy === 0 || gx === gw - 1 || gy === gh - 1 || !inside[k - 1] || !inside[k + 1] || !inside[k - gw] || !inside[k + gw]) edge[k] = 1; }
  }
  let ptr = null, sweep = reduce ? -1 : 0, sweepT0 = 0, touched = false;
  box.addEventListener('pointermove', e => { maskDirty = true; const r = box.getBoundingClientRect(); ptr = { x: e.clientX - r.left, y: e.clientY - r.top }; if (!touched) { touched = true; hint.classList.add('gone'); } });
  box.addEventListener('pointerleave', () => { ptr = null; });
  box.addEventListener('pointerdown', () => { if (coarse) { sweep = 0; sweepT0 = 0; } });
  function paint(cx, cy, R) {
    const x0 = Math.max(0, (cx - R) / C | 0), x1 = Math.min(gw - 1, (cx + R) / C | 0), y0 = Math.max(0, (cy - R) / C | 0), y1 = Math.min(gh - 1, (cy + R) / C | 0);
    for (let gy = y0; gy <= y1; gy++) for (let gx = x0; gx <= x1; gx++) { const k = gy * gw + gx; if (!inside[k]) continue;
      const d = Math.hypot(gx * C + C / 2 - cx, gy * C + C / 2 - cy); if (d < R) energy[k] = Math.max(energy[k], 1 - d / R * .7); }
  }
  let maskLive = true, maskDirty = false;
  function drawMask(t) {
    if (!inside || (!ptr && sweep < 0 && !maskDirty)) return;
    const W = cv.width / dpr, H = cv.height / dpr, fs = C * 12;
    if (sweep >= 0) { if (!sweepT0) sweepT0 = t; const k = (t - sweepT0) / 1800; if (k > 1.15) sweep = -1; else { const x = k * (W + fs) - fs / 2; for (let y = fs * .5; y < H; y += fs * .9) paint(x, y, fs * 1.1); } }
    if (ptr) paint(ptr.x, ptr.y, fs * 1.6);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, W, H); let live = 0;
    for (let k = 0; k < energy.length; k++) { const e = energy[k]; if (e < .015) continue;
      const x = (k % gw) * C, y = ((k / gw) | 0) * C;
      ctx.globalAlpha = Math.min(1, e * .95); ctx.fillStyle = x / W < .5 ? SAK : (x / W < .8 ? GOLD : CYA); ctx.fillRect(x, y, C - 1, C - 1);
      if (edge[k]) { ctx.globalAlpha = Math.min(1, e); ctx.fillStyle = '#070a18'; ctx.fillRect(x + C * .32, y + C * .32, C * .36, C * .36); }
      energy[k] = reduce ? 0 : e * .955; live++; }
    ctx.globalAlpha = 1; maskDirty = live > 0;
  }
  (document.fonts && document.fonts.ready ? document.fonts.ready : Promise.resolve()).then(build);
  let rt; new ResizeObserver(() => { clearTimeout(rt); rt = setTimeout(build, 120); }).observe(box);

  /* ---------- 2 · synthetic MRI for the missing-sequence story ---------- */
  function noise(seed) { let s = seed; const r = () => (s = (s * 16807) % 2147483647) / 2147483647; const P = new Uint8Array(512), p = [...Array(256).keys()].sort(() => r() - .5); for (let i = 0; i < 512; i++) P[i] = p[i & 255];
    const V = new Float32Array(256).map(() => r()), f = t => t * t * (3 - 2 * t);
    const n = (x, y) => { const xi = Math.floor(x), yi = Math.floor(y), u = f(x - xi), v = f(y - yi), a = V[P[(xi & 255) + P[yi & 255]]], b = V[P[((xi + 1) & 255) + P[yi & 255]]], c = V[P[(xi & 255) + P[(yi + 1) & 255]]], d = V[P[((xi + 1) & 255) + P[(yi + 1) & 255]]]; return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v; };
    return (x, y) => n(x, y) * .6 + n(x * 2.1, y * 2.1) * .3 + n(x * 4.3, y * 4.3) * .1; }
  function labels(n, { t = 1, pred = false } = {}) {
    const nz = noise(3), nt = noise(pred ? 99 : 41), L = new Uint8Array(n * n);
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const u = (i / n) * 2 - 1, v = (j / n) * 2 - 1, k = j * n + i, th = Math.atan2(v, u), rr = Math.hypot(u / .8, v / .95), edg = .96 + (nz(Math.cos(th) * 2 + 5, Math.sin(th) * 2 + 5) - .5) * .06;
      if (rr > edg) continue; if (rr > edg - .07) { L[k] = 1; continue; } if (rr > edg - .1) { L[k] = 4; continue; }
      let lab = 2; const cort = edg - .1 - rr, s = nz(u * 7 + 11, v * 7 + 3); if (cort < .14 || (cort < .3 && s > .56)) lab = 3; if (cort < .05 && s > .62) lab = 4;
      const c = Math.cos(.3), sn = Math.sin(.3), a1 = (u + .11) * c + v * sn, w1 = v * c - (u + .11) * sn, a2 = (u - .11) * c - v * sn, w2 = v * c + (u - .11) * sn;
      if ((a1 / .055) ** 2 + ((w1 + .02) / .2) ** 2 < 1 || (a2 / .055) ** 2 + ((w2 + .02) / .2) ** 2 < 1) lab = 4; if (Math.abs(u) < .012 && (v < -.55 || v > .6)) lab = 4;
      const dx = u - .34 - (pred ? .025 : 0), dy = v + .12 + (pred ? .015 : 0), d = Math.hypot(dx, dy) / (.2 * t), sh = pred ? .92 : 1, ed = d / (1 + (nt(dx * 4 + 7, dy * 4 + 2) - .5) * .9), co = d / (1 + (nt(dx * 6 + 1, dy * 6 + 9) - .5) * .5);
      if (ed < 1.75 * sh) lab = 5; if (co < sh) lab = 6; if (co < .62 * sh) lab = 7; L[k] = lab; }
    return L;
  }
  const TONE = { t1: [0, 190, 205, 140, 38, 112, 128, 62], t1ce: [0, 200, 200, 138, 42, 116, 250, 50], t2: [0, 80, 105, 150, 245, 222, 178, 236], flair: [0, 70, 118, 150, 26, 248, 205, 140] };
  function render(L, n, mod) { const c = document.createElement('canvas'); c.width = c.height = n; const x = c.getContext('2d'), im = x.createImageData(n, n), tn = TONE[mod], nz = noise(7);
    for (let k = 0; k < n * n; k++) { let g = tn[L[k]]; if (L[k]) g = g * (.9 + nz((k % n) / 40, ((k / n) | 0) / 40) * .2) + (Math.random() - .5) * 16; im.data[k * 4] = im.data[k * 4 + 1] = im.data[k * 4 + 2] = g; im.data[k * 4 + 3] = 255; }
    x.putImageData(im, 0, 0); const o = document.createElement('canvas'); o.width = o.height = n; const ox = o.getContext('2d'); ox.filter = 'blur(1.1px)'; ox.drawImage(c, 0, 0); return o; }
  const COL = { 5: [125, 249, 255], 6: [255, 207, 122], 7: [255, 143, 177] };
  function overlay(L, n) { const c = document.createElement('canvas'); c.width = c.height = n; const x = c.getContext('2d'), im = x.createImageData(n, n);
    for (let j = 1; j < n - 1; j++) for (let i = 1; i < n - 1; i++) { const k = j * n + i, l = L[k]; if (l < 5) continue; const e = L[k - 1] !== l || L[k + 1] !== l || L[k - n] !== l || L[k + n] !== l; im.data.set([...COL[l], e ? 255 : 115], k * 4); }
    x.putImageData(im, 0, 0); return c; }
  const put = (canvas, ...ls) => { const s = canvas.width = canvas.height = (canvas.clientWidth || 128) * Math.min(devicePixelRatio || 1, 2); const x = canvas.getContext('2d'); ls.forEach(l => l && x.drawImage(l, 0, 0, s, s)); };
  let img = null, ovA = null, ovB = null, gone = null;
  function initMRI() { if (img) return; const GT = labels(256); img = {}; ['t1', 't1ce', 't2', 'flair'].forEach(m => img[m] = render(GT, 256, m));
    ovA = overlay(labels(256, { pred: true }), 256); ovB = overlay(labels(256, { pred: true, t: .93 }), 256); drawSeq(); gone = null; }
  const drawSeq = () => { if (img) $$('#seqrow canvas').forEach(c => put(c, img[c.dataset.m])); };
  function drawPanes(g) { if (!img || g === gone) return; gone = g; const base = g ? img.t2 : img.flair;
    put($('#pBase'), base, g ? null : ovA); put($('#pDrop'), base, g ? ovB : ovA);
    const bt = $('#baseTxt'); bt.textContent = g ? 'No tumor found' : 'Tumor found'; bt.className = g ? 'bad' : ''; }
  const dots = $('#dots'); dots.innerHTML = '<i></i>'.repeat(95); const dotEls = $$('i', dots);
  const order = []; { let s = 5; const seen = new Set(); while (order.length < 47) { s = (s * 16807) % 2147483647; const k = s % 95; if (!seen.has(k)) { seen.add(k); order.push(k); } } }

  /* ---------- 3 · work previews ---------- */
  const P = {
    stack: `<rect class="a-fan1" x="62" y="38" width="80" height="80" rx="10" fill="#2b2a5c"/><rect class="a-fan2" x="72" y="44" width="80" height="80" rx="10" fill="#4a3f7a"/><g class="a-fan3"><rect x="82" y="50" width="80" height="80" rx="10" fill="#ece8f6"/><circle cx="122" cy="88" r="16" fill="#ff8fb1"/><circle cx="122" cy="88" r="7" fill="#ffcf7a"/></g>`,
    drop: `<g fill="#4a3f7a"><rect x="34" y="22" width="30" height="30" rx="6"/><rect x="74" y="22" width="30" height="30" rx="6"/><rect x="114" y="22" width="30" height="30" rx="6"/></g><rect class="a-drop" x="154" y="22" width="30" height="30" rx="6" fill="#ff8fb1"/><rect x="74" y="70" width="72" height="72" rx="10" fill="#1d1a44"/><circle cx="110" cy="106" r="17" fill="#7df9ff" opacity=".85"/><circle cx="110" cy="106" r="7" fill="#ffcf7a"/>`,
    field: (() => { let s = '', k = 0; for (let r = 0; r < 4; r++) for (let c = 0; c < 9; c++) { const x = 24 + c * 21 + (r % 2) * 6, y = 30 + r * 32; s += `<circle cx="${x}" cy="${y}" r="7" fill="#7df9ff" opacity=".75"/>`; if ((c * 7 + r * 3) % 5 === 0) s += `<circle class="a-blink d${(k++ % 8) + 1}" cx="${x + 9}" cy="${y + 9}" r="5" fill="#ff8fb1"/>`; } return s; })(),
    reel: `<rect x="22" y="26" width="64" height="108" rx="12" fill="#1d1a44"/><path d="M46 66l22 14-22 14z" fill="#ece8f6"/><path d="M118 40h76a10 10 0 0 1 10 10v44a10 10 0 0 1-10 10h-50l-16 14v-14h-10a10 10 0 0 1-10-10V50a10 10 0 0 1 10-10z" fill="#ece8f6"/><g class="a-fly"><rect x="40" y="58" width="36" height="44" rx="6" fill="#ff8fb1"/><path d="M53 72l12 8-12 8z" fill="#070a18"/></g>`,
    shot: `<rect x="40" y="36" width="140" height="90" rx="8" fill="#1d1a44"/><g fill="#4a3f7a"><rect x="54" y="52" width="70" height="8" rx="4"/><rect x="54" y="68" width="110" height="6" rx="3"/><rect x="54" y="82" width="96" height="6" rx="3"/></g><rect x="54" y="96" width="60" height="16" rx="4" fill="#ffcf7a"/><g class="a-snap" fill="none" stroke="#7df9ff" stroke-width="4" stroke-linecap="round"><path d="M34 48V30h18"/><path d="M168 30h18v18"/><path d="M186 114v18h-18"/><path d="M52 132H34v-18"/></g><rect class="a-flash" x="0" y="0" width="220" height="160" fill="#ece8f6"/>`,
    print: `<rect x="40" y="30" width="140" height="44" rx="8" fill="#4a3f7a"/><rect x="56" y="60" width="108" height="6" rx="3" fill="#070a18"/><g class="a-print"><rect x="62" y="62" width="96" height="78" rx="3" fill="#ece8f6"/><rect x="72" y="74" width="40" height="18" rx="2" fill="none" stroke="#ff8fb1" stroke-width="2"/><g fill="#c9c4dc"><rect x="72" y="100" width="76" height="4"/><rect x="72" y="110" width="76" height="4"/><rect x="72" y="120" width="60" height="4"/></g></g><circle cx="164" cy="44" r="4" fill="#7df9ff"/>`,
  };
  const svg = k => `<svg viewBox="0 0 220 160" aria-hidden="true">${P[k]}</svg>`;
  const peek = $('#peek');
  $$('.row').forEach(row => { const k = row.dataset.p, inl = document.createElement('div'); inl.className = 'inline-peek'; inl.innerHTML = svg(k); row.appendChild(inl);
    row.addEventListener('pointerenter', () => { if (coarse) return; peek.innerHTML = svg(k); peek.classList.add('on'); });
    row.addEventListener('pointerleave', () => peek.classList.remove('on')); });

  /* ---------- 4 · scroll + motion engine (does work only where it is visible) ---------- */
  const nav = $('#nav'), glow = $('#glow'), depth = $$('[data-depth]'), pins = $$('[data-pin]');
  const nums = $$('.num'), heads = $$('.mh'), flairFig = $('.seqrow .flair'), panes = $('#panes'), gain = $('#gain');
  const vis = new Map(); const watch = (el, margin = '0px') => { vis.set(el, false); new IntersectionObserver(es => es.forEach(x => vis.set(el, x.isIntersecting)), { rootMargin: margin }).observe(el); };
  const hero = $('#hero'), work = $('#work'); watch(hero); pins.forEach(p => watch(p)); watch(work);
  new IntersectionObserver((es, o) => es.forEach(x => { if (x.isIntersecting) { initMRI(); o.disconnect(); } }), { rootMargin: '150% 0px' }).observe(pins[1]);
  (window.requestIdleCallback || (f => setTimeout(f, 1500)))(() => initMRI(), { timeout: 4000 });
  let pinBox = []; const measure = () => { pinBox = pins.map(p => ({ top: p.offsetTop, span: p.offsetHeight - innerHeight })); }; measure();
  const prog = i => clamp((scrollY - pinBox[i].top) / pinBox[i].span);
  const seg = (p, a, b, f = .05, last = false) => clamp((p - a) / f) * (last ? 1 : 1 - clamp((p - b) / f));
  const peekOn = () => peek.classList.contains('on');
  let gx = mouse.x, gy = mouse.y, px = 0, py = 0, pkx = 0, pky = 0, solid = null, lastMiss = -1;
  function frame(t) {
    const sy = scrollY, inHero = vis.get(hero);
    if (inHero) drawMask(t);
    if (!coarse && (Math.abs(mouse.x - gx) + Math.abs(mouse.y - gy) > .5)) { gx += (mouse.x - gx) * .1; gy += (mouse.y - gy) * .1; glow.style.transform = `translate3d(${gx}px,${gy}px,0)`; }
    const s = sy > 40; if (s !== solid) { solid = s; nav.classList.toggle('solid', s); }
    if (inHero && !reduce) { const tx = coarse ? 0 : mouse.nx, ty = coarse ? 0 : mouse.ny; if (Math.abs(tx - px) + Math.abs(ty - py) > .0005 || sy !== frame.sy) { px += (tx - px) * .06; py += (ty - py) * .06; depth.forEach(el => { const d = +el.dataset.depth; el.style.transform = `translate3d(${(-px * d * 80).toFixed(1)}px,${(-py * d * 30 + sy * d * .35).toFixed(1)}px,0)`; }); } }
    frame.sy = sy;
    if (peekOn()) { pkx += (mouse.x + 280 - pkx) * .18; pky += (mouse.y - 100 - pky) * .18; peek.style.transform = `translate3d(${Math.min(innerWidth - 125, pkx)}px,${pky}px,0) translate(-50%,-50%)`; }
    if (vis.get(pins[0])) { const p = prog(0);
      nums.forEach((el, k) => { const c = .2 + k * .3, d = (p - c) / .3, o = reduce ? (k === 1 ? 1 : 0) : 1 - clamp((Math.abs(d) - .3) / .22); el.style.opacity = o.toFixed(3); el.style.transform = `translate3d(0,${(-d * 70).toFixed(1)}px,0) scale(${(1 - Math.abs(d) * .12).toFixed(3)})`; }); }
    if (vis.get(pins[1])) { const p = prog(1), hs = [[0, .22], [.24, .48], [.5, .74], [.76, 1]];
      heads.forEach((h, k) => { const o = k === 0 ? 1 - clamp((p - .22) / .05) : seg(p, hs[k][0], hs[k][1], .05, k === 3); h.style.opacity = o.toFixed(3); h.style.transform = `translate3d(0,${((1 - o) * 24).toFixed(1)}px,0)`; });
      const f = clamp((p - .26) / .12); flairFig.style.transform = `translate3d(0,${(f * 140).toFixed(1)}px,0) rotate(${(f * 28).toFixed(1)}deg)`; flairFig.style.opacity = (1 - f).toFixed(3);
      drawPanes(f > .5);
      const po = 1 - clamp((p - .48) / .05); panes.style.opacity = po.toFixed(3); panes.style.transform = `scale(${(.96 + po * .04).toFixed(3)})`;
      dots.style.opacity = seg(p, .5, .74).toFixed(3);
      const nMiss = Math.round(clamp((p - .53) / .16) * 47); if (nMiss !== lastMiss) { lastMiss = nMiss; dotEls.forEach(d => d.classList.remove('miss')); for (let k = 0; k < nMiss; k++) dotEls[order[k]].classList.add('miss'); }
      const go = clamp((p - .78) / .06); gain.style.opacity = go.toFixed(3); gain.style.transform = `translate3d(0,${((1 - go) * 40).toFixed(1)}px,0)`; }
    requestAnimationFrame(frame);
  }

  /* ---------- carousel + nav ---------- */
  const track = $('#track'), step = () => track.querySelector('.card').offsetWidth + 18;
  $('#prev').addEventListener('click', () => track.scrollBy({ left: -step(), behavior: 'smooth' }));
  $('#next').addEventListener('click', () => track.scrollBy({ left: step(), behavior: 'smooth' }));
  track.addEventListener('keydown', e => { if (e.key === 'ArrowRight') track.scrollBy({ left: step(), behavior: 'smooth' }); if (e.key === 'ArrowLeft') track.scrollBy({ left: -step(), behavior: 'smooth' }); });
  const burger = $('#burger');
  burger.addEventListener('click', () => { const o = document.body.classList.toggle('menu-open'); burger.setAttribute('aria-expanded', o); });
  $$('.nav__links a').forEach(a => a.addEventListener('click', () => { document.body.classList.remove('menu-open'); burger.setAttribute('aria-expanded', 'false'); }));


  /* ---------- 5 · results table: rows rise in, numbers count up ---------- */
  const rtable = $('#rtable');
  new IntersectionObserver((es, o) => es.forEach(x => {
    if (!x.isIntersecting) return; o.disconnect(); rtable.classList.add('in');
    $$('.count', rtable).forEach(el => {
      const to = parseFloat(el.dataset.to), dec = +el.dataset.dec || 0;
      if (reduce || !isFinite(to)) return;
      const t0 = performance.now();
      (function step(t) { const k = clamp((t - t0) / 1300), e = 1 - Math.pow(1 - k, 4); el.textContent = (to * e).toFixed(dec); if (k < 1) requestAnimationFrame(step); })(t0);
    });
  }), { threshold: .25 }).observe(rtable);

  /* ---------- 6 · the battle at dusk: noise robots vs signal heroes ---------- */
  {
    if (!CanvasRenderingContext2D.prototype.roundRect) CanvasRenderingContext2D.prototype.roundRect = function (x, y, w, h) { this.rect(x, y, w, h); };
    const cv = $('#battle'), g = cv.getContext('2d'), end = $('#battleEnd'), replay = $('#replay');
    const HC = ['#ff8fb1', '#ffcf7a', '#7df9ff'], PC = ['#ff8fb1', '#ffcf7a', '#7df9ff', '#ece8f6'];
    const HX = [.15, .23, .31], RX = [.5, .58, .66, .74], BX = .86, GX = [.43, .5, .57];
    const KILL = [2.5, 3.3, 4.1, 4.9], WHO = [0, 1, 2, 0], BEAM0 = 5.8, BOSS = 6.6, GATHER = 7.1, CAPTION = 8, DONE = 9.6;
    const ease = x => x < .5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
    const lerp = (a, b, k) => a + (b - a) * k;
    let W = 0, H = 0, G = 0, S = 40, bdpr = 1, t = 0, last = 0, running = false, started = false, parts = [], killed = new Set();
    function size() {
      const r = cv.getBoundingClientRect(); bdpr = Math.min(devicePixelRatio || 1, 1.5);
      W = r.width; H = r.height; cv.width = Math.round(W * bdpr); cv.height = Math.round(H * bdpr);
      G = H * .61; S = clamp(H * .17, 28, 64);
      if (!running) draw(started ? t : DONE);
    }
    function heroX(i, tt) {
      let x = lerp(-.08, HX[i], ease(clamp(tt / 1.6))), y = 0, face = 1, strike = 0;
      KILL.forEach((k, n) => { if (WHO[n] !== i) return; const tx = RX[n] - .035;
        if (tt > k - .45 && tt <= k - .1) { const q = ease((tt - k + .45) / .35); x = lerp(HX[i], tx, q); y = -Math.sin(Math.PI * q) * .55; }
        else if (tt > k - .1 && tt <= k + .12) { x = tx; strike = (tt - k + .1) / .22; }
        else if (tt > k + .12 && tt <= k + .6) { const q = ease((tt - k - .12) / .48); x = lerp(tx, HX[i], q); y = -Math.sin(Math.PI * q) * .35; face = -1; } });
      if (tt > GATHER) { const q = ease(clamp((tt - GATHER) / 1)); x = lerp(HX[i], .5 + (i - 1) * Math.max(GX[2] - GX[1], S * 1.5 / W), q); if (q < 1) y = -Math.sin(Math.PI * q) * .2; }
      return { x: x * W, y: y * S, face, strike, moving: tt < 1.6 || y !== 0 };
    }
    function robotX(i, tt) { return lerp(1.08, RX[i], ease(clamp((tt - .2) / 1.8))) * W; }
    function bossX(tt) { return lerp(1.16, BX, ease(clamp((tt - .8) / 2.4))) * W; }
    function burst(x, y, n, sc) {
      for (let k = 0; k < n; k++) { const a = Math.random() * Math.PI * 2, v = (.4 + Math.random()) * S * 3 * sc;
        parts.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - S * 2.2 * sc, s: (2 + Math.random() * 3) * sc, c: PC[k % 4], life: 1 }); }
    }
    function robot(x, sc, walk, flash) {
      const w = S * .5 * sc, leg = S * .28 * sc, body = S * .42 * sc, head = S * .22 * sc, top = G - leg - body - head, sw = Math.sin(walk) * leg * .25;
      g.fillStyle = flash ? '#ece8f6' : '#1a2045'; g.strokeStyle = 'rgba(125,249,255,.6)'; g.lineWidth = 1.5;
      g.fillRect(x - w * .32, G - leg + sw, w * .2, leg - sw); g.fillRect(x + w * .1, G - leg - sw, w * .2, leg + sw);
      g.beginPath(); g.roundRect(x - w / 2, G - leg - body, w, body, 4 * sc); g.fill(); g.stroke();
      g.beginPath(); g.roundRect(x - w * .36, top, w * .72, head, 3 * sc); g.fill(); g.stroke();
      g.fillRect(x - w * .85, G - leg - body * .7, w * .4, body * .18);
      g.beginPath(); g.moveTo(x, top); g.lineTo(x, top - head * .6); g.stroke();
      g.fillStyle = '#7df9ff'; g.beginPath(); g.arc(x, top - head * .7, 2 * sc, 0, 7); g.fill();
      g.shadowColor = '#7df9ff'; g.shadowBlur = 8; g.fillRect(x - w * .28, top + head * .35, w * .3, head * .22); g.shadowBlur = 0;
      return { ex: x - w * .85, ey: G - leg - body * .62 };
    }
    function drawHero(h, i, tt) {
      const x = h.x, base = G + h.y, c = HC[i], st = Math.sin(tt * 14 + i) * (h.moving ? 1 : .15);
      g.save(); g.translate(x, base); g.scale(h.face, 1);
      const hip = S * .42, sh = S * .78;
      g.fillStyle = c; g.globalAlpha = .85; g.beginPath(); g.moveTo(-S * .1, -sh);
      g.quadraticCurveTo(-S * .5, -S * .5 + st * 4, -S * .62 - Math.abs(st) * 6, -S * .12 + st * 3); g.lineTo(-S * .12, -hip); g.closePath(); g.fill(); g.globalAlpha = 1;
      g.strokeStyle = '#fff5f8'; g.lineCap = 'round'; g.lineWidth = S * .1;
      g.beginPath(); g.moveTo(0, -hip); g.lineTo(st * S * .18, 0); g.moveTo(0, -hip); g.lineTo(-st * S * .18, 0); g.stroke();
      g.shadowColor = c; g.shadowBlur = 14; g.fillStyle = '#fff5f8';
      g.beginPath(); g.moveTo(-S * .14, -sh); g.lineTo(S * .14, -sh); g.lineTo(S * .09, -hip); g.lineTo(-S * .09, -hip); g.closePath(); g.fill();
      g.beginPath(); g.arc(0, -sh - S * .13, S * .12, 0, 7); g.fill();
      const victory = tt > GATHER + .9, arm = h.strike > 0 ? -.2 : (victory ? -1.9 : .5);
      g.beginPath(); g.moveTo(0, -sh + S * .05); g.lineTo(Math.cos(arm) * S * .32, -sh + S * .05 + Math.sin(arm) * S * .32); g.lineWidth = S * .08; g.stroke();
      g.shadowBlur = 0;
      if (h.strike > 0 && h.strike < 1) { g.strokeStyle = c; g.globalAlpha = 1 - h.strike; g.lineWidth = 3; g.beginPath(); g.arc(S * .2, -sh * .7, S * .55, -1.4 + h.strike * 1.5, .2 + h.strike * 1.5); g.stroke(); g.globalAlpha = 1; }
      g.restore();
      return { hx: x + h.face * S * .3, hy: base - sh };
    }
    function draw(tt) {
      g.setTransform(bdpr, 0, 0, bdpr, 0, 0); g.clearRect(0, 0, W, H);
      const hs = [0, 1, 2].map(i => heroX(i, tt));
      RX.forEach((_, i) => {
        if (tt >= KILL[i]) { if (running && !killed.has(i)) { killed.add(i); burst(robotX(i, tt), G - S * .5, 36, 1); } return; }
        const x = robotX(i, tt), flash = tt > KILL[i] - .1, e = robot(x, 1, tt * 9 + i, flash);
        const ph = (tt - 2 - i * .37) % 1.1;
        if (tt > 2 && ph > 0 && ph < .16) { const tg = hs[(i + 1) % 3]; g.strokeStyle = 'rgba(125,249,255,.85)'; g.lineWidth = 2; g.beginPath(); g.moveTo(e.ex, e.ey); g.lineTo(tg.x + S * .2, G + tg.y - S * .6); g.stroke();
          g.fillStyle = '#fff'; g.beginPath(); g.arc(tg.x + S * .2, G + tg.y - S * .6, 3 + Math.random() * 3, 0, 7); g.fill(); }
      });
      if (tt < BOSS) { const bx = bossX(tt), e = robot(bx, 1.7, tt * 6, tt > BEAM0 && Math.sin(tt * 60) > .3);
        if (tt > 3 && tt < BEAM0 && ((tt * 1.3) % 1) < .12) { const tg = hs[1]; g.strokeStyle = 'rgba(125,249,255,.85)'; g.lineWidth = 3; g.beginPath(); g.moveTo(e.ex, e.ey); g.lineTo(tg.x + S * .2, G + tg.y - S * .6); g.stroke(); } }
      else if (running && !killed.has('boss')) { killed.add('boss'); burst(bossX(tt), G - S * .9, 110, 1.4); }
      const hands = hs.map((h, i) => drawHero(h, i, tt));
      if (tt > BEAM0 && tt < BOSS) { const bx = bossX(tt), by = G - S * .95;
        hands.forEach((p, i) => { g.strokeStyle = HC[i]; g.shadowColor = HC[i]; g.shadowBlur = 12; g.lineWidth = 3 + Math.sin(tt * 40 + i) * 1.2; g.beginPath(); g.moveTo(p.hx, p.hy); g.lineTo(bx, by); g.stroke(); });
        g.shadowBlur = 0; }
      for (let k = parts.length - 1; k >= 0; k--) { const p = parts[k];
        g.globalAlpha = Math.max(0, p.life); g.fillStyle = p.c; g.fillRect(p.x, p.y, p.s, p.s); }
      g.globalAlpha = 1;
    }
    function step(now) {
      if (!running) return;
      const dt = Math.min(.05, (now - last) / 1000); last = now;
      if (vis.get(hero)) {
        t += dt;
        for (let k = parts.length - 1; k >= 0; k--) { const p = parts[k]; p.vy += H * 1.4 * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.life -= dt * .8; if (p.y > G + S * .1) { p.y = G + S * .1; p.vy *= -.3; p.vx *= .7; } if (p.life <= 0) parts.splice(k, 1); }
        draw(t);
        if (t > CAPTION) end.classList.add('on');
        if (t > DONE && !parts.length) { running = false; draw(DONE); return; }
      }
      requestAnimationFrame(step);
    }
    function play() { t = 0; parts = []; killed = new Set(); started = true; end.classList.remove('on'); if (reduce) { t = DONE; draw(DONE); end.classList.add('on'); return; } running = true; last = performance.now(); requestAnimationFrame(step); }
    replay.addEventListener('click', play);
    let rb; new ResizeObserver(() => { clearTimeout(rb); rb = setTimeout(size, 100); }).observe(cv);
    size();
    new IntersectionObserver((es, o) => es.forEach(x => { if (x.isIntersecting) { o.disconnect(); setTimeout(play, 900); } }), { threshold: .3 }).observe(cv);
  }

  let rz; addEventListener('resize', () => { clearTimeout(rz); rz = setTimeout(() => { measure(); drawSeq(); gone = null; }, 150); });
  drawSeq(); requestAnimationFrame(frame);
}
