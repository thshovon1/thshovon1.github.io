/* 影 Shovon — interactions */
(() => {
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const fine = matchMedia('(hover: hover) and (pointer: fine)').matches;
  const $ = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => [...c.querySelectorAll(s)];
  const lerp = (a, b, t) => a + (b - a) * t;

  /* ---------- Split hero letters ---------- */
  $$('.split').forEach(el => {
    const txt = el.textContent;
    el.textContent = '';
    [...txt].forEach((c, i) => {
      const s = document.createElement('span');
      s.className = 'ch';
      s.textContent = c === ' ' ? ' ' : c;
      s.style.transitionDelay = (0.04 * i + (el.classList.contains('hero__big') ? 0.35 : 0.1)) + 's';
      el.appendChild(s);
    });
  });

  /* ---------- Loader ---------- */
  const loader = $('#loader'), count = $('#loadCount'), bar = $('.loader__line span');
  let p = 0;
  const finish = () => {
    loader.classList.add('done');
    document.body.classList.remove('is-loading');
    document.body.classList.add('ready');
    setTimeout(() => $$('.hero .reveal-up').forEach(e => e.classList.add('in')), 500);
    setTimeout(startScramble, 1400);
  };
  if (reduce) { p = 100; finish(); }
  else {
    const tick = () => {
      p = Math.min(100, p + Math.random() * 9 + 3);
      count.textContent = String(Math.floor(p)).padStart(2, '0');
      bar.style.width = p + '%';
      if (p < 100) setTimeout(tick, 55);
      else setTimeout(finish, 350);
    };
    window.addEventListener('load', () => setTimeout(tick, 400));
    setTimeout(() => { if (p === 0) tick(); }, 2500); // safety
  }

  /* ---------- Cursor ---------- */
  const mouse = { x: innerWidth / 2, y: innerHeight / 2, nx: 0, ny: 0 };
  const cur = $('#cursor'), dot = $('#cursorDot'), label = $('#cursorLabel');
  let cx = mouse.x, cy = mouse.y;
  addEventListener('mousemove', e => {
    mouse.x = e.clientX; mouse.y = e.clientY;
    mouse.nx = e.clientX / innerWidth - 0.5; mouse.ny = e.clientY / innerHeight - 0.5;
    dot.style.transform = `translate(${mouse.x}px,${mouse.y}px)`;
  }, { passive: true });
  if (fine) {
    $$('a,button,.tab').forEach(el => {
      el.addEventListener('mouseenter', () => cur.classList.add('is-hover'));
      el.addEventListener('mouseleave', () => cur.classList.remove('is-hover'));
    });
    $$('[data-cursor]').forEach(el => {
      el.addEventListener('mouseenter', () => { label.textContent = el.dataset.cursor; cur.classList.add('has-label'); });
      el.addEventListener('mouseleave', () => cur.classList.remove('has-label'));
    });
  }

  /* ---------- Magnetic ---------- */
  if (fine && !reduce) {
    $$('[data-magnetic]').forEach(el => {
      el.addEventListener('mousemove', e => {
        const r = el.getBoundingClientRect();
        const x = e.clientX - r.left - r.width / 2, y = e.clientY - r.top - r.height / 2;
        el.style.transform = `translate(${x * 0.3}px,${y * 0.4}px)`;
      });
      el.addEventListener('mouseleave', () => { el.style.transform = ''; });
    });
  }

  /* ---------- Tilt + shine ---------- */
  if (fine && !reduce) {
    $$('.tilt').forEach(el => {
      el.addEventListener('mousemove', e => {
        const r = el.getBoundingClientRect();
        const px = (e.clientX - r.left) / r.width, py = (e.clientY - r.top) / r.height;
        const k = el.classList.contains('project') ? 4 : 8;
        el.style.transform = `perspective(1000px) rotateX(${(0.5 - py) * k}deg) rotateY(${(px - 0.5) * k}deg) translateY(-4px)`;
        el.style.setProperty('--mx', px * 100 + '%');
        el.style.setProperty('--my', py * 100 + '%');
      });
      el.addEventListener('mouseleave', () => { el.style.transform = ''; });
    });
  }

  /* ---------- Scramble roles ---------- */
  const roles = ['lightweight segmentation networks', 'models robust to missing MRI', 'tools for brain tumor imaging', 'multispectral vision for farms', 'things that are a little unique'];
  const glyphs = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789#%&*+<>/';
  const scr = $('#scramble');
  let ri = 0;
  function scrambleTo(text) {
    const old = scr.textContent, len = Math.max(old.length, text.length);
    const q = [];
    for (let i = 0; i < len; i++) q.push({ to: text[i] || '', start: Math.floor(Math.random() * 18), end: 18 + Math.floor(Math.random() * 22) });
    let f = 0;
    (function frame() {
      let out = '', done = 0;
      q.forEach(o => {
        if (f >= o.end) { done++; out += o.to; }
        else if (f >= o.start) out += glyphs[Math.floor(Math.random() * glyphs.length)];
        else out += (old[q.indexOf(o)] || '');
      });
      scr.textContent = out;
      if (done < q.length) { f++; requestAnimationFrame(frame); }
    })();
  }
  function startScramble() {
    if (reduce) return;
    setInterval(() => { ri = (ri + 1) % roles.length; scrambleTo(roles[ri]); }, 3200);
  }

  /* ---------- Reveal + counters ---------- */
  const io = new IntersectionObserver(es => es.forEach(e => {
    if (!e.isIntersecting) return;
    e.target.classList.add('in');
    $$('.count', e.target).forEach(runCount);
    io.unobserve(e.target);
  }), { threshold: 0.15, rootMargin: '0px 0px -40px 0px' });
  $$('.reveal-up').forEach(el => { if (!el.closest('.hero')) io.observe(el); });

  function runCount(el) {
    if (el.dataset.done) return; el.dataset.done = 1;
    const to = parseFloat(el.dataset.to), dec = +(el.dataset.dec || 0);
    if (reduce) { el.textContent = to.toFixed(dec); return; }
    const t0 = performance.now(), dur = 1600;
    (function f(t) {
      const k = Math.min(1, (t - t0) / dur), e = 1 - Math.pow(1 - k, 4);
      el.textContent = (to * e).toFixed(dec);
      if (k < 1) requestAnimationFrame(f);
    })(t0);
  }

  /* ---------- Publication filter ---------- */
  $$('.tab').forEach(t => t.addEventListener('click', () => {
    $$('.tab').forEach(x => x.classList.remove('is-active'));
    t.classList.add('is-active');
    const f = t.dataset.filter;
    $$('.pub').forEach((p, i) => {
      const show = f === 'all' || p.dataset.type === f;
      p.classList.toggle('is-hidden', !show);
      if (show && !reduce) { p.style.opacity = 0; p.style.transform = 'translateX(-20px)'; setTimeout(() => { p.style.opacity = ''; p.style.transform = ''; }, 30 + i * 40); }
    });
  }));

  /* ---------- Nav ---------- */
  const nav = $('#nav'), prog = $('#progress');
  const links = $$('.nav__links a');
  const sections = links.map(a => $(a.getAttribute('href')));
  $('#burger').addEventListener('click', () => document.body.classList.toggle('menu-open'));
  links.forEach(a => a.addEventListener('click', () => document.body.classList.remove('menu-open')));

  /* ---------- Main loop: cursor, parallax, scroll ---------- */
  const depthEls = $$('[data-depth]');
  const glow = $('#glow'); let gx = mouse.x, gy = mouse.y;
  let sy = scrollY;
  addEventListener('scroll', () => { sy = scrollY; }, { passive: true });
  let px = 0, py = 0;
  function loop() {
    cx = lerp(cx, mouse.x, 0.16); cy = lerp(cy, mouse.y, 0.16);
    cur.style.transform = `translate(${cx}px,${cy}px)`;
    px = lerp(px, mouse.nx, 0.06); py = lerp(py, mouse.ny, 0.06);
    if (!reduce && sy < innerHeight * 1.2) {
      depthEls.forEach(el => {
        const d = parseFloat(el.dataset.depth);
        el.style.transform = `translate3d(${-px * d * 900}px,${-py * d * 500 + sy * d * 4}px,0)`;
      });
    }
    gx = lerp(gx, mouse.x, 0.08); gy = lerp(gy, mouse.y, 0.08);
    glow.style.transform = `translate(${gx}px,${gy}px)`;
    const max = document.documentElement.scrollHeight - innerHeight;
    prog.style.transform = `scaleX(${max > 0 ? sy / max : 0})`;
    nav.classList.toggle('is-scrolled', sy > 40);
    let active = -1;
    sections.forEach((s, i) => { if (s && s.getBoundingClientRect().top < innerHeight * 0.4) active = i; });
    links.forEach((a, i) => a.classList.toggle('is-active', i === active));
    requestAnimationFrame(loop);
  }
  requestAnimationFrame(loop);

  /* ---------- Touch ripple ---------- */
  addEventListener('pointerdown', e => {
    if (reduce) return;
    const r = document.createElement('div');
    r.className = 'ripple'; r.style.left = e.clientX + 'px'; r.style.top = e.clientY + 'px';
    document.body.appendChild(r); setTimeout(() => r.remove(), 800);
  });
})();
