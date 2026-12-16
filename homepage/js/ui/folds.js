// Fold by fold: from the Bloom World orbit down to the footer, each section rises over the
// one before with a rounded top, and the hand-over between them takes one of three styles, so
// the page has a rhythm rather than one trick repeated:
//
//   stack   the section behind sinks back: it scrolls on more slowly, shrinks a little, dims
//   expand  the next section rises as an inset card and widens to the full screen as it lands,
//           while the one behind drifts down and dims
//   tilt    the section behind tips away in 3D, like a page laid back, as the next rises over it
//
// Every hand-over is scrubbed by the scroll (transform and opacity only). Nothing runs without
// motion.

import { gsap, ScrollTrigger, motionOK } from '../lib/motion.js';
import { tune } from '../lib/tune.js';

const k = tune.strength; // 1 = as designed; the #tune panel can scale it

const ORDER = [
  // [section, how the next section takes over from it]. The opening holds the orbit.
  ['.opening', 'stack'],
  ['#find', 'stack'],
  ['#recognition', 'tilt'],
  ['#communities', 'expand'],
  ['#services', 'stack'],
  ['#story', 'tilt'],
  ['#about', 'stack'],
  ['#footer', null],
];

/** The part of a section still on screen as the next one arrives: its last screen. */
const tail = (section) => () => `50% ${Math.max(0, section.offsetHeight - window.innerHeight * 0.5)}px`;

// Gentle on purpose: small amounts, eased curves, so each hand-over feels like a breath.
const STYLES = {
  stack(section, next, shade, timeline) {
    timeline
      .fromTo(section, { y: 0, scale: 1, transformOrigin: tail(section) }, { y: () => window.innerHeight * 0.32 * k, scale: 1 - 0.045 * k, transformOrigin: tail(section), ease: 'sine.inOut' }, 0)
      .fromTo(shade, { opacity: 0 }, { opacity: Math.min(1, 0.65 * k), ease: 'sine.in' }, 0);
  },
  expand(section, next, shade, timeline) {
    timeline
      .fromTo(next, { scale: 1 - 0.07 * k, transformOrigin: '50% 0%' }, { scale: 1, transformOrigin: '50% 0%', ease: 'sine.out' }, 0)
      .fromTo(section, { y: 0 }, { y: () => window.innerHeight * 0.25 * k, ease: 'sine.inOut' }, 0)
      .fromTo(shade, { opacity: 0 }, { opacity: Math.min(1, 0.6 * k), ease: 'sine.in' }, 0);
  },
  tilt(section, next, shade, timeline) {
    timeline
      .fromTo(section, { y: 0, rotationX: 0, scale: 1, transformPerspective: 1600, transformOrigin: tail(section) }, {
        y: () => window.innerHeight * 0.3 * k, rotationX: 4.5 * k, scale: 1 - 0.05 * k, transformPerspective: 1600, transformOrigin: tail(section), ease: 'sine.inOut',
      }, 0)
      .fromTo(shade, { opacity: 0 }, { opacity: Math.min(1, 0.65 * k), ease: 'sine.in' }, 0);
  },
};

/** A section can take part in two hand-overs at once (arriving and leaving): count them. */
function layer(section, on) {
  const n = Math.max(0, (Number(section.dataset.layers) || 0) + (on ? 1 : -1));
  section.dataset.layers = String(n);
  section.classList.toggle('is-folding', n > 0);
}

export function initFolds() {
  if (!motionOK) return;
  const steps = ORDER
    .map(([selector, style]) => ({ section: document.querySelector(selector), style }))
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
        // A breath of lag, so the hand-over follows the scroll without ever stepping.
        scrub: tune.lag > 0 ? tune.lag : true,
        invalidateOnRefresh: true,
      },
    });
    // Promote both sections to their own layers a little before the hand-over starts (and drop
    // them after), so the first frame of the move never hitches.
    // The section behind drops its layer once it is covered; the arriving one keeps its layer
    // until it has scrolled away, so the switch never happens on screen (a re-draw of a whole
    // section can show as a one-frame flash).
    ScrollTrigger.create({
      trigger: next,
      start: 'top bottom+=50%',
      end: 'top top-=20%',
      onToggle: (self) => layer(section, self.isActive),
    });
    ScrollTrigger.create({
      trigger: next,
      start: 'top bottom+=50%',
      end: 'bottom top',
      onToggle: (self) => layer(next, self.isActive),
    });
    (STYLES[style] || STYLES.stack)(section, next, shade, timeline);
  });
}
