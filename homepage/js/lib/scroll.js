// Smooth scrolling. With motion, Lenis (vendor/lenis) eases the wheel and trackpad so the page
// glides, while the page keeps its native scroll position: sticky stages, ScrollTrigger and
// anchors work as before. Touch scrolling stays native. Every in-page jump goes through
// scrollToY, so links, the menu, the dock and the slots all glide the same way.

import { gsap, ScrollTrigger, motionOK } from './motion.js';
import { tune } from './tune.js';

let lenis = null;
let glideFrom = null; // where the current programmatic glide set off from
const listeners = new Set();

/** Eases in a touch, then a long soft landing (no sudden start, no abrupt stop). */
const glide = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2) * 0.35 + (1 - Math.pow(1 - t, 4)) * 0.65;

export function initSmoothScroll() {
  if (!motionOK || !window.Lenis || !tune.smooth) return null;
  lenis = new window.Lenis({
    autoRaf: false,
    // A long, soft glide: each flick travels a little less and eases out over a longer tail.
    lerp: tune.lerp,
    wheelMultiplier: tune.speed,
    touchMultiplier: 1,
    smoothWheel: true,
    syncTouch: false,
    // Panels that scroll on their own keep their own scrolling.
    prevent: (node) => Boolean(node.closest?.('[data-mega], [data-mobile-menu], .enquiry, [data-lenis-prevent]')),
  });
  window.__bloomLenis = lenis; // handy when debugging in the console
  lenis.on('scroll', (instance) => {
    ScrollTrigger.update();
    listeners.forEach((listener) => listener(instance));
  });
  // Something else moved the page mid-glide (the Home key, the scrollbar, a script): give way to
  // it rather than pulling the page back to where the glide was heading.
  window.addEventListener('scroll', () => {
    if (lenis.isScrolling !== 'smooth') return;
    const y = window.scrollY;
    // A late event from just before the glide set off reports where it started: not a move.
    if (glideFrom !== null && Math.abs(y - glideFrom) < 3) return;
    if (Math.abs(y - lenis.animatedScroll) > 80) lenis.scrollTo(y, { immediate: true, force: true });
  }, { passive: true });

  // One clock for Lenis and GSAP, so scroll-driven animation never lags a frame behind.
  gsap.ticker.add((time) => lenis.raf(time * 1000));
  gsap.ticker.lagSmoothing(0);

  // Hold still while a menu or the intro has the page locked.
  const root = document.documentElement;
  // Starting again resets Lenis (and would cancel a glide already under way), so only on a change.
  const sync = () => {
    const locked = root.classList.contains('is-locked');
    if (locked && !lenis.isStopped) lenis.stop();
    else if (!locked && lenis.isStopped) lenis.start();
  };
  new MutationObserver(sync).observe(root, { attributes: true, attributeFilter: ['class'] });
  sync();
  return lenis;
}

export const smoothScroller = () => lenis;

/** Called on every smooth-scroll frame (with the Lenis instance), when Lenis is running. */
export function onSmoothScroll(listener) {
  listeners.add(listener);
}

/** Scroll the page to y: a long, soft glide with motion, a jump without. */
export function scrollToY(y, { immediate = false, duration } = {}) {
  const top = Math.max(0, Math.round(y));
  // A menu that has just closed unlocks the page in the same moment: wake Lenis first.
  if (lenis?.isStopped && !document.documentElement.classList.contains('is-locked')) lenis.start();
  if (lenis && !immediate) {
    const distance = Math.abs(top - window.scrollY);
    glideFrom = window.scrollY;
    lenis.scrollTo(top, {
      duration: duration ?? Math.min(2.8, 1.3 + distance / 4500),
      easing: glide,
      force: true,
      onComplete: () => { glideFrom = null; },
    });
    return;
  }
  if (lenis) lenis.scrollTo(top, { immediate: true, force: true });
  else window.scrollTo({ top, behavior: immediate || !motionOK ? 'auto' : 'smooth' });
}
