// Smooth scrolling. With motion, Lenis (vendor/lenis) eases the wheel and trackpad so the page
// glides, while the page keeps its native scroll position: sticky stages, ScrollTrigger and
// anchors work as before. Touch scrolling stays native. Every in-page jump goes through
// scrollToY, so links, the menu, the dock and the slots all glide the same way.

import { gsap, ScrollTrigger, motionOK } from './motion.js';

let lenis = null;
const listeners = new Set();

/** A gentle exponential ease-out: quick to start, a long soft landing. */
const glide = (t) => (t >= 1 ? 1 : 1 - Math.pow(2, -10 * t));

export function initSmoothScroll() {
  if (!motionOK || !window.Lenis) return null;
  lenis = new window.Lenis({
    autoRaf: false,
    lerp: 0.085,
    wheelMultiplier: 0.95,
    smoothWheel: true,
    syncTouch: false,
    // Panels that scroll on their own keep their own scrolling.
    prevent: (node) => Boolean(node.closest?.('[data-mega], [data-mobile-menu], .enquiry, [data-lenis-prevent]')),
  });
  lenis.on('scroll', (instance) => {
    ScrollTrigger.update();
    listeners.forEach((listener) => listener(instance));
  });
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
    lenis.scrollTo(top, { duration: duration ?? Math.min(2.4, 1 + distance / 5000), easing: glide, force: true });
    return;
  }
  if (lenis) lenis.scrollTo(top, { immediate: true, force: true });
  else window.scrollTo({ top, behavior: immediate || !motionOK ? 'auto' : 'smooth' });
}
