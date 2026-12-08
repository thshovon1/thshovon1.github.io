/* Shovon v5 — segmented headline + work previews */
{
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const coarse = matchMedia('(hover: none), (pointer: coarse)').matches;
  const $ = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => [...c.querySelectorAll(s)];
  const css = n => getComputedStyle(document.documentElement).getPropertyValue(n).trim();

  /* ---------- 1 · the segmented headline ---------- */
  const box = $('#heroType'), h1 = $('#headline'), cv = $('#mask'), ctx = cv.getContext('2d'), hint = $('#hint');
  h1.innerHTML = h1.textContent.split(' ').map(w => `<span class="w">${w}</span>`).join(' ');
  let C = 10, gw = 0, gh = 0, inside = null, edge = null, energy = null, dpr = 1;
  const MASK = css('--mask'), EDGE = css('--edge');
  if (coarse) { hint.textContent = 'Tap the headline to segment it.'; const wp = document.querySelector('.work__head p'); if (wp) wp.textContent = 'Three research models and four tools, each with a small moving preview.'; }

  function build() {
    const r = box.getBoundingClientRect(); dpr = Math.min(devicePixelRatio || 1, 2);
    cv.width = r.width * dpr; cv.height = r.height * dpr;
    const fs = parseFloat(getComputedStyle(h1).fontSize); C = Math.max(6, Math.round(fs / 12));
    gw = Math.ceil(r.width / C); gh = Math.ceil(r.height / C);
    const off = document.createElement('canvas'); off.width = Math.ceil(r.width); off.height = Math.ceil(r.height);
    const o = off.getContext('2d'), st = getComputedStyle(h1);
    o.font = `${st.fontWeight} ${st.fontSize} ${st.fontFamily}`; o.fillStyle = '#000'; o.textBaseline = 'alphabetic';
    $$('.w', h1).forEach(s => {
      const b = s.getBoundingClientRect(), m = o.measureText(s.textContent);
      const asc = m.fontBoundingBoxAscent || fs * .8, des = m.fontBoundingBoxDescent || fs * .2;
      o.fillText(s.textContent, b.left - r.left, b.top - r.top + (b.height - asc - des) / 2 + asc);
    });
    const px = o.getImageData(0, 0, off.width, off.height).data;
    inside = new Uint8Array(gw * gh); edge = new Uint8Array(gw * gh); const old = energy; energy = new Float32Array(gw * gh);
    if (old && old.length === energy.length) energy.set(old);
    for (let gy = 0; gy < gh; gy++) for (let gx = 0; gx < gw; gx++) {
      let on = 0, tot = 0;
      for (let y = gy * C; y < Math.min(off.height, gy * C + C); y += 2) for (let x = gx * C; x < Math.min(off.width, gx * C + C); x += 2) { tot++; if (px[(y * off.width + x) * 4 + 3] > 100) on++; }
      inside[gy * gw + gx] = tot && on / tot > .22 ? 1 : 0;
    }
    for (let gy = 0; gy < gh; gy++) for (let gx = 0; gx < gw; gx++) { const k = gy * gw + gx; if (!inside[k]) continue;
      if (gx === 0 || gy === 0 || gx === gw - 1 || gy === gh - 1 || !inside[k - 1] || !inside[k + 1] || !inside[k - gw] || !inside[k + gw]) edge[k] = 1; }
  }

  let pointer = null, sweep = reduce ? -1 : 0, sweepT0 = 0, touched = false;
  box.addEventListener('pointermove', e => { const r = box.getBoundingClientRect(); pointer = { x: e.clientX - r.left, y: e.clientY - r.top }; if (!touched) { touched = true; hint.classList.add('gone'); } });
  box.addEventListener('pointerleave', () => { pointer = null; });
  box.addEventListener('pointerdown', () => { if (coarse) { sweep = 0; sweepT0 = 0; } });

  function paint(cx, cy, R) {
    const g0x = Math.max(0, (cx - R) / C | 0), g1x = Math.min(gw - 1, (cx + R) / C | 0), g0y = Math.max(0, (cy - R) / C | 0), g1y = Math.min(gh - 1, (cy + R) / C | 0);
    for (let gy = g0y; gy <= g1y; gy++) for (let gx = g0x; gx <= g1x; gx++) {
      const k = gy * gw + gx; if (!inside[k]) continue;
      const d = Math.hypot(gx * C + C / 2 - cx, gy * C + C / 2 - cy); if (d < R) energy[k] = Math.max(energy[k], 1 - d / R * .7);
    }
  }
  function frame(t) {
    if (!inside) { requestAnimationFrame(frame); return; }
    const W = cv.width / dpr, H = cv.height / dpr, fs = C * 12;
    if (sweep >= 0) { if (!sweepT0) sweepT0 = t; const k = (t - sweepT0) / 1700; if (k > 1.15) sweep = -1; else { const x = k * (W + fs) - fs / 2; for (let y = fs * .5; y < H; y += fs * .9) paint(x, y, fs * 1.1); } }
    if (pointer) paint(pointer.x, pointer.y, fs * 1.6);
    if (reduce && !pointer) { for (let i = 0; i < energy.length; i++) energy[i] = 0; }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, W, H);
    for (let k = 0; k < energy.length; k++) {
      let e = energy[k]; if (e < .015) continue;
      const x = (k % gw) * C, y = ((k / gw) | 0) * C;
      ctx.globalAlpha = Math.min(1, e * 1.2); ctx.fillStyle = MASK; ctx.fillRect(x, y, C - 1, C - 1);
      if (edge[k]) { ctx.fillStyle = EDGE; ctx.globalAlpha = Math.min(1, e); ctx.fillRect(x + C * .3, y + C * .3, C * .4, C * .4); }
      energy[k] = e * (reduce ? 0 : .955);
    }
    ctx.globalAlpha = 1;
    requestAnimationFrame(frame);
  }
  const ready = () => { build(); requestAnimationFrame(frame); };
  (document.fonts && document.fonts.ready ? document.fonts.ready : Promise.resolve()).then(ready);
  let rt; new ResizeObserver(() => { clearTimeout(rt); rt = setTimeout(build, 120); }).observe(box);
  if (coarse) new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting && !reduce) { sweep = 0; sweepT0 = 0; } }), { threshold: .6 }).observe(box);

  /* ---------- 2 · work previews ---------- */
  const P = {
    stack: `<rect class="a-fan1" x="62" y="38" width="80" height="80" rx="10" fill="#3a3870"/><rect class="a-fan2" x="72" y="44" width="80" height="80" rx="10" fill="#5a57a0"/><g class="a-fan3"><rect x="82" y="50" width="80" height="80" rx="10" fill="#eceefe"/><path d="M110 74h12v6h6v12h-6v6h-12v-6h-6V80h6z" fill="#c9f73a" stroke="#3a2bff" stroke-width="2"/></g>`,
    drop: `<g fill="#5a57a0"><rect x="34" y="22" width="30" height="30" rx="6"/><rect x="74" y="22" width="30" height="30" rx="6"/><rect x="114" y="22" width="30" height="30" rx="6"/></g><rect class="a-drop" x="154" y="22" width="30" height="30" rx="6" fill="#eceefe"/><rect x="74" y="70" width="72" height="72" rx="10" fill="#2a2860"/><path class="a-hold" d="M100 90h12v6h8v14h-8v8h-12v-8h-8V96h8z" fill="#c9f73a" stroke="#3a2bff" stroke-width="2"/>`,
    field: (() => { let s = '', k = 0; for (let r = 0; r < 4; r++) for (let c = 0; c < 9; c++) { const x = 24 + c * 21 + (r % 2) * 6, y = 30 + r * 32; s += `<circle cx="${x}" cy="${y}" r="7" fill="#7d74ff"/>`; if ((c * 7 + r * 3) % 5 === 0) s += `<rect class="a-blink" style="animation-delay:${(k++ * .23).toFixed(2)}s" x="${x + 6}" y="${y + 6}" width="8" height="8" fill="#c9f73a"/>`; } return s; })(),
    reel: `<rect x="22" y="26" width="64" height="108" rx="12" fill="#2a2860"/><path d="M46 66l22 14-22 14z" fill="#eceefe"/><path d="M118 40h76a10 10 0 0 1 10 10v44a10 10 0 0 1-10 10h-50l-16 14v-14h-10a10 10 0 0 1-10-10V50a10 10 0 0 1 10-10z" fill="#eceefe"/><g class="a-fly"><rect x="40" y="58" width="36" height="44" rx="6" fill="#c9f73a"/><path d="M53 72l12 8-12 8z" fill="#15133a"/></g>`,
    shot: `<rect x="40" y="36" width="140" height="90" rx="8" fill="#2a2860"/><g fill="#5a57a0"><rect x="54" y="52" width="70" height="8" rx="4"/><rect x="54" y="68" width="110" height="6" rx="3"/><rect x="54" y="82" width="96" height="6" rx="3"/><rect x="54" y="96" width="60" height="16" rx="4" fill="#c9f73a"/></g><g class="a-snap" fill="none" stroke="#c9f73a" stroke-width="4" stroke-linecap="round"><path d="M34 48V30h18"/><path d="M168 30h18v18"/><path d="M186 114v18h-18"/><path d="M52 132H34v-18"/></g><rect class="a-flash" x="0" y="0" width="220" height="160" fill="#eceefe"/>`,
    print: `<rect x="40" y="30" width="140" height="44" rx="8" fill="#5a57a0"/><rect x="56" y="60" width="108" height="6" rx="3" fill="#15133a"/><g class="a-print"><rect x="62" y="62" width="96" height="78" rx="3" fill="#eceefe"/><rect x="72" y="74" width="40" height="18" rx="2" fill="none" stroke="#3a2bff" stroke-width="2"/><g fill="#c4c6ea"><rect x="72" y="100" width="76" height="4"/><rect x="72" y="110" width="76" height="4"/><rect x="72" y="120" width="60" height="4"/></g></g><circle cx="164" cy="44" r="4" fill="#c9f73a"/>`,
    tank: `<rect x="84" y="34" width="56" height="96" rx="8" fill="#2a2860"/><clipPath id="tk"><rect x="84" y="34" width="56" height="96" rx="8"/></clipPath><rect class="a-fill" clip-path="url(#tk)" x="84" y="60" width="56" height="70" fill="#7d74ff"/><rect x="84" y="34" width="56" height="96" rx="8" fill="none" stroke="#eceefe" stroke-width="2"/><circle cx="36" cy="120" r="10" fill="#c9f73a"/><circle cx="188" cy="44" r="10" fill="#c9f73a"/><g fill="none" stroke="#c9f73a" stroke-width="2.5" stroke-linecap="round"><path class="a-ping" d="M50 110q10-10 0-20"/><path class="a-ping" style="animation-delay:.3s" d="M58 116q18-18 0-36"/><path class="a-ping" style="animation-delay:.6s" d="M174 54q-10 10 0 20"/></g>`
  };
  const svg = k => `<svg viewBox="0 0 220 160" aria-hidden="true">${P[k]}</svg>`;
  const peek = $('#peek');
  $$('.row').forEach(row => {
    const k = row.dataset.p;
    const inl = document.createElement('div'); inl.className = 'inline-peek'; inl.innerHTML = svg(k); row.appendChild(inl);
    row.addEventListener('pointerenter', () => { if (coarse) return; peek.innerHTML = svg(k); peek.classList.add('on'); });
    row.addEventListener('pointerleave', () => peek.classList.remove('on'));
  });
  let px = 0, py = 0, tx = 0, ty = 0;
  addEventListener('pointermove', e => { tx = e.clientX + 200; ty = e.clientY - 40; }, { passive: true });
  (function follow() { px += (tx - px) * .16; py += (ty - py) * .16; peek.style.left = Math.min(innerWidth - 120, px) + 'px'; peek.style.top = py + 'px'; requestAnimationFrame(follow); })();

  /* ---------- nav ---------- */
  const burger = $('#burger');
  burger.addEventListener('click', () => { const o = document.body.classList.toggle('menu-open'); burger.setAttribute('aria-expanded', o); });
  $$('.nav__links a').forEach(a => a.addEventListener('click', () => { document.body.classList.remove('menu-open'); burger.setAttribute('aria-expanded', 'false'); }));
}
