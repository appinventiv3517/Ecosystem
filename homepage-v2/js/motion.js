// Shared motion: loader, header state, scroll reveals, counters and parallax.
// Everything here only adds polish: content is final in the HTML without it.

const root = document.documentElement;
export const motionOK = root.classList.contains('motion');
const gsap = window.gsap;
const ScrollTrigger = window.ScrollTrigger;
export const canScrub = motionOK && Boolean(gsap && ScrollTrigger);
if (canScrub) gsap.registerPlugin(ScrollTrigger);

/** Loader: hold the burgundy curtain until the hero photograph has decoded (0.7 s to 2.2 s). */
export function initLoader() {
  if (!motionOK) { root.classList.add('is-ready'); return; }
  const img = document.querySelector('[data-hero-img]');
  const started = performance.now();
  const ready = img && img.decode ? img.decode().catch(() => {}) : Promise.resolve();
  const cap = new Promise((r) => setTimeout(r, 2200));
  Promise.race([ready, cap]).then(() => {
    const wait = Math.max(0, 700 - (performance.now() - started));
    setTimeout(() => {
      root.classList.remove('is-loading');
      root.classList.add('is-ready');
      if (canScrub) setTimeout(() => ScrollTrigger.refresh(), 1100);
    }, wait);
  });
}

/** Header: the cream backdrop fades in once the hero has scrolled under it. Size never changes. */
export function initHeader() {
  const hero = document.querySelector('.hero');
  if (!hero) return;
  const io = new IntersectionObserver(([e]) => {
    root.classList.toggle('is-scrolled', !e.isIntersecting);
  }, { rootMargin: '-80px 0px 0px 0px' });
  io.observe(hero);
}

/** Staggered reveals and count-ups as sections enter the viewport. */
export function initReveals() {
  document.querySelectorAll('[data-lines], .hero__title').forEach((el) => {
    el.querySelectorAll('.line > span').forEach((s, i) => s.style.setProperty('--i', i));
  });
  document.querySelectorAll('.rail, .news__list, .svc').forEach((list) => {
    [...list.children].forEach((c, i) => c.style.setProperty('--i', Math.min(i, 4)));
  });
  if (!motionOK) return;

  const targets = document.querySelectorAll('[data-lines], [data-reveal], [data-mask], .rail, .news__grid, .svc');
  const revealer = new IntersectionObserver((entries) => {
    entries.forEach((e) => {
      if (!e.isIntersecting) return;
      e.target.classList.add('in');
      revealer.unobserve(e.target);
    });
  }, { threshold: 0.12, rootMargin: '0px 0px -6% 0px' });
  targets.forEach((t) => revealer.observe(t));

  const counter = new IntersectionObserver((entries) => {
    entries.forEach((e) => {
      if (!e.isIntersecting) return;
      counter.unobserve(e.target);
      countUp(e.target);
    });
  }, { threshold: 0.6 });
  document.querySelectorAll('[data-count]').forEach((el) => counter.observe(el));
}

function countUp(el) {
  const end = Number(el.dataset.count);
  const suffix = el.dataset.suffix || '';
  const dur = 1600;
  const t0 = performance.now();
  const tick = (now) => {
    const p = Math.min(1, (now - t0) / dur);
    const v = Math.round(end * (1 - Math.pow(1 - p, 3)));
    el.textContent = v.toLocaleString('en-US') + (p === 1 ? suffix : '');
    if (p < 1) requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
}

/** Subtle parallax on the large photographs (scrubbed, transform only). */
export function initParallax() {
  if (!canScrub) return;
  gsap.to('.hero__media', { yPercent: 8, ease: 'none', scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: true } });
  gsap.to('.hero__content', { y: -80, opacity: 0.2, ease: 'none', scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: true } });
  document.querySelectorAll('[data-parallax-img]').forEach((img) => {
    gsap.fromTo(img, { yPercent: -5 }, { yPercent: 5, ease: 'none', scrollTrigger: { trigger: img.parentElement, start: 'top bottom', end: 'bottom top', scrub: true } });
  });
  if (document.fonts) document.fonts.ready.then(() => ScrollTrigger.refresh());
}

export { ScrollTrigger };
