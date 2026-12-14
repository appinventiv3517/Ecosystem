// Glimpses of Bloom World: "I want to…". Eight doorways into Bloom World.
//
// Each business fills the screen. With motion the section is a tall track whose stage holds
// still: each step of scrolling opens a Bloom arch from the foot of the screen onto the next
// business and grows it until it is the whole view (scrolling back closes it again), while the
// verb of "I want to…" rolls on and the answer below changes. Let go and it settles on a
// business. A rail of eight small arches names them all; each one scrolls to its step.
//
// The doorway is transform only: every picture sits in a very large arch (as in the cinematic
// opening) that starts scaled down to a small arch at the foot of the screen; the picture inside
// is counter-scaled about the same point, so it holds still while the arch opens over it.
//
// Without motion the rail is a set of tabs. Clicks anywhere on the page reach a business here
// through the bloom:world event.

import { $, $$, emit, listen, scrollToTarget } from '../lib/dom.js';
import { gsap, ScrollTrigger, motionOK, EASE } from '../lib/motion.js';

const ARCH_RATIO = 0.76;

export function initWorld() {
  const section = $('#world');
  if (!section) return;

  const inner = $('.wants__inner', section);
  const chips = $$('[data-want-chip]', section);
  const answers = $$('.answer', section);
  const scenes = $$('[data-scene]', section);
  const ids = answers.map((answer) => answer.dataset.want);
  const N = ids.length;
  const answersBox = $('[data-want-answers]', section);
  const count = $('[data-want-count]', section);
  const verb = $('[data-want-verb]', section);
  const progress = $('[data-want-progress]', section);

  let current = 0;
  let trigger = null;
  let doorway = null;
  let roll = null;

  /* ---------- Geometry of the doorway ---------- */

  const geo = { vw: 0, vh: 0, fw: 0, s0: 0.2 };

  function measure() {
    const vw = inner.clientWidth;
    const vh = inner.clientHeight;
    const straight = 1 / ARCH_RATIO - 0.5;
    const fw = Math.max(vw * 1.04, (vh * 1.02) / straight);
    const fh = fw / ARCH_RATIO;
    const fl = (vw - fw) / 2;
    const ft = vh - fh;
    // The doorway starts as an arch about as wide as a door at the foot of the screen.
    geo.s0 = Math.min(vw * (vw < 761 ? 0.34 : 0.16), 260) / fw;
    Object.assign(geo, { vw, vh, fw });
    const vars = { '--fl': fl, '--ft': ft, '--fw': fw, '--fh': fh, '--il': -fl, '--it': -ft, '--iw': vw, '--ih': vh };
    Object.entries(vars).forEach(([key, value]) => section.style.setProperty(key, `${value.toFixed(2)}px`));
  }

  /** Open (p = 1) or close (p = 0) a scene's doorway; the picture holds still inside it. */
  function setDoor(scene, p) {
    const s = geo.s0 + (1 - geo.s0) * p;
    gsap.set($('[data-scene-frame]', scene), { scale: s });
    // A touch of extra zoom while the arch is small, settling as it opens.
    gsap.set($('img', scene), { scale: (1 / s) * (1 + 0.12 * (1 - p)) });
  }

  function resetScene(scene) {
    gsap.set([$('[data-scene-frame]', scene), $('img', scene)], { clearProps: 'transform' });
    scene.style.zIndex = '';
  }

  /* ---------- One business ---------- */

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
    section.dataset.active = ids[index];
    // On narrow screens the rail scrolls sideways: keep the doorway in focus in the middle of it.
    const rail = chips[index].closest('ul');
    if (rail.scrollWidth > rail.clientWidth + 1) {
      const chip = chips[index].parentElement;
      rail.scrollTo({ left: chip.offsetLeft - (rail.clientWidth - chip.offsetWidth) / 2, behavior: motionOK ? 'smooth' : 'auto' });
    }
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
      verb.textContent = newAnswer.dataset.verb;
      return;
    }

    // Finish any doorway still moving, so only two scenes are ever involved.
    doorway?.progress(1);
    scenes.forEach((scene) => {
      if (scene !== oldScene && scene !== newScene) {
        scene.classList.remove('is-active');
        resetScene(scene);
      }
    });
    newScene.classList.add('is-active');
    oldScene.classList.add('is-active');
    const door = { p: 0 };
    if (dir > 0) {
      // Forward: an arch opens at the foot of the screen onto the next business.
      newScene.style.zIndex = 2;
      oldScene.style.zIndex = 1;
      setDoor(newScene, 0);
      doorway = gsap.timeline({
        onComplete: () => {
          oldScene.classList.remove('is-active');
          resetScene(oldScene);
          resetScene(newScene);
        },
      })
        .to(door, { p: 1, duration: 1.25, ease: 'power3.inOut', onUpdate: () => setDoor(newScene, door.p) }, 0)
        .fromTo($('img', oldScene), { scale: 1 }, { scale: 1.06, duration: 1.25, ease: 'power2.inOut' }, 0);
    } else {
      // Back: the doorway closes again into the foot of the screen.
      oldScene.style.zIndex = 2;
      newScene.style.zIndex = 1;
      door.p = 1;
      doorway = gsap.timeline({
        onComplete: () => {
          oldScene.classList.remove('is-active');
          resetScene(oldScene);
          resetScene(newScene);
        },
      })
        .to(door, { p: 0, duration: 1.1, ease: 'power3.inOut', onUpdate: () => setDoor(oldScene, door.p) }, 0)
        .to($('[data-scene-frame]', oldScene), { autoAlpha: 0, duration: 0.25, ease: 'none' }, 0.85)
        .fromTo($('img', newScene), { scale: 1.06 }, { scale: 1, duration: 1.1, ease: 'power2.out' }, 0)
        .add(() => gsap.set($('[data-scene-frame]', oldScene), { clearProps: 'opacity,visibility' }));
    }

    // The verb rolls on through its mask.
    roll?.progress(1);
    roll = gsap.timeline()
      .to(verb, { yPercent: -dir * 110, duration: 0.32, ease: 'power2.in' })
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
    gsap.fromTo(newAnswer, { autoAlpha: 0, y: 14 }, { autoAlpha: 1, y: 0, duration: 0.65, delay: 0.3, ease: EASE.soft });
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

  /* ---------- Scrolling opens the doorways ---------- */

  measure();
  ScrollTrigger.addEventListener('refreshInit', measure);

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
      duration: { min: 0.3, max: 0.8 },
      delay: 0.12,
      ease: 'power2.inOut',
      inertia: false,
    },
    onUpdate: (self) => {
      progress.style.transform = `scaleX(${(1 / N + (1 - 1 / N) * self.progress).toFixed(4)})`;
      // A business takes over a little before its step, so the doorway is open as you arrive.
      show(Math.round(self.progress * (N - 1) + 0.15));
    },
  });

  // Arrival: the verb rises, the doorways line up.
  gsap.timeline({ scrollTrigger: { trigger: section, start: 'top 70%', once: true } })
    .from($('img', scenes[0]), { scale: 1.15, duration: 1.8, ease: EASE.out }, 0)
    .from(verb, { yPercent: 110, duration: 1.1, ease: EASE.out }, 0.15)
    .from(['.wants__lead', '.wants__head', '.wants__count', '.wants__answers'].map((s) => $(s, section)), { autoAlpha: 0, y: 20, duration: 0.9, stagger: 0.06, ease: EASE.soft }, 0.2)
    .from(chips, { autoAlpha: 0, y: 24, duration: 0.8, stagger: 0.05, ease: EASE.soft }, 0.35);
}
