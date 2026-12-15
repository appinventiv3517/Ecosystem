// Page-load sequence. A large Bloom arch in the middle of the screen is drawn round and fills
// with the opening picture as the page loads; seven small arches in a crown above it light up
// one business at a time, a large faint percentage runs behind, and the line at the foot fills.
// The progress is real: it follows the key pictures and the fonts arriving, never faster than
// a short minimum so the sequence can be seen. At 100% the seven arches fly into the large one,
// which then grows into the full-screen opening picture (the reverse of what scrolling does to
// it later), the wordmark settles into the header and the welcome rises over the picture.

import { $, $$ } from '../lib/dom.js';
import { gsap, motionOK } from '../lib/motion.js';

const root = document.documentElement;
const SMOOTH = 'power3.out';
const MIN_SECONDS = 2.4; // the counter never runs faster than this from 0 to 100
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

  const stage = $('[data-intro-stage]', overlay);
  const centre = $('[data-intro-arch]', overlay);
  const veil = $('[data-intro-veil]', overlay);
  const ring = $('[data-intro-ring]', overlay);
  const buds = $$('[data-intro-bud]', overlay);
  const big = $('[data-intro-big]', overlay);
  const count = $('[data-intro-count]', overlay);
  const bar = $('[data-intro-bar]', overlay);
  const stepEl = $('[data-intro-step]', overlay);
  const nameEl = $('[data-intro-name]', overlay);
  const words = $$('[data-intro-words] span', overlay);
  const furniture = [$('.intro__foot', overlay), $('.intro__now', overlay), big];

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

  /* ---------- Entrance ---------- */

  gsap.timeline()
    .from(stage, { scale: 0.9, autoAlpha: 0, duration: 1.1, ease: 'expo.out' }, 0)
    .from(buds, { autoAlpha: 0, y: 24, scale: 0.6, duration: 0.8, stagger: { each: 0.06, from: 'center' }, ease: 'back.out(1.6)' }, 0.2)
    .from(words, { autoAlpha: 0, y: 12, duration: 0.6, stagger: 0.12, ease: SMOOTH }, 0.4)
    .from(['.intro__place', '.intro__count'].map((s) => $(s, overlay)), { autoAlpha: 0, y: 12, duration: 0.6, stagger: 0.1, ease: SMOOTH }, 0.5);

  /* ---------- The run to 100 ---------- */

  const names = buds.map((bud) => bud.dataset.name);
  let lit = -1;
  function draw(p) {
    const percent = Math.round(p * 100);
    big.textContent = percent;
    count.textContent = percent;
    bar.style.setProperty('--p', p.toFixed(4));
    ring.style.strokeDashoffset = (1 - p).toFixed(4);
    veil.style.transform = `scaleY(${(1 - p).toFixed(4)})`;
    // A business lights up as the run passes it.
    const reached = Math.min(buds.length - 1, Math.floor(p * buds.length));
    if (reached !== lit) {
      for (let k = lit + 1; k <= reached; k += 1) buds[k].classList.add('is-on');
      lit = reached;
      stepEl.textContent = String(reached + 1).padStart(2, '0');
      nameEl.textContent = names[reached];
      gsap.fromTo(nameEl, { yPercent: 60, autoAlpha: 0 }, { yPercent: 0, autoAlpha: 1, duration: 0.5, ease: SMOOTH });
    }
  }

  await new Promise((resolve) => {
    const started = performance.now();
    let p = 0;
    const tick = () => {
      const elapsed = (performance.now() - started) / 1000;
      // Where loading actually is, held back to the minimum pace, and given up on if it stalls.
      const loaded = elapsed > MAX_SECONDS ? 1 : done / tasks.length;
      const allowed = Math.min(1, elapsed / MIN_SECONDS);
      const target = Math.min(loaded, allowed);
      p += (target - p) * 0.12;
      if (target >= 1 && p > 0.996) p = 1;
      draw(p);
      if (p >= 1) {
        gsap.ticker.remove(tick);
        resolve();
      }
    };
    gsap.ticker.add(tick);
  });
  mark.style.animation = 'none';

  /* ---------- Hand-over ---------- */

  // The seven fly into the large arch: seven businesses, one world.
  const centreBox = centre.getBoundingClientRect();
  const cx = centreBox.left + centreBox.width / 2;
  const cy = centreBox.top + centreBox.height * 0.45;
  // The arch starts growing while the last of them arrive: no pause between the two.
  const gather = gsap.timeline()
    .to(furniture, { autoAlpha: 0, y: 10, duration: 0.4, stagger: 0.04, ease: 'power2.in' }, 0)
    .to(ring, { autoAlpha: 0, duration: 0.4, ease: 'power1.in' }, 0.1)
    .to(buds, {
      x: (i) => { const b = buds[i].getBoundingClientRect(); return cx - (b.left + b.width / 2); },
      y: (i) => { const b = buds[i].getBoundingClientRect(); return cy - (b.top + b.height / 2); },
      rotation: 0,
      scale: 0.25,
      autoAlpha: 0,
      duration: 0.75,
      stagger: { each: 0.05, from: 'edges' },
      ease: 'power3.in',
    }, 0);
  await new Promise((resolve) => { gather.call(resolve, null, 0.55); });

  // Swap the large arch for the opening picture, shrunk to exactly the same arch. The orbit
  // behind waits folded on the same cream, so the loader's own cream can simply go.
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
      .add(() => overlay.remove(), 1.6);
  });
}
