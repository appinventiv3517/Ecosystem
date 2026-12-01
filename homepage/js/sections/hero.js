// Hero: "Welcome to Bloom World". It starts at once (no loader): the words rise out of their
// masks, the introduction and actions fade up, and the photograph opens upwards inside its
// rounded frame while it settles from a slow push-in. Scrolling away, the frame opens out to the
// full width of the screen and the headline lifts away.

import { $, $$ } from '../lib/dom.js';
import { gsap, motionOK, EASE } from '../lib/motion.js';

export function initHero() {
  const hero = $('[data-hero]');
  if (!hero || !motionOK) return;

  const head = $('[data-hero-head]', hero);
  const media = $('[data-hero-media]', hero);
  const reveal = $('[data-hero-reveal]', hero);
  const bg = $('[data-hero-bg]', hero);
  const words = $$('.hero__word', hero);
  const fades = $$('[data-hero-fade]', hero);

  /* ---------- Opening ---------- */

  gsap.timeline({ defaults: { ease: EASE.out } })
    .fromTo(words, { y: 0, yPercent: 110 }, { yPercent: 0, duration: 1.4, stagger: 0.1, ease: 'expo.out' }, 0.05)
    .fromTo(reveal, { clipPath: 'inset(100% 0% 0% 0%)' }, { clipPath: 'inset(0% 0% 0% 0%)', duration: 1.5, ease: 'expo.inOut' }, 0.15)
    .fromTo(bg, { scale: 1.28 }, { scale: 1.08, duration: 2.6, ease: 'expo.out' }, 0.3)
    .fromTo(fades, { autoAlpha: 0, y: 16 }, { autoAlpha: 1, y: 0, duration: 1, stagger: 0.08 }, 0.5);

  /* ---------- Scrolling away: the frame opens to the screen edges ---------- */

  // The same inset as the CSS, written out in pixels so every number can interpolate.
  const clamp = (min, value, max) => Math.min(Math.max(value, min), max);
  const framed = () => {
    const side = parseFloat(getComputedStyle(head).paddingLeft) || 0;
    const bottom = clamp(12, window.innerHeight * 0.02, 24);
    const radius = clamp(20, window.innerWidth * 0.02, 32);
    return `inset(0px ${side}px ${bottom}px ${side}px round ${radius}px)`;
  };
  const away = { trigger: hero, start: 'top top', end: 'bottom top', scrub: 0.6 };
  gsap.fromTo(media,
    { clipPath: framed },
    { clipPath: 'inset(0px 0px 0px 0px round 0px)', ease: 'none', immediateRender: false, scrollTrigger: { ...away, end: '55% top', invalidateOnRefresh: true } });
  gsap.to(bg, { scale: 1, yPercent: 6, ease: 'none', scrollTrigger: away });
  gsap.to(head, { yPercent: -22, autoAlpha: 0.2, ease: 'none', scrollTrigger: { ...away, end: '45% top' } });
}
