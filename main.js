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
  const ICON = { reel: 'assets/icons/reel-catcher.png', print: 'assets/icons/invigilo.png' };
  const svg = k => ICON[k] ? `<div class="peek__app"><img src="${ICON[k]}" width="128" height="128" alt=""></div>` : `<svg viewBox="0 0 220 160" aria-hidden="true">${P[k]}</svg>`;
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
    if (peekOn()) { pkx += ((mouse.x > innerWidth * .55 ? mouse.x - 280 : mouse.x + 280) - pkx) * .18; pky += (mouse.y - 100 - pky) * .18; peek.style.transform = `translate3d(${Math.min(innerWidth - 125, pkx)}px,${pky}px,0) translate(-50%,-50%)`; }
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

  /* ---------- 6 · the living scene: a quiet evening by the water ---------- */
  {
    const cv = $('#life'), g = cv.getContext('2d'), heroEl = $('#hero'), sceneEl = $('.scene'), hintEl = $('#lifeHint');
    const INK = '#0b0718', RIM = 'rgba(255,170,195,.32)', R2 = Math.PI * 2;
    let W = 0, H = 0, G = 0, Hs = 300, WB = 0, dprL = 1, T = 0, lastT = 0, live = false;
    let bank = null, canopy = null, tree = {}, guy = {};
    let birds = null, dolphins = [], whale = null, stars = [], ripples = [], drops = [], leaves = [], fish = [], boat = { x: -.1 }, stretch = -9;
    const flies = Array.from({ length: coarse ? 8 : 14 }, () => ({ a: Math.random() * R2, r: Math.random(), s: .3 + Math.random() * .6, p: Math.random() * R2 }));
    const next = { birds: 1.2, dolphins: 2.5, whale: 5, star: 6, leaf: 2 };
    const rnd = (a, b) => a + Math.random() * (b - a);
    const glow = (() => { const c = document.createElement('canvas'); c.width = c.height = 32; const x = c.getContext('2d'), gr = x.createRadialGradient(16, 16, 0, 16, 16, 16); gr.addColorStop(0, 'rgba(255,240,170,1)'); gr.addColorStop(.25, 'rgba(255,214,120,.55)'); gr.addColorStop(1, 'rgba(255,200,100,0)'); x.fillStyle = gr; x.fillRect(0, 0, 32, 32); return c; })();
    const bankY = x => { const k = clamp((x - WB) / (W * .1)); return G + 4 - (Hs * .075 + 4) * (k * k * (3 - 2 * k)); };

    function layout() {
      const hr = heroEl.getBoundingClientRect(), sr = sceneEl.getBoundingClientRect(); dprL = Math.min(devicePixelRatio || 1, 1.5);
      W = hr.width; H = hr.height; cv.width = Math.round(W * dprL); cv.height = Math.round(H * dprL);
      Hs = sr.height; G = sr.top - hr.top + Hs * .61; WB = W * (W < 700 ? .62 : .76);
      const tx = W * (W < 700 ? .86 : .9), by = bankY(tx);
      tree = { x: tx, y: by, h: Hs * .62, r: Hs * .17 };
      guy = { x: tx - Hs * .08, y: by, u: Hs * .4 };
      // static land and trunk
      bank = document.createElement('canvas'); bank.width = cv.width; bank.height = cv.height; const b = bank.getContext('2d'); b.scale(dprL, dprL);
      const lg = b.createLinearGradient(0, G - Hs * .1, 0, H); lg.addColorStop(0, '#1a1034'); lg.addColorStop(.35, '#120b28'); lg.addColorStop(1, '#0a0618'); b.fillStyle = lg; b.beginPath(); b.moveTo(WB - 6, G + 6); for (let x = WB - 6; x <= W + 2; x += 6) b.lineTo(x, bankY(x)); b.lineTo(W + 2, H); b.lineTo(WB + (W - WB) * .55, H); b.quadraticCurveTo(WB + (W - WB) * .12, G + (H - G) * .35, WB - 6, G + 6); b.closePath(); b.fill();
      b.strokeStyle = 'rgba(255,170,195,.18)'; b.lineWidth = 1.5; b.beginPath(); for (let x = WB; x <= W; x += 6) x === WB ? b.moveTo(x, bankY(x)) : b.lineTo(x, bankY(x)); b.stroke();
      b.fillStyle = '#0d0820'; for (let x = WB + 10; x < W; x += 5) { const y = bankY(x), hh = rnd(3, 9); b.beginPath(); b.moveTo(x, y); b.lineTo(x + rnd(-2, 2), y - hh); b.lineTo(x + 1.6, y); b.fill(); }
      b.fillStyle = INK; b.beginPath(); const t0 = tree; b.moveTo(t0.x - Hs * .025, t0.y); b.bezierCurveTo(t0.x - Hs * .02, t0.y - t0.h * .4, t0.x + Hs * .02, t0.y - t0.h * .6, t0.x - Hs * .01, t0.y - t0.h); b.lineTo(t0.x + Hs * .012, t0.y - t0.h); b.bezierCurveTo(t0.x + Hs * .04, t0.y - t0.h * .55, t0.x + Hs * .01, t0.y - t0.h * .35, t0.x + Hs * .03, t0.y); b.closePath(); b.fill();
      b.strokeStyle = INK; b.lineCap = 'round'; [[-.55, .7, .9], [.5, .62, .8], [-.25, .82, .6]].forEach(([dx, hy, len]) => { b.lineWidth = Hs * .012; b.beginPath(); b.moveTo(t0.x, t0.y - t0.h * hy); b.quadraticCurveTo(t0.x + dx * t0.r * .5, t0.y - t0.h * (hy + .08), t0.x + dx * t0.r * len * 1.6, t0.y - t0.h * (hy + .1)); b.stroke(); });
      b.strokeStyle = RIM; b.lineWidth = 1; b.beginPath(); b.moveTo(t0.x - Hs * .025, t0.y); b.bezierCurveTo(t0.x - Hs * .02, t0.y - t0.h * .4, t0.x + Hs * .02, t0.y - t0.h * .6, t0.x - Hs * .01, t0.y - t0.h); b.stroke();
      // canopy (drawn each frame with a slow sway)
      const cs = Math.ceil(t0.r * 5.4); canopy = document.createElement('canvas'); canopy.width = canopy.height = Math.ceil(cs * dprL); const c = canopy.getContext('2d'); c.scale(dprL, dprL);
      let s = 9; const r = () => (s = (s * 16807) % 2147483647) / 2147483647, blobs = [];
      for (let i = 0; i < 26; i++) { const a = r() * R2, d = r() ** .6 * t0.r * 1.5; blobs.push([cs / 2 + Math.cos(a) * d * 1.35, cs / 2 + Math.sin(a) * d * .7, t0.r * (.35 + r() * .4)]); }
      c.fillStyle = 'rgba(255,170,195,.22)'; blobs.forEach(([x, y, rr]) => { c.beginPath(); c.arc(x + 1.5, y - 1.5, rr, 0, R2); c.fill(); });
      c.fillStyle = INK; blobs.forEach(([x, y, rr]) => { c.beginPath(); c.arc(x, y, rr, 0, R2); c.fill(); });
      tree.cs = cs;
      if (!live) frame(T);
    }

    /* the man resting under the tree, facing the sea, head tilted back to the sky */
    function drawGuy() {
      const { x, y, u } = guy, br = Math.sin(T * 1.25) * u * .006, st = clamp(1 - Math.abs(T - stretch - .9) / .9);
      const hip = [x, y - u * .04], neck = [x + u * .09, y - u * .33 + br], head = [neck[0] + u * .07 - st * u * .03, neck[1] - u * .075 - st * u * .02];
      const lines = [[hip, neck], [hip, [x - u * .22, y - u * .03], [x - u * .43, y - u * .01]], [hip, [x - u * .15, y - u * .19], [x - u * .25, y - u * .005]]];
      const armA = st > 0 ? [neck, [neck[0] - u * .04, neck[1] - u * .15 * st - u * .02], [neck[0] + u * .02, neck[1] - u * .3 * st]] : [neck, [x - u * .03, y - u * .17], [x - u * .14, y - u * .2]];
      const armB = st > 0 ? [neck, [neck[0] + u * .1, neck[1] - u * .14 * st], [neck[0] + u * .08, neck[1] - u * .3 * st]] : [neck, [x + u * .04, y - u * .14], [x - u * .02, y - u * .04]];
      lines.push(armA, armB);
      const path = () => { g.beginPath(); lines.forEach(l => { g.moveTo(l[0][0], l[0][1]); for (let i = 1; i < l.length; i++) g.lineTo(l[i][0], l[i][1]); }); };
      g.lineCap = 'round'; g.lineJoin = 'round';
      g.strokeStyle = RIM; g.lineWidth = u * .085; path(); g.stroke();
      g.strokeStyle = INK; g.lineWidth = u * .065; path(); g.stroke();
      g.fillStyle = RIM; g.beginPath(); g.arc(head[0], head[1], u * .062, 0, R2); g.fill();
      g.fillStyle = INK; g.beginPath(); g.arc(head[0], head[1], u * .052, 0, R2); g.fill();
    }
    function drawCanopy() {
      const sw = Math.sin(T * .7) * .012 + Math.sin(T * 1.9) * .004, cx = tree.x - tree.r * .1, cy = tree.y - tree.h - tree.r * .35;
      g.save(); g.translate(tree.x, tree.y - tree.h * .6); g.rotate(sw); g.translate(-tree.x, -(tree.y - tree.h * .6));
      g.drawImage(canopy, cx - tree.cs / 2, cy - tree.cs / 2, tree.cs, tree.cs); g.restore();
    }
    /* birds: a loose V that drifts across the horizon */
    function spawnBirds() { const n = 7 + (Math.random() * 5 | 0), y = H * rnd(.42, .58), dir = Math.random() < .5 ? -1 : 1; birds = { t: 0, dur: rnd(14, 19), y, dir, list: Array.from({ length: n }, (_, i) => { const k = Math.ceil(i / 2) * (i % 2 ? 1 : -1); return { dx: Math.abs(k) * 22, dy: k * 9, p: Math.random() * R2, s: rnd(.8, 1.15) }; }) }; }
    function drawBirds(dt) {
      if (!birds) return; birds.t += dt; const k = birds.t / birds.dur; if (k > 1) { birds = null; return; }
      const lx = birds.dir < 0 ? W + 60 - k * (W + 260) : -60 + k * (W + 260), ly = birds.y + Math.sin(birds.t * .6) * 10, sz = Math.max(5, Hs * .022);
      g.strokeStyle = 'rgba(20,12,40,.85)'; g.lineWidth = 1.6; g.lineCap = 'round';
      birds.list.forEach(b => { const x = lx - birds.dir * b.dx * sz / 7, y = ly + Math.abs(b.dy) * sz / 7 + Math.sin(birds.t * 1.3 + b.p) * 2, f = Math.sin(birds.t * 9 + b.p) * .8, s = sz * b.s;
        g.beginPath(); g.moveTo(x - s, y - s * f * .6); g.quadraticCurveTo(x - s * .45, y - s * (.35 + f * .2), x, y); g.quadraticCurveTo(x + s * .45, y - s * (.35 + f * .2), x + s, y - s * f * .6); g.stroke(); });
    }
    /* dolphins: a small pod arcing out of the water */
    function spawnDolphins() { const x0 = W * rnd(.32, WB / W - .08), n = 2 + (Math.random() * 2 | 0), dir = Math.random() < .5 ? -1 : 1, y0 = G + (H - G) * rnd(.18, .38);
      for (let i = 0; i < n; i++) dolphins.push({ x0: x0 + i * Hs * .09 * dir, y0: y0 + i * 3, dir, t: -i * .28, dur: 1.5, L: Hs * rnd(.1, .13), splashed: 0 }); }
    function dolphinShape(L) { g.beginPath(); g.moveTo(L * .55, 0); g.quadraticCurveTo(L * .35, -L * .16, -L * .1, -L * .12); g.quadraticCurveTo(-L * .38, -L * .07, -L * .5, -L * .01); g.lineTo(-L * .62, -L * .1); g.lineTo(-L * .58, 0); g.lineTo(-L * .62, L * .08); g.lineTo(-L * .5, L * .02); g.quadraticCurveTo(-L * .1, L * .1, L * .55, 0); g.closePath();
      g.moveTo(-L * .02, -L * .12); g.lineTo(-L * .1, -L * .26); g.lineTo(-L * .16, -L * .11); }
    function drawDolphins(dt) {
      dolphins.forEach(d => { d.t += dt; if (d.t < 0) return; const p = d.t / d.dur; if (p > 1) return;
        const span = d.L * 3.2, h = d.L * 1.1, x = d.x0 + (p - .5) * span * d.dir, y = d.y0 - Math.sin(Math.PI * p) * h, ang = Math.atan2(-Math.cos(Math.PI * p) * h * Math.PI, span * d.dir);
        if (p > .04 && !(d.splashed & 1)) { d.splashed |= 1; splash(d.x0 - span * .46 * d.dir, d.y0, 10, d.L); }
        if (p > .9 && !(d.splashed & 2)) { d.splashed |= 2; splash(d.x0 + span * .46 * d.dir, d.y0, 14, d.L); }
        g.save(); g.beginPath(); g.rect(0, 0, W, d.y0 + 1); g.clip(); g.translate(x, y); g.rotate(ang); if (d.dir < 0) g.scale(1, -1);
        g.fillStyle = RIM; g.save(); g.translate(0, -1.2); dolphinShape(d.L); g.fill(); g.restore(); g.fillStyle = INK; dolphinShape(d.L); g.fill(); g.restore(); });
      dolphins = dolphins.filter(d => d.t < d.dur + .1);
    }
    function splash(x, y, n, L) { ripples.push({ x, y, r: 2, max: L * .9, l: 1 }); for (let i = 0; i < n; i++) drops.push({ x: x + rnd(-1, 1) * L * .12, y, vx: rnd(-1, 1) * L * 1.2, vy: -rnd(.8, 2.2) * L * 1.4, l: rnd(.5, .9), g: L * 5 }); }
    /* the whale: far out near the horizon, surfaces, blows, then shows its tail */
    function spawnWhale() { whale = { x: W * rnd(.18, .4), y: G + (H - G) * .07, t: 0, s: Hs * .09, blown: false }; }
    function drawWhale(dt) {
      if (!whale) return; const w = whale; w.t += dt; const t = w.t, s = w.s;
      g.save(); g.beginPath(); g.rect(0, 0, W, w.y); g.clip(); g.fillStyle = '#120b26';
      const hump = t < 1.2 ? t / 1.2 : t < 2.8 ? 1 : t < 3.8 ? 1 - (t - 2.8) : 0; if (hump > 0) { g.beginPath(); g.ellipse(w.x, w.y, s * 1.2, s * .28 * hump, 0, Math.PI, 0); g.fill(); }
      const fl = t > 4 && t < 6 ? Math.sin((t - 4) / 2 * Math.PI) : 0;
      if (fl > 0) { const fx = w.x - s * .6, fy = w.y - s * .5 * fl; g.beginPath(); g.moveTo(fx, w.y); g.quadraticCurveTo(fx + s * .05, fy + s * .15, fx, fy); g.quadraticCurveTo(fx - s * .3, fy - s * .15, fx - s * .42, fy - s * .02); g.quadraticCurveTo(fx - s * .1, fy + s * .02, fx, fy + s * .06); g.quadraticCurveTo(fx + s * .1, fy + s * .02, fx + s * .42, fy - s * .02); g.quadraticCurveTo(fx + s * .3, fy - s * .15, fx, fy); g.fill(); }
      g.restore();
      if (t > 1.1 && t < 2.6) for (let i = 0; i < 3; i++) drops.push({ x: w.x + s * .3 + rnd(-1, 1) * s * .03, y: w.y - s * .26, vx: rnd(-.25, .25) * s, vy: -rnd(1.6, 2.4) * s * 2, l: rnd(.6, 1), g: s * 4, mist: 1 });
      if (t > 5.9 && !w.blown) { w.blown = true; splash(w.x - s * .6, w.y, 8, s); }
      if (t > 6.6) whale = null;
    }
    function drawWater(dt) {
      ripples.forEach(r => { r.l -= dt * .8; r.r += (r.max - r.r) * dt * 2.2; g.strokeStyle = `rgba(255,200,215,${(r.l * .45).toFixed(3)})`; g.lineWidth = 1.2; g.beginPath(); g.ellipse(r.x, r.y, r.r, r.r * .22, 0, 0, R2); g.stroke(); }); ripples = ripples.filter(r => r.l > 0);
      g.fillStyle = 'rgba(225,235,255,.85)';
      drops.forEach(d => { d.l -= dt; d.vy += d.g * dt; d.x += d.vx * dt; d.y += d.vy * dt; g.globalAlpha = clamp(d.l) * (d.mist ? .55 : .85); const sz = d.mist ? 2.4 : 1.8; g.fillRect(d.x, d.y, sz, sz); }); g.globalAlpha = 1;
      drops = drops.filter(d => d.l > 0 && d.y < H);
    }
    function drawBoat(dt) { boat.x += dt / 80; if (boat.x > 1.1) boat.x = -.1; const x = W * boat.x, y = G + 3, s = Math.max(10, Hs * .035);
      if (x > WB - s * 2) return; g.fillStyle = '#140c2a'; g.beginPath(); g.moveTo(x - s, y - s * .15); g.lineTo(x + s, y - s * .15); g.lineTo(x + s * .7, y + s * .1); g.lineTo(x - s * .7, y + s * .1); g.fill();
      g.beginPath(); g.moveTo(x, y - s * .2); g.lineTo(x, y - s * 1.3); g.lineTo(x + s * .7, y - s * .25); g.fill(); g.globalAlpha = .7 + Math.sin(T * 3) * .2; g.drawImage(glow, x - s * .9 - 8, y - s * .5 - 8, 16, 16); g.globalAlpha = 1; }
    function drawStars(dt) { stars.forEach(s => { s.l -= dt; s.x += s.vx * dt; s.y += s.vy * dt; const k = clamp(s.l / s.m), tl = 70;
      const gr = g.createLinearGradient(s.x, s.y, s.x - s.vx / Math.hypot(s.vx, s.vy) * tl, s.y - s.vy / Math.hypot(s.vx, s.vy) * tl); gr.addColorStop(0, `rgba(255,255,255,${k})`); gr.addColorStop(1, 'rgba(255,255,255,0)');
      g.strokeStyle = gr; g.lineWidth = 1.6; g.beginPath(); g.moveTo(s.x, s.y); g.lineTo(s.x - s.vx / Math.hypot(s.vx, s.vy) * tl, s.y - s.vy / Math.hypot(s.vx, s.vy) * tl); g.stroke(); }); stars = stars.filter(s => s.l > 0); }
    const shoot = (x, y) => { const a = rnd(.25, .5) * (Math.random() < .5 ? 1 : -1) + Math.PI * (Math.random() < .5 ? 0 : 1), v = rnd(500, 750); stars.push({ x, y, vx: Math.cos(a) * v, vy: Math.abs(Math.sin(a)) * v * .5, l: .9, m: .9 }); };
    function drawLeaves(dt) { leaves.forEach(l => { l.t += dt; l.x += (l.vx + Math.sin(l.t * 2 + l.p) * 14) * dt; l.y += l.vy * dt; const ground = l.x > WB ? bankY(l.x) : G + 2; if (l.y >= ground) { l.y = ground; l.vy = 0; l.vx = 0; l.l -= dt * .6; }
      g.globalAlpha = clamp(l.l); g.fillStyle = '#1a1030'; g.save(); g.translate(l.x, l.y); g.rotate(Math.sin(l.t * 3 + l.p)); g.beginPath(); g.ellipse(0, 0, 3.2, 1.6, 0, 0, R2); g.fill(); g.restore(); }); g.globalAlpha = 1; leaves = leaves.filter(l => l.l > 0); }
    const dropLeaf = () => leaves.push({ x: tree.x + rnd(-1.4, 1.2) * tree.r, y: tree.y - tree.h - rnd(-.2, .4) * tree.r, vx: rnd(-18, 4), vy: rnd(16, 26), t: 0, p: rnd(0, R2), l: 1.6 });
    function drawFlies() { flies.forEach(f => { f.a += .004 + f.s * .004; const cx = tree.x - tree.r * .6 + Math.cos(f.a * 1.3) * tree.r * 1.2 * f.r, cy = tree.y - tree.h * .45 + Math.sin(f.a) * tree.h * .35 * f.r, al = .35 + .65 * Math.max(0, Math.sin(T * (1 + f.s) + f.p)), sz = 10 + f.s * 6;
      g.globalAlpha = al; g.drawImage(glow, cx - sz / 2, cy - sz / 2, sz, sz); }); g.globalAlpha = 1; }
    function drawFish(dt) { fish.forEach(f => { f.t += dt; const p = f.t / .7, x = f.x + (p - .5) * f.L * 2.2, y = f.y - Math.sin(Math.PI * p) * f.L * 1.1; if (p > 1) return;
      g.save(); g.beginPath(); g.rect(0, 0, W, f.y + 1); g.clip(); g.translate(x, y); g.rotate(Math.atan2(-Math.cos(Math.PI * p), 1)); g.fillStyle = INK; g.beginPath(); g.ellipse(0, 0, f.L * .3, f.L * .1, 0, 0, R2); g.moveTo(-f.L * .26, 0); g.lineTo(-f.L * .42, -f.L * .1); g.lineTo(-f.L * .42, f.L * .1); g.fill(); g.restore();
      if (p > .92 && !f.s) { f.s = 1; splash(f.x + f.L * 1.05, f.y, 6, f.L); } }); fish = fish.filter(f => f.t < .8); }

    function frame(now) {
      const dt = live ? Math.min(.05, (now - lastT) / 1000) : 0; lastT = now; T += dt;
      if (live && !reduce) {
        if (T > next.birds) { spawnBirds(); next.birds = T + rnd(13, 20); }
        if (T > next.dolphins) { spawnDolphins(); next.dolphins = T + rnd(7, 12); }
        if (T > next.whale) { spawnWhale(); next.whale = T + rnd(15, 22); }
        if (T > next.star) { shoot(W * rnd(.1, .9), H * rnd(.04, .25)); next.star = T + rnd(8, 15); }
        if (T > next.leaf) { dropLeaf(); next.leaf = T + rnd(2, 4.5); }
      }
      g.setTransform(dprL, 0, 0, dprL, 0, 0); g.clearRect(0, 0, W, H);
      drawStars(dt); drawBirds(dt); drawBoat(dt); drawWhale(dt); drawDolphins(dt); drawFish(dt); drawWater(dt);
      if (bank) { g.setTransform(1, 0, 0, 1, 0, 0); g.drawImage(bank, 0, 0); g.setTransform(dprL, 0, 0, dprL, 0, 0); }
      if (canopy) { drawGuy(); drawCanopy(); }
      drawLeaves(dt); if (!reduce) drawFlies();
      if (live) requestAnimationFrame(frame);
    }
    function setLive(on) { if (on === live || reduce) return; live = on; if (on) { lastT = performance.now(); requestAnimationFrame(frame); } }
    new IntersectionObserver(es => es.forEach(x => setLive(x.isIntersecting)), { threshold: .05 }).observe(heroEl);
    document.addEventListener('visibilitychange', () => setLive(!document.hidden && vis.get(heroEl)));

    heroEl.addEventListener('pointerdown', e => {
      if (e.target.closest('a,button,#heroType,.hero__lede')) return;
      const r = heroEl.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top; hintEl.classList.add('gone');
      if (Math.abs(x - guy.x) < guy.u * .5 && y > guy.y - guy.u * .5 && y < guy.y + 6) { stretch = T; }
      else if (Math.hypot(x - tree.x, y - (tree.y - tree.h)) < tree.r * 1.8) { for (let i = 0; i < 7; i++) dropLeaf(); }
      else if (y > G && x < WB) { ripples.push({ x, y, r: 2, max: Hs * .12, l: 1 }, { x, y, r: 1, max: Hs * .07, l: .8 }); fish.push({ x: x - Hs * .05, y, L: Hs * .06, t: 0 }); }
      else if (y < G) shoot(x, y);
      if (!live) frame(performance.now());
    });
    let rl; new ResizeObserver(() => { clearTimeout(rl); rl = setTimeout(layout, 120); }).observe(heroEl);
    layout();
  }

  let rz; addEventListener('resize', () => { clearTimeout(rz); rz = setTimeout(() => { measure(); drawSeq(); gone = null; }, 150); });
  drawSeq(); requestAnimationFrame(frame);
}
