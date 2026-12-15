{
  const $ = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => [...c.querySelectorAll(s)];
  const nav = $('#nav'),
    burger = $('#burger');
  const links = $$('.nav__links a');
  const sections = links.map((link) => $(link.hash));
  const mobile = matchMedia('(max-width:900px)');
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const paused = () => document.body.classList.contains('paused');
  function setMenu(open) {
    document.body.classList.toggle('menu-open', open);
    burger.setAttribute('aria-expanded', open);
    burger.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
  }
  burger.hidden = false;
  burger.addEventListener('click', () => setMenu(burger.getAttribute('aria-expanded') !== 'true'));
  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && burger.getAttribute('aria-expanded') === 'true') {
      setMenu(false);
      burger.focus();
    }
  });
  document.addEventListener('click', (event) => {
    if (!burger.contains(event.target)) setMenu(false);
  });
  document.addEventListener('focusin', (event) => {
    if (!nav.contains(event.target)) setMenu(false);
  });
  mobile.addEventListener('change', () => setMenu(false));
  let current;
  function updateNav() {
    const bottom = scrollY + innerHeight >= document.documentElement.scrollHeight - 2;
    const index = bottom
      ? links.length - 1
      : sections.findLastIndex((section) => section.getBoundingClientRect().top < innerHeight * 0.32);
    nav.classList.toggle('solid', scrollY > 30);
    if (index === current) return;
    links[current]?.removeAttribute('aria-current');
    links[index]?.setAttribute('aria-current', 'location');
    current = index;
  }
  addEventListener('scroll', updateNav, { passive: true });
  addEventListener('resize', updateNav);
  updateNav();

  function controls(group, onSelect) {
    const buttons = $$('button', group);
    for (const button of buttons) {
      button.addEventListener('click', () => {
        for (const item of buttons) item.setAttribute('aria-pressed', item === button);
        onSelect(button);
      });
    }
    group.hidden = false;
  }
  controls($('.papers .controls'), (button) => {
    const { filter } = button.dataset;
    let count = 0;
    for (const card of $$('.card')) {
      card.hidden = filter !== 'all' && card.dataset.status !== filter;
      if (!card.hidden) count++;
    }
    $('#paperCount').textContent = count + ' papers shown';
    updateNav();
  });

  /* Sample the heading's letter shapes once per resize. Highlight pixels under the pointer. */
  const box = $('#heroType'),
    canvas = $('#mask'),
    ctx = canvas.getContext('2d');
  const headline = $('#headline');
  let pixels = [],
    cell;
  function buildMask() {
    const rect = box.getBoundingClientRect();
    canvas.width = Math.ceil(rect.width);
    canvas.height = Math.ceil(rect.height);
    cell = Math.max(4, Math.round(parseFloat(getComputedStyle(headline).fontSize) / 14));
    const walker = document.createTreeWalker(headline, NodeFilter.SHOW_TEXT);
    const range = document.createRange();
    while (walker.nextNode()) {
      const node = walker.currentNode;
      const st = getComputedStyle(node.parentElement);
      range.selectNodeContents(node);
      const bounds = range.getBoundingClientRect();
      ctx.font = st.fontStyle + ' ' + st.fontWeight + ' ' + st.fontSize + ' ' + st.fontFamily;
      ctx.letterSpacing = st.letterSpacing;
      const m = ctx.measureText(node.data);
      const baseline =
        bounds.top - rect.top + (bounds.height + m.fontBoundingBoxAscent - m.fontBoundingBoxDescent) / 2;
      ctx.fillText(node.data.trim(), bounds.left - rect.left, baseline);
    }
    const data = ctx.getImageData(0, 0, canvas.width, canvas.height).data;
    pixels = [];
    for (let y = 0; y < canvas.height; y += cell) {
      for (let x = 0; x < canvas.width; x += cell) {
        if (data[(y * canvas.width + x) * 4 + 3] > 100) pixels.push([x, y]);
      }
    }
    clearMask();
  }
  function clearMask() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
  }
  box.addEventListener('pointermove', (e) => {
    if (paused()) return;
    const rect = canvas.getBoundingClientRect();
    clearMask();
    for (const [x, y] of pixels) {
      if (Math.hypot(x - e.clientX + rect.left, y - e.clientY + rect.top) > cell * 13) continue;
      ctx.fillStyle = (x + y) % 3 ? '#e87655' : '#ffb964';
      ctx.fillRect(x - cell / 2, y - cell / 2, cell - 1, cell - 1);
    }
  });
  box.addEventListener('pointerleave', clearMask);
  box.addEventListener('pointercancel', clearMask);
  document.fonts.ready.then(buildMask);
  new ResizeObserver(buildMask).observe(box);

  /* Synthetic MRI comparison */
  function noise(seed) {
    let s = seed;
    const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
    const P = new Uint8Array(512),
      p = [...Array(256).keys()].sort(() => r() - 0.5);
    for (let i = 0; i < 512; i++) P[i] = p[i & 255];
    const V = new Float32Array(256).map(() => r()),
      f = (t) => t * t * (3 - 2 * t);
    const n = (x, y) => {
      const xi = Math.floor(x),
        yi = Math.floor(y),
        u = f(x - xi),
        v = f(y - yi),
        a = V[P[(xi & 255) + P[yi & 255]]],
        b = V[P[((xi + 1) & 255) + P[yi & 255]]],
        c = V[P[(xi & 255) + P[(yi + 1) & 255]]],
        d = V[P[((xi + 1) & 255) + P[(yi + 1) & 255]]];
      return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
    };
    return (x, y) => n(x, y) * 0.6 + n(x * 2.1, y * 2.1) * 0.3 + n(x * 4.3, y * 4.3) * 0.1;
  }
  function labels(n, { t = 1, pred = false } = {}) {
    const nz = noise(3),
      nt = noise(pred ? 99 : 41),
      L = new Uint8Array(n * n);
    for (let j = 0; j < n; j++)
      for (let i = 0; i < n; i++) {
        const u = (i / n) * 2 - 1,
          v = (j / n) * 2 - 1,
          k = j * n + i,
          th = Math.atan2(v, u),
          rr = Math.hypot(u / 0.8, v / 0.95),
          edg = 0.96 + (nz(Math.cos(th) * 2 + 5, Math.sin(th) * 2 + 5) - 0.5) * 0.06;
        if (rr > edg) continue;
        if (rr > edg - 0.07) {
          L[k] = 1;
          continue;
        }
        if (rr > edg - 0.1) {
          L[k] = 4;
          continue;
        }
        let lab = 2;
        const cort = edg - 0.1 - rr,
          s = nz(u * 7 + 11, v * 7 + 3);
        if (cort < 0.14 || (cort < 0.3 && s > 0.56)) lab = 3;
        if (cort < 0.05 && s > 0.62) lab = 4;
        const c = Math.cos(0.3),
          sn = Math.sin(0.3),
          a1 = (u + 0.11) * c + v * sn,
          w1 = v * c - (u + 0.11) * sn,
          a2 = (u - 0.11) * c - v * sn,
          w2 = v * c + (u - 0.11) * sn;
        if (
          (a1 / 0.055) ** 2 + ((w1 + 0.02) / 0.2) ** 2 < 1 ||
          (a2 / 0.055) ** 2 + ((w2 + 0.02) / 0.2) ** 2 < 1
        )
          lab = 4;
        if (Math.abs(u) < 0.012 && (v < -0.55 || v > 0.6)) lab = 4;
        const dx = u - 0.34 - (pred ? 0.025 : 0),
          dy = v + 0.12 + (pred ? 0.015 : 0),
          d = Math.hypot(dx, dy) / (0.2 * t),
          sh = pred ? 0.92 : 1,
          ed = d / (1 + (nt(dx * 4 + 7, dy * 4 + 2) - 0.5) * 0.9),
          co = d / (1 + (nt(dx * 6 + 1, dy * 6 + 9) - 0.5) * 0.5);
        if (ed < 1.75 * sh) lab = 5;
        if (co < sh) lab = 6;
        if (co < 0.62 * sh) lab = 7;
        L[k] = lab;
      }
    return L;
  }
  const TONE = {
    t1: [0, 190, 205, 140, 38, 112, 128, 62],
    t1ce: [0, 200, 200, 138, 42, 116, 250, 50],
    t2: [0, 80, 105, 150, 245, 222, 178, 236],
    flair: [0, 70, 118, 150, 26, 248, 205, 140],
  };
  function render(L, n, mod) {
    const c = document.createElement('canvas');
    c.width = c.height = n;
    const x = c.getContext('2d'),
      im = x.createImageData(n, n),
      tn = TONE[mod],
      nz = noise(7);
    for (let k = 0; k < n * n; k++) {
      let g = tn[L[k]];
      if (L[k]) g = g * (0.9 + nz((k % n) / 40, ((k / n) | 0) / 40) * 0.2) + (Math.random() - 0.5) * 16;
      im.data[k * 4] = im.data[k * 4 + 1] = im.data[k * 4 + 2] = g;
      im.data[k * 4 + 3] = 255;
    }
    x.putImageData(im, 0, 0);
    const o = document.createElement('canvas');
    o.width = o.height = n;
    const ox = o.getContext('2d');
    ox.filter = 'blur(1.1px)';
    ox.drawImage(c, 0, 0);
    return o;
  }
  const COL = { 5: [125, 249, 255], 6: [255, 207, 122], 7: [255, 143, 177] };
  function overlay(L, n) {
    const c = document.createElement('canvas');
    c.width = c.height = n;
    const x = c.getContext('2d'),
      im = x.createImageData(n, n);
    for (let j = 1; j < n - 1; j++)
      for (let i = 1; i < n - 1; i++) {
        const k = j * n + i,
          l = L[k];
        if (l < 5) continue;
        const e = L[k - 1] !== l || L[k + 1] !== l || L[k - n] !== l || L[k + n] !== l;
        im.data.set([...COL[l], e ? 255 : 115], k * 4);
      }
    x.putImageData(im, 0, 0);
    return c;
  }

  function setupComparison() {
    const gt = labels(256);
    const flair = render(gt, 256, 'flair'),
      t2 = render(gt, 256, 't2');
    const full = overlay(labels(256, { pred: true }), 256);
    const partial = overlay(labels(256, { pred: true, t: 0.93 }), 256);
    const draw = (canvas, scan, mask) => {
      canvas.width = canvas.height = 256;
      const context = canvas.getContext('2d');
      context.drawImage(scan, 0, 0);
      if (mask) context.drawImage(mask, 0, 0);
    };
    function compare(missing) {
      draw($('#pBase'), missing ? t2 : flair, missing ? null : full);
      draw($('#pDrop'), missing ? t2 : flair, missing ? partial : full);
      $('#baseTxt').textContent = missing ? 'No tumor found' : 'Tumor found';
      $('#baseTxt').classList.toggle('bad', missing);
    }
    controls($('.comparison .controls'), (button) => compare(button.hasAttribute('data-missing')));
    compare(true);
  }
  // Reserve the comparison space before navigating to sections further down.
  $('.comparison').hidden = false;
  new IntersectionObserver(
    ([entry], observer) => {
      if (entry.isIntersecting) {
        observer.disconnect();
        setupComparison();
      }
    },
    { rootMargin: '600px' },
  ).observe($('#model'));

  const toggle = $('#motion');
  function setPaused(value) {
    document.body.classList.toggle('paused', value);
    toggle.title = value ? 'Play animation' : 'Pause animation';
    toggle.setAttribute('aria-label', toggle.title);
    clearMask();
    document.dispatchEvent(new Event('motionchange'));
  }

  toggle.addEventListener('click', () => setPaused(!paused()));
  motion.addEventListener('change', () => setPaused(motion.matches));
  setPaused(motion.matches);
}
