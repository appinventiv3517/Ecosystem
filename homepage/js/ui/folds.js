// Fold by fold: from the glimpses of Bloom World down to the footer, each section rises over the
// one before with a rounded top, and the hand-over between them takes one of three styles, so
// the page has a rhythm rather than one trick repeated:
//
//   stack   the section behind sinks back: it scrolls on at half speed, shrinks a little, dims
//   expand  the next section rises as an inset card and widens to the full screen as it lands,
//           while the one behind drifts down and dims
//   tilt    the section behind tips away in 3D, like a page laid back, as the next rises over it
//
// Every hand-over is scrubbed by the scroll (transform and opacity only). Nothing runs without
// motion.

import { gsap, motionOK } from '../lib/motion.js';

const ORDER = [
  // [section, how the next section takes over from it]
  ['world', 'expand'],
  ['find', 'stack'],
  ['recognition', 'tilt'],
  ['communities', 'expand'],
  ['services', 'stack'],
  ['story', 'tilt'],
  ['about', 'stack'],
  ['footer', null],
];

/** The part of a section still on screen as the next one arrives: its last screen. */
const tail = (section) => () => `50% ${Math.max(0, section.offsetHeight - window.innerHeight * 0.5)}px`;

const STYLES = {
  stack(section, next, shade, timeline) {
    timeline
      .fromTo(section, { y: 0, scale: 1, transformOrigin: tail(section) }, { y: () => window.innerHeight * 0.5, scale: 0.92, transformOrigin: tail(section) }, 0)
      .fromTo(shade, { opacity: 0 }, { opacity: 1 }, 0);
  },
  expand(section, next, shade, timeline) {
    next.classList.add('fold--card');
    timeline
      .fromTo(next, { scale: 0.86, transformOrigin: '50% 0%' }, { scale: 1, transformOrigin: '50% 0%', ease: 'power2.out' }, 0)
      .fromTo(section, { y: 0 }, { y: () => window.innerHeight * 0.35 }, 0)
      .fromTo(shade, { opacity: 0 }, { opacity: 0.85 }, 0);
  },
  tilt(section, next, shade, timeline) {
    timeline
      .fromTo(section, { y: 0, rotationX: 0, scale: 1, transformPerspective: 1400, transformOrigin: tail(section) }, {
        y: () => window.innerHeight * 0.42, rotationX: 9, scale: 0.9, transformPerspective: 1400, transformOrigin: tail(section), ease: 'power1.in',
      }, 0)
      .fromTo(shade, { opacity: 0 }, { opacity: 1, ease: 'power1.in' }, 0);
  },
};

export function initFolds() {
  if (!motionOK) return;
  const steps = ORDER
    .map(([id, style]) => ({ section: document.getElementById(id), style }))
    .filter(({ section }) => section && !section.hidden);

  steps.forEach(({ section }, i) => {
    section.classList.add('fold');
    if (i > 0) section.classList.add('fold--rise');
    // Each one lies on top of the one before it.
    section.style.zIndex = String(10 + i);
  });

  steps.slice(0, -1).forEach(({ section, style }, i) => {
    const next = steps[i + 1].section;
    const shade = document.createElement('div');
    shade.className = 'fold__shade';
    shade.setAttribute('aria-hidden', 'true');
    section.append(shade);
    section.dataset.fold = style;

    const timeline = gsap.timeline({
      defaults: { ease: 'none' },
      scrollTrigger: {
        trigger: next,
        // Starts once the next section is a little way in, so a section that exactly fills the
        // screen sits still at the top.
        start: 'top 88%',
        end: 'top top',
        scrub: true,
        invalidateOnRefresh: true,
        onToggle: (self) => {
          section.classList.toggle('is-folding', self.isActive);
          next.classList.toggle('is-folding', self.isActive);
        },
      },
    });
    (STYLES[style] || STYLES.stack)(section, next, shade, timeline);
  });
}
