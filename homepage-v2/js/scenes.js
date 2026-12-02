// Scroll-driven scenes: hero card, horizontal rails, What we do, statement and tilted photo.
// Every scene works without pinning: rails swipe natively, panels stack, nothing stays hidden.
import { gsap, ScrollTrigger, canScrub, isPinned } from './motion.js';

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const scrollToY = (y) => window.scrollTo({ top: y, behavior: 'smooth' });
const topOf = (el) => el.getBoundingClientRect().top + window.scrollY;

/* ---------- Hero: the photograph shrinks into a rounded card ---------- */
export function initHero() {
  if (!canScrub) return;
  const hero = $('[data-hero]');
  const tl = gsap.timeline({ scrollTrigger: { trigger: hero, start: 'top top', end: 'bottom bottom', scrub: 0.6 } });
  tl.to('[data-hero-card]', { scale: 0.8, ease: 'none', duration: 1 }, 0)
    .to('[data-hero-content]', { opacity: 0, y: -60, ease: 'none', duration: 0.6 }, 0)
    .to('.hero__nav', { opacity: 0, ease: 'none', duration: 0.4 }, 0)
    .to('[data-hero-caption]', { opacity: 1, ease: 'none', duration: 0.3 }, 0.7);
}

/* ---------- Horizontal rails: pinned and scrubbed on wide screens, native swipe elsewhere ---------- */
function hscroll(section, onIndex) {
  const viewport = $('[data-hviewport]', section);
  const track = $('[data-htrack]', section);
  const items = $$('[data-hitem]', section);
  const n = items.length;
  let shift = 0;
  let current = -1;
  const report = (i, p) => { if (i !== current) { current = i; onIndex(i, p); } else onIndex(i, p, true); };

  const layout = () => {
    if (isPinned()) {
      shift = Math.max(0, track.scrollWidth - viewport.clientWidth);
      section.style.height = `${window.innerHeight + shift}px`;
    } else {
      section.style.height = '';
      gsap && gsap.set(track, { x: 0 });
    }
  };

  if (canScrub) {
    gsap.to(track, {
      x: () => (isPinned() ? -shift : 0), ease: 'none',
      scrollTrigger: {
        trigger: section, start: 'top top', end: 'bottom bottom', scrub: 0.6, invalidateOnRefresh: true,
        onRefreshInit: layout,
        onUpdate: (self) => { if (isPinned()) report(Math.round(self.progress * (n - 1)), self.progress); },
      },
    });
  }

  let raf = 0;
  viewport.addEventListener('scroll', () => {
    if (raf || isPinned()) return;
    raf = requestAnimationFrame(() => {
      raf = 0;
      const max = viewport.scrollWidth - viewport.clientWidth;
      const p = max > 0 ? viewport.scrollLeft / max : 0;
      report(Math.round(p * (n - 1)), p);
    });
  }, { passive: true });

  const go = (i) => {
    i = Math.max(0, Math.min(n - 1, i));
    if (isPinned()) {
      scrollToY(topOf(section) + (shift * i) / (n - 1) + 2);
    } else {
      const edge = parseFloat(getComputedStyle(track).paddingLeft) || 0;
      viewport.scrollTo({ left: items[i].offsetLeft - edge, behavior: 'smooth' });
    }
  };
  viewport.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowRight') { e.preventDefault(); go(current + 1); }
    if (e.key === 'ArrowLeft') { e.preventDefault(); go(current - 1); }
  });
  report(0, 0);
  return { go, layout, get current() { return current; } };
}

export function initProperties() {
  const section = $('#properties');
  const now = $('[data-hnow]', section);
  const dashes = $$('[data-hdash] i', section);
  const prev = $('[data-hprev]', section);
  const next = $('[data-hnext]', section);
  const rail = hscroll(section, (i) => {
    now.textContent = String(i + 1).padStart(2, '0');
    dashes.forEach((d, j) => d.classList.toggle('is-on', j <= i));
    prev.disabled = i === 0;
    next.disabled = i === dashes.length - 1;
  });
  prev.addEventListener('click', () => rail.go(rail.current - 1));
  next.addEventListener('click', () => rail.go(rail.current + 1));
  return rail.layout;
}

export function initStory() {
  const section = $('[data-story]');
  const ghost = $('[data-story-ghost]', section);
  const fill = $('[data-story-fill]', section);
  const years = $$('[data-hgo]', section);
  const rail = hscroll(section, (i, p, same) => {
    fill.style.transform = `scaleX(${isPinned() ? p : i / (years.length - 1)})`;
    if (same) return;
    years.forEach((b, j) => b.setAttribute('aria-current', String(j === i)));
    ghost.style.opacity = 0;
    setTimeout(() => { ghost.textContent = years[i].textContent; ghost.style.opacity = 1; }, 200);
  });
  years.forEach((b, i) => b.addEventListener('click', () => rail.go(i)));
  return rail.layout;
}

/* ---------- What we do: pinned stage; scrolling moves through the seven businesses ---------- */
let wwdGo = () => {};
export const goBusiness = (i) => wwdGo(i);
export function initBusinesses() {
  const section = $('[data-wwd]');
  const panels = $$('[data-biz]', section);
  const tabs = $$('[data-wwd-go]', section);
  const now = $('[data-wwd-now]', section);
  const fill = $('[data-wwd-fill]', section);
  const n = panels.length;
  let current = 0;
  const set = (i) => {
    if (i === current) return;
    current = i;
    panels.forEach((p, j) => p.classList.toggle('is-on', j === i));
    tabs.forEach((t, j) => (j === i ? t.setAttribute('aria-current', 'true') : t.removeAttribute('aria-current')));
    now.textContent = String(i + 1).padStart(2, '0');
    fill.style.transform = `scaleX(${(i + 1) / n})`;
  };
  if (canScrub) {
    ScrollTrigger.create({
      trigger: section, start: 'top top', end: 'bottom bottom',
      onUpdate: (self) => { if (isPinned()) set(Math.min(n - 1, Math.floor(self.progress * n))); },
    });
  }
  wwdGo = (i) => {
    if (!isPinned()) { panels[i].scrollIntoView({ behavior: 'smooth', block: 'start' }); return; }
    const travel = section.offsetHeight - window.innerHeight;
    scrollToY(topOf(section) + travel * ((i + 0.5) / n));
  };
  tabs.forEach((t, i) => t.addEventListener('click', () => wwdGo(i)));
}

/* ---------- Who we are: words fill in as you read; the photograph straightens ---------- */
export function initStatement() {
  const el = $('[data-words]');
  if (!el || !canScrub) return;
  const wrap = (node) => {
    [...node.childNodes].forEach((c) => {
      if (c.nodeType === 3) {
        const frag = document.createDocumentFragment();
        c.textContent.split(/(\s+)/).forEach((part) => {
          if (!part) return;
          if (/^\s+$/.test(part)) { frag.append(part); return; }
          const s = document.createElement('span');
          s.className = 'w';
          s.textContent = part;
          frag.append(s);
        });
        c.replaceWith(frag);
      } else if (c.nodeType === 1) wrap(c);
    });
  };
  el.setAttribute('aria-label', el.textContent);
  wrap(el);
  el.classList.add('is-split');
  gsap.to($$('.w', el), { opacity: 1, ease: 'none', stagger: 0.1, scrollTrigger: { trigger: el, start: 'top 78%', end: 'bottom 42%', scrub: 0.5 } });
  gsap.fromTo('[data-tilt]', { rotate: -6, y: 60 }, { rotate: 0, y: 0, ease: 'none', scrollTrigger: { trigger: '[data-tilt]', start: 'top bottom', end: 'center 55%', scrub: 0.6 } });
}
