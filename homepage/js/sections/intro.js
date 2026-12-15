// Page-load sequence. The Bloom logo sits in a circle at the centre of the screen while a
// rounded ring is drawn round it as the page loads, with the percentage under the logo and
// "Entering Bloom World" beneath the circle. The progress is real: it follows the key pictures
// and the fonts arriving, never faster than a short minimum so it can be seen. At 100% the logo
// and the words ease away, the opening picture appears in the same circle, and the circle grows
// (the picture holding still inside it, its dusk shade deepening) until the picture fills the
// screen exactly as the opening shows it; the loader then dissolves into the opening, with the
// header and the welcome rising over it. Every step overlaps the next: there are no stops.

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


  if (!root.classList.contains('is-intro')) {
    overlay?.remove();
    headerTimeline().progress(1);
    cine.intro()?.progress(1);
    return;
  }

  const disc = $('[data-intro-disc]', overlay);
  const photo = $('[data-intro-photo]', overlay);
  const scene = $('[data-intro-scene]', overlay);
  const shade = $('[data-intro-shade]', overlay);
  const ring = $('[data-intro-ring]', overlay);
  const ringSvg = ring.ownerSVGElement;
  const mark = $('[data-intro-mark]', overlay);
  const count = $('[data-intro-count]', overlay);
  const words = $('[data-intro-words]', overlay);

  const header = headerTimeline().pause();
  const welcome = cine.intro(); // paused, its words already set to where they start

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

  // How far the circle must grow to cover the whole screen, corners included.
  const box = disc.getBoundingClientRect();
  const cover = (Math.hypot(window.innerWidth, window.innerHeight) / box.width) * 1.04;
  // s: how far the circle has grown. z: the picture's own zoom, settling to the opening's 3%.
  const grow = { s: 1, z: 1.22 };
  const setGrow = () => {
    gsap.set(photo, { scale: grow.s });
    // The picture holds still while the circle grows round it.
    gsap.set(scene, { scale: grow.z / grow.s });
  };
  setGrow();

  await new Promise((resolve) => {
    gsap.timeline({ onComplete: resolve, defaults: { ease: 'power2.inOut' } })
      // The logo, the count and the words ease away inside the circle.
      .to([count, words], { autoAlpha: 0, y: 6, duration: 0.45 }, 0)
      .to(mark, { autoAlpha: 0, scale: 0.94, duration: 0.55 }, 0.05)
      .to(ringSvg, { autoAlpha: 0, duration: 0.6 }, 0.1)
      // The opening picture fades up in the same circle, settling from a slight zoom.
      .to(photo, { autoAlpha: 1, duration: 0.7, ease: 'sine.inOut' }, 0.3)
      .to(grow, { z: 1.03, duration: 1.9, ease: 'power3.out', onUpdate: setGrow }, 0.3)
      // The circle grows until the picture fills the screen, its dusk shade deepening to the
      // opening's own as it goes.
      .to(grow, { s: cover, duration: 1.35, ease: 'power3.inOut', onUpdate: setGrow }, 0.75)
      .to(shade, { autoAlpha: 1, duration: 1.1, ease: 'sine.inOut' }, 0.95)
      .to('.intro__glow', { autoAlpha: 0, duration: 0.8 }, 0.75)
      .add(() => {
        root.classList.remove('is-intro');
        overlay.style.display = 'block';
        root.classList.remove('is-locked');
      }, 2)
      // The loader gives way to the identical opening underneath; the header and the welcome
      // rise over it.
      .to(overlay, { autoAlpha: 0, duration: 0.5, ease: 'sine.inOut' }, 2.05)
      .add(header.play(), 2.05)
      .add(welcome.play(), 2.1);
  });
  overlay.remove();
}
