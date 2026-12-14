// Page-load sequence. Three arches rise from the floor while a counter runs to 100 and the
// welcome is spelled out word by word. When loading is done the centre arch, which already
// holds the opening picture, grows into the full screen (the reverse of what scrolling does to
// it later), the side arches sink away, the wordmark settles into the header and the welcome
// rises over the picture.

import { $, $$, imageReady } from '../lib/dom.js';
import { gsap, motionOK } from '../lib/motion.js';

const root = document.documentElement;
const SMOOTH = 'power3.out';

/** Entrance for the header. The opening's words have their own (cine.js). */
function headerTimeline({ withBrand = true } = {}) {
  const bar = $('.site-header__bar');
  const headerItems = [withBrand ? $('.brand') : null, ...$$('.primary-nav'), ...$$('.site-header__tools > *')];
  return gsap.timeline()
    // While the wordmark flies into the logo, the capsule only fades in: moving it would move the landing spot.
    .fromTo(bar, withBrand ? { autoAlpha: 0, y: -14, scale: 0.97 } : { autoAlpha: 0 }, { autoAlpha: 1, y: 0, scale: 1, duration: 0.9, ease: SMOOTH, clearProps: 'transform' }, 0)
    .fromTo(headerItems.filter(Boolean), { autoAlpha: 0, y: -10 }, { autoAlpha: 1, y: 0, duration: 0.8, stagger: 0.06, ease: SMOOTH }, 0.1);
}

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

  const arches = $$('[data-intro-arch]', overlay);
  const centre = $('.intro__arch--centre', overlay);
  const sides = arches.filter((arch) => arch !== centre);
  const archImages = arches.map((arch) => $('img', arch));
  const words = $$('[data-intro-words] span, [data-intro-words] i', overlay);
  const count = $('[data-intro-count]', overlay);
  const bar = $('[data-intro-bar]', overlay);
  const furniture = [$('[data-intro-words]', overlay), count.parentElement, bar.parentElement];

  const header = headerTimeline({ withBrand: false }).pause();
  const welcome = cine.intro(); // paused, its words already set to where they start
  gsap.set(brand, { autoAlpha: 0 });
  gsap.set(arches, { scaleY: 0 });
  gsap.set(archImages, { yPercent: 30, scale: 1.3 });
  gsap.set(words, { autoAlpha: 0, y: 12 });

  // Rise, and count. The counter waits for the pictures before it reaches 100.
  const counter = { value: 0 };
  const show = () => {
    count.textContent = Math.round(counter.value);
    bar.style.setProperty('--p', counter.value / 100);
  };
  const rise = gsap.timeline()
    .to(arches, { scaleY: 1, duration: 1.2, stagger: 0.12, ease: SMOOTH }, 0.15)
    .to(archImages, { yPercent: 0, scale: 1, duration: 1.4, stagger: 0.12, ease: SMOOTH }, 0.25)
    .to(words, { autoAlpha: 1, y: 0, duration: 0.6, stagger: 0.14, ease: SMOOTH }, 0.4)
    .to(counter, { value: 86, duration: 1.6, ease: 'power2.out', onUpdate: show }, 0);

  await Promise.all([rise.then(), ...archImages.map((image) => imageReady(image, 3000))]);
  await gsap.to(counter, { value: 100, duration: 0.45, ease: 'power1.inOut', onUpdate: show }).then();
  mark.style.animation = 'none';

  // Swap the centre arch for the opening picture, shrunk to exactly the same arch. The orbit
  // behind waits folded on the same cream, so the loader's own cream can simply go.
  cine.placeAt(centre.getBoundingClientRect());
  root.classList.remove('is-intro');
  overlay.style.display = 'block';
  overlay.style.background = 'transparent';
  gsap.set(centre, { autoAlpha: 0 });

  // Where the wordmark has to travel to sit exactly on the header logo.
  const fromMark = mark.getBoundingClientRect();
  const toMark = brand.getBoundingClientRect();

  await new Promise((resolve) => {
    gsap.timeline({ onComplete: resolve })
      .to(furniture, { autoAlpha: 0, y: 12, duration: 0.45, stagger: 0.05, ease: 'power2.in' }, 0)
      .to(sides, { yPercent: 40, autoAlpha: 0, duration: 0.8, stagger: 0.05, ease: 'power3.in' }, 0)
      .add(cine.grow(), 0.1)
      .to(mark, { x: toMark.left - fromMark.left, y: toMark.top - fromMark.top, scale: toMark.width / fromMark.width, duration: 1.25, ease: 'power3.inOut' }, 0.1)
      .add(() => root.classList.remove('is-locked'), 1.2)
      .add(header.play(), 0.7)
      .add(welcome.play(), 1.1)
      // Hand the wordmark over to the header logo once it has landed.
      .to(mark, { autoAlpha: 0, duration: 0.25, ease: 'none' }, 1.3)
      .to(brand, { autoAlpha: 1, duration: 0.25, ease: 'none' }, 1.3)
      .add(() => overlay.remove(), 1.7);
  });
}
