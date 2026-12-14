// Glimpses of Bloom World: "I want to…".
//
// One sentence with a turning verb: live, learn, stay, shop, heal, rest easy, breathe, belong.
// The verbs sit on a picker wheel (like a clock or date picker); the one in the middle answers
// the sentence. Each is answered by a Bloom business (the last by the communities), whose
// picture fills one tall Bloom arch beside it and changes with a curtain wipe.
//
// With motion the section is a tall track and its stage holds still: scrolling turns the wheel,
// one business per step, and settles on the nearest one when you stop. The verbs and the up and
// down buttons scroll to their step. Without motion the verbs are a plain list of tabs.
//
// Clicks anywhere on the page reach a business here through the bloom:world event.

import { $, $$, emit, listen, scrollToTarget } from '../lib/dom.js';
import { gsap, ScrollTrigger, motionOK, EASE } from '../lib/motion.js';

export function initWorld() {
  const section = $('#world');
  if (!section) return;

  const items = $$('[data-want-chip]', section);
  const answers = $$('.answer', section);
  const scenes = $$('[data-scene]', section);
  const ids = answers.map((answer) => answer.dataset.want);
  const N = ids.length;
  const answersBox = $('[data-want-answers]', section);
  const count = $('[data-want-count]', section);
  const progress = $('[data-want-progress]', section);

  let current = 0;
  let trigger = null;

  /* ---------- The wheel ---------- */

  const wheel = { pos: 0 };
  let fs = 0;

  function renderWheel() {
    if (!motionOK) return;
    items.forEach((item, i) => {
      const o = i - wheel.pos;
      const a = Math.abs(o);
      const y = Math.sign(o) * (Math.min(a, 1) * 0.8 + Math.max(0, a - 1) * 0.48) * fs;
      const scale = 1 - 0.56 * Math.min(a, 1) - 0.08 * Math.max(0, a - 1);
      const opacity = a < 1 ? 1 - 0.6 * a : Math.max(0, 0.4 - 0.32 * (a - 1));
      item.style.transform = `translate3d(0, ${y.toFixed(2)}px, 0) scale(${scale.toFixed(4)})`;
      item.style.opacity = opacity.toFixed(3);
      item.style.visibility = opacity < 0.02 ? 'hidden' : '';
    });
  }

  function measure() {
    fs = parseFloat(getComputedStyle(items[0]).fontSize) || 80;
    renderWheel();
  }

  /* ---------- One business ---------- */

  function show(index, { announce = false } = {}) {
    index = Math.min(N - 1, Math.max(0, index));
    if (index === current) return;
    const dir = index > current ? 1 : -1;
    const previous = current;
    current = index;

    items.forEach((item, i) => {
      item.classList.toggle('is-active', i === index);
      item.setAttribute('aria-pressed', String(i === index));
    });
    section.dataset.active = ids[index];
    answersBox.setAttribute('aria-live', announce ? 'polite' : 'off');
    count.textContent = String(index + 1).padStart(2, '0');

    const oldAnswer = answers[previous];
    const newAnswer = answers[index];
    const oldScene = scenes[previous];
    const newScene = scenes[index];

    if (!motionOK) {
      answers.forEach((answer, i) => {
        answer.hidden = i !== index;
        answer.classList.toggle('is-active', i === index);
      });
      scenes.forEach((scene, i) => scene.classList.toggle('is-active', i === index));
      return;
    }

    // Curtain: the new picture rises into the arch over the old one, which sinks back.
    const newImg = $('img', newScene);
    const oldImg = $('img', oldScene);
    gsap.killTweensOf([oldScene, newScene, oldImg, newImg]);
    scenes.forEach((scene) => {
      scene.style.zIndex = scene === newScene ? 2 : scene === oldScene ? 1 : 0;
      if (scene !== newScene && scene !== oldScene) {
        scene.classList.remove('is-active');
        gsap.set([scene, $('img', scene)], { clearProps: 'transform' });
      }
    });
    newScene.classList.add('is-active');
    gsap.fromTo(newScene, { yPercent: dir * 100 }, { yPercent: 0, duration: 1, ease: 'expo.out' });
    gsap.fromTo(newImg, { yPercent: -dir * 50, scale: 1.16 }, { yPercent: 0, scale: 1, duration: 1.1, ease: 'expo.out' });
    gsap.fromTo(oldImg, { yPercent: 0, scale: 1 }, {
      yPercent: -dir * 20, scale: 1.05, duration: 1, ease: 'expo.out',
      onComplete: () => {
        if (oldScene !== scenes[current]) oldScene.classList.remove('is-active');
        gsap.set([oldScene, oldImg], { clearProps: 'transform' });
      },
    });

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
      autoAlpha: 0, y: -dir * 12, duration: 0.25, ease: 'power2.in',
      onComplete: () => {
        oldAnswer.hidden = oldAnswer !== answers[current];
        oldAnswer.classList.toggle('is-active', !oldAnswer.hidden);
        if (oldAnswer.hidden) gsap.set(oldAnswer, { clearProps: 'opacity,visibility,transform' });
      },
    });
    newAnswer.hidden = false;
    newAnswer.classList.add('is-active');
    gsap.fromTo(newAnswer, { autoAlpha: 0, y: dir * 16 }, { autoAlpha: 1, y: 0, duration: 0.6, delay: 0.18, ease: EASE.soft });
  }

  /* ---------- Choosing: scroll to its step ---------- */

  function goTo(index, { smooth = true } = {}) {
    index = Math.min(N - 1, Math.max(0, index));
    if (!motionOK || !trigger) {
      show(index, { announce: true });
      return;
    }
    emit('bloom:navigate');
    const top = trigger.start + ((trigger.end - trigger.start) * index) / (N - 1);
    window.scrollTo({ top: Math.round(top) + 1, behavior: smooth ? 'smooth' : 'auto' });
  }

  items.forEach((item, i) => {
    item.addEventListener('click', () => goTo(i));
    item.addEventListener('keydown', (event) => {
      if (event.key !== 'ArrowDown' && event.key !== 'ArrowUp') return;
      event.preventDefault();
      const next = current + (event.key === 'ArrowDown' ? 1 : -1);
      goTo(next);
      items[Math.min(N - 1, Math.max(0, next))].focus({ preventScroll: true });
    });
  });
  $$('[data-wheel-step]', section).forEach((button) => {
    button.addEventListener('click', () => goTo(current + Number(button.dataset.wheelStep)));
  });

  // Reached from anywhere on the page (the orbit, the footer): go to its step.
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

  /* ---------- Scrolling turns the wheel ---------- */

  measure();
  window.addEventListener('resize', measure);
  document.fonts?.ready.then(measure);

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

  const wheelTo = gsap.quickTo(wheel, 'pos', { duration: 0.55, ease: 'power3.out', onUpdate: renderWheel });
  trigger = ScrollTrigger.create({
    trigger: section,
    start: 'top top',
    end: 'bottom bottom',
    invalidateOnRefresh: true,
    // Let go and it settles on a business: the next one in the direction you were scrolling,
    // unless you are already all but on one. Not while the page is travelling to a link.
    snap: {
      snapTo: (value, self) => {
        if (navigating) return value;
        const raw = value * (N - 1);
        const near = Math.round(raw);
        if (Math.abs(raw - near) < 0.06) return near / (N - 1);
        return ((self?.direction ?? 1) > 0 ? Math.ceil(raw) : Math.floor(raw)) / (N - 1);
      },
      duration: { min: 0.25, max: 0.7 },
      delay: 0.12,
      ease: 'power2.inOut',
      inertia: false,
    },
    onUpdate: (self) => {
      const at = self.progress * (N - 1);
      wheelTo(at);
      progress.style.transform = `scaleX(${self.progress.toFixed(4)})`;
      show(Math.round(at));
    },
  });

  // Arrival: the arch rises open, the words follow.
  const arch = $('[data-want-arch]', section);
  gsap.timeline({ scrollTrigger: { trigger: section, start: 'top 75%', once: true } })
    .from(arch, { yPercent: 14, scale: 0.88, autoAlpha: 0, duration: 1.3, ease: EASE.out }, 0)
    .from($('img', scenes[0]), { scale: 1.25, duration: 1.7, ease: EASE.out }, 0)
    .from(['.wants__lead', '.wheel', '.wants__answers', '.wants__timer', '.wants__badge'].map((s) => $(s, section)), { autoAlpha: 0, y: 24, duration: 0.9, stagger: 0.07, ease: EASE.soft }, 0.2);
}
