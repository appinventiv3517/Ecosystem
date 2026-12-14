// Glimpses of Bloom World: "I want to…" — a deck of arches.
//
// Eight arch-shaped cards, one per business, fanned in a deck. With motion the section is a tall
// track whose stage holds still, and every card is placed from one number, t (0 to 7), that
// follows the scroll: cards still to come sit in the fanned deck, shuffling up as the ones above
// leave; the card being dealt lifts off the deck, arcs over and lands in its slot in the row
// below ("your Bloom World"), so the row fills as you go and empties as you scroll back. The
// room's glow crossfades through each business's colour, and the big verb and the answer change
// with the card on top. The deck leans towards the pointer. Let go and it settles on a card.
//
// Transform and opacity only. Without motion the row is a set of tabs showing one card.
// Clicks anywhere on the page reach a business here through the bloom:world event.

import { $, $$, emit, listen, scrollToTarget, finePointer } from '../lib/dom.js';
import { gsap, ScrollTrigger, motionOK, EASE } from '../lib/motion.js';
import { scrollToY, smoothScroller, onSmoothScroll } from '../lib/scroll.js';
import { tune } from '../lib/tune.js';

export function initWorld() {
  const section = $('#world');
  if (!section) return;

  const table = $('[data-deck-table]', section);
  const cards = $$('[data-card]', section);
  const chips = $$('[data-want-chip]', section);
  const slots = chips.map((chip) => $('[data-slot]', chip));
  const answers = $$('.answer', section);
  const tints = $$('[data-tint]', section);
  const ids = answers.map((answer) => answer.dataset.want);
  const N = ids.length;
  const answersBox = $('[data-want-answers]', section);
  const count = $('[data-want-count]', section);
  const verb = $('[data-want-verb]', section);

  let current = 0;
  let trigger = null;
  let roll = null;

  /* ---------- One business: the words and the row ---------- */

  function show(index, { announce = false } = {}) {
    index = Math.min(N - 1, Math.max(0, index));
    if (index === current) return;
    const dir = index > current ? 1 : -1;
    const previous = current;
    current = index;

    chips.forEach((chip, i) => {
      chip.classList.toggle('is-active', i === index);
      chip.setAttribute('aria-pressed', String(i === index));
    });
    cards.forEach((card, i) => card.classList.toggle('is-active', i === index));
    section.dataset.active = ids[index];
    answersBox.setAttribute('aria-live', announce ? 'polite' : 'off');
    count.textContent = String(index + 1).padStart(2, '0');
    const oldAnswer = answers[previous];
    const newAnswer = answers[index];

    if (!motionOK) {
      answers.forEach((answer, i) => {
        answer.hidden = i !== index;
        answer.classList.toggle('is-active', i === index);
      });
      tints.forEach((tint, i) => { tint.style.opacity = i === index ? 1 : 0; });
      verb.textContent = newAnswer.dataset.verb;
      return;
    }

    // The verb rolls on through its mask.
    roll?.progress(1);
    roll = gsap.timeline()
      .to(verb, { yPercent: -dir * 110, duration: 0.3, ease: 'power2.in' })
      .add(() => { verb.textContent = newAnswer.dataset.verb; })
      .fromTo(verb, { yPercent: dir * 110 }, { yPercent: 0, duration: 0.8, ease: 'expo.out' });

    // The answer changes places.
    gsap.killTweensOf(answers);
    answers.forEach((answer) => {
      if (answer !== oldAnswer && answer !== newAnswer) {
        answer.hidden = true;
        answer.classList.remove('is-active');
        gsap.set(answer, { clearProps: 'opacity,visibility,transform' });
      }
    });
    gsap.to(oldAnswer, {
      autoAlpha: 0, y: -10, duration: 0.25, ease: 'power2.in',
      onComplete: () => {
        oldAnswer.hidden = oldAnswer !== answers[current];
        oldAnswer.classList.toggle('is-active', !oldAnswer.hidden);
        if (oldAnswer.hidden) gsap.set(oldAnswer, { clearProps: 'opacity,visibility,transform' });
      },
    });
    newAnswer.hidden = false;
    newAnswer.classList.add('is-active');
    gsap.fromTo(newAnswer, { autoAlpha: 0, y: 14 }, { autoAlpha: 1, y: 0, duration: 0.65, delay: 0.25, ease: EASE.soft });
  }

  /* ---------- Choosing: scroll to its card ---------- */

  function goTo(index, { smooth = true } = {}) {
    index = Math.min(N - 1, Math.max(0, index));
    if (!motionOK || !trigger) {
      show(index, { announce: true });
      return;
    }
    emit('bloom:navigate');
    const top = trigger.start + ((trigger.end - trigger.start) * index) / (N - 1);
    scrollToY(top + 1, { immediate: !smooth, duration: 1.1 });
  }

  chips.forEach((chip, i) => {
    chip.addEventListener('click', () => goTo(i));
    chip.addEventListener('keydown', (event) => {
      const keys = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 };
      if (!(event.key in keys)) return;
      event.preventDefault();
      const next = Math.min(N - 1, Math.max(0, current + keys[event.key]));
      goTo(next);
      chips[next].focus({ preventScroll: true });
    });
  });

  listen('bloom:world', ({ id }) => {
    const index = Math.max(0, ids.indexOf(id));
    if (!motionOK || !trigger) {
      show(index, { announce: true });
      scrollToTarget(section);
      return;
    }
    goTo(index);
  });

  if (!motionOK) return;

  /* ---------- Placing every card from t ---------- */

  const state = { t: 0, fan: 0, tiltX: 0, tiltY: 0 };
  const geo = { w: 0, h: 0, cw: 0, ch: 0, cx: 0, cy: 0, slots: [] };
  const ease = gsap.parseEase('power2.inOut');
  const lerp = (a, b, k) => a + (b - a) * k;

  function measure() {
    const w = table.clientWidth;
    const h = table.clientHeight;
    // The card is as large as the table allows, leaving room for the fan beside and above it.
    const ratio = 1 / 0.8 + 0.16; // height / width: the arch plus its foot
    const cw = Math.max(120, Math.min(w * 0.6, (h * 0.9) / ratio));
    section.style.setProperty('--cw', `${cw.toFixed(1)}px`);
    const ch = cards[0].offsetHeight || cw * ratio;
    section.style.setProperty('--card-ar', (cw / ch).toFixed(4));
    const box = table.getBoundingClientRect();
    geo.slots = slots.map((slot) => {
      const r = slot.getBoundingClientRect();
      return { x: r.left - box.left + r.width / 2, y: r.top - box.top + r.height / 2, s: r.width / cw };
    });
    Object.assign(geo, { w, h, cw, ch, cx: w / 2 - cw * 0.06, cy: h / 2 + h * 0.02 });
    render();
  }

  /** Where a card sits at depth d in the fanned deck (0 = on top). */
  function deckPose(d) {
    const f = state.fan;
    return {
      x: geo.cx + d * geo.cw * 0.075 * f,
      y: geo.cy - d * geo.cw * 0.03 * f,
      r: d * 3.6 * f,
      s: 1 - d * 0.05,
      rx: 0,
      ry: 0,
      o: d < 4 ? 1 : Math.max(0, 5 - d),
      dim: Math.min(0.55, d * 0.16),
      z: 100 - Math.round(d * 10),
    };
  }

  /** A card part-way (k, 0 to 1) through being dealt from the deck into slot i. */
  function dealPose(i, k) {
    const e = ease(k);
    const from = deckPose(0);
    const to = geo.slots[i];
    // An arc: up and out to the left of the deck, then down into the slot.
    const c = { x: Math.min(from.x, to.x) - geo.cw * 0.45, y: Math.min(from.y, to.y) - geo.h * 0.28 };
    const u = 1 - e;
    const lift = Math.sin(Math.PI * e);
    return {
      x: u * u * from.x + 2 * u * e * c.x + e * e * to.x,
      y: u * u * from.y + 2 * u * e * c.y + e * e * to.y,
      r: -16 * lift,
      s: lerp(1, to.s, Math.pow(e, 0.8)) * (1 + 0.06 * lift),
      rx: 14 * lift,
      ry: -18 * lift,
      o: 1,
      dim: 0,
      z: k >= 1 ? 40 + i : 200 + i,
    };
  }

  function render() {
    const t = state.t;
    cards.forEach((card, i) => {
      const p = i >= t ? deckPose(i - t) : dealPose(i, Math.min(1, t - i));
      card.style.transform = `translate3d(${(p.x - geo.cw / 2).toFixed(2)}px, ${(p.y - geo.ch / 2).toFixed(2)}px, 0) rotateX(${p.rx.toFixed(2)}deg) rotateY(${p.ry.toFixed(2)}deg) rotate(${p.r.toFixed(2)}deg) scale(${p.s.toFixed(4)})`;
      card.style.opacity = p.o.toFixed(3);
      card.style.visibility = p.o < 0.01 ? 'hidden' : '';
      card.style.zIndex = String(p.z);
      card.style.setProperty('--dim', p.dim.toFixed(3));
    });
    tints.forEach((tint, i) => { tint.style.opacity = Math.max(0, 1 - Math.abs(t - i)).toFixed(3); });
    // The table leans towards the pointer.
    table.style.transform = `rotateX(${state.tiltX.toFixed(2)}deg) rotateY(${state.tiltY.toFixed(2)}deg)`;
  }

  measure();
  window.addEventListener('resize', measure);
  document.fonts?.ready.then(measure);
  ScrollTrigger.addEventListener('refresh', measure);
  cards.forEach((card) => $('img', card)?.addEventListener('load', measure, { once: true }));

  const tTo = gsap.quickTo(state, 't', { duration: 0.6, ease: 'power3.out', onUpdate: render });

  // A link elsewhere on the page scrolls straight through: hold the snap until it arrives.
  let navigating = false;
  let settle = 0;
  const idle = () => {
    clearTimeout(settle);
    settle = setTimeout(() => { navigating = false; }, 400);
  };
  listen('bloom:navigate', () => {
    navigating = true;
    idle();
  });
  window.addEventListener('scroll', () => { if (navigating) idle(); }, { passive: true });

  /** The card to settle on: the next one in the direction of travel, unless all but on one. */
  function settleOn(progress, direction) {
    const raw = progress * (N - 1);
    const near = Math.round(raw);
    if (Math.abs(raw - near) < 0.06) return near;
    return direction > 0 ? Math.ceil(raw) : Math.floor(raw);
  }

  // With smooth scrolling, settle once the glide has come to rest inside the deck's track.
  let restTimer = 0;
  let lastDirection = 1;
  onSmoothScroll((lenis) => {
    if (lenis.direction) lastDirection = lenis.direction;
    clearTimeout(restTimer);
    if (navigating || !trigger || !tune.settle) return;
    restTimer = setTimeout(() => {
      const y = window.scrollY;
      if (navigating || y <= trigger.start + 2 || y >= trigger.end - 2) return;
      const target = trigger.start + ((trigger.end - trigger.start) * settleOn(trigger.progress, lastDirection)) / (N - 1);
      if (Math.abs(target - y) > 2) scrollToY(target, { duration: 1.1 });
    }, 240);
  });

  trigger = ScrollTrigger.create({
    trigger: section,
    start: 'top top',
    end: 'bottom bottom',
    invalidateOnRefresh: true,
    // Let go and it settles on a card: the next one in the direction you were scrolling,
    // unless you are already all but on one. Not while the page is travelling to a link.
    snap: smoothScroller() || !tune.settle ? false : {
      snapTo: (value, self) => (navigating ? value : settleOn(value, self?.direction ?? 1) / (N - 1)),
      duration: { min: 0.3, max: 0.8 },
      delay: 0.12,
      ease: 'power2.inOut',
      inertia: false,
    },
    onUpdate: (self) => {
      const t = self.progress * (N - 1);
      tTo(t);
      // A business takes over once its card is more than half-way out.
      show(Math.round(t));
    },
  });

  if (finePointer()) {
    const tiltX = gsap.quickTo(state, 'tiltX', { duration: 1.2, ease: 'power3.out', onUpdate: render });
    const tiltY = gsap.quickTo(state, 'tiltY', { duration: 1.2, ease: 'power3.out', onUpdate: render });
    section.addEventListener('pointermove', (event) => {
      const box = table.getBoundingClientRect();
      tiltY(((event.clientX - box.left) / box.width - 0.5) * 8);
      tiltX(-((event.clientY - box.top) / box.height - 0.5) * 6);
    });
    section.addEventListener('pointerleave', () => {
      tiltX(0);
      tiltY(0);
    });
  }

  // Arrival: the deck fans open and the words rise.
  gsap.timeline({ scrollTrigger: { trigger: section, start: 'top 70%', once: true } })
    .fromTo(state, { fan: 0 }, { fan: 1, duration: 1.6, ease: 'expo.out', onUpdate: render }, 0.1)
    .from(table, { autoAlpha: 0, duration: 1, ease: 'power2.out' }, 0)
    .from(verb, { yPercent: 110, duration: 1.1, ease: EASE.out }, 0.15)
    .from(['.wants__lead', '.wants__head', '.wants__answers', '.deck__rail'].map((s) => $(s, section)), { autoAlpha: 0, y: 20, duration: 0.9, stagger: 0.06, ease: EASE.soft }, 0.2);
}
