/* Shovon — a journey across Türkiye */
(() => {
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const fine = matchMedia('(hover: hover) and (pointer: fine)').matches;
  const small = innerWidth < 700;
  const $ = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => [...c.querySelectorAll(s)];
  const lerp = (a, b, t) => a + (b - a) * t;
  let seed = 11;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;

  /* =====================================================
     SCENES — drawn in SVG, 1600 × 900, cropped to fill
     ===================================================== */
  const L = (d, inner, cls = '') => `<g class="L ${cls}" data-d="${d}">${inner}</g>`;
  const lin = (id, stops) => `<linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1">${stops.map(([o, c]) => `<stop offset="${o}" stop-color="${c}"/>`).join('')}</linearGradient>`;
  const rad = (id, c) => `<radialGradient id="${id}"><stop offset="0" stop-color="${c}" stop-opacity=".75"/><stop offset="1" stop-color="${c}" stop-opacity="0"/></radialGradient>`;
  const svg = (defs, body) => `<svg viewBox="0 0 1600 900" preserveAspectRatio="xMidYMid slice"><defs>${defs}</defs>${body}</svg>`;
  const shimmer = (x, y0, n, w, col) => { let s = ''; for (let i = 0; i < n; i++) { const ww = w * (1 - i / n) * (0.6 + rnd() * 0.6); s += `<rect class="shim" style="animation-delay:-${(rnd() * 3).toFixed(2)}s" x="${x - ww / 2 + (rnd() - .5) * 30}" y="${y0 + i * 14}" width="${ww}" height="3" rx="1.5" fill="${col}" opacity="${.75 - i / n * .5}"/>`; } return s; };
  const gulls = (col) => { let s = ''; for (let i = 0; i < 5; i++) { const x = rnd() * 260, y = 150 + rnd() * 140, k = .6 + rnd() * .7; s += `<path class="gull" style="animation-delay:-${rnd().toFixed(2)}s" d="M${x} ${y} q${10 * k} ${-9 * k} ${20 * k} 0 q${10 * k} ${-9 * k} ${20 * k} 0" fill="none" stroke="${col}" stroke-width="2.6" stroke-linecap="round"/>`; } return `<g class="gulls">${s}</g>`; };

  /* İstanbul */
  function istanbul() {
    const minaret = (x, top, base = 620, w = 9) => `<rect x="${x - w / 2}" y="${top}" width="${w}" height="${base - top}"/><rect x="${x - w / 2 - 3}" y="${top + (base - top) * .38}" width="${w + 6}" height="5"/><rect x="${x - w / 2 - 2}" y="${top + (base - top) * .14}" width="${w + 4}" height="4"/><path d="M${x - w / 2 - 1} ${top}L${x} ${top - 46}L${x + w / 2 + 1} ${top}Z"/>`;
    const dome = (cx, cy, r, h = r * .82) => `<path d="M${cx - r} ${cy}A${r} ${h} 0 0 1 ${cx + r} ${cy}Z"/><rect x="${cx - 1.5}" y="${cy - h - 16}" width="3" height="18"/>`;
    let houses = ''; for (let x = -20; x < 1620;) { const w = 18 + rnd() * 34, h = 18 + rnd() * 46; houses += `<rect x="${x}" y="${620 - h}" width="${w}" height="${h}"/>`; x += w + 2; }
    const sophia = `<rect x="340" y="545" width="260" height="75"/>${dome(470, 548, 80, 64)}${dome(388, 562, 50, 38)}${dome(552, 562, 50, 38)}${minaret(316, 360)}${minaret(624, 360)}${minaret(352, 405)}${minaret(588, 405)}`;
    const blue = `<rect x="900" y="555" width="260" height="65"/><rect x="958" y="518" width="144" height="40"/>${dome(1030, 520, 72, 58)}${dome(946, 556, 42, 32)}${dome(1114, 556, 42, 32)}${dome(905, 576, 20, 16)}${dome(1155, 576, 20, 16)}${minaret(870, 345)}${minaret(1190, 345)}${minaret(902, 380)}${minaret(1158, 380)}${minaret(842, 410)}${minaret(1218, 410)}`;
    const galata = `<rect x="1382" y="470" width="36" height="150"/><rect x="1375" y="466" width="50" height="7"/><path d="M1377 467L1400 402L1423 467Z"/><rect x="1398" y="388" width="4" height="16"/>`;
    return svg(
      lin('iSky', [[0, '#1b1340'], [.38, '#5b2a6e'], [.72, '#e2735a'], [1, '#f9b56c']]) + lin('iSea', [[0, '#7a3b5e'], [.25, '#3a1f4c'], [1, '#110a24']]) + rad('iGlow', '#ffb36b'),
      L(0, `<rect width="1600" height="640" fill="url(#iSky)"/>`) +
      L(.04, `<circle cx="1190" cy="560" r="230" fill="url(#iGlow)"/><circle cx="1190" cy="560" r="62" fill="#ffd9a0"/>`) +
      L(.1, `<path d="M0 600Q200 560 400 585T800 575T1200 582T1600 570V640H0Z" fill="#3b2350"/>`) +
      L(.18, `<g fill="#1a1030">${houses}${sophia}${blue}${galata}</g>`) +
      L(.25, `<rect y="618" width="1600" height="282" fill="url(#iSea)"/>${shimmer(1190, 632, 14, 170, '#ffcf8a')}<g class="ferry"><path d="M0 668h90l-10 16H8Z" fill="#120a22"/><rect x="22" y="652" width="44" height="16" fill="#120a22"/><rect x="50" y="640" width="8" height="12" fill="#120a22"/><rect x="28" y="657" width="5" height="4" fill="#ffd59a"/><rect x="38" y="657" width="5" height="4" fill="#ffd59a"/></g>`) +
      L(.45, gulls('#2a1838'))
    );
  }

  /* Kapadokya */
  function cappadocia() {
    const cols = ['#d6283e', '#e8b95a', '#1f4fbf', '#3fd0c9', '#ff7a59', '#9b5de5', '#f15bb5', '#ffd166'];
    const balloon = (x, y, s) => { const c = cols[Math.floor(rnd() * cols.length)], c2 = cols[Math.floor(rnd() * cols.length)];
      return `<g transform="translate(${x} ${y}) scale(${s})"><g class="balloon" style="animation-delay:-${(rnd() * 6).toFixed(2)}s;animation-duration:${(5 + rnd() * 3).toFixed(1)}s"><path d="M0-60C38-60 52-30 46-4C40 22 18 38 10 52H-10C-18 38-40 22-46-4C-52-30-38-60 0-60Z" fill="${c}"/><path d="M0-60C16-60 20-30 18-4C16 22 7 38 4 52H-4C-7 38-16 22-18-4C-20-30-16-60 0-60Z" fill="${c2}"/><path d="M-46-4H46" stroke="rgba(255,255,255,.35)" stroke-width="3"/><path d="M-8 52L-6 66M8 52L6 66" stroke="#4a2e1d" stroke-width="1.5"/><rect x="-8" y="66" width="16" height="12" rx="2" fill="#5b3a24"/></g></g>`; };
    let far = '', mid = '', near = '';
    for (let i = 0; i < (small ? 5 : 9); i++) far += balloon(80 + rnd() * 1440, 110 + rnd() * 300, .32 + rnd() * .12);
    for (let i = 0; i < (small ? 3 : 5); i++) mid += balloon(120 + rnd() * 1360, 160 + rnd() * 280, .6 + rnd() * .15);
    near += balloon(1180, 300, 1.25) + balloon(250, 220, 1.05);
    let rocks = ''; for (let i = 0; i < 19; i++) { const x = i * 88 + rnd() * 40, h = 110 + rnd() * 170, b = 768, w = 30 + rnd() * 28;
      rocks += `<path d="M${x - w} ${b}Q${x - w * .5} ${b - h * .6} ${x - w * .22} ${b - h}H${x + w * .22}Q${x + w * .5} ${b - h * .6} ${x + w} ${b}Z" fill="${rnd() > .5 ? '#c78a62' : '#b97a54'}"/><ellipse cx="${x}" cy="${b - h}" rx="${w * .42}" ry="11" fill="#7f4f37"/><rect x="${x - 4}" y="${b - h * .5}" width="8" height="12" rx="4" fill="#5a3424" opacity=".7"/>`; }
    return svg(
      lin('cSky', [[0, '#6f98d2'], [.55, '#e9b4a6'], [1, '#fcd9b4']]) + rad('cGlow', '#fff1c9'),
      L(0, `<rect width="1600" height="900" fill="url(#cSky)"/><circle cx="260" cy="660" r="320" fill="url(#cGlow)"/>`) +
      L(.12, far) +
      L(.08, `<path d="M0 620L120 600L180 560H320L360 600L520 590L560 540H700L740 590L960 580L1000 530H1160L1210 590L1400 585L1440 550H1600V900H0Z" fill="#d89c7d"/>`) +
      L(.2, `${rocks}<path d="M0 760Q400 730 800 755T1600 745V900H0Z" fill="#a8653f"/>`) +
      L(.35, mid) +
      L(.42, `<path d="M0 840Q300 800 700 830T1600 812V900H0Z" fill="#6e3d27"/>`) +
      L(.7, near)
    );
  }

  /* Pamukkale */
  function pamukkale() {
    let rows = '';
    const tops = [452, 500, 554, 614, 680, 752, 832];
    tops.forEach((y0, k) => {
      let e = `M-60 ${y0}`, x = -60;
      while (x < 1660) { const w = (100 + rnd() * 90) * (1 + k * .16); e += `Q${x + w / 2} ${y0 + 20 + k * 3} ${x + w} ${y0}`; x += w; }
      let streaks = ''; for (let i = 0; i < 14; i++) streaks += `<rect x="${rnd() * 1600}" y="${y0 + 4}" width="${2 + rnd() * 3}" height="${22 + rnd() * 26}" fill="#d9e8ec" opacity=".8"/>`;
      rows += L(.08 + k * .055, `<path d="${e}L${x} ${y0 - 24 - k * 2}H-60Z" fill="url(#pPool)"/><path d="${e}L${x} ${y0 + 90}H-60Z" fill="#f7fbfb" stroke="#d3e5ea" stroke-width="2"/>${streaks}`);
    });
    return svg(
      lin('pSky', [[0, '#4ea6da'], [.5, '#bfe3f3'], [1, '#f2fafc']]) + lin('pPool', [[0, '#9cecee'], [1, '#2fbac7']]) + rad('pGlow', '#ffffff'),
      L(0, `<rect width="1600" height="900" fill="url(#pSky)"/><circle cx="1300" cy="140" r="260" fill="url(#pGlow)"/>`) +
      L(.04, `<path d="M0 430Q300 370 600 405T1200 390T1600 400V900H0Z" fill="#a5b58c"/><path d="M0 455Q350 420 760 445T1600 438V900H0Z" fill="#8fa477"/>`) +
      rows
    );
  }

  /* Efes */
  function ephesus() {
    const xs = [520, 600, 680, 760, 840, 920, 1000, 1080];
    const col = (x, top, h, w) => `<rect x="${x - w / 2}" y="${top}" width="${w}" height="${h}" fill="#f0dcb6"/><rect x="${x}" y="${top}" width="${w / 2}" height="${h}" fill="#d6bb8d"/><rect x="${x - w / 2 - 5}" y="${top - 12}" width="${w + 10}" height="12" fill="#e9d2a8"/><rect x="${x - w / 2 - 4}" y="${top + h}" width="${w + 8}" height="10" fill="#e3cb9f"/>`;
    const lower = xs.map(x => col(x, 500, 152, 22)).join(''), upper = xs.map(x => col(x, 348, 100, 18)).join('');
    const doors = [640, 800, 960].map(x => `<path d="M${x - 28} 662V588A28 28 0 0 1 ${x + 28} 588V662Z" fill="#3a2420"/>`).join('');
    const peds = [[560, 't'], [680, 'c'], [800, 't'], [920, 'c'], [1040, 't']].map(([x, t]) => t === 't' ? `<path d="M${x - 52} 334L${x} 298L${x + 52} 334Z" fill="#e6cfa3"/>` : `<path d="M${x - 48} 334Q${x} 292 ${x + 48} 334Z" fill="#e6cfa3"/>`).join('');
    const cypress = (x, y, h) => `<ellipse cx="${x}" cy="${y - h / 2}" rx="${h * .11}" ry="${h / 2}" fill="#26331f"/><ellipse cx="${x - h * .03}" cy="${y - h / 2}" rx="${h * .05}" ry="${h * .45}" fill="#33442b"/>`;
    const ruins = [[140, 150], [215, 95], [300, 60], [1330, 120], [1410, 170], [1490, 80]].map(([x, h]) => `<rect x="${x - 14}" y="${700 - h}" width="28" height="${h}" fill="#e2c9a0"/><rect x="${x}" y="${700 - h}" width="14" height="${h}" fill="#c9ab7d"/>`).join('') + `<ellipse cx="380" cy="712" rx="40" ry="12" fill="#d9be93"/><ellipse cx="1240" cy="716" rx="46" ry="13" fill="#d9be93"/>`;
    return svg(
      lin('eSky', [[0, '#3d2c5e'], [.45, '#c46a5a'], [.8, '#f6c27a'], [1, '#ffe2a6']]) + rad('eGlow', '#fff0c2'),
      L(0, `<rect width="1600" height="900" fill="url(#eSky)"/>`) +
      L(.04, `<circle cx="1320" cy="600" r="300" fill="url(#eGlow)"/><circle cx="1320" cy="600" r="70" fill="#fff3cf"/>`) +
      L(.08, `<path d="M0 640Q260 590 520 625T1100 610T1600 620V900H0Z" fill="#7a4f5e"/>`) +
      L(.14, cypress(90, 700, 230) + cypress(380, 700, 190) + cypress(1220, 700, 200) + cypress(1530, 700, 240)) +
      L(.2, `<rect x="450" y="690" width="700" height="14" fill="#c9a77a"/><rect x="470" y="676" width="660" height="14" fill="#d8b88d"/><rect x="490" y="662" width="620" height="14" fill="#e3c69b"/><rect x="500" y="480" width="600" height="182" fill="#b98f63"/>${doors}${lower}<rect x="490" y="462" width="620" height="28" fill="#e6cfa3"/><rect x="490" y="484" width="620" height="4" fill="#c9a77a"/><rect x="520" y="334" width="560" height="128" fill="#b48a5e"/>${upper}<rect x="510" y="318" width="580" height="18" fill="#e6cfa3"/>${peds}`) +
      L(.3, `<path d="M0 700H1600V900H0Z" fill="#a77d55"/>${ruins}`) +
      L(.42, `<path d="M0 830Q400 790 800 820T1600 805V900H0Z" fill="#6e4a35"/>`)
    );
  }

  /* Sakarya — Lake Sapanca */
  function sakarya() {
    let pines = ''; for (let x = 0; x < 1600; x += 14 + rnd() * 16) { const h = 18 + rnd() * 22, y = 566 + Math.sin(x / 140) * 8; pines += `<path d="M${x} ${y}l${h * .3} ${-h}l${h * .3} ${h}Z"/>`; }
    const pine = (x, b, h) => { let s = ''; for (let i = 0; i < 4; i++) { const w = h * (.42 - i * .08), y = b - i * h * .22; s += `<path d="M${x - w} ${y}L${x} ${y - h * .38}L${x + w} ${y}Z"/>`; } return s + `<rect x="${x - 4}" y="${b}" width="8" height="${h * .12}"/>`; };
    const village = `<g><rect x="1060" y="582" width="34" height="22" fill="#efe9dc"/><path d="M1056 582l21-14 21 14Z" fill="#b5523b"/><rect x="1104" y="586" width="28" height="18" fill="#efe9dc"/><path d="M1100 586l18-12 18 12Z" fill="#b5523b"/><rect x="1150" y="578" width="54" height="26" fill="#f4f0e6"/><path d="M1158 578A19 17 0 0 1 1196 578Z" fill="#f4f0e6"/><rect x="1214" y="520" width="7" height="84" fill="#f4f0e6"/><path d="M1212 520l5.5-26 5.5 26Z" fill="#9aa7a8"/><rect x="1240" y="588" width="30" height="16" fill="#efe9dc"/><path d="M1236 588l19-12 19 12Z" fill="#b5523b"/></g>`;
    return svg(
      lin('sSky', [[0, '#93b7cb'], [1, '#ece6d8']]) + lin('sLake', [[0, '#c4dcdc'], [1, '#5f8f99']]) + rad('sGlow', '#fff8e4'),
      L(0, `<rect width="1600" height="900" fill="url(#sSky)"/><circle cx="420" cy="330" r="240" fill="url(#sGlow)"/><circle cx="420" cy="330" r="44" fill="#fffaf0" opacity=".9"/>`) +
      L(.05, `<path d="M0 470Q200 380 420 430T860 400T1280 420T1600 390V900H0Z" fill="#8ea8b0"/>`) +
      L(.1, `<path d="M0 520Q250 450 520 500T1000 470T1600 490V900H0Z" fill="#62846f"/>`) +
      L(.15, `<path d="M0 572Q300 528 640 562T1200 548T1600 556V900H0Z" fill="#3f5f4d"/><g fill="#2c4838">${pines}</g>${village}`) +
      L(.2, `<rect y="600" width="1600" height="300" fill="url(#sLake)"/><path d="M0 600Q300 640 640 606T1200 618T1600 610V600Z" fill="#3f5f4d" opacity=".35"/>${shimmer(420, 615, 12, 160, '#ffffff')}<g class="boat"><path d="M760 700h70l-10 9h-50Z" fill="#5a3b2a"/><path d="M790 700l12-20" stroke="#5a3b2a" stroke-width="2"/></g>`) +
      L(.26, `<g class="fog" fill="#fff" opacity=".35"><ellipse cx="500" cy="545" rx="520" ry="24"/><ellipse cx="1250" cy="590" rx="460" ry="18"/></g>`) +
      L(.4, `<g fill="#1d3227">${pine(60, 860, 300)}${pine(150, 880, 220)}${pine(1500, 860, 320)}${pine(1410, 885, 230)}</g><path d="M0 870Q200 840 360 880L360 900H0Z" fill="#1d3227"/><path d="M1600 860Q1400 840 1260 885V900H1600Z" fill="#1d3227"/>`)
    );
  }

  /* Antalya */
  function antalya() {
    return svg(
      lin('aSky', [[0, '#2c3e7a'], [.38, '#8a5a9e'], [.75, '#f0876a'], [1, '#ffd29a']]) + lin('aSea', [[0, '#f0a37a'], [.18, '#2c96a4'], [1, '#0b3846']]) + rad('aGlow', '#ffd59a'),
      L(0, `<rect width="1600" height="610" fill="url(#aSky)"/>`) +
      L(.04, `<circle cx="800" cy="600" r="320" fill="url(#aGlow)"/><circle cx="800" cy="600" r="78" fill="#ffe4ad"/>`) +
      L(.08, `<path d="M0 565L150 478L260 528L400 438L520 505L640 458L700 500L900 600H0Z" fill="#5a4a7a" opacity=".9"/><path d="M900 600L1040 512L1180 425L1320 502L1460 452L1600 520V600Z" fill="#5a4a7a" opacity=".9"/>`) +
      L(.18, `<rect y="598" width="1600" height="302" fill="url(#aSea)"/>${shimmer(800, 612, 16, 220, '#ffd59a')}`) +
      L(.26, `<g class="boat"><path d="M820 700h180l-22 24H842Z" fill="#1b1220"/><path d="M880 700V600M940 700V615" stroke="#1b1220" stroke-width="3"/><path d="M883 604L883 694L840 694Z" fill="#f7efe0" opacity=".92"/><path d="M943 618L943 694L985 694Z" fill="#f7efe0" opacity=".92"/><path d="M868 600h24" stroke="#d6283e" stroke-width="5"/></g>`) +
      L(.36, `<path d="M0 900V520Q60 500 120 540L200 560Q260 600 300 640L360 700Q420 760 380 900Z" fill="#4a2c22"/><path d="M0 522Q60 500 120 540L200 560" fill="none" stroke="#3b5a2e" stroke-width="16" stroke-linecap="round"/><path d="M1600 900V480Q1520 470 1460 520L1380 560Q1320 610 1290 660L1240 720Q1200 800 1240 900Z" fill="#40261d"/><path d="M1600 482Q1520 470 1460 520L1380 560" fill="none" stroke="#3b5a2e" stroke-width="16" stroke-linecap="round"/>`) +
      L(.5, gulls('#2a1838'))
    );
  }

  const SCENES = {
    istanbul: [istanbul, 'İstanbul', 'The Bosphorus at dusk'],
    cappadocia: [cappadocia, 'Kapadokya', 'Balloons over the fairy chimneys'],
    pamukkale: [pamukkale, 'Pamukkale', 'The white travertine terraces'],
    ephesus: [ephesus, 'Efes', 'The Library of Celsus'],
    sakarya: [sakarya, 'Sakarya', 'Lake Sapanca, where I studied'],
    antalya: [antalya, 'Antalya', 'Sunset on the Turquoise Coast']
  };
  const world = $('#world');
  world.innerHTML = Object.keys(SCENES).map(k => `<div class="scene" data-k="${k}">${SCENES[k][0]()}</div>`).join('');
  const sceneEls = {}; $$('.scene', world).forEach(s => sceneEls[s.dataset.k] = s);
  const layers = $$('.L', world).map(el => ({ el, d: parseFloat(el.dataset.d) }));

  /* ---------- Split hero letters ---------- */
  $$('.split').forEach(el => {
    const txt = el.textContent; el.textContent = '';
    [...txt].forEach((c, i) => { const s = document.createElement('span'); s.className = 'ch'; s.textContent = c; s.style.transitionDelay = (0.3 + 0.06 * i) + 's'; el.appendChild(s); });
  });

  /* ---------- Loader ---------- */
  const loader = $('#loader'), count = $('#loadCount'), bar = $('.loader__line span');
  let p = 0;
  const finish = () => {
    loader.classList.add('done');
    document.body.classList.remove('is-loading');
    document.body.classList.add('ready');
    setTimeout(() => $$('.hero .reveal-up').forEach(e => e.classList.add('in')), 500);
    setTimeout(startScramble, 1600);
  };
  if (reduce) finish();
  else {
    const tick = () => { p = Math.min(100, p + Math.random() * 9 + 3); count.textContent = String(Math.floor(p)).padStart(2, '0'); bar.style.width = p + '%'; if (p < 100) setTimeout(tick, 50); else setTimeout(finish, 300); };
    addEventListener('load', () => setTimeout(tick, 500));
    setTimeout(() => { if (p === 0) tick(); }, 2500);
  }

  /* ---------- Cursor ---------- */
  const mouse = { x: innerWidth / 2, y: innerHeight / 2, nx: 0, ny: 0 };
  const cur = $('#cursor'), dot = $('#cursorDot'), label = $('#cursorLabel');
  let cx = mouse.x, cy = mouse.y;
  addEventListener('mousemove', e => {
    mouse.x = e.clientX; mouse.y = e.clientY;
    mouse.nx = e.clientX / innerWidth - .5; mouse.ny = e.clientY / innerHeight - .5;
    dot.style.transform = `translate(${mouse.x}px,${mouse.y}px)`;
  }, { passive: true });
  if (fine) {
    $$('a,button').forEach(el => { el.addEventListener('mouseenter', () => cur.classList.add('is-hover')); el.addEventListener('mouseleave', () => cur.classList.remove('is-hover')); });
    $$('[data-cursor]').forEach(el => { el.addEventListener('mouseenter', () => { label.textContent = el.dataset.cursor; cur.classList.add('has-label'); }); el.addEventListener('mouseleave', () => cur.classList.remove('has-label')); });
  }

  /* ---------- Magnetic + tilt ---------- */
  if (fine && !reduce) {
    $$('[data-magnetic]').forEach(el => {
      el.addEventListener('mousemove', e => { const r = el.getBoundingClientRect(); el.style.transform = `translate(${(e.clientX - r.left - r.width / 2) * .3}px,${(e.clientY - r.top - r.height / 2) * .4}px)`; });
      el.addEventListener('mouseleave', () => { el.style.transform = ''; });
    });
    $$('.tilt').forEach(el => {
      el.addEventListener('mousemove', e => {
        const r = el.getBoundingClientRect(), px = (e.clientX - r.left) / r.width, py = (e.clientY - r.top) / r.height, k = el.classList.contains('project') ? 3 : 6;
        el.style.transform = `perspective(1000px) rotateX(${(.5 - py) * k}deg) rotateY(${(px - .5) * k}deg) translateY(-3px)`;
        el.style.setProperty('--mx', px * 100 + '%'); el.style.setProperty('--my', py * 100 + '%');
      });
      el.addEventListener('mouseleave', () => { el.style.transform = ''; });
    });
  }

  /* ---------- Scramble roles ---------- */
  const roles = ['lightweight segmentation networks', 'models robust to missing MRI', 'tools for brain tumor imaging', 'multispectral vision for farms', 'things that are a little unique'];
  const glyphs = 'ABCDEFGHIJKLMNOPQRSTUVWXYZÇĞİÖŞÜ0123456789';
  const scr = $('#scramble'); let ri = 0;
  function scrambleTo(text) {
    const old = scr.textContent, len = Math.max(old.length, text.length), q = [];
    for (let i = 0; i < len; i++) q.push({ from: old[i] || '', to: text[i] || '', start: Math.floor(Math.random() * 16), end: 16 + Math.floor(Math.random() * 22) });
    let f = 0;
    (function frame() {
      let out = '', done = 0;
      q.forEach(o => { if (f >= o.end) { done++; out += o.to; } else if (f >= o.start) out += glyphs[Math.floor(Math.random() * glyphs.length)]; else out += o.from; });
      scr.textContent = out;
      if (done < q.length) { f++; requestAnimationFrame(frame); }
    })();
  }
  function startScramble() { if (!reduce) setInterval(() => { ri = (ri + 1) % roles.length; scrambleTo(roles[ri]); }, 3200); }

  /* ---------- Hero reveal only (the journey is the motion) ---------- */
  const io = new IntersectionObserver(es => es.forEach(e => {
    if (!e.isIntersecting) return;
    e.target.classList.add('in'); $$('.count', e.target).forEach(runCount); io.unobserve(e.target);
  }), { threshold: .15, rootMargin: '0px 0px -40px 0px' });
  $$('.reveal-up').forEach(el => { if (!el.closest('.hero')) io.observe(el); });
  function runCount(el) {
    if (el.dataset.done) return; el.dataset.done = 1;
    const to = parseFloat(el.dataset.to), dec = +(el.dataset.dec || 0);
    if (reduce) { el.textContent = to.toFixed(dec); return; }
    const t0 = performance.now();
    (function f(t) { const k = Math.min(1, (t - t0) / 1600), e = 1 - Math.pow(1 - k, 4); el.textContent = (to * e).toFixed(dec); if (k < 1) requestAnimationFrame(f); })(t0);
  }

  /* ---------- Publication filter ---------- */
  $$('.tab').forEach(t => t.addEventListener('click', () => {
    $$('.tab').forEach(x => x.classList.remove('is-active')); t.classList.add('is-active');
    const f = t.dataset.filter;
    $$('.pub').forEach((pb, i) => {
      const show = f === 'all' || pb.dataset.type === f;
      pb.classList.toggle('is-hidden', !show);
      if (show && !reduce) { pb.style.opacity = 0; pb.style.transform = 'translateX(-16px)'; setTimeout(() => { pb.style.opacity = ''; pb.style.transform = ''; }, 30 + i * 40); }
    });
  }));

  /* ---------- Nav + journey ---------- */
  const nav = $('#nav'), prog = $('#progress');
  const links = $$('.nav__links a');
  const stops = $$('[data-scene]');
  const rail = $$('.journey button');
  $('#burger').addEventListener('click', () => document.body.classList.toggle('menu-open'));
  links.forEach(a => a.addEventListener('click', () => document.body.classList.remove('menu-open')));
  rail.forEach(b => b.addEventListener('click', () => $('#' + b.dataset.go).scrollIntoView({ behavior: reduce ? 'auto' : 'smooth' })));
  const place = $('#place'), pName = $('#placeName'), pSub = $('#placeSub');
  let current = '';
  function setScene(k) {
    if (k === current) return; current = k;
    Object.entries(sceneEls).forEach(([n, el]) => el.classList.toggle('on', n === k));
    const i = stops.findIndex(s => s.dataset.scene === k);
    rail.forEach((b, j) => { b.classList.toggle('on', j === i); b.classList.toggle('done', j < i); });
    place.classList.add('swap');
    clearTimeout(place._t);
    setTimeout(() => { pName.textContent = SCENES[k][1]; pSub.textContent = SCENES[k][2]; place.classList.remove('swap', 'away'); }, 350);
    if (k !== 'istanbul') place._t = setTimeout(() => place.classList.add('away'), 3800);
  }
  setScene('istanbul');

  /* ---------- Main loop ---------- */
  let sy = scrollY; addEventListener('scroll', () => { sy = scrollY; }, { passive: true });
  let px = 0, py = 0, prog01 = 0;
  function loop() {
    cx = lerp(cx, mouse.x, .16); cy = lerp(cy, mouse.y, .16);
    cur.style.transform = `translate(${cx}px,${cy}px)`;
    let active = stops[0], ai = 0;
    stops.forEach((s, i) => { if (s.getBoundingClientRect().top < innerHeight * .5) { active = s; ai = i; } });
    setScene(active.dataset.scene);
    const r = active.getBoundingClientRect();
    prog01 = lerp(prog01, Math.min(1, Math.max(0, (innerHeight - r.top) / (innerHeight + r.height))), .1);
    if (!reduce) {
      px = lerp(px, fine ? mouse.nx : 0, .06); py = lerp(py, fine ? mouse.ny : 0, .06);
      const lift = ai === 0 ? sy / innerHeight : prog01 - .5;
      layers.forEach(({ el, d }) => { el.style.transform = `translate3d(${-px * d * 140}px,${-py * d * 70 - lift * d * 240}px,0)`; });
    }
    const max = document.documentElement.scrollHeight - innerHeight;
    prog.style.transform = `scaleX(${max > 0 ? sy / max : 0})`;
    nav.classList.toggle('is-scrolled', sy > 40);
    let la = -1; links.forEach((a, i) => { const s = $(a.getAttribute('href')); if (s && s.getBoundingClientRect().top < innerHeight * .4) la = i; });
    links.forEach((a, i) => a.classList.toggle('is-active', i === la));
    requestAnimationFrame(loop);
  }
  requestAnimationFrame(loop);

  /* ---------- Click ripple ---------- */
  addEventListener('pointerdown', e => {
    if (reduce) return;
    const rp = document.createElement('div'); rp.className = 'ripple'; rp.style.left = e.clientX + 'px'; rp.style.top = e.clientY + 'px';
    document.body.appendChild(rp); setTimeout(() => rp.remove(), 800);
  });
})();
