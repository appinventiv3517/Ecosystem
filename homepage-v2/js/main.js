// Bloom World homepage entry point.
window.bloomBooted = true;

import { initLoader, initHeader, initReveals, initParallax } from './motion.js';
import { initMenu } from './menu.js';
import { initSearch, initRail, initBusinesses, initStory, initServices, initNewsletter, setMode, setService, toast } from './sections.js';

initLoader();
initHeader();
initReveals();
initMenu();
initSearch();
initRail();
initBusinesses();
initStory();
initServices();
initNewsletter();
initParallax();

// One click router for cross-section links: presets for the search, services and planned pages.
document.addEventListener('click', (e) => {
  const el = e.target.closest('[data-toast], [data-mode], [data-community], [data-service]');
  if (!el) return;
  if (el.dataset.toast) { e.preventDefault(); toast(el.dataset.toast); return; }
  if (el.dataset.mode) setMode(el.dataset.mode);
  if (el.dataset.community) {
    const sel = document.getElementById('search-community');
    if (sel) sel.value = el.dataset.community;
  }
  if (el.dataset.service) setService(Number(el.dataset.service));
});
