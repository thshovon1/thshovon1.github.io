/* Navigation, theme, paper filters and copying the email address. */
{
  const $ = (selector, root = document) => root.querySelector(selector);
  const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];
  const root = document.documentElement;

  /* Menu */
  const nav = $('#nav');
  const burger = $('#burger');
  function setMenu(open) {
    root.classList.toggle('menu-open', open);
    burger.setAttribute('aria-expanded', open);
    burger.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
  }
  const isOpen = () => root.classList.contains('menu-open');
  burger.hidden = false;
  burger.addEventListener('click', () => setMenu(!isOpen()));
  $('#navLinks').addEventListener('click', () => setMenu(false));
  document.addEventListener('pointerdown', (event) => {
    if (isOpen() && !nav.contains(event.target)) setMenu(false);
  });
  document.addEventListener('focusin', (event) => {
    if (isOpen() && !nav.contains(event.target)) setMenu(false);
  });
  document.addEventListener('keydown', (event) => {
    if (event.key !== 'Escape' || !isOpen()) return;
    setMenu(false);
    burger.focus();
  });
  matchMedia('(min-width: 60.01rem)').addEventListener('change', () => setMenu(false));

  /* Solid bar after the first few pixels, and the current section in the menu. */
  const top = $('.hero');
  new IntersectionObserver(([entry]) => nav.classList.toggle('is-solid', entry.boundingClientRect.top < 0), {
    threshold: [0, 0.98, 1],
  }).observe(top);
  const links = $$('#navLinks a');
  const targets = new Map(links.map((link) => [$(link.hash).closest('section'), link]));
  const spy = new IntersectionObserver((entries) => {
    for (const { target, isIntersecting } of entries) {
      if (isIntersecting) targets.get(target).setAttribute('aria-current', 'true');
      else targets.get(target).removeAttribute('aria-current');
    }
  }, { rootMargin: '-45% 0px -55% 0px' });
  for (const section of targets.keys()) spy.observe(section);

  /* Theme: follow the system until the visitor picks something else. */
  const toggle = $('#theme');
  const system = matchMedia('(prefers-color-scheme: dark)');
  const systemTheme = () => (system.matches ? 'dark' : 'light');
  function applyTheme(theme) {
    root.dataset.theme = theme;
    toggle.setAttribute('aria-label', `Switch to ${theme === 'dark' ? 'light' : 'dark'} mode`);
    $('meta[name="theme-color"]').content = getComputedStyle(root).getPropertyValue('--bg').trim();
    document.dispatchEvent(new Event('themechange'));
  }
  let chosen = root.dataset.theme !== systemTheme();
  function remember(theme) {
    chosen = theme !== systemTheme();
    try {
      if (chosen) localStorage.setItem('theme', theme);
      else localStorage.removeItem('theme');
    } catch {
      /* Storage is blocked. The choice still holds for this visit. */
    }
  }
  toggle.hidden = false;
  toggle.addEventListener('click', () => {
    const theme = root.dataset.theme === 'dark' ? 'light' : 'dark';
    remember(theme);
    if (document.startViewTransition && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
      document.startViewTransition(() => applyTheme(theme));
    } else applyTheme(theme);
  });
  system.addEventListener('change', () => chosen || applyTheme(systemTheme()));
  applyTheme(root.dataset.theme);

  /* Paper filters */
  const filters = $('.filters');
  const papers = $$('.paper');
  const matching = (filter) => papers.filter((paper) => filter === 'all' || paper.dataset.status === filter);
  for (const button of $$('button', filters)) {
    const { filter } = button.dataset;
    button.append(` (${matching(filter).length})`);
    button.addEventListener('click', () => {
      for (const other of $$('button', filters)) other.setAttribute('aria-pressed', other === button);
      const shown = matching(filter);
      for (const paper of papers) paper.hidden = !shown.includes(paper);
      $('#paperCount').textContent = `${shown.length} papers shown`;
    });
  }
  filters.hidden = false;

  /* Copy email */
  const copy = $('#copy');
  if (navigator.clipboard) {
    copy.hidden = false;
    copy.addEventListener('click', async () => {
      let message = 'Copied';
      try {
        await navigator.clipboard.writeText(copy.dataset.copy);
      } catch {
        message = 'Copy failed';
      }
      copy.textContent = message;
      $('#copied').textContent = message === 'Copied' ? 'Email address copied' : message;
      setTimeout(() => {
        copy.textContent = 'Copy email';
        $('#copied').textContent = '';
      }, 2000);
    });
  }
}
