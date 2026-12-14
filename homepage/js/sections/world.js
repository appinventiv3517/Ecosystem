// Glimpses of Bloom World: "I want to…".
//
// One sentence with a turning verb: live, learn, stay, shop, heal, rest easy, breathe, belong.
// The verbs sit on a picker wheel (like a clock or date picker); the one in the middle answers
// the sentence. Each is answered by a Bloom business (the last by the communities), whose
// picture fills one tall Bloom arch beside it and changes with a curtain wipe.
//
// The wheel turns on its own while the section is on screen, with a thin line counting down
// the time left on each verb. Pointing at the sentence or the arch holds it; there is a pause
// button too. Without motion the verbs are a plain list that picks the answer.
//
// Clicks anywhere on the page reach a business here through the bloom:world event.

import { $, $$, listen, scrollToTarget } from '../lib/dom.js';
import { gsap, ScrollTrigger, motionOK, EASE } from '../lib/motion.js';

const HOLD = 3; // seconds on each verb

export function initWorld() {
  const section = $('#world');
  if (!section) return;

  const items = $$('[data-want-chip]', section);
  const answers = $$('.answer', section);
  const scenes = $$('[data-scene]', section);
  const ids = answers.map((answer) => answer.dataset.want);
  const N = ids.length;
  const answersBox = $('[data-want-answers]', section);
  const ghost = $('[data-want-ghost]', section);
  const count = $('[data-want-count]', section);
  const progress = $('[data-want-progress]', section);
  const pause = $('[data-want-pause]', section);
  const pauseLabel = $('[data-want-pause-label]', section);

  let current = 0;
  let step = 0; // unwrapped position of the wheel, in verbs
  let inView = false;
  let holding = false;
  let paused = false;
  let timer = null;
  let countdown = null;

  /* ---------- The wheel ---------- */

  const wheel = { pos: 0 };
  let fs = 0;
  const offset = (o) => ((((o + N / 2) % N) + N) % N) - N / 2; // wrapped into [-N/2, N/2)

  function renderWheel() {
    if (!motionOK) return;
    items.forEach((item, i) => {
      const o = offset(i - wheel.pos);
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

  /* ---------- Choosing ---------- */

  function show(index, { announce = false } = {}) {
    index = ((index % N) + N) % N;
    if (index === current) {
      schedule();
      return;
    }
    const delta = offset(index - current);
    const dir = delta > 0 ? 1 : -1;
    const previous = current;
    current = index;
    step += delta;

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
      oldAnswer.hidden = true;
      oldAnswer.classList.remove('is-active');
      newAnswer.hidden = false;
      newAnswer.classList.add('is-active');
      oldScene.classList.remove('is-active');
      newScene.classList.add('is-active');
      ghost.textContent = newAnswer.dataset.verb;
      return;
    }

    // The wheel turns to the verb.
    gsap.to(wheel, { pos: step, duration: 0.95, ease: 'power3.inOut', overwrite: true, onUpdate: renderWheel });

    // Curtain: the new picture rises into the arch over the old one, which sinks back.
    gsap.killTweensOf([oldScene, newScene, $('img', oldScene), $('img', newScene)]);
    scenes.forEach((scene) => { scene.style.zIndex = scene === newScene ? 2 : scene === oldScene ? 1 : 0; });
    newScene.classList.add('is-active');
    gsap.fromTo(newScene, { yPercent: dir * 100 }, { yPercent: 0, duration: 1.15, ease: 'expo.inOut' });
    gsap.fromTo($('img', newScene), { yPercent: -dir * 55, scale: 1.18 }, { yPercent: 0, scale: 1, duration: 1.15, ease: 'expo.inOut' });
    gsap.fromTo($('img', oldScene), { yPercent: 0, scale: 1 }, {
      yPercent: -dir * 22, scale: 1.06, duration: 1.15, ease: 'expo.inOut',
      onComplete: () => {
        if (oldScene !== scenes[current]) oldScene.classList.remove('is-active');
        gsap.set([oldScene, $('img', oldScene)], { clearProps: 'transform' });
      },
    });

    // The answer and the outlined verb behind the arch change places.
    gsap.killTweensOf([oldAnswer, newAnswer, ghost]);
    answers.forEach((answer) => {
      if (answer !== oldAnswer && answer !== newAnswer) {
        answer.hidden = true;
        answer.classList.remove('is-active');
      }
    });
    gsap.to(oldAnswer, {
      autoAlpha: 0, y: -12, duration: 0.3, ease: 'power2.in',
      onComplete: () => {
        oldAnswer.hidden = oldAnswer !== answers[current];
        oldAnswer.classList.toggle('is-active', !oldAnswer.hidden);
      },
    });
    newAnswer.hidden = false;
    newAnswer.classList.add('is-active');
    gsap.fromTo(newAnswer, { autoAlpha: 0, y: 16 }, { autoAlpha: 1, y: 0, duration: 0.7, delay: 0.25, ease: EASE.soft });
    gsap.timeline()
      .to(ghost, { autoAlpha: 0, xPercent: -dir * 6, duration: 0.35, ease: 'power2.in' })
      .add(() => { ghost.textContent = newAnswer.dataset.verb; })
      .fromTo(ghost, { autoAlpha: 0, xPercent: dir * 6 }, { autoAlpha: 1, xPercent: 0, duration: 0.9, ease: EASE.soft });

    schedule();
  }

  function schedule() {
    timer?.kill();
    countdown?.kill();
    timer = null;
    if (!motionOK || !inView || holding || paused || document.hidden) {
      gsap?.to(progress, { scaleX: 0, duration: 0.4, ease: 'power2.out' });
      return;
    }
    countdown = gsap.fromTo(progress, { scaleX: 0 }, { scaleX: 1, duration: HOLD, ease: 'none' });
    timer = gsap.delayedCall(HOLD, () => show(current + 1));
  }

  items.forEach((item, i) => {
    item.addEventListener('click', () => show(i, { announce: true }));
    item.addEventListener('keydown', (event) => {
      if (event.key !== 'ArrowDown' && event.key !== 'ArrowUp') return;
      event.preventDefault();
      const next = current + (event.key === 'ArrowDown' ? 1 : -1);
      show(next, { announce: true });
      items[current].focus({ preventScroll: true });
    });
  });
  $$('[data-wheel-step]', section).forEach((button) => {
    button.addEventListener('click', () => show(current + Number(button.dataset.wheelStep), { announce: true }));
  });

  // Hold while the pointer or keyboard focus is on the sentence, the answer or the arch.
  const hold = (on) => {
    holding = on;
    schedule();
  };
  ['.wants__sentence', '.wants__answers', '.wants__visual'].forEach((selector) => {
    const area = $(selector, section);
    area.addEventListener('pointerenter', (event) => { if (event.pointerType === 'mouse') hold(true); });
    area.addEventListener('pointerleave', (event) => { if (event.pointerType === 'mouse') hold(false); });
  });
  section.addEventListener('focusin', () => hold(true));
  section.addEventListener('focusout', (event) => {
    if (!section.contains(event.relatedTarget)) hold(false);
  });

  pause.addEventListener('click', () => {
    paused = !paused;
    pause.setAttribute('aria-pressed', String(paused));
    pauseLabel.textContent = paused ? 'Play' : 'Pause';
    $('use', pause).setAttribute('href', paused ? '#i-play' : '#i-pause');
    schedule();
  });

  // Reached from anywhere on the page (the orbit, the footer): turn to it and come here.
  listen('bloom:world', ({ id }) => {
    const index = ids.indexOf(id);
    if (index >= 0) show(index, { announce: true });
    scrollToTarget(section);
  });

  if (!motionOK) return;

  measure();
  window.addEventListener('resize', measure);
  document.fonts?.ready.then(measure);

  ScrollTrigger.create({
    trigger: section,
    start: 'top 60%',
    end: 'bottom 30%',
    onToggle: (self) => {
      inView = self.isActive;
      schedule();
    },
  });
  document.addEventListener('visibilitychange', schedule);

  // Arrival: the arch rises open, the verbs roll into place.
  const arch = $('[data-want-arch]', section);
  gsap.timeline({ scrollTrigger: { trigger: section, start: 'top 70%', once: true } })
    .from(arch, { yPercent: 18, scale: 0.86, autoAlpha: 0, duration: 1.4, ease: EASE.out }, 0)
    .from($('img', scenes[0]), { scale: 1.3, duration: 1.8, ease: EASE.out }, 0)
    .from(wheel, { pos: -2.5, duration: 1.6, ease: 'expo.out', onUpdate: renderWheel }, 0.15)
    .from(['.wants__lead', '.wants__answers', '.wants__timer', '.wants__badge'].map((s) => $(s, section)), { autoAlpha: 0, y: 20, duration: 0.9, stagger: 0.08, ease: EASE.soft }, 0.3);
}
