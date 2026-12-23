/* Mouse-only touches: buttons lean towards the cursor, cards tilt and catch its light. */
if (matchMedia('(hover: hover) and (pointer: fine)').matches && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
  const PULL = 4; // px
  const TILT = 2.5; // degrees

  /* Position inside an element, from -1 to 1 on each axis. */
  const offset = (event, bounds) => [
    ((event.clientX - bounds.left) / bounds.width) * 2 - 1,
    ((event.clientY - bounds.top) / bounds.height) * 2 - 1,
  ];

  function track(element, move) {
    let frame = 0;
    let bounds;
    element.addEventListener('pointerenter', () => (bounds = element.getBoundingClientRect()));
    element.addEventListener('pointermove', (event) => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => move(event, bounds || element.getBoundingClientRect()));
    }, { passive: true });
    element.addEventListener('pointerleave', () => {
      cancelAnimationFrame(frame);
      element.style.transform = '';
    });
  }

  for (const button of document.querySelectorAll('[data-magnetic]')) {
    track(button, (event, bounds) => {
      const [x, y] = offset(event, bounds);
      button.style.transform = `translate(${x * PULL}px, ${y * PULL}px)`;
    });
  }

  for (const card of document.querySelectorAll('.card')) {
    const light = document.createElement('span');
    light.className = 'card__light';
    light.setAttribute('aria-hidden', 'true');
    card.append(light);
    const wide = card.classList.contains('app--feature') ? 0.4 : 1;
    track(card, (event, bounds) => {
      const [x, y] = offset(event, bounds);
      card.style.transform = `perspective(60rem) rotateX(${-y * TILT * wide}deg) rotateY(${x * TILT * wide}deg)`;
      light.style.transform = `translate(${event.clientX - bounds.left}px, ${event.clientY - bounds.top}px)`;
    });
  }
}
