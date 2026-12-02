// Section behaviour: hero quick search, property search, communities rail, domain rail,
// the review aid (Brief check), newsletter and notices.

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const root = document.documentElement;

/* ---------- Notices for destinations outside this prototype ---------- */
let toastTimer;
export function toast(text) {
  const box = $('[data-toast-box]');
  box.textContent = text;
  box.classList.add('is-on');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => box.classList.remove('is-on'), 3000);
}

/* ---------- Real Estate search ---------- */
export function setMode(mode) {
  const input = $(`#mode-${mode}`);
  if (input) input.checked = true;
}
function report() {
  const params = new URLSearchParams();
  for (const [k, v] of new FormData($('[data-search]'))) if (v) params.set(k, String(v).toLowerCase());
  $('[data-search-note]').textContent = `Prototype result: this opens /find-a-home?${params} once listings are connected.`;
}
export function initSearch() {
  $('[data-search]').addEventListener('submit', (e) => { e.preventDefault(); report(); });
  // The hero's quick search fills the full search in section 01 and runs it.
  $('[data-dock]').addEventListener('submit', (e) => {
    e.preventDefault();
    setMode($('#dock-rent').checked ? 'rent' : 'buy');
    $('#search-community').value = $('#dock-community').value;
    report();
    $('#search').scrollIntoView({ behavior: 'smooth', block: 'center' });
  });
}

/* ---------- Communities rail: native scroll, counter and arrows ---------- */
export function initRail() {
  const rail = $('[data-rail]');
  const cards = [...rail.children];
  const now = $('[data-rail-now]');
  const prev = $('[data-rail-prev]');
  const next = $('[data-rail-next]');
  const step = () => cards[1].offsetLeft - cards[0].offsetLeft;
  let raf = 0;
  const sync = () => {
    raf = 0;
    const max = rail.scrollWidth - rail.clientWidth;
    let i = Math.round(rail.scrollLeft / step());
    if (rail.scrollLeft >= max - 4) i = cards.length - 1;
    now.textContent = String(Math.max(0, Math.min(cards.length - 1, i)) + 1).padStart(2, '0');
    prev.disabled = rail.scrollLeft <= 4;
    next.disabled = rail.scrollLeft >= max - 4;
  };
  rail.addEventListener('scroll', () => { if (!raf) raf = requestAnimationFrame(sync); }, { passive: true });
  prev.addEventListener('click', () => rail.scrollBy({ left: -step(), behavior: 'smooth' }));
  next.addEventListener('click', () => rail.scrollBy({ left: step(), behavior: 'smooth' }));
  rail.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowRight') { e.preventDefault(); next.click(); }
    if (e.key === 'ArrowLeft') { e.preventDefault(); prev.click(); }
  });
  window.addEventListener('resize', sync, { passive: true });
  sync();
}

/* ---------- Domain rail: appears across the seven business sections and marks the one in view ---------- */
export function initDomainRail() {
  const links = $$('[data-dn]');
  const ids = links.map((a) => a.dataset.dn);
  const sections = ids.map((id) => document.getElementById(id));
  const visible = new Set();
  const io = new IntersectionObserver((entries) => {
    entries.forEach((e) => (e.isIntersecting ? visible.add(e.target.id) : visible.delete(e.target.id)));
    root.classList.toggle('in-domains', visible.size > 0);
    const current = ids.find((id) => visible.has(id));
    if (current) links.forEach((a) => a.classList.toggle('is-on', a.dataset.dn === current));
    const dark = ['hospitality', 'facilities'].includes(current);
    $('[data-domnav]').parentElement.classList.toggle('on-dark', dark);
  }, { rootMargin: '-45% 0px -45% 0px' });
  sections.forEach((s) => io.observe(s));
}

/* ---------- Review aid: the brief, the client feedback and the section map ---------- */
export function initBrief() {
  const panel = $('[data-brief]');
  const toggle = $('[data-brief-toggle]');
  let timer;
  const open = () => {
    clearTimeout(timer);
    panel.hidden = false;
    requestAnimationFrame(() => requestAnimationFrame(() => panel.classList.add('is-open')));
    root.classList.add('show-map');
    toggle.setAttribute('aria-expanded', 'true');
  };
  const close = () => {
    panel.classList.remove('is-open');
    root.classList.remove('show-map');
    toggle.setAttribute('aria-expanded', 'false');
    timer = setTimeout(() => { panel.hidden = true; }, 500);
  };
  toggle.addEventListener('click', () => (panel.classList.contains('is-open') ? close() : open()));
  $('[data-brief-close]').addEventListener('click', close);
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && panel.classList.contains('is-open')) close(); });
}

/* ---------- Newsletter (prototype: nothing is sent) ---------- */
export function initNewsletter() {
  const form = $('[data-newsletter]');
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const ok = form.email.validity.valid && form.email.value;
    $('[data-newsletter-note]').textContent = ok ? 'Thank you. This prototype does not send anything yet.' : 'Please enter a valid email address.';
  });
}
