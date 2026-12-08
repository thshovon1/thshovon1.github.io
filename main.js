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

  /* ---------- 6 · the battle at dusk: a stickman fight with real effects ---------- */
  {
    const cv = $('#battle'), g = cv.getContext('2d'), end = $('#battleEnd'), replay = $('#replay'), scene = $('.scene');
    const PINK = '#ff8fb1', GOLD = '#ffcf7a', CYAN = '#7df9ff', WHITE = '#fff5f8', STEEL = '#8190d6';
    const P = { // absolute limb angles: 0 = straight down, +PI/2 = forward, PI = up
      idle: [.1, [.5, 2.2], [-.1, 1.9], [.35, .05], [-.3, -.2]], run1: [.45, [1.3, 2.4], [-1, -.3], [1.2, .1], [-.7, -1.6]], run2: [.45, [-1, -.3], [1.3, 2.4], [-.7, -1.6], [1.2, .1]],
      jump: [.15, [2.2, 2.8], [1.6, 2.4], [1.5, -.2], [.9, -.6]], land: [.6, [.1, .1], [-1.5, -1.5], [1.5, .1], [-.5, -1.6]], crouch: [.5, [.9, 2], [-.3, .9], [1.3, .1], [-.3, -1.3]],
      punch: [.35, [1.57, 1.57], [-.6, 2.4], [.7, .2], [-.5, -.2]], uppercut: [-.15, [2.6, 3], [-.4, 2], [.4, .1], [-.5, -.3]], kick: [-.55, [.8, 2.2], [-1.3, -.8], [1.75, 1.75], [-.15, -.1]],
      airkick: [-.35, [-1.2, -.6], [1.2, 2.6], [1.95, 1.95], [.6, -.9]], divekick: [.75, [-2.4, -2.4], [-2, -1.6], [.85, .85], [-.3, -1.8]], charge: [.1, [1.2, 1.6], [1, 1.5], [.55, .1], [-.55, -.2]],
      release: [.3, [1.6, 1.6], [1.5, 1.5], [.7, .1], [-.6, -.2]], flamefist: [.9, [.6, .6], [-2.6, -2.6], [-.6, -1.4], [-.2, -.9]], victory: [0, [2.9, 3], [-.4, 1.6], [.25, .05], [-.25, -.05]],
      rIdle: [.05, [.25, .6], [-.2, .4], [.2, 0], [-.2, 0]], rShoot: [.1, [1.57, 1.57], [-.2, .3], [.4, .1], [-.3, -.1]], rHit: [-.6, [-1.4, -1.9], [-2.3, -2.6], [.7, .3], [-.3, -.4]], stomp: [-.2, [1.2, 2], [-1.2, -.6], [1.6, .2], [-.1, 0]]
    };
    // keyframes: [time, x (share of width), y (figure heights above ground), pose, face, spin]
    const A = [[0, -.1, 0, 'run'], [.55, .12, 2.4, 'jump'], [1, .25, 0, 'land'], [1.4, .25, 0, 'idle'], [2.35, .25, 0, 'idle'], [2.6, .53, 0, 'run'], [2.7, .53, 0, 'punch'], [2.95, .54, 0, 'uppercut'], [3.1, .55, .4, 'jump'], [3.3, .58, 2, 'airkick'], [3.55, .56, .8, 'jump'], [3.75, .5, 0, 'land'], [4, .47, 0, 'idle'], [4.35, .47, 0, 'idle'], [4.45, .48, .2, 'kick'], [4.7, .47, 0, 'idle'], [5.5, .46, 0, 'idle'], [5.65, .46, 1.6, 'jump'], [5.85, .46, 0, 'land'], [6.2, .46, 0, 'idle'], [6.3, .5, 0, 'crouch'], [6.65, .68, 4, 'jump'], [6.9, .8, 2.5, 'flamefist'], [7.05, .85, .6, 'flamefist'], [7.4, .7, 1.2, 'jump'], [7.8, .56, 0, 'land'], [8.2, .55, 0, 'victory']];
    const B = [[0, -.1, 0, 'run'], [1.2, .18, 0, 'run'], [1.4, .18, 0, 'idle'], [2.9, .18, 0, 'idle'], [3.05, .2, 0, 'crouch'], [3.3, .38, 2.6, 'jump'], [3.55, .6, 1, 'divekick'], [3.62, .64, 0, 'divekick'], [3.9, .58, 0, 'idle'], [4.3, .4, 0, 'run', -1], [4.5, .38, 0, 'idle'], [5.6, .38, 0, 'idle'], [5.77, .38, 1.6, 'jump'], [5.95, .38, 0, 'land'], [6.1, .38, 0, 'charge'], [6.8, .38, 0, 'release'], [7.3, .38, 0, 'release'], [7.6, .42, 0, 'idle'], [8.2, .44, 0, 'victory']];
    const R1 = [[1, .55, 6, 'rHit', -1], [1.3, .55, 0, 'rIdle', -1], [2.68, .55, 0, 'rIdle', -1], [2.72, .57, 0, 'rHit', -1], [2.95, .57, 0, 'rHit', -1], [3.3, .6, 2, 'rHit', -1, 4], [3.36, .6, 2, 'rHit', -1, 5], [3.7, .7, 0, 'rHit', -1, 9]];
    const R2 = [[1.2, .65, 6, 'rHit', -1], [1.5, .65, 0, 'rIdle', -1], [2.8, .65, 0, 'rShoot', -1], [3.2, .65, 0, 'rShoot', -1], [3.55, .65, 0, 'rIdle', -1], [3.62, .65, 0, 'rHit', -1]];
    const R3 = [[1.4, .76, 6, 'rHit', -1], [1.7, .76, 0, 'rIdle', -1], [4, .76, 0, 'rIdle', -1], [4.4, .5, 0, 'run', -1], [4.45, .5, 0, 'rHit', -1], [4.65, .66, 1.6, 'rHit', -1, 4], [4.85, .84, .8, 'rHit', -1, 8]];
    const BO = [[1.9, .88, 7, 'rHit', -1], [2.2, .88, 0, 'rIdle', -1], [4.85, .88, 0, 'rIdle', -1], [4.9, .9, 0, 'rHit', -1], [5.05, .88, 0, 'stomp', -1], [5.25, .88, 0, 'rIdle', -1], [7.15, .88, 0, 'rIdle', -1]];
    const FIG = [{ k: A, hero: PINK }, { k: B, hero: CYAN }, { k: R1, die: 3.7 }, { k: R2, die: 3.65 }, { k: R3, die: 4.85 }, { k: BO, die: 7.15, sc: 1.7 }];
    const EV = [[1, 'land', .25, 0, 1.2], [1.3, 'land', .55, 0, .6], [1.5, 'land', .65, 0, .6], [1.7, 'land', .76, 0, .6], [2.2, 'land', .88, 0, 2.2], [2.7, 'hit', .55, .6], [2.95, 'hit', .555, .7], [3.1, 'hit', .2, .1], [3.35, 'hit', .6, 2],
      [3.62, 'hit', .64, .3], [3.65, 'boom', .65, 0, 1], [3.7, 'boom', .7, 0, 1], [3.75, 'land', .5, 0, .7], [4.45, 'hit', .5, .6], [4.85, 'boom', .84, .8, .8], [5.25, 'wave', .85], [5.85, 'land', .46, 0, .5], [5.95, 'land', .38, 0, .5],
      [7.15, 'boom', .88, 1, 2.6], [7.8, 'land', .56, 0, .6]];
    const CAPTION = 8.8, DONE = 10.4;
    const ease = x => x < .5 ? 2 * x * x : 1 - Math.pow(-2 * x + 2, 2) / 2, lerp = (a, b, k) => a + (b - a) * k;
    let W = 0, H = 0, G = 0, S = 40, bdpr = 1, t = 0, last = 0, running = false, started = false, evi = 0, slow = 0, shake = 0, flash = 0, flx = 0, fly = 0, flr = 1;
    let parts = [], rings = [], cracks = [], waves = [];
    const MAXP = coarse ? 260 : 520;
    function size() { const r = cv.getBoundingClientRect(); bdpr = Math.min(devicePixelRatio || 1, 1.5); W = r.width; H = r.height; cv.width = Math.round(W * bdpr); cv.height = Math.round(H * bdpr); G = H * .61; S = clamp(H * .2, 30, 78); if (!running) render(started ? t : DONE); }
    const X = x => x * W, Y = y => G - y * S;
    function sample(k, tt) {
      if (tt <= k[0][0]) return { x: k[0][1], y: k[0][2], p: P[k[0][3] === 'run' ? 'run1' : k[0][3]], f: k[0][4] || 1, r: k[0][5] || 0, vx: 0, name: k[0][3] };
      for (let i = 0; i < k.length - 1; i++) { const a = k[i], b = k[i + 1]; if (tt > b[0]) continue;
        const q = (tt - a[0]) / (b[0] - a[0]), e = ease(q), name = b[3];
        let pa = P[a[3] === 'run' ? (Math.sin(tt * 18) > 0 ? 'run1' : 'run2') : a[3]], pb = P[name === 'run' ? (Math.sin(tt * 18) > 0 ? 'run1' : 'run2') : name];
        const pk = clamp((tt - a[0]) / .1), pose = mix(pa, pb, name === 'run' ? 1 : pk);
        return { x: lerp(a[1], b[1], e), y: lerp(a[2], b[2], b[2] > a[2] ? Math.sin(q * Math.PI / 2) : e), p: pose, f: b[4] || 1, r: lerp(a[5] || 0, b[5] || 0, e), vx: (b[1] - a[1]) / (b[0] - a[0]), name }; }
      const z = k[k.length - 1]; return { x: z[1], y: z[2], p: P[z[3]], f: z[4] || 1, r: z[5] || 0, vx: 0, name: z[3] };
    }
    function mix(a, b, k) { if (k >= 1) return b; const m = (u, v) => [lerp(u[0], v[0], k), lerp(u[1], v[1], k)]; return [lerp(a[0], b[0], k), m(a[1], b[1]), m(a[2], b[2]), m(a[3], b[3]), m(a[4], b[4])]; }
    const dir = a => [Math.sin(a), Math.cos(a)];
    function skeleton(p, s) {
      const L = { t: .34 * s, u: .17 * s, f: .16 * s, th: .21 * s, sh: .21 * s, hr: .075 * s }, hip = [0, 0];
      const neck = [Math.sin(p[0]) * L.t, -Math.cos(p[0]) * L.t], head = [neck[0] + Math.sin(p[0]) * L.hr * 1.4, neck[1] - Math.cos(p[0]) * L.hr * 1.4];
      const limb = (o, ang, l1, l2) => { const d1 = dir(ang[0]), j = [o[0] + d1[0] * l1, o[1] + d1[1] * l1], d2 = dir(ang[1]); return [o, j, [j[0] + d2[0] * l2, j[1] + d2[1] * l2]]; };
      const aF = limb(neck, p[1], L.u, L.f), aB = limb(neck, p[2], L.u, L.f), lF = limb(hip, p[3], L.th, L.sh), lB = limb(hip, p[4], L.th, L.sh);
      return { neck, head, aF, aB, lF, lB, hr: L.hr, low: Math.max(lF[2][1], lB[2][1], lF[1][1], lB[1][1]) };
    }
    function figure(st, s, col, robot, alpha, glow) {
      const sk = skeleton(st.p, s), ox = X(st.x), oy = Y(st.y) - sk.low;
      g.save(); g.translate(ox, oy); if (st.r) { g.translate(0, -s * .2); g.rotate(st.r * st.f); g.translate(0, s * .2); } g.scale(st.f, 1);
      g.globalAlpha = alpha; g.lineCap = 'round'; g.lineJoin = 'round';
      if (robot) { g.strokeStyle = '#0b0f2a'; g.lineWidth = s * .11; g.beginPath(); [sk.aB, sk.lB, sk.lF, sk.aF].forEach(l => { g.moveTo(l[0][0], l[0][1]); g.lineTo(l[1][0], l[1][1]); g.lineTo(l[2][0], l[2][1]); }); g.moveTo(0, 0); g.lineTo(sk.neck[0], sk.neck[1]); g.stroke(); }
      g.strokeStyle = robot ? STEEL : WHITE; g.lineWidth = s * (robot ? .065 : .055);
      if (glow) { g.shadowColor = col; g.shadowBlur = 14; }
      g.beginPath(); [sk.aB, sk.lB, sk.lF, sk.aF].forEach(l => { g.moveTo(l[0][0], l[0][1]); g.lineTo(l[1][0], l[1][1]); g.lineTo(l[2][0], l[2][1]); }); g.moveTo(0, 0); g.lineTo(sk.neck[0], sk.neck[1]); g.stroke();
      if (robot) { g.fillStyle = '#3a4590'; g.fillRect(sk.head[0] - sk.hr * 1.2, sk.head[1] - sk.hr * 1.1, sk.hr * 2.4, sk.hr * 2.2); g.strokeStyle = 'rgba(125,249,255,.7)'; g.lineWidth = 1.5; g.strokeRect(sk.head[0] - sk.hr * 1.2, sk.head[1] - sk.hr * 1.1, sk.hr * 2.4, sk.hr * 2.2);
        g.shadowColor = CYAN; g.shadowBlur = 8; g.fillStyle = CYAN; g.fillRect(sk.head[0] - sk.hr * .2, sk.head[1] - sk.hr * .35, sk.hr * 1.3, sk.hr * .45); }
      else { g.fillStyle = WHITE; g.beginPath(); g.arc(sk.head[0], sk.head[1], sk.hr, 0, 7); g.fill(); g.strokeStyle = col; g.lineWidth = s * .03; g.beginPath(); g.moveTo(sk.head[0] - sk.hr, sk.head[1] - sk.hr * .2); g.lineTo(sk.head[0] - sk.hr * 2.4, sk.head[1] + Math.sin(t * 20) * sk.hr * .6); g.stroke(); }
      g.restore();
      const hand = sk.aF[2], fx = ox + (Math.cos(st.r * st.f) * hand[0] - Math.sin(st.r * st.f) * hand[1]) * st.f, fy = oy + Math.sin(st.r * st.f) * hand[0] * st.f + Math.cos(st.r * st.f) * hand[1];
      return { hx: st.r ? ox + hand[0] * st.f : ox + hand[0] * st.f, hy: oy + hand[1], cx: ox, cy: oy - s * .2, fx, fy };
    }
    /* effects */
    const add = p => { if (parts.length < MAXP) parts.push(p); };
    const rnd = (a, b) => a + Math.random() * (b - a);
    function sparks(x, y, n, col) { for (let i = 0; i < n; i++) { const a = rnd(0, 6.28), v = rnd(2, 7) * S; add({ k: 0, x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, l: rnd(.2, .45), m: .45, c: col || (i % 2 ? GOLD : WHITE) }); } }
    function fire(x, y, n, sz) { for (let i = 0; i < n; i++) { const a = rnd(0, 6.28), v = rnd(.3, 2.4) * S * sz; add({ k: 1, x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v * .7 - S * sz * .6, l: rnd(.5, 1), m: 1, r: rnd(.06, .16) * S * sz }); } }
    function smoke(x, y, n, sz) { for (let i = 0; i < n; i++) add({ k: 2, x: x + rnd(-1, 1) * S * .4 * sz, y: y + rnd(-1, .3) * S * .3 * sz, vx: rnd(-.6, .6) * S, vy: -rnd(.2, .9) * S, l: rnd(1.1, 1.9), m: 1.9, r: rnd(.15, .3) * S * sz }); }
    function debris(x, y, n, sz) { for (let i = 0; i < n; i++) add({ k: 3, x, y, vx: rnd(-3, 3) * S * sz, vy: -rnd(2, 6) * S * sz, l: rnd(.8, 1.4), m: 1.4, r: rnd(.03, .07) * S * sz }); }
    function dust(x, y, n, sz) { for (let i = 0; i < n; i++) { const d = i % 2 ? 1 : -1; add({ k: 4, x, y: y - rnd(0, .1) * S, vx: d * rnd(1, 4) * S * sz, vy: -rnd(0, .6) * S, l: rnd(.5, .9), m: .9, r: rnd(.08, .18) * S * sz }); } }
    function pixels(x, y, n) { const C = [PINK, GOLD, CYAN]; for (let i = 0; i < n; i++) { const a = rnd(0, 6.28), v = rnd(1.5, 5) * S; add({ k: 5, x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - S * 2, l: rnd(.8, 1.3), m: 1.3, r: rnd(.03, .06) * S, c: C[i % 3] }); } }
    function ring(x, y, max, col, squash) { rings.push({ x, y, r: 0, max: max * S, l: 1, c: col || 'rgba(255,255,255,', q: squash || .35 }); }
    function crack(x, sz) { for (let n = 0; n < 2 + sz * 2; n++) { const d = n % 2 ? 1 : -1, pts = [[x, G]]; let cx = x, cy = G; for (let i = 0; i < 6; i++) { cx += d * rnd(.15, .4) * S * sz; cy = G + rnd(-.04, .1) * S; pts.push([cx, cy]); } cracks.push({ pts, l: 2.4 }); } }
    function event(e) {
      const [, type, ex, ey, sz = 1] = e, x = X(ex), y = Y(ey);
      if (type === 'land') { dust(x, G, 10 * sz, sz); ring(x, G, 1.2 * sz, 'rgba(236,232,246,', .22); shake = Math.max(shake, .12 * sz); if (sz > 1) { crack(x, sz); debris(x, G, 10 * sz, sz * .6); } }
      if (type === 'hit') { sparks(x, y, 16, null); ring(x, y, .7, 'rgba(255,255,255,', 1); if (flash < .25) { flash = .25; flx = x; fly = y; flr = 2.2; } slow = .07; shake = Math.max(shake, .14); }
      if (type === 'boom') { fire(x, y, 26 * sz, sz); smoke(x, y, 10 * sz, sz); debris(x, G, 12 * sz, sz); sparks(x, y, 14 * sz, GOLD); pixels(x, y, 24 * sz); ring(x, y, 2 * sz, 'rgba(255,207,122,', .5); ring(x, y, 3 * sz, 'rgba(255,255,255,', .3); if (ey < .5) crack(x, sz); flash = Math.min(.9, .35 * sz); flx = x; fly = y; flr = 3 + sz * 2.5; shake = Math.max(shake, .3 * sz); slow = sz > 2 ? .18 : .05; }
      if (type === 'wave') { waves.push({ x, v: -W * .9, l: 1.4 }); crack(x, 1.6); shake = Math.max(shake, .35); }
    }
    function stepFx(dt) {
      for (let i = parts.length - 1; i >= 0; i--) { const p = parts[i]; p.l -= dt; if (p.l <= 0) { parts.splice(i, 1); continue; }
        if (p.k === 1) { p.vx *= .92; p.vy = p.vy * .92 - S * 2.5 * dt; } else if (p.k === 2) { p.vx *= .97; p.vy *= .98; p.r += S * .25 * dt; }
        else if (p.k === 4) { p.vx *= .9; p.r += S * .4 * dt; } else { p.vy += S * 14 * dt; }
        p.x += p.vx * dt; p.y += p.vy * dt;
        if ((p.k === 3 || p.k === 5) && p.y > G) { p.y = G; p.vy *= -.35; p.vx *= .6; } }
      rings.forEach(r => { r.l -= dt * 1.8; r.r += (r.max - r.r) * Math.min(1, dt * 9); }); rings = rings.filter(r => r.l > 0);
      cracks.forEach(c => c.l -= dt); cracks = cracks.filter(c => c.l > 0);
      waves.forEach(w => { w.x += w.v * dt; w.l -= dt; dust(w.x, G, 2, .8); if (Math.random() < .5) debris(w.x, G, 1, .5); }); waves = waves.filter(w => w.l > 0 && w.x > -50);
      shake = Math.max(0, shake - dt * 1.4); flash = Math.max(0, flash - dt * 2.5);
    }
    function drawFx() {
      cracks.forEach(c => { g.globalAlpha = Math.min(1, c.l); g.strokeStyle = '#0d0820'; g.lineWidth = 2.5; g.beginPath(); c.pts.forEach((p, i) => i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])); g.stroke(); g.strokeStyle = 'rgba(255,170,120,.5)'; g.lineWidth = 1; g.stroke(); });
      g.globalAlpha = 1;
      for (const p of parts) if (p.k === 2 || p.k === 4) { g.globalAlpha = (p.l / p.m) * (p.k === 2 ? .5 : .45); g.fillStyle = p.k === 2 ? '#3b2d55' : '#cdb6dd'; g.beginPath(); g.arc(p.x, p.y, p.r, 0, 7); g.fill(); }
      for (const p of parts) if (p.k === 3 || p.k === 5) { g.globalAlpha = Math.min(1, p.l / p.m * 1.5); g.fillStyle = p.k === 3 ? '#1b1236' : p.c; g.fillRect(p.x, p.y, p.r * 2, p.r * 2); }
      g.globalCompositeOperation = 'lighter';
      for (const p of parts) if (p.k === 1) { const k = p.l / p.m; g.globalAlpha = k; g.fillStyle = k > .7 ? '#fff1c2' : k > .4 ? '#ffb347' : '#ff5a3c'; g.beginPath(); g.arc(p.x, p.y, p.r * (1.4 - k * .6), 0, 7); g.fill(); }
      for (const p of parts) if (p.k === 0) { g.globalAlpha = p.l / p.m; g.strokeStyle = p.c; g.lineWidth = 2; g.beginPath(); g.moveTo(p.x, p.y); g.lineTo(p.x - p.vx * .025, p.y - p.vy * .025); g.stroke(); }
      rings.forEach(r => { g.globalAlpha = 1; g.strokeStyle = r.c + (r.l * .8).toFixed(2) + ')'; g.lineWidth = 3 * r.l + .5; g.beginPath(); g.ellipse(r.x, r.y, r.r, r.r * r.q, 0, 0, 7); g.stroke(); });
      waves.forEach(w => { g.globalAlpha = Math.min(1, w.l); g.fillStyle = 'rgba(205,182,221,.35)'; g.beginPath(); g.ellipse(w.x, G, S * .35, S * .5, 0, Math.PI, 0); g.fill(); });
      g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1;
    }
    function render(tt) {
      g.setTransform(bdpr, 0, 0, bdpr, 0, 0); g.clearRect(0, 0, W, H);
      if (running && shake > 0) { const m = shake * S * .25; scene.style.transform = `translate3d(${rnd(-m, m).toFixed(1)}px,${rnd(-m, m).toFixed(1)}px,0)`; } else scene.style.transform = '';
      drawFx();
      let handB = null, fistA = null;
      FIG.forEach((f, i) => {
        if (f.die && tt >= f.die) return;
        if (f.k[0][0] > tt && !f.hero) return;
        const st = sample(f.k, tt), s = S * (f.sc || 1), isHero = !!f.hero;
        if (isHero && Math.abs(st.vx) > .6 && running) { for (let gh = 3; gh > 0; gh--) { const pst = sample(f.k, tt - gh * .03); figure(pst, s, f.hero, false, .14 * (4 - gh) / 3, false); }
          g.strokeStyle = 'rgba(255,255,255,.35)'; g.lineWidth = 1.5; for (let l = 0; l < 3; l++) { const ly = Y(st.y) - s * (.25 + l * .2), lx = X(st.x) - Math.sign(st.vx) * s * .4; g.beginPath(); g.moveTo(lx, ly); g.lineTo(lx - Math.sign(st.vx) * s * rnd(.6, 1.2), ly); g.stroke(); } }
        const o = figure(st, s, f.hero || CYAN, !isHero, 1, isHero);
        if (i === 1) handB = o; if (i === 0 && st.name === 'flamefist') fistA = o;
        if (i === 3 && tt > 2.85 && tt < 3.15) { const tx = X(.2), ty = Y(.15); g.globalCompositeOperation = 'lighter'; g.strokeStyle = 'rgba(125,249,255,.55)'; g.lineWidth = S * .14; g.beginPath(); g.moveTo(o.hx, o.hy); g.lineTo(tx, ty); g.stroke(); g.strokeStyle = '#fff'; g.lineWidth = S * .04; g.stroke(); g.globalCompositeOperation = 'source-over'; if (running) sparks(tx, ty, 2, CYAN); }
      });
      if (handB && tt > 6.1 && tt < 6.8) { const k = (tt - 6.1) / .7, r = S * (.08 + k * .2); g.globalCompositeOperation = 'lighter'; g.fillStyle = 'rgba(255,170,90,.35)'; g.beginPath(); g.arc(handB.hx, handB.hy, r * 2, 0, 7); g.fill(); g.fillStyle = '#ffe9b0'; g.beginPath(); g.arc(handB.hx, handB.hy, r, 0, 7); g.fill(); g.globalCompositeOperation = 'source-over';
        if (running) { fire(handB.hx, handB.hy, 2, .4); const a = rnd(0, 6.28); add({ k: 0, x: handB.hx + Math.cos(a) * S, y: handB.hy + Math.sin(a) * S, vx: -Math.cos(a) * S * 4, vy: -Math.sin(a) * S * 4, l: .22, m: .25, c: GOLD }); } }
      if (tt >= 6.8 && tt < 7.12) { const k = (tt - 6.8) / .32, bx = lerp(X(.38) + S * .3, X(.88), k), by = lerp(Y(.55), Y(1.1), k), r = S * .3; g.globalCompositeOperation = 'lighter'; g.fillStyle = 'rgba(255,120,60,.4)'; g.beginPath(); g.arc(bx, by, r * 2, 0, 7); g.fill(); g.fillStyle = '#fff1c2'; g.beginPath(); g.arc(bx, by, r, 0, 7); g.fill(); g.globalCompositeOperation = 'source-over'; if (running) fire(bx, by, 4, .7); }
      if (fistA && running) { fire(fistA.hx, fistA.hy, 3, .6); }
      if (flash > 0) { const R = S * flr, gr = g.createRadialGradient(flx, fly, 0, flx, fly, R); gr.addColorStop(0, `rgba(255,244,220,${Math.min(.9, flash)})`); gr.addColorStop(.4, `rgba(255,190,120,${Math.min(.5, flash * .5)})`); gr.addColorStop(1, 'rgba(255,170,120,0)'); g.globalCompositeOperation = 'lighter'; g.fillStyle = gr; g.fillRect(flx - R, fly - R, R * 2, R * 2); g.globalCompositeOperation = 'source-over'; }
    }
    function step(now) {
      if (!running) return;
      let dt = Math.min(.05, (now - last) / 1000); last = now;
      if (vis.get(hero)) {
        const sdt = slow > 0 ? dt * .15 : dt; slow = Math.max(0, slow - dt);
        t += sdt;
        while (evi < EV.length && t >= EV[evi][0]) event(EV[evi++]);
        stepFx(sdt); render(t);
        if (t > CAPTION) end.classList.add('on');
        if (t > DONE && !parts.length) { running = false; scene.style.transform = ''; render(DONE); return; }
      }
      requestAnimationFrame(step);
    }
    function play() { t = 0; evi = 0; slow = shake = flash = 0; parts = []; rings = []; cracks = []; waves = []; started = true; end.classList.remove('on');
      if (reduce) { t = DONE; render(DONE); end.classList.add('on'); return; }
      running = true; last = performance.now(); requestAnimationFrame(step); }
    replay.addEventListener('click', () => { if (!running) play(); });
    let rb; new ResizeObserver(() => { clearTimeout(rb); rb = setTimeout(size, 100); }).observe(cv);
    size();
    new IntersectionObserver((es, o) => es.forEach(x => { if (x.isIntersecting) { o.disconnect(); setTimeout(play, 900); } }), { threshold: .3 }).observe(cv);
  }

  let rz; addEventListener('resize', () => { clearTimeout(rz); rz = setTimeout(() => { measure(); drawSeq(); gone = null; }, 150); });
  drawSeq(); requestAnimationFrame(frame);
}
