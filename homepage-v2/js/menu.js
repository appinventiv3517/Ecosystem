// Full-screen menu: burgundy panel slides down, links rise in one after another,
// the photograph on the right follows the link in focus.

export function initMenu() {
  const menu = document.querySelector('[data-menu]');
  const toggle = document.querySelector('[data-menu-toggle]');
  const label = document.querySelector('[data-menu-label]');
  const photo = document.querySelector('[data-menu-photo]');
  if (!menu || !toggle) return;
  const root = document.documentElement;
  const outside = [document.querySelector('main'), document.querySelector('footer')];
  let closeTimer;

  menu.querySelectorAll('.menu__list li').forEach((li, i) => li.firstElementChild.style.setProperty('--i', i));

  const open = () => {
    clearTimeout(closeTimer);
    menu.hidden = false;
    requestAnimationFrame(() => requestAnimationFrame(() => menu.classList.add('is-open')));
    root.classList.add('menu-open');
    toggle.setAttribute('aria-expanded', 'true');
    label.textContent = 'Close menu';
    outside.forEach((el) => el && (el.inert = true));
    setTimeout(() => menu.querySelector('.menu__list a')?.focus({ preventScroll: true }), 400);
  };
  const close = (returnFocus) => {
    menu.classList.remove('is-open');
    root.classList.remove('menu-open');
    toggle.setAttribute('aria-expanded', 'false');
    label.textContent = 'Open menu';
    outside.forEach((el) => el && (el.inert = false));
    closeTimer = setTimeout(() => { menu.hidden = true; }, 820);
    if (returnFocus) toggle.focus();
  };

  toggle.addEventListener('click', () => (menu.classList.contains('is-open') ? close(true) : open()));
  document.querySelectorAll('[data-menu-open]').forEach((b) => b.addEventListener('click', open));
  menu.addEventListener('click', (e) => { if (e.target.closest('a')) close(false); });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && menu.classList.contains('is-open')) close(true); });

  let swapTimer;
  const show = (src) => {
    if (!photo || !src || photo.getAttribute('src') === src) return;
    clearTimeout(swapTimer);
    photo.classList.add('is-swapping');
    swapTimer = setTimeout(() => {
      photo.src = src;
      const done = () => photo.classList.remove('is-swapping');
      if (photo.complete) requestAnimationFrame(done); else photo.onload = done;
    }, 260);
  };
  menu.querySelectorAll('[data-menu-img]').forEach((a) => {
    const src = a.dataset.menuImg;
    a.addEventListener('mouseenter', () => show(src));
    a.addEventListener('focus', () => show(src));
  });
}
