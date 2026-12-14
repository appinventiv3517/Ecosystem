// Fold by fold: from the glimpses of Bloom World down to the footer, each section rises over
// the one before like a card laid on a stack. As the next one comes up, the section it covers
// sinks back (it scrolls on at half speed, shrinks a little and darkens), so every hand-over
// reads as one deliberate fold rather than a cut. Transform and opacity only, scrubbed by the
// scroll; nothing changes without motion.

import { gsap, motionOK } from '../lib/motion.js';

const ORDER = ['world', 'find', 'recognition', 'communities', 'services', 'story', 'about', 'footer'];

export function initFolds() {
  if (!motionOK) return;
  const sections = ORDER.map((id) => document.getElementById(id)).filter((section) => section && !section.hidden);

  sections.forEach((section, i) => {
    section.classList.add('fold');
    if (i > 0) section.classList.add('fold--rise');
    // Each one lies on top of the one before it.
    section.style.zIndex = String(10 + i);
  });

  sections.slice(0, -1).forEach((section, i) => {
    const next = sections[i + 1];
    const shade = document.createElement('div');
    shade.className = 'fold__shade';
    shade.setAttribute('aria-hidden', 'true');
    section.append(shade);

    // The part of the section still on screen sinks back about its own middle.
    const origin = () => `50% ${Math.max(0, section.offsetHeight - window.innerHeight / 2)}px`;
    gsap.timeline({
      defaults: { ease: 'none' },
      scrollTrigger: {
        trigger: next,
        // Starts once the next section is a little way in, so a section that exactly fills the
        // screen sits still at the top.
        start: 'top 88%',
        end: 'top top',
        scrub: true,
        invalidateOnRefresh: true,
        onToggle: (self) => section.classList.toggle('is-folding', self.isActive),
      },
    })
      .fromTo(section, { y: 0, scale: 1, transformOrigin: origin }, { y: () => window.innerHeight * 0.5, scale: 0.92, transformOrigin: origin }, 0)
      .fromTo(shade, { opacity: 0 }, { opacity: 1 }, 0);
  });
}
