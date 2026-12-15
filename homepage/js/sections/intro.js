// Page-load sequence, "the bloom". As the page loads, seven arch-shaped petals, one per
// business, grow out from a centre and open into a flower that turns slowly, the percentage in
// its heart with a ring drawn round it; the business blooming is named beneath. The progress is
// real: it follows the key pictures and the fonts arriving, never faster than a short minimum so
// the bloom can be seen. At 100% the flower turns and opens out past the edges of the screen
// while an arch rises from its heart and grows into the full-screen opening picture (the reverse
// of what scrolling does to it later); the wordmark settles into the header and the welcome
// rises over the picture.

import { $, $$ } from '../lib/dom.js';
import { gsap, motionOK } from '../lib/motion.js';

const root = document.documentElement;
const SMOOTH = 'power3.out';
const MIN_SECONDS = 2.6; // the bloom never runs faster than this from 0 to 100
const MAX_SECONDS = 6.5; // and never waits longer than this for a slow picture

/** Entrance for the header. The opening's words have their own (cine.js). */
function headerTimeline({ withBrand = true } = {}) {
  const bar = $('.site-header__bar');
  const headerItems = [withBrand ? $('.brand') : null, ...$$('.primary-nav'), ...$$('.site-header__tools > *')];
  return gsap.timeline()
    // While the wordmark flies into the logo, the capsule only fades in: moving it would move the landing spot.
    .fromTo(bar, withBrand ? { autoAlpha: 0, y: -14, scale: 0.97 } : { autoAlpha: 0 }, { autoAlpha: 1, y: 0, scale: 1, duration: 0.9, ease: SMOOTH, clearProps: 'transform' }, 0)
    .fromTo(headerItems.filter(Boolean), { autoAlpha: 0, y: -10 }, { autoAlpha: 1, y: 0, duration: 0.8, stagger: 0.06, ease: SMOOTH }, 0.1);
}

/** Resolves when an image has loaded (or failed), so it can count towards the progress. */
const settled = (image) => (image.complete
  ? Promise.resolve()
  : new Promise((resolve) => {
      image.addEventListener('load', resolve, { once: true });
      image.addEventListener('error', resolve, { once: true });
    }));

/** Plays the loader, then hands over to the opening. */
export async function playIntro(cine) {
  const overlay = $('[data-intro]');
  if (!motionOK) {
    overlay?.remove();
    return;
  }

  const brand = $('[data-brand]');
  const mark = $('[data-intro-mark]');

  if (!root.classList.contains('is-intro')) {
    overlay?.remove();
    headerTimeline().progress(1);
    cine.intro()?.progress(1);
    return;
  }

  const petalsBox = $('[data-intro-petals]', overlay);
  const petals = $$('[data-intro-petal]', overlay);
  const fills = petals.map((petal) => $('[data-petal-fill]', petal));
  const heart = $('[data-intro-heart]', overlay);
  const centre = $('[data-intro-arch]', overlay);
  const ring = $('[data-intro-ring]', overlay);
  const count = $('[data-intro-count]', overlay);
  const bar = $('[data-intro-bar]', overlay);
  const stepEl = $('[data-intro-step]', overlay);
  const nameEl = $('[data-intro-name]', overlay);
  const now = $('.intro__now', overlay);
  const words = $$('[data-intro-words] span', overlay);
  const foot = $('.intro__foot', overlay);
  const N = petals.length;

  const header = headerTimeline({ withBrand: false }).pause();
  const welcome = cine.intro(); // paused, its words already set to where they start
  gsap.set(brand, { autoAlpha: 0 });

  /* ---------- What counts as loaded ---------- */

  const pictures = [
    ...$$('img', overlay),
    $('[data-cine-img]'),
    $('[data-orb-landing]'),
    ...$$('.dcard img').slice(0, 2),
  ].filter(Boolean);
  // Lazy pictures would never start on their own: ask for them now.
  pictures.forEach((image) => { if (image.loading === 'lazy') image.loading = 'eager'; });
  const tasks = [...pictures.map(settled), document.fonts?.ready ?? Promise.resolve()];
  let done = 0;
  tasks.forEach((task) => task.then(() => { done += 1; }));

  /* ---------- Drawing the bloom ---------- */

  // p: loading, 0 to 1. open: 0 while loading, 0 to 1 as the flower opens out at the end.
  const state = { p: 0, open: 0 };
  const grow = gsap.parseEase('power2.out');
  const pop = gsap.parseEase('back.out(2)');
  let radius = 0;
  // The flower's radius comes from CSS (--R); a petal is 0.74 of it tall.
  const measure = () => { radius = petals[0].offsetHeight / 0.74 || 240; };
  measure();
  window.addEventListener('resize', measure);

  function draw() {
    const { p, open } = state;
    petals.forEach((petal, k) => {
      // Each petal grows in its own seventh of the run.
      const v = Math.min(1, Math.max(0, p * N - k));
      const shown = grow(v);
      const angle = (k * 360) / N;
      const gap = radius * (0.26 + 1.5 * open);
      const scale = (0.82 + 0.18 * pop(v)) * (1 + 1.4 * open);
      petal.style.transform = `rotate(${angle.toFixed(2)}deg) translateY(${(-gap).toFixed(2)}px) scale(${scale.toFixed(4)})`;
      petal.style.opacity = (1 - open).toFixed(3);
      // The photograph grows out from the centre while the picture itself holds still.
      fills[k].style.transform = `translateY(${((1 - shown) * 100).toFixed(2)}%)`;
      fills[k].firstElementChild.style.transform = `translateY(${(-(1 - shown) * 100).toFixed(2)}%)`;
    });
    petalsBox.style.transform = `rotate(${(p * 26 + open * 70).toFixed(2)}deg)`;
    count.textContent = Math.round(p * 100);
    bar.style.setProperty('--p', p.toFixed(4));
    ring.style.strokeDashoffset = (1 - p).toFixed(4);
  }

  let named = -1;
  function name(p) {
    const k = Math.min(N - 1, Math.floor(p * N));
    if (k === named) return;
    named = k;
    stepEl.textContent = String(k + 1).padStart(2, '0');
    nameEl.textContent = petals[k].dataset.name;
    gsap.fromTo(nameEl, { yPercent: 60, autoAlpha: 0 }, { yPercent: 0, autoAlpha: 1, duration: 0.5, ease: SMOOTH });
  }

  /* ---------- Entrance ---------- */

  draw();
  gsap.timeline()
    .from(heart, { scale: 0, duration: 0.9, ease: 'back.out(1.8)' }, 0.05)
    .from(petals, { autoAlpha: 0, duration: 0.6, stagger: 0.05, ease: 'power1.out' }, 0.15)
    .from(now, { autoAlpha: 0, y: 10, duration: 0.6, ease: SMOOTH }, 0.4)
    .from([...words, $('.intro__place', overlay)], { autoAlpha: 0, y: 12, duration: 0.6, stagger: 0.1, ease: SMOOTH }, 0.4);

  /* ---------- The run to 100 ---------- */

  await new Promise((resolve) => {
    const started = performance.now();
    const tick = () => {
      const elapsed = (performance.now() - started) / 1000;
      // Where loading actually is, held back to the minimum pace, and given up on if it stalls.
      const loaded = elapsed > MAX_SECONDS ? 1 : done / tasks.length;
      const allowed = Math.min(1, elapsed / MIN_SECONDS);
      const target = Math.min(loaded, allowed);
      state.p += (target - state.p) * 0.1;
      if (target >= 1 && state.p > 0.996) state.p = 1;
      draw();
      name(state.p);
      if (state.p >= 1) {
        gsap.ticker.remove(tick);
        resolve();
      }
    };
    gsap.ticker.add(tick);
  });
  mark.style.animation = 'none';

  /* ---------- Hand-over: the flower opens out, an arch rises from its heart ---------- */

  const bloom = gsap.timeline()
    .to([now, foot], { autoAlpha: 0, y: 10, duration: 0.4, ease: 'power2.in' }, 0)
    .to(state, { open: 1, duration: 1.5, ease: 'power3.inOut', onUpdate: draw }, 0)
    .to(heart, { scale: 0.4, autoAlpha: 0, duration: 0.5, ease: 'power2.in' }, 0.05)
    .to(centre, { scale: 1, autoAlpha: 1, duration: 0.75, ease: 'power3.out' }, 0.2);
  await new Promise((resolve) => { bloom.call(resolve, null, 0.95); });

  // Swap the arch for the opening picture, shrunk to exactly the same arch. The orbit behind
  // waits folded on the same cream, so the loader's own cream can simply go; the petals fly on
  // out over the picture as it grows.
  cine.placeAt(centre.getBoundingClientRect());
  root.classList.remove('is-intro');
  overlay.style.display = 'block';
  overlay.style.background = 'transparent';
  gsap.set([centre, $('.intro__glow', overlay)], { autoAlpha: 0 });

  // Where the wordmark has to travel to sit exactly on the header logo.
  const fromMark = mark.getBoundingClientRect();
  const toMark = brand.getBoundingClientRect();

  await new Promise((resolve) => {
    gsap.timeline({ onComplete: resolve })
      .add(cine.grow(), 0)
      .to(mark, { x: toMark.left - fromMark.left, y: toMark.top - fromMark.top, scale: toMark.width / fromMark.width, duration: 1.2, ease: 'power3.inOut' }, 0)
      .add(() => root.classList.remove('is-locked'), 1.1)
      .add(header.play(), 0.6)
      .add(welcome.play(), 1)
      // Hand the wordmark over to the header logo once it has landed.
      .to(mark, { autoAlpha: 0, duration: 0.25, ease: 'none' }, 1.2)
      .to(brand, { autoAlpha: 1, duration: 0.25, ease: 'none' }, 1.2)
      .add(() => overlay.remove(), 1.7);
  });
}
