// Section behaviour: property search, communities rail, business rail, story timeline, e-services.
import { canScrub, ScrollTrigger } from './motion.js';

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];

/* ---------- Toast for destinations outside this prototype ---------- */
let toastTimer;
export function toast(text) {
  const box = $('[data-toast-box]');
  if (!box) return;
  box.textContent = text;
  box.classList.add('is-on');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => box.classList.remove('is-on'), 2800);
}

/* ---------- Real Estate: Buy / Rent and search ---------- */
const FACTS = {
  buy: ['6,500+', 'residential units delivered'],
  rent: ['1,000+', 'residential units in the leasing portfolio'],
};
export function setMode(mode) {
  const input = $(`#mode-${mode}`);
  if (input && !input.checked) { input.checked = true; }
  $$('[data-mode-img]').forEach((img) => img.classList.toggle('is-on', img.dataset.modeImg === mode));
  const [num, text] = FACTS[mode] || FACTS.buy;
  const n = $('[data-fact-num]'); const t = $('[data-fact-text]');
  if (n) n.textContent = num;
  if (t) t.textContent = text;
}
export function initSearch() {
  const form = $('[data-search]');
  if (!form) return;
  form.addEventListener('change', (e) => { if (e.target.name === 'mode') setMode(e.target.value); });
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const d = new FormData(form);
    const params = new URLSearchParams();
    for (const [k, v] of d) if (v) params.set(k, String(v).toLowerCase());
    const note = $('[data-search-note]');
    note.textContent = `Prototype result: this opens /find-a-home?${params.toString()} once listings are connected.`;
  });
}

/* ---------- Communities rail: native scroll, synced counter ---------- */
export function initRail() {
  const rail = $('[data-rail]');
  if (!rail) return;
  const cards = $$('[data-card]', rail);
  const now = $('[data-rail-now]'); const fill = $('[data-rail-fill]');
  const prev = $('[data-rail-prev]'); const next = $('[data-rail-next]');
  const step = () => (cards[1] ? cards[1].offsetLeft - cards[0].offsetLeft : rail.clientWidth);
  let raf = 0;
  const sync = () => {
    raf = 0;
    const max = rail.scrollWidth - rail.clientWidth;
    let i = Math.round(rail.scrollLeft / step());
    if (rail.scrollLeft >= max - 4) i = cards.length - 1;
    i = Math.max(0, Math.min(cards.length - 1, i));
    now.textContent = String(i + 1).padStart(2, '0');
    fill.style.transform = `scaleX(${(i + 1) / cards.length})`;
    prev.disabled = rail.scrollLeft <= 4;
    next.disabled = rail.scrollLeft >= max - 4;
  };
  rail.addEventListener('scroll', () => { if (!raf) raf = requestAnimationFrame(sync); }, { passive: true });
  const go = (dir) => rail.scrollBy({ left: dir * step(), behavior: 'smooth' });
  prev.addEventListener('click', () => go(-1));
  next.addEventListener('click', () => go(1));
  rail.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowRight') { e.preventDefault(); go(1); }
    if (e.key === 'ArrowLeft') { e.preventDefault(); go(-1); }
  });
  window.addEventListener('resize', sync, { passive: true });
  sync();
}

/* ---------- What we do: the category rail follows the business in view ---------- */
export function initBusinesses() {
  const links = $$('[data-rail-link]');
  if (!links.length) return;
  const io = new IntersectionObserver((entries) => {
    entries.forEach((e) => {
      if (!e.isIntersecting) return;
      links.forEach((a) => a.classList.toggle('is-active', a.dataset.railLink === e.target.id));
    });
  }, { rootMargin: '-45% 0px -45% 0px' });
  $$('[data-biz]').forEach((b) => io.observe(b));
}

/* ---------- Our story: pinned on desktop and driven by scroll; tap and swipe elsewhere ---------- */
export function initStory() {
  const story = $('[data-story]');
  if (!story) return;
  const figs = $$('[data-chapter]', story);
  const imgs = $$('.story__media img', story);
  const tabs = $$('[data-chapter-go]', story);
  const fill = $('[data-story-fill]', story);
  const n = figs.length;
  let current = 0;
  const wide = matchMedia('(min-width: 900px)');
  const pinned = () => canScrub && wide.matches;

  const set = (i) => {
    i = Math.max(0, Math.min(n - 1, i));
    if (i !== current || !figs[i].classList.contains('is-on')) {
      current = i;
      figs.forEach((f, j) => { f.classList.toggle('is-on', j === i); f.classList.toggle('is-before', j < i); f.setAttribute('aria-hidden', j === i ? 'false' : 'true'); });
      imgs.forEach((im, j) => im.classList.toggle('is-on', j === i));
      tabs.forEach((t, j) => { t.setAttribute('aria-selected', String(j === i)); t.tabIndex = j === i ? 0 : -1; });
      tabs[i].scrollIntoView({ block: 'nearest', inline: 'nearest' });
    }
    if (!pinned()) fill.style.transform = `scaleX(${(i + 1) / n})`;
  };

  const applyPin = () => {
    story.classList.toggle('story--pin', pinned());
    if (canScrub) ScrollTrigger.refresh();
    set(current);
  };
  if (canScrub) {
    ScrollTrigger.create({
      trigger: story, start: 'top top', end: 'bottom bottom',
      onUpdate: (self) => {
        if (!pinned()) return;
        fill.style.transform = `scaleX(${self.progress})`;
        set(Math.min(n - 1, Math.floor(self.progress * n)));
      },
    });
  }
  wide.addEventListener('change', applyPin);
  applyPin();

  tabs.forEach((t, i) => {
    t.addEventListener('click', () => {
      if (pinned()) {
        const top = story.getBoundingClientRect().top + window.scrollY;
        const travel = story.offsetHeight - window.innerHeight;
        window.scrollTo({ top: top + travel * ((i + 0.5) / n), behavior: 'smooth' });
      } else set(i);
    });
    t.addEventListener('keydown', (e) => {
      const d = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0;
      if (!d) return;
      e.preventDefault();
      const j = Math.max(0, Math.min(n - 1, i + d));
      tabs[j].focus(); tabs[j].click();
    });
  });

  // Swipe between chapters on touch screens (not pinned there).
  let x0 = null;
  const body = $('.story__body', story);
  body.addEventListener('pointerdown', (e) => { x0 = e.clientX; }, { passive: true });
  body.addEventListener('pointerup', (e) => {
    if (x0 === null || pinned()) return;
    const dx = e.clientX - x0; x0 = null;
    if (Math.abs(dx) > 50) set(current + (dx < 0 ? 1 : -1));
  }, { passive: true });
}

/* ---------- E-Services: the phone shows the service chosen ---------- */
export function setService(i) {
  const tabs = $$('[data-svc]');
  const screens = $$('.screen');
  if (!tabs[i]) return;
  tabs.forEach((t, j) => { t.setAttribute('aria-selected', String(j === i)); t.tabIndex = j === i ? 0 : -1; });
  screens.forEach((s, j) => s.classList.toggle('is-on', j === i));
}
export function initServices() {
  const tabs = $$('[data-svc]');
  tabs.forEach((t, i) => {
    t.addEventListener('click', () => setService(i));
    t.addEventListener('keydown', (e) => {
      const d = e.key === 'ArrowDown' ? 1 : e.key === 'ArrowUp' ? -1 : 0;
      if (!d) return;
      e.preventDefault();
      const j = (i + d + tabs.length) % tabs.length;
      tabs[j].focus(); setService(j);
    });
  });
  setService(0);
}

/* ---------- Newsletter (prototype: nothing is sent) ---------- */
export function initNewsletter() {
  const form = $('[data-newsletter]');
  if (!form) return;
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const note = $('[data-newsletter-note]');
    const ok = form.email.validity.valid && form.email.value;
    note.textContent = ok ? 'Thank you. This prototype does not send anything yet.' : 'Please enter a valid email address.';
  });
}
