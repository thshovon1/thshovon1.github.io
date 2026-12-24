/*
 * The segmented sunrise.
 *
 * Every region (sky, sun, three ridges, lake) is defined by one function, so the
 * drawing and the pixel mask in the cursor patch always agree on where it ends.
 * Each canvas is painted once per size or theme. Afterwards only transform and
 * opacity change.
 */
{
  const REGIONS = ['sky', 'sun', 'ridge', 'ridge', 'ridge', 'lake'];
  const CELLS = 14; // Mask cells along one side of the patch.

  const clamp = (value, low = 0, high = 1) => Math.min(high, Math.max(low, value));
  const mix = (a, b, t) => a + (b - a) * t;
  const smooth = (low, high, value) => {
    const t = clamp((value - low) / (high - low));
    return t * t * (3 - 2 * t);
  };

  /* Repeatable value noise, so the landscape is the same on every visit. */
  const table = new Float32Array(4096);
  let seed = 20260;
  for (let i = 0; i < table.length; i++) {
    seed = (seed * 16807) % 2147483647;
    table[i] = (seed / 2147483647) * 2 - 1;
  }
  const lattice = (x, y) => table[((x & 63) + (y & 63) * 64) & 4095];
  function noise(x, y) {
    const column = Math.floor(x);
    const row = Math.floor(y);
    const u = smooth(0, 1, x - column);
    const v = smooth(0, 1, y - row);
    return mix(
      mix(lattice(column, row), lattice(column + 1, row), u),
      mix(lattice(column, row + 1), lattice(column + 1, row + 1), u),
      v,
    );
  }
  const fractal = (x, y) => noise(x, y) * 0.62 + noise(x * 2.3, y + 9) * 0.27 + noise(x * 5.1, y + 21) * 0.11;

  const parse = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
  const rgba = (color, alpha) => `rgba(${color.map(Math.round).join()},${alpha})`;
  const blend = (a, b, t) => a.map((channel, i) => mix(channel, b[i], t));

  /* Place the sun, ridges and horizon around the text. */
  function compose(width, height, textBottom, kind) {
    const tall = width < 720;
    if (kind === 'night') {
      const rise = clamp(width * 0.1, 56, 200);
      const horizon = textBottom + rise * 1.3;
      return {
        width, height, horizon, unit: Math.min(width, 1600) / 1280,
        sun: { x: width * 0.5, y: horizon + 400, r: 0 },
        ridges: [
          { base: horizon, rise, scale: 2.4, offset: 31, lean: 0 },
          { base: horizon, rise: rise * 0.55, scale: 3.6, offset: 47, lean: 0 },
        ],
      };
    }
    const horizon = tall ? height * 0.885 : Math.max(height * 0.775, textBottom + 32);
    const room = tall ? height - textBottom : height;
    const r = tall ? Math.min(width * 0.17, room * 0.17) : Math.min(Math.max(width * 0.085, 92), height * 0.145);
    return {
      width, height, horizon, unit: tall ? 0.62 : Math.max(0.8, width / 1440),
      sun: { x: width * (tall ? 0.56 : 0.7), y: horizon - (tall ? room * 0.36 : height * 0.265), r },
      ridges: [
        { base: horizon, rise: tall ? room * 0.36 : height * 0.35, scale: tall ? 1.5 : 2.6, offset: 3, lean: 0.85 },
        { base: horizon, rise: tall ? room * 0.25 : height * 0.235, scale: tall ? 2 : 3.4, offset: 12, lean: 0.8 },
        { base: horizon, rise: tall ? room * 0.14 : height * 0.125, scale: tall ? 2.6 : 4.6, offset: 23, lean: 0.7 },
      ],
    };
  }

  function ridgeTop(view, index, x) {
    const ridge = view.ridges[index];
    const u = x / view.width;
    const slope = ridge.lean ? mix(1 - ridge.lean, 1, smooth(0.3, 0.98, u)) : 1;
    const shape = 0.62 + 0.62 * fractal(u * ridge.scale + ridge.offset, ridge.offset);
    return ridge.base - ridge.rise * slope * clamp(shape, 0.06, 1.3);
  }

  function regionAt(view, x, y) {
    if (y >= view.horizon) return 5;
    for (let i = view.ridges.length - 1; i >= 0; i--) if (y >= ridgeTop(view, i, x)) return 2 + i;
    return Math.hypot(x - view.sun.x, y - view.sun.y) <= view.sun.r ? 1 : 0;
  }

  function prepare(canvas, width, height) {
    const ratio = Math.min(devicePixelRatio || 1, 2, 3840 / width);
    canvas.width = Math.round(width * ratio);
    canvas.height = Math.round(height * ratio);
    const context = canvas.getContext('2d');
    context.scale(ratio, ratio);
    context.lineJoin = 'round';
    return context;
  }

  function paintSky(canvas, view, color) {
    const { width, height, sun, unit } = view;
    const context = prepare(canvas, width, height);
    /* A tighter glow on phones keeps the links above the sun readable. */
    const reach = width < 720 ? height * 0.46 : Math.max(width * 0.62, height * 0.7);
    const glow = context.createRadialGradient(sun.x, sun.y, sun.r * 0.5, sun.x, sun.y, reach);
    glow.addColorStop(0, rgba(color.skyNear, 1));
    glow.addColorStop(0.24, rgba(color.skyMid, 0.92));
    glow.addColorStop(0.6, rgba(color.skyFar, 0.6));
    glow.addColorStop(1, rgba(color.skyFar, 0));
    context.fillStyle = glow;
    context.fillRect(0, 0, width, height);

    /* Iso-lines around the sun, like the contours of an intensity map. */
    const calm = width < 720 ? 2.6 : 1.7;
    const start = sun.r + 12 * unit;
    let radius = start;
    let gap = 10 * unit;
    for (let i = 0; radius < reach * 1.05; i++, radius += gap, gap *= 1.034) {
      const far = clamp((radius - start) / reach);
      context.beginPath();
      for (let step = 0; step <= 180; step++) {
        const angle = (step / 180) * Math.PI * 2;
        const wobble = noise(Math.cos(angle) * 1.6 + 7, Math.sin(angle) * 1.6 + i * 0.07 + 7) * 0.13 * far;
        const distance = radius * (1 + wobble);
        const x = sun.x + Math.cos(angle) * distance;
        const y = sun.y + Math.sin(angle) * distance;
        if (step) context.lineTo(x, y);
        else context.moveTo(x, y);
      }
      context.strokeStyle = rgba(blend(color.ringNear, color.ringFar, Math.sqrt(far)), 0.75 * (1 - far) ** calm);
      context.lineWidth = 1.1 * Math.max(1, unit);
      context.stroke();
    }
  }

  function paintSun(context, view, color) {
    const { sun } = view;
    const fill = context.createLinearGradient(0, sun.y - sun.r, 0, sun.y + sun.r);
    fill.addColorStop(0, rgba(color.sunTop, 1));
    fill.addColorStop(1, rgba(color.sunBase, 1));
    context.fillStyle = fill;
    context.beginPath();
    context.arc(sun.x, sun.y, sun.r, 0, Math.PI * 2);
    context.fill();
    context.strokeStyle = rgba(color.edge, 0.95);
    context.lineWidth = 2;
    context.stroke();
  }

  function paintRidge(context, view, index, tone, color) {
    const { width, horizon, sun, unit } = view;
    const step = Math.max(3, width / 480);
    const tops = [];
    for (let x = -step; x <= width + step; x += step) tops.push([x, ridgeTop(view, index, x)]);
    const peak = Math.min(...tops.map(([, y]) => y));

    context.save();
    context.beginPath();
    tops.forEach(([x, y]) => context.lineTo(x, y));
    context.lineTo(width + step, horizon);
    context.lineTo(-step, horizon);
    context.closePath();
    const fill = context.createLinearGradient(0, peak, 0, horizon);
    fill.addColorStop(0, rgba(tone, 1));
    fill.addColorStop(1, rgba(blend(tone, color.haze, 0.42), 1));
    context.fillStyle = fill;
    context.fill();
    context.clip();

    /* Hatching that follows the ridge and relaxes as it falls. */
    const lit = context.createLinearGradient(0, 0, width, 0);
    const at = clamp(sun.x / width, 0.02, 0.98);
    lit.addColorStop(0, rgba(color.hatch, 0.16));
    lit.addColorStop(at, rgba(color.hatch, 0.72));
    lit.addColorStop(1, rgba(color.hatch, 0.24));
    context.strokeStyle = lit;
    context.lineWidth = Math.max(1, unit);
    const spacing = 7 * unit;
    for (let line = 1; line * spacing < horizon - peak; line++) {
      const relax = clamp((line * spacing) / (horizon - peak));
      context.beginPath();
      for (const [x, y] of tops) context.lineTo(x, mix(y, mix(peak, horizon, 0.35), relax * 0.5) + line * spacing);
      context.stroke();
    }
    context.restore();

    context.beginPath();
    tops.forEach(([x, y]) => context.lineTo(x, y));
    context.strokeStyle = rgba(color.edge, 0.95);
    context.lineWidth = 2;
    context.stroke();
  }

  function paintLake(context, view, color, lights) {
    const { width, height, horizon, sun, unit } = view;
    const fill = context.createLinearGradient(0, horizon, 0, height);
    fill.addColorStop(0, rgba(color.lakeFar, 1));
    fill.addColorStop(1, rgba(color.lakeNear, 1));
    context.fillStyle = fill;
    context.fillRect(0, horizon, width, height - horizon);

    let y = horizon + 5 * unit;
    let gap = 4.5 * unit;
    for (let row = 0; y < height + 4; row++, y += gap, gap *= 1.07) {
      const depth = (y - horizon) / (height - horizon);
      context.lineWidth = mix(1, 2.2, depth) * Math.max(1, unit * 0.8);
      const reach = sun.r * mix(0.75, 1.5, depth);
      for (let x = -20; x < width; ) {
        const length = mix(16, 74, depth) * unit * (1 + 0.6 * noise(x * 0.02, row * 3.1));
        const centre = x + length / 2;
        const inGlint = sun.r ? 1 - smooth(reach * 0.45, reach, Math.abs(centre - sun.x + noise(row * 0.9, 2) * 14)) : 0;
        const chance = noise(centre * 0.011 + 40, row * 0.83);
        if (inGlint > 0.1 || chance > -0.12) {
          context.strokeStyle = inGlint > 0.1
            ? rgba(color.glint, mix(0.35, 1, inGlint))
            : rgba(color.ripple, mix(0.42, 0.24, depth));
          context.beginPath();
          context.moveTo(x, y);
          context.lineTo(x + length, y);
          context.stroke();
        }
        x += length + mix(7, 30, depth) * unit;
      }
    }
    if (lights) paintLights(context, view, color);
    context.fillStyle = rgba(color.edge, 0.95);
    context.fillRect(0, horizon - 1, width, 2);
  }

  /* Blue hour: windows on the far shore and their reflections. */
  function paintLights(context, view, color) {
    const { width, height, horizon } = view;
    const count = Math.round(clamp(width / 26, 16, 90));
    for (let i = 0; i < count; i++) {
      const x = ((i + 0.5 + noise(i * 1.7, 5) * 0.8) / count) * width;
      const strength = clamp(0.55 + noise(i * 0.35 + 3, 8) * 1.1);
      if (strength < 0.2) continue;
      const lift = 5 + Math.abs(noise(i * 2.1, 14)) * 18;
      context.fillStyle = rgba(color.glint, strength);
      context.beginPath();
      context.arc(x, horizon - lift, 1.4 + strength * 1.1, 0, Math.PI * 2);
      context.fill();
      const length = (height - horizon) * (0.22 + strength * 0.42);
      for (let y = horizon + 5; y < horizon + length; y += 6) {
        const fade = 1 - (y - horizon) / length;
        const half = mix(4.5, 1.5, fade) * (0.7 + 0.5 * noise(i * 3, y * 0.2));
        context.fillStyle = rgba(color.glint, strength * 0.62 * fade);
        context.fillRect(x - half, y, half * 2, 2);
      }
    }
  }

  function readColors(element) {
    const style = getComputedStyle(element);
    const names = ['skyNear', 'skyMid', 'skyFar', 'ringNear', 'ringFar', 'sunTop', 'sunBase', 'ridge1', 'ridge2',
      'ridge3', 'haze', 'hatch', 'lakeFar', 'lakeNear', 'ripple', 'glint', 'edge'];
    return Object.fromEntries(names.map((name) => {
      const property = '--scene-' + name.replace(/[A-Z]/g, (c) => '-' + c.toLowerCase()).replace(/(\d)/, '-$1');
      return [name, parse(style.getPropertyValue(property).trim())];
    }));
  }

  function paintMask(canvas, view, element) {
    const style = getComputedStyle(element);
    const fills = ['sky', 'sun', 'ridge-1', 'ridge-2', 'ridge-3', 'lake'].map((name) =>
      parse(style.getPropertyValue('--mask-' + name).trim()));
    const columns = Math.ceil(view.width / cell);
    const rows = Math.ceil(view.height / cell);
    canvas.width = columns;
    canvas.height = rows;
    canvas.style.width = columns * cell + 'px';
    canvas.style.height = rows * cell + 'px';
    const context = canvas.getContext('2d');
    const image = context.createImageData(columns, rows);
    for (let row = 0; row < rows; row++) {
      for (let column = 0; column < columns; column++) {
        const region = regionAt(view, (column + 0.5) * cell, (row + 0.5) * cell);
        image.data.set([...fills[region], 255], (row * columns + column) * 4);
      }
    }
    context.putImageData(image, 0, 0);
  }

  const hero = document.querySelector('.hero');
  const layers = {
    sky: hero.querySelector('.scene__sky'),
    land: hero.querySelector('.scene__land'),
    mask: hero.querySelector('.patch__mask'),
  };
  const patch = hero.querySelector('.patch');
  const patchLabel = hero.querySelector('.patch__label');
  const night = document.querySelector('.contact');
  const nightCanvas = night?.querySelector('.scene__night');
  let view;
  let home;
  let size;
  let cell;

  /* Size of a section, and where its text ends. */
  function space(section, text) {
    const { width, height, top } = section.getBoundingClientRect();
    return [width, height, section.querySelector(text).getBoundingClientRect().bottom - top];
  }

  function paintHero() {
    const [width, height, bottom] = space(hero, '.hero__text');
    view = compose(width, height, bottom, 'sunrise');
    const color = readColors(hero);
    paintSky(layers.sky, view, color);
    const context = prepare(layers.land, width, height);
    paintSun(context, view, color);
    view.ridges.forEach((_, index) => paintRidge(context, view, index, color['ridge' + (index + 1)], color));
    paintLake(context, view, color, false);
    size = patch.offsetWidth;
    cell = size / CELLS;
    paintMask(layers.mask, view, hero);
    home = [view.sun.x + view.sun.r * 0.6, view.sun.y + view.sun.r * 0.5];
    place(...home);
    hero.classList.add('is-painted');
  }

  function paintNight() {
    const [width, height, bottom] = space(night, '.contact__text');
    const scene = compose(width, height, bottom, 'night');
    const color = readColors(night);
    const context = prepare(nightCanvas, width, height);
    paintRidge(context, scene, 0, color.ridge1, color);
    paintRidge(context, scene, 1, color.ridge2, color);
    paintLake(context, scene, color, true);
  }

  /* The window moves one way and the mask moves back, so the mask stays registered. */
  let shown = '';
  function place(x, y) {
    const left = clamp(Math.round((x - size / 2) / cell) * cell, 0, view.width - size);
    const top = clamp(Math.round((y - size / 2) / cell) * cell, 0, view.height - size);
    patch.style.transform = `translate3d(${left}px,${top}px,0)`;
    layers.mask.style.transform = `translate3d(${-left}px,${-top}px,0)`;
    const name = REGIONS[regionAt(view, left + size / 2, top + size / 2)];
    if (name !== shown) patchLabel.textContent = shown = name;
  }

  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const mouse = matchMedia('(hover: hover) and (pointer: fine)');
  let target = null;
  let point = null;
  let frame = 0;
  function follow() {
    const goal = target || home;
    point[0] += (goal[0] - point[0]) * 0.16;
    point[1] += (goal[1] - point[1]) * 0.16;
    place(...point);
    frame = Math.hypot(goal[0] - point[0], goal[1] - point[1]) > 0.5 ? requestAnimationFrame(follow) : 0;
  }
  function aim(event) {
    if (!view || reduced.matches || !mouse.matches) return;
    const bounds = hero.getBoundingClientRect();
    /* Over the text the patch goes home, so it never sits behind words. */
    const reading = !event || event.target.closest('.hero__text');
    target = reading ? null : [event.clientX - bounds.left, event.clientY - bounds.top];
    point ||= [...home];
    if (!frame) frame = requestAnimationFrame(follow);
  }
  hero.addEventListener('pointermove', aim, { passive: true });
  hero.addEventListener('pointerleave', () => aim(null));

  let painted = '';
  function repaint() {
    const key = [hero.clientWidth, hero.clientHeight, document.documentElement.dataset.theme].join();
    if (key === painted) return;
    painted = key;
    cancelAnimationFrame(frame);
    frame = 0;
    point = target = null;
    paintHero();
    if (nightCanvas?.dataset.ready) paintNight();
  }
  new ResizeObserver(repaint).observe(hero);
  document.addEventListener('themechange', repaint);
  document.fonts.ready.then(repaint);
  if (nightCanvas) {
    new IntersectionObserver(([entry], observer) => {
      if (!entry.isIntersecting) return;
      observer.disconnect();
      nightCanvas.dataset.ready = 'true';
      paintNight();
    }, { rootMargin: '800px' }).observe(night);
  }
}
