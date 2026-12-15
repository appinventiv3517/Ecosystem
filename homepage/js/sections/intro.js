// Page-load sequence. The Bloom logo sits in a circle at the centre of the screen while a
// rounded ring is drawn round it as the page loads, with the percentage under the logo and
// "Entering Bloom World" beneath the circle. The progress is real: it follows the key pictures
// and the fonts arriving, never faster than a short minimum so it can be seen. At 100% the logo
// glides up into the header, the opening picture appears in the same circle, and the circle grows
// (the picture holding still inside it) until the picture fills the screen; the loader then
// dissolves into the opening and the welcome rises over it.

import { $, $$ } from '../lib/dom.js';
import { gsap, motionOK } from '../lib/motion.js';

const root = document.documentElement;
const SMOOTH = 'power3.out';
const MIN_SECONDS = 2.2; // the ring never fills faster than this
const MAX_SECONDS = 6.5; // and never waits longer than this for a slow picture

/** Entrance for the header. The opening's words have their own (cine.js). */
function headerTimeline({ withBrand = true } = {}) {
  const bar = $('.site-header__bar');
  const headerItems = [withBrand ? $('.brand') : null, ...$$('.primary-nav'), ...$$('.site-header__tools > *')];
  return gsap.timeline()
    // While the logo flies into the header, the capsule only fades in: moving it would move the landing spot.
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

  if (!root.classList.contains('is-intro')) {
    overlay?.remove();
    headerTimeline().progress(1);
    cine.intro()?.progress(1);
    return;
  }

  const disc = $('[data-intro-disc]', overlay);
  const photo = $('[data-intro-photo]', overlay);
  const photoImg = $('[data-intro-photo-img]', overlay);
  const ring = $('[data-intro-ring]', overlay);
  const ringSvg = ring.ownerSVGElement;
  const mark = $('[data-intro-mark]', overlay);
  const count = $('[data-intro-count]', overlay);
  const words = $('[data-intro-words]', overlay);

  const header = headerTimeline({ withBrand: false }).pause();
  const welcome = cine.intro(); // paused, its words already set to where they start
  gsap.set(brand, { autoAlpha: 0 });

  /* ---------- What counts as loaded ---------- */

  const pictures = [
    ...$$('img', overlay),
    $('[data-cine-img]'),
    $('[data-orb-landing]'),
  ].filter(Boolean);
  pictures.forEach((image) => { if (image.loading === 'lazy') image.loading = 'eager'; });
  const tasks = [...pictures.map(settled), document.fonts?.ready ?? Promise.resolve()];
  let done = 0;
  tasks.forEach((task) => task.then(() => { done += 1; }));

  /* ---------- Entrance ---------- */

  gsap.timeline()
    .from(disc, { scale: 0.82, autoAlpha: 0, duration: 1.1, ease: 'expo.out' }, 0)
    .from(mark, { autoAlpha: 0, y: 14, duration: 0.9, ease: SMOOTH }, 0.2)
    .from(count, { autoAlpha: 0, duration: 0.6, ease: 'power1.out' }, 0.45)
    .from(words.children, { autoAlpha: 0, y: 12, duration: 0.7, stagger: 0.12, ease: SMOOTH }, 0.35);

  /* ---------- The ring fills ---------- */

  await new Promise((resolve) => {
    const started = performance.now();
    let p = 0;
    const tick = () => {
      const elapsed = (performance.now() - started) / 1000;
      // Where loading actually is, held back to the minimum pace, and given up on if it stalls.
      const loaded = elapsed > MAX_SECONDS ? 1 : done / tasks.length;
      const allowed = Math.min(1, elapsed / MIN_SECONDS);
      const target = Math.min(loaded, allowed);
      p += (target - p) * 0.1;
      if (target >= 1 && p > 0.996) p = 1;
      ring.style.strokeDashoffset = (1 - p).toFixed(4);
      count.textContent = Math.round(p * 100);
      if (p >= 1) {
        gsap.ticker.remove(tick);
        resolve();
      }
    };
    gsap.ticker.add(tick);
  });

  /* ---------- 100%: the picture in the circle, then the circle fills the screen ---------- */

  // Where the logo has to travel to sit exactly on the header logo.
  const fromMark = mark.getBoundingClientRect();
  const toMark = brand.getBoundingClientRect();
  // How far the circle must grow to cover the whole screen, corners included.
  const box = disc.getBoundingClientRect();
  const cover = (Math.hypot(window.innerWidth, window.innerHeight) / box.width) * 1.04;
  // s: how far the circle has grown; z: the picture's own settling zoom.
  const grow = { s: 1, z: 1.25 };
  const setGrow = () => {
    gsap.set(photo, { scale: grow.s });
    // The picture holds still while the circle grows round it.
    gsap.set(photoImg, { scale: grow.z / grow.s });
  };
  setGrow();

  await new Promise((resolve) => {
    gsap.timeline({ onComplete: resolve })
      // The logo glides up into the header; the count and the words step away.
      .to([count, words], { autoAlpha: 0, y: 8, duration: 0.35, ease: 'power2.in' }, 0)
      .to(mark, { x: toMark.left - fromMark.left, y: toMark.top - fromMark.top, scale: toMark.width / fromMark.width, duration: 1.1, ease: 'power3.inOut' }, 0.05)
      .add(header.play(), 0.45)
      // The header's own logo waits underneath; the two cross over as the loader dissolves.
      .set(brand, { autoAlpha: 1 }, 1.1)
      // The opening picture appears in the circle, settling from a slight zoom.
      .to(photo, { autoAlpha: 1, duration: 0.6, ease: 'power1.out' }, 0.25)
      .to(grow, { z: 1, duration: 1.1, ease: 'power3.out', onUpdate: setGrow }, 0.25)
      .to(ringSvg, { autoAlpha: 0, scale: 1.08, transformOrigin: '50% 50%', duration: 0.5, ease: 'power2.in' }, 0.5)
      // Then the circle grows until the picture fills the screen.
      .to(grow, { s: cover, duration: 1.15, ease: 'power3.inOut', onUpdate: setGrow }, 1)
      .add(() => {
        root.classList.remove('is-intro');
        overlay.style.display = 'block';
        root.classList.remove('is-locked');
      }, 1.9)
      // The loader dissolves into the opening, whose words rise over the picture.
      .to(overlay, { autoAlpha: 0, duration: 0.45, ease: 'power1.inOut' }, 2.15)
      .add(welcome.play(), 2.05);
  });
  overlay.remove();
}
