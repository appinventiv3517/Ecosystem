// Our businesses: seven photo panels, one open at a time.
// Wide screens: pointing at a panel (after a short pause, so passing over doesn't flicker), or
// clicking, tapping or focusing it, opens it; arrow keys move between them. Nothing is pinned
// and the page scrolls normally. Phones and tablets get a row of cards to swipe instead, every
// card already open. The list comes from the CMS, so nothing assumes seven: the counter reads
// the number of panels.

import { $, $$, clamp, listen, pad2, scrollToTarget } from '../lib/dom.js';
import { gsap, motionOK, EASE } from '../lib/motion.js';

export function initEcosystem() {
  const section = $('[data-eco]');
  if (!section) return;
  const list = $('[data-eco-panels]', section);
  const rows = $$('[data-eco-row]', section);
  const num = $('[data-eco-num]', section);
  const total = $('[data-eco-total]', section);
  const wide = window.matchMedia('(min-width: 900px)');
  if (!rows.length) return;
  if (total) total.textContent = pad2(rows.length);
  let active = Math.max(0, rows.findIndex((row) => row.classList.contains('is-active')));

  function select(index) {
    index = clamp(index, 0, rows.length - 1);
    active = index;
    rows.forEach((row, i) => {
      const on = i === index;
      row.classList.toggle('is-active', on);
      $('.eco-panel__tab', row).setAttribute('aria-expanded', String(on));
    });
    if (num) num.textContent = pad2(index + 1);
  }

  rows.forEach((row, index) => {
    const tab = $('.eco-panel__tab', row);
    tab.addEventListener('click', () => select(index));
    tab.addEventListener('focus', () => wide.matches && select(index));
    let intent = 0;
    row.addEventListener('pointerenter', (event) => {
      if (event.pointerType !== 'mouse' || !wide.matches) return;
      clearTimeout(intent);
      intent = setTimeout(() => select(index), 120);
    });
    row.addEventListener('pointerleave', () => clearTimeout(intent));
  });

  list.addEventListener('keydown', (event) => {
    if (!wide.matches || !['ArrowRight', 'ArrowLeft', 'Home', 'End'].includes(event.key)) return;
    event.preventDefault();
    const next = { ArrowRight: active + 1, ArrowLeft: active - 1, Home: 0, End: rows.length - 1 }[event.key];
    select(next);
    $('.eco-panel__tab', rows[active]).focus({ preventScroll: true });
  });

  // From the nav, the footer or the mega menu: open that business and bring the section into view.
  listen('bloom:vertical', ({ id }) => {
    const index = rows.findIndex((row) => row.dataset.verticalItem === id);
    if (index < 0) return;
    select(index);
    scrollToTarget(section);
    if (!wide.matches) list.scrollTo({ left: rows[index].offsetLeft - list.offsetLeft - parseFloat(getComputedStyle(list).paddingLeft), behavior: motionOK ? 'smooth' : 'auto' });
  });

  // Arrival: the panels rise in one after another.
  if (motionOK) {
    gsap.from(rows, {
      yPercent: 14,
      autoAlpha: 0,
      duration: 1.1,
      stagger: 0.06,
      ease: EASE.out,
      clearProps: 'transform,opacity,visibility',
      scrollTrigger: { trigger: list, start: 'top 88%', once: true },
    });
  }
}
