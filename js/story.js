/*
 * The research story. One set of 149 dots stands for something different in each step:
 * parameters, patients, two test cohorts, then plants in a field. Scrolling only
 * switches the step, and CSS moves the dots with transform and opacity.
 */
{
  const COUNT = 149; // 0.93M parameters plus a decoder is about 1.6 times 93 dots.
  const NETWORK = 93;
  const PATIENTS = 95;
  const MISSED = 47;

  const stage = document.querySelector('#stage');
  const plot = document.querySelector('#plot');
  const caption = stage.querySelector('.stage__caption');
  const labels = Object.fromEntries([...stage.querySelectorAll('.stage__tag')].map((label) => [label.dataset.anchor, label]));
  const dots = Array.from({ length: COUNT }, (_, i) => {
    const dot = document.createElement('i');
    dot.style.setProperty('--wait', `${Math.round((i % 31) * 9)}ms`);
    return dot;
  });
  plot.append(...dots);

  let step = 1;
  let box;
  let plans; // Every step worked out in advance, so scrolling only writes styles.

  function measure() {
    const width = stage.clientWidth;
    const height = stage.clientHeight - caption.offsetHeight - 24;
    const pitch = Math.min((width - 40) / 15.5, (height - 56) / 13);
    const origin = plot.getBoundingClientRect();
    box = {
      width,
      height,
      pitch,
      dot: Math.round(pitch * 0.62),
      widths: Object.fromEntries(Object.entries(labels).map(([name, label]) => [name, label.offsetWidth])),
      points: [...stage.querySelectorAll('.forest__point')].map((point) => {
        const place = point.getBoundingClientRect();
        return [place.left - origin.left, place.top - origin.top];
      }),
    };
    stage.style.setProperty('--dot', box.dot + 'px');
  }

  /* Rows of dots, centred in the stage. Returns a function from index to position. */
  function grid(columns, rows, left) {
    const top = (box.height - (rows - 1) * box.pitch) / 2 + 12;
    return (i) => [left + (i % columns) * box.pitch, top + Math.floor(i / columns) * box.pitch];
  }
  /* Set a label just above a dot. Returns where the label ends. */
  function tag(name, [x, y], after = 0) {
    const left = Math.max(x - box.dot / 2, after);
    labels[name].style.transform = `translate(${left}px, calc(${y - box.dot / 2 - 8}px - 100%))`;
    return left + box.widths[name];
  }
  const centred = (columns) => (box.width - (columns - 1) * box.pitch) / 2;

  const layouts = {
    /* 8 columns of network and 5 of decoder, both 12 rows tall. */
    1() {
      const left = centred(14.5);
      const network = grid(8, 12, left);
      const decoder = grid(5, 12, left + 9.5 * box.pitch);
      tag('decoder', decoder(0), tag('network', network(0)) + 16);
      return (i) => (i < NETWORK
        ? { at: network(i), look: '' }
        : { at: decoder(i - NETWORK), look: 'ring coral' });
    },
    /* 12 patients to a row. The first 48 are found, the last 47 are missed. */
    2() {
      const left = centred(12);
      const patient = grid(12, 8, left);
      const gap = Math.max(box.pitch * 1.2, 32);
      const found = PATIENTS - MISSED;
      const at = (i) => {
        const [x, y] = patient(i);
        return [x, y + (i < found ? -gap / 2 : gap / 2)];
      };
      tag('found', at(0));
      tag('missed', at(found));
      return (i) => (i < PATIENTS
        ? { at: at(i), look: i < found ? '' : 'ring coral' }
        : { at: at(PATIENTS - 1), gone: true });
    },
    /* Each cohort gathers into its own point estimate, and one dot stays to mark it. */
    3() {
      const [africa, rhuh] = box.points;
      return (i) => {
        const first = i < PATIENTS;
        return { at: first ? africa : rhuh, scale: 14 / box.dot, gone: i !== 0 && i !== PATIENTS };
      };
    },
    4: () => field(false),
    5: () => field(true),
  };

  /* Crop in straight rows, weeds scattered between them. An illustration only. */
  const CROP = 84;
  const SPECIES = ['coral', 'ring coral', 'square indigo', 'square ring indigo'];
  const scatter = (i, salt) => {
    const value = Math.sin(i * 127.1 + salt * 311.7) * 43758.5453;
    return value - Math.floor(value);
  };
  function field(split) {
    const edge = Math.max(24, box.width * 0.07);
    const across = (box.width - edge * 2) / 6;
    const down = (box.height - edge - 8) / 11;
    return (i) => {
      if (i < CROP) {
        const row = i % 7;
        const plant = Math.floor(i / 7);
        return { at: [edge + row * across, edge + plant * down + (scatter(i, 3) - 0.5) * 4], look: '' };
      }
      const weed = i - CROP;
      const gap = weed % 6;
      const x = edge + (gap + 0.5 + (scatter(weed, 1) - 0.5) * 0.4) * across;
      const y = edge + (Math.floor(weed / 6) + 0.2 + scatter(weed, 2) * 0.6) * down;
      return { at: [x, y], look: split ? SPECIES[Math.floor(scatter(weed, 5) * 4)] : 'coral', scale: 0.86 };
    };
  }

  function plan(number) {
    const place = layouts[number]();
    return dots.map((_, i) => {
      const { at, look = '', scale = 1, gone = false } = place(i);
      return {
        className: ['dot', ...look.split(' ').filter(Boolean).map((name) => 'dot--' + name)].join(' '),
        opacity: gone ? '0' : '1',
        transform: `translate(${(at[0] - box.dot / 2).toFixed(1)}px, ${(at[1] - box.dot / 2).toFixed(1)}px) scale(${scale.toFixed(3)})`,
      };
    });
  }

  function arrange() {
    plans[step].forEach(({ className, opacity, transform }, i) => {
      const dot = dots[i];
      if (dot.className !== className) dot.className = className;
      if (dot.style.opacity !== opacity) dot.style.opacity = opacity;
      dot.style.transform = transform;
    });
    stage.dataset.step = step;
  }

  const watcher = new IntersectionObserver((entries) => {
    for (const { target, isIntersecting } of entries) {
      if (!isIntersecting || Number(target.dataset.step) === step) continue;
      step = Number(target.dataset.step);
      if (plans) arrange();
    }
  }, { rootMargin: '-62% 0px -37% 0px' });
  for (const item of document.querySelectorAll('.step')) watcher.observe(item);

  new ResizeObserver(() => {
    if (!stage.clientWidth) return;
    measure();
    plans = Object.fromEntries(Object.keys(layouts).map((number) => [number, plan(number)]));
    arrange();
  }).observe(stage);
}
