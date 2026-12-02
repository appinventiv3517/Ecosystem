// Bloom World homepage entry point.
import { initLoader, initChrome, initReveals, initParallax } from './motion.js';
import { initMenu } from './menu.js';
import { initSearch, initRail, initDomainRail, initBrief, initNewsletter, setMode, toast } from './sections.js';

window.bloomBooted = true;

initLoader();
initReveals();
initChrome();
initParallax();
initMenu();
initSearch();
initRail();
initDomainRail();
initBrief();
initNewsletter();

// One click router for cross-section links.
document.addEventListener('click', (e) => {
  const el = e.target.closest('[data-toast], [data-mode], [data-community]');
  if (!el) return;
  if (el.dataset.toast) { e.preventDefault(); toast(el.dataset.toast); return; }
  if (el.dataset.mode) setMode(el.dataset.mode);
  if (el.dataset.community) { const sel = document.getElementById('search-community'); if (sel) sel.value = el.dataset.community; }
});
