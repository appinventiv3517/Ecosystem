// One toast for every "this lives outside the prototype" moment.

import { $ } from '../lib/dom.js';

let timer = 0;

export function showToast(message, duration = 4600) {
  const toast = $('[data-toast]');
  if (!toast) return;
  $('[data-toast-text]', toast).textContent = message;
  toast.hidden = false;
  // Force a style flush so the transition runs from the hidden state.
  void toast.offsetWidth;
  toast.classList.add('is-visible');
  clearTimeout(timer);
  timer = setTimeout(() => {
    toast.classList.remove('is-visible');
    timer = setTimeout(() => {
      toast.hidden = true;
    }, 650);
  }, duration);
}

/** Destinations that belong to the full site get clear feedback instead of a dead link. */
export function demoDestination(label, page) {
  // Pages of the main site (one domain, no subdomains) name their planned address.
  if (page) showToast(`“${label}” has its own page on the main Bloom site, at ${page}. This prototype covers the homepage only.`);
  else showToast(`“${label}” opens on the full Bloom site. This prototype covers the homepage only.`);
}
