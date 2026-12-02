// Bloom World homepage entry point.
import { initLoader, initPinMode, initChrome, initReveals } from './motion.js';
import { initHero, initProperties, initStory, initBusinesses, initStatement, goBusiness } from './scenes.js';
import { initMenu } from './menu.js';
import { initSearch, initMap, initServices, initNewsletter, setMode, setService, setPin, toast } from './sections.js';

window.bloomBooted = true;

initLoader();
initReveals();
initHero();
const layouts = [initProperties(), initStory()];
initBusinesses();
initStatement();
initPinMode(layouts);
initChrome();
initMenu();
initSearch();
initMap();
initServices();
initNewsletter();

// One click router for cross-section links.
document.addEventListener('click', (e) => {
  const el = e.target.closest('[data-toast], [data-mode], [data-community], [data-service], [data-biz-go], [data-pin-link]');
  if (!el) return;
  if (el.dataset.toast) { e.preventDefault(); toast(el.dataset.toast); return; }
  if (el.dataset.bizGo) { e.preventDefault(); goBusiness(Number(el.dataset.bizGo)); return; }
  if (el.dataset.mode) setMode(el.dataset.mode);
  if (el.dataset.community) { const sel = document.getElementById('search-community'); if (sel) sel.value = el.dataset.community; }
  if (el.dataset.service) setService(Number(el.dataset.service));
  if (el.dataset.pinLink) setPin(Number(el.dataset.pinLink));
});
