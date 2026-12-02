// Shared motion: loader, pin mode, header and section pill, scroll progress, reveals, counters.
// Content is final in the HTML; everything here is polish on top.

const root = document.documentElement;
export const motionOK = root.classList.contains('motion');
export const gsap = window.gsap;
export const ScrollTrigger = window.ScrollTrigger;
export const canScrub = motionOK && Boolean(gsap && ScrollTrigger);
if (canScrub) gsap.registerPlugin(ScrollTrigger);

/** Pinned (sticky, scroll-driven) stages only on wide screens with motion allowed. */
const wide = matchMedia('(min-width: 900px)');
export const isPinned = () => root.classList.contains('pin');
export function initPinMode(onChange) {
  const apply = () => {
    root.classList.toggle('pin', canScrub && wide.matches);
    onChange.forEach((fn) => fn());
    if (canScrub) ScrollTrigger.refresh();
  };
  wide.addEventListener('change', apply);
  apply();
}

/** Loader: hold the burgundy screen until the hero photograph has decoded (0.7 s to 2.2 s). */
export function initLoader() {
  if (!motionOK) { root.classList.add('is-ready'); return; }
  const img = document.querySelector('[data-hero-img]');
  const t0 = performance.now();
  const ready = img && img.decode ? img.decode().catch(() => {}) : Promise.resolve();
  Promise.race([ready, new Promise((r) => setTimeout(r, 2200))]).then(() => {
    setTimeout(() => {
      root.classList.remove('is-loading');
      root.classList.add('is-ready');
      if (canScrub) setTimeout(() => ScrollTrigger.refresh(), 1100);
    }, Math.max(0, 700 - (performance.now() - t0)));
  });
}

/** One passive scroll listener: reading progress, header state, section pill visibility. */
export function initChrome() {
  const bar = document.querySelector('[data-progress]');
  let raf = 0;
  const update = () => {
    raf = 0;
    const y = window.scrollY;
    const max = document.documentElement.scrollHeight - window.innerHeight;
    bar.style.transform = `scaleX(${max > 0 ? y / max : 0})`;
    root.classList.toggle('is-scrolled', y > window.innerHeight * 0.45);
    root.classList.toggle('show-now', y > window.innerHeight * 0.95);
  };
  window.addEventListener('scroll', () => { if (!raf) raf = requestAnimationFrame(update); }, { passive: true });
  window.addEventListener('resize', update, { passive: true });
  update();

  // The section pill names the section crossing the middle of the screen.
  const label = document.querySelector('[data-now-label]');
  const io = new IntersectionObserver((entries) => {
    entries.forEach((e) => {
      if (!e.isIntersecting) return;
      const name = e.target.dataset.nowName;
      if (label.textContent === name) return;
      label.style.opacity = 0;
      setTimeout(() => { label.textContent = name; label.style.opacity = 1; }, 200);
    });
  }, { rootMargin: '-50% 0px -50% 0px' });
  document.querySelectorAll('[data-now-name]').forEach((s) => io.observe(s));
}

/** Masked line reveals, fades and count-ups as elements enter the viewport. */
export function initReveals() {
  document.querySelectorAll('[data-lines], .hero__title').forEach((el) => {
    el.querySelectorAll('.line > span').forEach((s, i) => s.style.setProperty('--i', i));
  });
  document.querySelectorAll('.htrack').forEach((list) => {
    [...list.children].forEach((c, i) => c.style.setProperty('--i', Math.min(i, 4)));
  });
  if (!motionOK) return;
  const revealer = new IntersectionObserver((entries) => {
    entries.forEach((e) => {
      if (!e.isIntersecting) return;
      e.target.classList.add('in');
      revealer.unobserve(e.target);
    });
  }, { threshold: 0.12, rootMargin: '0px 0px -6% 0px' });
  document.querySelectorAll('[data-lines], [data-reveal], [data-mask], .htrack').forEach((t) => revealer.observe(t));

  const counter = new IntersectionObserver((entries) => {
    entries.forEach((e) => {
      if (!e.isIntersecting) return;
      counter.unobserve(e.target);
      const el = e.target;
      const end = Number(el.dataset.count);
      const suffix = el.dataset.suffix || '';
      const t0 = performance.now();
      const tick = (now) => {
        const p = Math.min(1, (now - t0) / 1600);
        el.textContent = Math.round(end * (1 - Math.pow(1 - p, 3))).toLocaleString('en-US') + (p === 1 ? suffix : '');
        if (p < 1) requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
    });
  }, { threshold: 0.6 });
  document.querySelectorAll('[data-count]').forEach((el) => counter.observe(el));
}
