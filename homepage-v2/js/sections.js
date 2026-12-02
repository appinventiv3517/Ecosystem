// Section behaviour: property search, communities map, e-services, newsletter, notices.

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];

/* ---------- Toast for destinations outside this prototype ---------- */
let toastTimer;
export function toast(text) {
  const box = $('[data-toast-box]');
  box.textContent = text;
  box.classList.add('is-on');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => box.classList.remove('is-on'), 2800);
}

/* ---------- Real Estate search ---------- */
export function setMode(mode) {
  const input = $(`#mode-${mode}`);
  if (input) input.checked = true;
}
export function initSearch() {
  const form = $('[data-search]');
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const params = new URLSearchParams();
    for (const [k, v] of new FormData(form)) if (v) params.set(k, String(v).toLowerCase());
    $('[data-search-note]').textContent = `Prototype result: this opens /find-a-home?${params} once listings are connected.`;
  });
}

/* ---------- Communities map ---------- */
const PLACES = [
  { place: 'Zayed City · Abu Dhabi', name: 'Bloom Living', img: 'community-zayed-city-card-560', slug: 'zayed-city' },
  { place: 'Saadiyat Island · Abu Dhabi', name: 'Park View, Soho Square', img: 'community-saadiyat-card-560', slug: 'saadiyat-island' },
  { place: 'Al Bateen · Abu Dhabi', name: 'Bloom Marina', img: 'community-al-bateen-card-560', slug: 'al-bateen-marina' },
  { place: 'Eastern Mangrove Corniche · Abu Dhabi', name: 'Bloom Gardens, Faya, Aldhay', img: 'community-eastern-mangrove-card-560', slug: 'eastern-mangrove-corniche' },
  { place: 'Jumeirah Village Circle · Dubai', name: 'Bloom Towers, Bloom Heights', img: 'community-jvc-card-560', slug: 'jumeirah-village-circle' },
];
let pinCurrent = 0;
export function setPin(i) {
  if (i === pinCurrent) return;
  pinCurrent = i;
  $$('[data-pin]').forEach((p, j) => p.classList.toggle('is-on', j === i));
  $$('[data-pin-go]').forEach((b, j) => b.setAttribute('aria-pressed', String(j === i)));
  const card = $('.map__card');
  const d = PLACES[i];
  card.classList.add('is-swapping');
  setTimeout(() => {
    $('[data-map-img]').src = `assets/img/${d.img}.webp`;
    $('[data-map-place]').textContent = d.place;
    $('[data-map-name]').textContent = d.name;
    $('[data-map-link]').dataset.community = d.slug;
    card.classList.remove('is-swapping');
  }, 280);
}
export function initMap() {
  $$('[data-pin]').forEach((p) => {
    const i = Number(p.dataset.pin);
    p.addEventListener('click', () => setPin(i));
    p.addEventListener('mouseenter', () => setPin(i));
  });
  $$('[data-pin-go]').forEach((b) => {
    const i = Number(b.dataset.pinGo);
    b.addEventListener('click', () => setPin(i));
    b.addEventListener('mouseenter', () => setPin(i));
  });
}

/* ---------- E-Services ---------- */
export function setService(i) {
  $$('[data-svc]').forEach((t, j) => { t.classList.toggle('is-on', j === i); t.setAttribute('aria-pressed', String(j === i)); });
  $$('.scr').forEach((s, j) => s.classList.toggle('is-on', j === i));
}
export function initServices() {
  $$('[data-svc]').forEach((t, i) => {
    t.addEventListener('click', () => setService(i));
    t.addEventListener('mouseenter', () => setService(i));
  });
  setService(0);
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
