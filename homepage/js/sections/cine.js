// Cinematic opening: "Welcome to Bloom World" over a full-bleed evening view of a Bloom community.
//
// The opening holds still while you scroll its first screen. The words lift away at different
// speeds, and the picture closes into a Bloom arch that shrinks onto the front of the Bloom
// World orbit behind it, the arch it becomes. Part-way through, the orbit fans open around it.
//
// The picture sits in a very large arch whose straight part fills the screen, so closing it
// into the orbit's arch needs only a transform (and the picture inside a counter-zoom).
// Without motion the opening is a plain first screen above the orbit.

import { $, $$, emit } from '../lib/dom.js';
import { scrollToY } from '../lib/scroll.js';
import { gsap, ScrollTrigger, motionOK, EASE } from '../lib/motion.js';

const NAMES = ['Real Estate', 'Education', 'Hospitality', 'Retail', 'Healthcare', 'Facilities Management', 'Landscaping'];
const COUNT_SECONDS = 2.4;
const ARCH_RATIO = 0.76; // width / height of an orbit arch (hero.css: --pw = --ph × 0.76)
const PLAY = 0.95; // screens of scrolling the transition takes

export function initCine(hero) {
  const cine = $('[data-cine]');
  const track = $('[data-cine-track]');
  const none = { intro: () => null, placeAt() {}, grow: () => null };
  if (!cine || !track) return none;

  const frame = $('[data-cine-frame]', cine);
  const image = $('[data-cine-img]', cine);
  const shade = $('[data-cine-shade]', cine);
  const lines = $$('.cine__words', cine);
  const num = $('[data-cine-num]', cine);
  const name = $('[data-cine-name]', cine);
  const go = $('[data-cine-go]', cine);

  /* ---------- The counter: one business after another ---------- */

  let index = 0;
  let counting = null;
  let visible = true;
  function nextName() {
    index = (index + 1) % NAMES.length;
    const apply = () => {
      num.textContent = String(index + 1).padStart(2, '0');
      name.textContent = NAMES[index];
    };
    if (motionOK) {
      gsap.timeline()
        .to(name, { yPercent: -40, autoAlpha: 0, duration: 0.35, ease: 'power2.in' })
        .add(apply)
        .fromTo(name, { yPercent: 40, autoAlpha: 0 }, { yPercent: 0, autoAlpha: 1, duration: 0.6, ease: EASE.soft });
    } else {
      apply();
    }
    loop();
  }
  function loop() {
    counting?.kill();
    counting = null;
    if (!motionOK || !visible || document.hidden) return;
    counting = gsap.delayedCall(COUNT_SECONDS, nextName);
  }

  /* ---------- "Explore Bloom World": on to the orbit ---------- */

  go.addEventListener('click', () => {
    emit('bloom:navigate');
    const top = track.getBoundingClientRect().top + window.scrollY + (motionOK ? window.innerHeight * (PLAY + 0.05) : cine.offsetHeight);
    scrollToY(top, { duration: 1.8 });
  });

  if (!motionOK) return none;

  /* ---------- Geometry ---------- */

  const geo = { vw: 0, vh: 0, fl: 0, ft: 0, fw: 0, fh: 0, il: 0, it: 0, iw: 0, ih: 0 };
  // The picture's own proportions: it is laid out uncropped, so that at the end it can fill the
  // orbit's arch exactly as the arch's own copy of it does (centred, cover, 10% bleed).
  const ratio = () => (image.naturalWidth && image.naturalHeight ? image.naturalWidth / image.naturalHeight : 1600 / 900);
  const ORB_BLEED = 1.1; // hero.css: .orb__body img is 110% of the arch

  function measure() {
    const vw = cine.clientWidth;
    const vh = cine.clientHeight;
    const to = hero.landing(0);
    const corner = vw < 761 ? 14 : 22;
    // Frame width so that its straight part covers the screen and its rounded foot (which ends
    // up as the arch's small corners) stays below the bottom edge.
    const straight = 1 / ARCH_RATIO - 0.5; // straight part, in widths
    const fw = Math.max(vw * 1.04, (vh * 1.02) / (straight - corner / to.width));
    const fh = fw / ARCH_RATIO;
    const fr = (corner * fw) / to.width;
    const fl = (vw - fw) / 2;
    const ft = vh + fr - fh;
    // The picture covers the screen, uncropped, a little below centre.
    const ar = ratio();
    const iw = Math.max(vw, vh * ar);
    const ih = iw / ar;
    const il = -fl + (vw - iw) / 2;
    const it = -ft + (vh - ih) * 0.62;
    Object.assign(geo, { vw, vh, fl, ft, fw, fh, il, it, iw, ih, to });
    const vars = {
      '--fl': fl, '--ft': ft, '--fw': fw, '--fh': fh, '--fr': fr,
      '--il': il, '--it': it, '--iw': iw, '--ih': ih,
    };
    Object.entries(vars).forEach(([key, value]) => cine.style.setProperty(key, `${value.toFixed(2)}px`));
  }

  /* ---------- The camera ----------
     One number, p, from 0 (the picture fills the screen) to 1 (it has closed into a target arch:
     the front of the orbit, or the loader's arch). The frame zooms about a fixed point, so the
     move reads as a single camera pull-back. The picture inside is scaled just enough to fill
     whatever part of the frame is on screen, so it never shows an edge, and by the end it is
     framed exactly as the orbit's front arch frames the same picture: the hand-over is invisible. */

  const cam = { p: 0, target: null };
  const drift = { d: 0 };
  const ease = gsap.parseEase('power2.inOut');
  const targetFor = (rect) => ({ x: rect.left - geo.fl, y: rect.top - geo.ft, s: rect.width / geo.fw });
  const smooth = (a, b, v) => {
    const t = Math.min(1, Math.max(0, (v - a) / (b - a)));
    return t * t * (3 - 2 * t);
  };
  const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));

  function render() {
    const t = cam.target || targetFor(geo.to);
    const e = ease(cam.p);
    const s = Math.pow(t.s, e);
    const k = (1 - s) / (1 - t.s || 1);
    const x = t.x * k;
    const y = t.y * k;
    gsap.set(frame, { x, y, scale: s, autoAlpha: cam.target ? 1 : 1 - smooth(0.93, 1, cam.p) });

    // The part of the frame on screen, in the frame's own coordinates.
    const ox = geo.fl + x;
    const oy = geo.ft + y;
    const left = Math.max(0, -ox / s);
    const right = Math.min(geo.fw, (geo.vw - ox) / s);
    const top = Math.max(0, -oy / s);
    const bottom = Math.min(geo.fh, (geo.vh - oy) / s);
    // Just enough to fill it: 3% spare for the drift at rest, the arch's own bleed at the end.
    const spare = (1 + 0.03 * (1 - e)) * (1 + (ORB_BLEED - 1) * e);
    const zoom = Math.max((right - left) / geo.iw, (bottom - top) / geo.ih, 1) * spare;
    // Move the picture as little as possible, easing to dead centre by the end (where the
    // arch's own copy is centred). Both ends keep the visible part covered, so all between do.
    const cx = geo.il + geo.iw / 2;
    const cy = geo.it + geo.ih / 2;
    const fitX = (lo, hi) => clamp(drift.d * geo.iw * 0.012 * (1 - e), lo, hi);
    const loX = right - cx - (zoom * geo.iw) / 2;
    const hiX = left - cx + (zoom * geo.iw) / 2;
    const loY = bottom - cy - (zoom * geo.ih) / 2;
    const hiY = top - cy + (zoom * geo.ih) / 2;
    const tx = fitX(loX, hiX) * (1 - e) + ((left + right) / 2 - cx) * e;
    const ty = clamp(0, loY, hiY) * (1 - e) + ((top + bottom) / 2 - cy) * e;
    gsap.set(image, { x: tx, y: ty, scale: zoom });
    gsap.set(shade, { x: tx, y: ty, scale: zoom, autoAlpha: 1 - smooth(0.15, 0.7, cam.p) });
  }

  measure();
  render();
  if (!image.complete) image.addEventListener('load', () => { measure(); render(); }, { once: true });
  ScrollTrigger.addEventListener('refreshInit', measure);
  ScrollTrigger.addEventListener('refresh', render);

  /* ---------- The scroll ---------- */

  let welcomed = false; // the words have made their entrance
  const words = '[data-cine-scroll], [data-cine-lede], [data-cine-go], [data-cine-eyebrow], [data-cine-count]';
  const scrub = gsap.timeline({
    defaults: { ease: 'none', immediateRender: false },
    // Back at the top, the words are always fully there. (Rewinding restores what was there
    // before the scroll first moved them, which can be the entrance's starting point if the
    // page loaded part-way down.)
    onReverseComplete: () => {
      if (!welcomed) return;
      gsap.set(words, { y: 0, autoAlpha: 1 });
      gsap.set(lines, { y: 0, yPercent: 0, autoAlpha: 1 });
    },
    scrollTrigger: {
      trigger: track,
      start: 'top top',
      end: () => `+=${window.innerHeight * PLAY}`,
      scrub: 0.6,
      invalidateOnRefresh: true,
      // The orbit keeps still, Real Estate at the front, until the picture has landed there.
      onLeave: () => {
        cine.classList.add('is-gone');
        hero.release();
      },
      onEnterBack: () => {
        cine.classList.remove('is-gone');
        hero.hold();
      },
      onRefresh: (self) => {
        if (self.progress === 1) hero.release();
      },
      onToggle: (self) => {
        visible = self.isActive || self.progress === 0;
        loop();
      },
    },
  });

  // The tweens start just after 0 so the timeline never touches the words before the
  // loader has brought them in.
  const lift = (amount) => () => -window.innerHeight * amount;
  scrub
    // The words lift away, the big ones fastest, as if the camera rises past them.
    .fromTo('[data-cine-scroll]', { autoAlpha: 1 }, { autoAlpha: 0, duration: 0.08 }, 0.001)
    .fromTo('[data-cine-lede], [data-cine-go]', { y: 0, autoAlpha: 1 }, { y: lift(0.08), autoAlpha: 0, duration: 0.24, stagger: 0.03 }, 0.001)
    .fromTo('[data-cine-eyebrow], [data-cine-count]', { y: 0, autoAlpha: 1 }, { y: lift(0.1), autoAlpha: 0, duration: 0.3 }, 0.02)
    .fromTo(lines, { y: 0 }, { y: (i) => -window.innerHeight * (0.16 + i * 0.1), duration: 0.42, ease: 'power1.in', stagger: 0.02 }, 0.001)
    .fromTo(lines, { autoAlpha: 1 }, { autoAlpha: 0, duration: 0.2, stagger: 0.03 }, 0.2)
    // The picture closes into an arch and settles on the front of the orbit.
    .fromTo(cam, { p: 0 }, { p: 1, duration: 0.94, onUpdate: render }, 0.06);

  // The orbit opens round the picture once it has started to close.
  ScrollTrigger.create({
    trigger: track,
    start: () => `top+=${window.innerHeight * PLAY * 0.32} top`,
    once: true,
    onEnter: () => hero.enter(),
  });

  // A slow drift on the picture while it waits (it fades out of the move as the arch closes).
  // It starts from rest once the welcome has begun, so the loader hands over to a still picture.
  const drifting = gsap.timeline({ paused: true, repeat: -1, defaults: { ease: 'sine.inOut' }, onUpdate: () => { if (cam.p < 0.999) render(); } })
    .to(drift, { d: 1, duration: 7 })
    .to(drift, { d: -1, duration: 14 })
    .to(drift, { d: 0, duration: 7 });

  document.addEventListener('visibilitychange', loop);
  window.addEventListener('resize', () => ScrollTrigger.refresh());

  return {
    /** Entrance of the words, after the loader (or straight away without it). */
    intro() {
      const timeline = gsap.timeline({ paused: true, onComplete: () => { welcomed = true; loop(); } });
      timeline
        .add(() => drifting.play(), 0.6)
        .fromTo('[data-cine-eyebrow]', { autoAlpha: 0, y: 16 }, { autoAlpha: 1, y: 0, duration: 0.9, ease: EASE.soft }, 0.15)
        .fromTo('[data-cine-count]', { autoAlpha: 0, y: 16 }, { autoAlpha: 1, y: 0, duration: 0.9, ease: EASE.soft }, 0.25)
        .fromTo(lines, { yPercent: 110 }, { yPercent: 0, duration: 1.3, stagger: 0.12, ease: EASE.out }, 0.2)
        .fromTo('[data-cine-lede]', { autoAlpha: 0, y: 20 }, { autoAlpha: 1, y: 0, duration: 0.9, ease: EASE.soft }, 0.7)
        .fromTo('[data-cine-go]', { autoAlpha: 0, y: 20 }, { autoAlpha: 1, y: 0, duration: 0.9, ease: EASE.soft }, 0.8)
        .fromTo('[data-cine-scroll]', { autoAlpha: 0 }, { autoAlpha: 1, duration: 1 }, 1.1);
      return timeline;
    },
    /** Shrink the picture into a small arch at rect (the loader's centre arch), ready to grow. */
    placeAt(rect) {
      cam.target = targetFor(rect);
      cam.p = 1;
      render();
    },
    /** The loader's arch grows into the full-screen picture: the scroll transition in reverse. */
    grow() {
      return gsap.to(cam, {
        p: 0, duration: 1.7, ease: 'power1.inOut', onUpdate: render,
        onComplete: () => {
          cam.target = null;
          render();
        },
      });
    },
  };
}
