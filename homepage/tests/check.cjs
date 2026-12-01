// Browser check for the homepage prototype: loads the page at desktop, laptop, tablet and phone
// sizes, exercises every interaction in the brief and reports what passed.
//
//   node tests/check.cjs              all suites
//   node tests/check.cjs desktop      one suite: desktop, opening, laptop, phone, tablet, reducedMotion, clipping
//   SHOTS=1 node tests/check.cjs      also writes screenshots to tests/output/
//   PAGE_URL=... node tests/check.cjs runs against another build (see tools/build_artifact.py)
//
// Needs Playwright with Chromium available to Node.

const { chromium } = require('playwright');
const { spawn } = require('node:child_process');
const fs = require('node:fs');
const path = require('node:path');

const BASE = process.env.BASE_URL || 'http://localhost:4173';
const PAGE = process.env.PAGE_URL || `${BASE}/`;
const SHOTS = Boolean(process.env.SHOTS);
const OUT = path.join(__dirname, 'output');
const results = [];
let server = null;

function check(name, pass, detail = '') {
  results.push({ name, pass: Boolean(pass), detail });
  console.log(`${pass ? '  ok  ' : ' FAIL '} ${name}${!pass && detail !== '' ? ` -> ${JSON.stringify(detail)}` : ''}`);
}

async function ensureServer() {
  try {
    if ((await fetch(BASE)).ok) return;
  } catch {}
  server = spawn(process.execPath, [path.join(__dirname, '..', 'serve.mjs')], { stdio: 'ignore', env: { ...process.env, PORT: new URL(BASE).port || '4173' } });
  for (let i = 0; i < 40; i += 1) {
    await new Promise((resolve) => setTimeout(resolve, 150));
    try {
      if ((await fetch(BASE)).ok) return;
    } catch {}
  }
  throw new Error(`server did not start at ${BASE}`);
}

async function open(browser, { width, height, touch = false, query = '', reducedMotion = 'no-preference', ready = true }) {
  const context = await browser.newContext({ viewport: { width, height }, hasTouch: touch, isMobile: touch, reducedMotion, deviceScaleFactor: 1 });
  const page = await context.newPage();
  const problems = [];
  page.on('console', (message) => message.type() === 'error' && problems.push(message.text()));
  page.on('pageerror', (error) => problems.push(error.message));
  page.on('response', (response) => response.status() >= 400 && problems.push(`${response.status()} ${response.url()}`));
  await page.goto(PAGE + query, { waitUntil: ready ? 'load' : 'domcontentloaded' });
  if (ready) await page.waitForFunction(() => document.documentElement.classList.contains('is-ready'), null, { timeout: 15000 });
  return { context, page, problems };
}

const wait = (page, ms) => page.waitForTimeout(ms);
const shot = async (page, name) => SHOTS && page.screenshot({ path: path.join(OUT, `${name}.png`) });
const goTo = async (page, selector, offset = 120) => {
  await page.evaluate(([sel, off]) => {
    const element = document.querySelector(sel);
    window.scrollTo({ top: element.getBoundingClientRect().top + window.scrollY - off, behavior: 'instant' });
  }, [selector, offset]);
  await wait(page, 1300);
};
/** Scroll to a fraction of a sticky track's travel: 0 is the moment its stage locks, 1 the moment it lets go. */
const toTrack = async (page, selector, fraction, settle = 1600) => {
  await page.evaluate(([sel, f]) => {
    const track = document.querySelector(sel);
    const top = track.getBoundingClientRect().top + scrollY;
    window.scrollTo({ top: top + Math.max(0, track.offsetHeight - innerHeight) * f, behavior: 'instant' });
  }, [selector, fraction]);
  await wait(page, settle);
};
const overflow = (page) => page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
const activeCommunity = (page) => page.evaluate(() => document.querySelector('[data-gcard].is-active')?.dataset.community);
const activeVertical = (page) => page.evaluate(() => document.querySelector('[data-eco-row].is-active')?.dataset.verticalItem);
const toastText = (page) => page.evaluate(() => {
  const toast = document.querySelector('[data-toast]');
  return toast.classList.contains('is-visible') ? toast.textContent.trim() : '';
});
/** How far down the screen the visible content of a sticky stage reaches. */
const stageFits = (page, stage, inner) => page.evaluate(([s, i]) => {
  const box = document.querySelector(s).getBoundingClientRect();
  const deepest = Math.max(...[...document.querySelectorAll(i)].filter((el) => el.offsetParent && getComputedStyle(el).visibility !== 'hidden' && Number(getComputedStyle(el).opacity) > 0.05).map((el) => el.getBoundingClientRect().bottom));
  return { top: Math.round(box.top), deepest: Math.round(deepest), limit: innerHeight };
}, [stage, inner]);

async function desktop(browser) {
  console.log('\nDesktop 1440 x 900');
  const { context, page, problems } = await open(browser, { width: 1440, height: 900 });
  await wait(page, 2400);
  await shot(page, 'desktop-hero');

  // Hero
  check('the hero welcomes visitors to Bloom World on cream, with Curated Community Living beside it', await page.evaluate(() => {
    const title = document.querySelector('.hero__title').textContent.replace(/\s+/g, ' ').trim();
    return title === 'Welcome to Bloom World' && getComputedStyle(document.querySelector('.hero')).backgroundColor === 'rgb(248, 246, 234)' && document.querySelector('.hero__tagline').textContent.trim() === 'Curated Community Living';
  }));
  check('headline, introduction, both actions and the photograph are on the first screen', await page.evaluate(() => [...document.querySelectorAll('.hero__title, .hero__lede, .hero__actions > *, [data-hero-media]')].every((element) => {
    const box = element.getBoundingClientRect();
    return box.top >= 0 && box.bottom <= innerHeight + 1 && Number(getComputedStyle(element.closest('[data-hero-fade]') || element).opacity) > 0.95;
  })));
  check('"Bloom World" sits on one line and never runs into the introduction', await page.evaluate(() => {
    const name = document.querySelector('.hero__line--name').getBoundingClientRect();
    const words = [...document.querySelectorAll('.hero__line--name .hero__word')].map((w) => w.getBoundingClientRect());
    return Math.abs(words[0].top - words[1].top) < 2 && words[1].right <= document.querySelector('.hero__aside').getBoundingClientRect().left && name.height < 300;
  }));
  check('the hero words have risen into place', await page.evaluate(() => [...document.querySelectorAll('.hero__word')].every((word) => Math.abs(word.getBoundingClientRect().top - word.parentElement.getBoundingClientRect().top - parseFloat(getComputedStyle(word.parentElement).paddingTop)) < 4)));
  check('the photograph has opened inside its rounded frame', await page.evaluate(() => {
    const bg = document.querySelector('[data-hero-bg]');
    return bg.complete && bg.naturalWidth > 1000 && /^(inset\(0(%|px)?( 0(%|px)?){0,3}\)|none)$/.test(getComputedStyle(document.querySelector('[data-hero-reveal]')).clipPath) && /round/.test(getComputedStyle(document.querySelector('[data-hero-media]')).clipPath);
  }));
  check('over the cream hero the header shows ink type and the red wordmark, with no capsule yet', await page.evaluate(() => !document.querySelector('[data-header]').classList.contains('is-solid') && getComputedStyle(document.querySelector('.nav-item__link')).color === 'rgb(29, 26, 23)' && Number(getComputedStyle(document.querySelector('.brand__mark--red')).opacity) > 0.99));
  const frameBefore = await page.evaluate(() => document.querySelector('[data-hero-media]').getBoundingClientRect().width);
  await page.evaluate(() => window.scrollTo({ top: innerHeight * 0.45, behavior: 'instant' }));
  await wait(page, 1200);
  await shot(page, 'desktop-hero-scrolled');
  check('scrolling away opens the photograph out to the edges of the screen and lifts the headline', await page.evaluate(() => {
    const clip = getComputedStyle(document.querySelector('[data-hero-media]')).clipPath;
    const side = Number((clip.match(/inset\(([\d.]+)px ([\d.]+)px/) || [0, 0, 99])[2]);
    return side < 30 && Number(getComputedStyle(document.querySelector('[data-hero-head]')).opacity) < 0.8;
  }), await page.evaluate(() => getComputedStyle(document.querySelector('[data-hero-media]')).clipPath));
  check('the capsule floats in as soon as the page moves', await page.evaluate(() => document.querySelector('[data-header]').classList.contains('is-solid')));

  // Navigation
  await page.click('.primary-nav a[href="#services"]');
  await wait(page, 2400);
  check('nav link scrolls to its section', await page.evaluate(() => Math.abs(document.querySelector('#services').getBoundingClientRect().top) < 80));
  check('past the hero the header marks the active section', await page.evaluate(() => document.querySelector('[data-header]').classList.contains('is-solid') && document.querySelector('[data-nav-item="services"]').classList.contains('is-current')));
  check('the nav is a full-width bar with a reading-progress hairline', await page.evaluate(() => {
    const bar = document.querySelector('.site-header').getBoundingClientRect();
    const p = parseFloat(getComputedStyle(document.querySelector('[data-header-progress]')).getPropertyValue('--p'));
    return bar.left === 0 && Math.abs(bar.width - document.documentElement.clientWidth) < 1 && p > 0.3 && p < 1;
  }));
  check('a red rule sits under the destination in view', await page.evaluate(() => {
    const rule = document.querySelector('[data-nav-indicator]').getBoundingClientRect();
    const item = document.querySelector('[data-nav-item="services"]').getBoundingClientRect();
    return Math.abs(rule.left - item.left) < 2 && Math.abs(rule.width - item.width) < 2 && getComputedStyle(document.querySelector('[data-nav-indicator]')).backgroundColor === 'rgb(150, 43, 35)';
  }));
  check('past the hero the nav floats as a capsule held off the edges', await page.evaluate(() => {
    const surface = getComputedStyle(document.querySelector('.site-header__bar'), '::before');
    return Number(surface.opacity) > 0.99 && parseFloat(surface.borderTopLeftRadius) > 20 && parseFloat(surface.top) > 4;
  }));

  // Mega menu
  await page.hover('[data-nav-item="communities"] .nav-item__link');
  await wait(page, 900);
  check('mega menu opens on hover', await page.evaluate(() => document.querySelector('[data-mega]').classList.contains('is-open') && !document.querySelector('#mega-communities').hidden));
  await shot(page, 'desktop-mega');
  await page.click('#mega-communities a[data-community-jump="al-bateen-marina"]');
  await wait(page, 3200);
  check('mega link brings that community to the centre of the gallery', (await activeCommunity(page)) === 'al-bateen-marina', await activeCommunity(page));
  check('mega menu closes after navigating', await page.evaluate(() => !document.querySelector('[data-mega]').classList.contains('is-open')));
  await page.mouse.move(700, 600);
  await page.focus('[data-nav-item="about"] .nav-item__toggle');
  await page.keyboard.press('Enter');
  await wait(page, 700);
  check('mega menu opens from the keyboard and moves focus inside', await page.evaluate(() => !document.querySelector('#mega-about').hidden && document.querySelector('#mega-about').contains(document.activeElement)));
  await page.keyboard.press('Escape');
  await wait(page, 700);
  check('Escape closes the mega menu and returns focus', await page.evaluate(() => !document.querySelector('[data-mega]').classList.contains('is-open') && document.activeElement.classList.contains('nav-item__toggle')));

  // Our philosophy: one calm screen, three cards, nothing pinned
  await goTo(page, '#story', 0);
  await wait(page, 2200);
  await shot(page, 'desktop-story');
  check('philosophy asks one plain question', await page.evaluate(() => document.querySelector('#story-title').textContent.replace(/\s+/g, ' ').trim() === 'What does Curated Community Living mean?'));
  check('three cards explain the three words, in order, each with a plain subtitle', await page.evaluate(() => {
    const cards = [...document.querySelectorAll('[data-pcard]')];
    const titles = cards.map((card) => card.querySelector('.pcard__title').textContent.trim()).join(' ');
    const subtitles = cards.map((card) => card.querySelector('.pcard__kicker').textContent.replace(/^\d+/, '').trim());
    return cards.length === 3 && titles === 'Curated Community Living' && subtitles.join('|') === 'Planned as a whole|Neighbours close at hand|Looked after, every day';
  }));
  check('each card shows one verified figure', await page.evaluate(() => [...document.querySelectorAll('[data-pcard-fact] strong')].map((n) => n.textContent.trim()).join(' ') === '7 5 8,500+'));
  check('every card has a described photograph that has loaded', await page.evaluate(() => [...document.querySelectorAll('[data-pcard-media] img')].every((img) => img.complete && img.naturalWidth > 0 && /-(800|900|1000|1400|1600|1800)\.webp$/.test(img.currentSrc) && img.alt.length > 20)));
  check('the cards have risen in, fully visible and side by side', await page.evaluate(() => {
    const cards = [...document.querySelectorAll('[data-pcard]')];
    const boxes = cards.map((card) => card.getBoundingClientRect());
    return cards.every((card) => Number(getComputedStyle(card).opacity) > 0.99) && boxes.every((box) => Math.abs(box.top - boxes[0].top) < 2);
  }));
  check('nothing in the philosophy is pinned', await page.evaluate(() => [...document.querySelectorAll('#story, #story *')].every((element) => getComputedStyle(element).position !== 'sticky')));
  const storyFold = await page.evaluate(() => {
    const section = document.querySelector('#story').getBoundingClientRect();
    const deepest = Math.max(...[...document.querySelectorAll('[data-pcard]')].map((card) => card.getBoundingClientRect().bottom));
    return { top: Math.round(section.top), deepest: Math.round(deepest), limit: innerHeight };
  });
  check('the whole section reads on one screen', Math.abs(storyFold.top) < 2 && storyFold.deepest <= storyFold.limit, storyFold);
  check('each card links to the part of the page that shows it, and the whole card is the link', await page.evaluate(() => {
    const cards = [...document.querySelectorAll('[data-pcard]')];
    const hrefs = cards.map((card) => card.querySelector('.pcard__link').getAttribute('href')).join(' ');
    const covered = cards.every((card) => {
      const box = card.getBoundingClientRect();
      const hit = document.elementFromPoint(box.left + box.width / 2, box.top + box.height * 0.3);
      return hit && hit.closest('.pcard__link') === card.querySelector('.pcard__link');
    });
    return hrefs === '#ecosystem #communities #life' && covered;
  }));
  {
    const box = await page.evaluate(() => { const r = document.querySelectorAll('[data-pcard]')[1].getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height * 0.3 }; });
    await page.mouse.click(box.x, box.y);
    await wait(page, 2600);
    check('clicking the Community card goes to the communities', await page.evaluate(() => Math.abs(document.querySelector('#communities').getBoundingClientRect().top) < 90));
  }

  // Find a Home
  await goTo(page, '[data-search]', 260);
  await page.click('.mode__option:has(input[value="rent"])');
  await wait(page, 1300);
  check('Find a Home is a photo beside four numbered questions', await page.evaluate(() => {
    const photo = document.querySelector('[data-find-figure]').getBoundingClientRect();
    const rows = [...document.querySelectorAll('.qrow')];
    return rows.length === 4 && rows.map((r) => r.querySelector('.qrow__num').textContent).join(' ') === '01 02 03 04' && photo.left <= 1 && photo.height >= innerHeight - 1 && rows.every((r) => r.getBoundingClientRect().left > photo.right);
  }));
  check('Buy / Rent switch updates the search', await page.evaluate(() => document.querySelector('[data-search-label]').textContent === 'Search homes to rent' && !document.querySelector('[data-mode-copy="rent"]').hidden && document.querySelector('[data-mode-word]').textContent === 'Rent'));
  await page.click('#button-community');
  await wait(page, 500);
  await shot(page, 'desktop-search-dropdown');
  await page.click('#community-al-bateen-marina');
  await wait(page, 400);
  check('community dropdown selects with the mouse', await page.evaluate(() => document.querySelector('#value-community').textContent === 'Al Bateen Marina'));
  await page.focus('#button-type');
  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('Enter');
  await wait(page, 400);
  check('property type dropdown selects with the keyboard', await page.evaluate(() => document.querySelector('#value-type').textContent === 'Apartment' && document.activeElement.id === 'button-type'));
  await page.click('.beds__chip:has(input[value="2"])');
  await page.click('[data-search-submit]');
  await wait(page, 1700);
  const summary = await page.textContent('[data-result-summary]');
  check('search shows a demo result that reflects the choices', summary === 'Apartments to rent in Al Bateen Marina, 2 bedrooms', summary);
  check('result lists the verified developments', (await page.textContent('.search-result__devs')).includes('Bloom Marina'));
  await shot(page, 'desktop-search-result');
  await page.click('.search-result__next .btn >> nth=0');
  await wait(page, 3000);
  check('result links through to the community', (await activeCommunity(page)) === 'al-bateen-marina', await activeCommunity(page));
  await goTo(page, '[data-search]', 260);
  await page.click('.search__quick .chip >> nth=0');
  await wait(page, 2000);
  check('quick start fills and runs the search', (await page.textContent('[data-result-summary]')) === 'Villas to buy in Zayed City');
  await page.click('[data-search-close]');
  await wait(page, 900);

  // Communities gallery
  await toTrack(page, '[data-gallery-track]', 0);
  await shot(page, 'desktop-gallery-start');
  check('gallery holds still and starts at the first community', await page.evaluate(() => Math.abs(document.querySelector('[data-gallery-stage]').getBoundingClientRect().top) < 2) && (await activeCommunity(page)) === 'zayed-city', await activeCommunity(page));
  await toTrack(page, '[data-gallery-track]', 0.55);
  await shot(page, 'desktop-gallery-mid');
  check('scrolling slides the rail sideways through the communities', await page.evaluate(() => new DOMMatrix(getComputedStyle(document.querySelector('[data-gallery-rail]')).transform).m41 < -600) && ['al-bateen-marina', 'jumeirah-village-circle'].includes(await activeCommunity(page)), await activeCommunity(page));
  check('the card in focus is full size and the others are smaller', await page.evaluate(() => [...document.querySelectorAll('[data-gcard]')].every((card) => {
    const scale = new DOMMatrix(getComputedStyle(card.querySelector('.gcard__media')).transform).a;
    return card.classList.contains('is-active') ? scale > 0.99 : scale < 0.99;
  })));
  check('progress bar and counter follow the gallery', await page.evaluate(() => {
    const p = parseFloat(getComputedStyle(document.querySelector('[data-gallery-fill]')).getPropertyValue('--p'));
    return p > 0.3 && p < 0.8 && document.querySelector('[data-gallery-now]').textContent === String([...document.querySelectorAll('[data-gcard]')].findIndex((c) => c.classList.contains('is-active')) + 1).padStart(2, '0');
  }));
  check('the photograph shifts inside its frame as the card travels', await page.evaluate(() => new Set([...document.querySelectorAll('[data-gcard-img]')].map((img) => img.style.getPropertyValue('--shift'))).size >= 3));
  check('every card\'s text and buttons sit on screen', await page.evaluate(() => [...document.querySelectorAll('[data-gcard].is-active .gcard__actions')].every((a) => a.getBoundingClientRect().bottom <= innerHeight - 8)));
  let from = await activeCommunity(page);
  const order = ['zayed-city', 'saadiyat-island', 'al-bateen-marina', 'jumeirah-village-circle', 'eastern-mangrove-corniche'];
  await page.click('[data-gallery-next]');
  await wait(page, 2400);
  check('next button moves to the next community', (await activeCommunity(page)) === order[order.indexOf(from) + 1], { from, now: await activeCommunity(page) });
  from = await activeCommunity(page);
  await page.focus('[data-gallery-viewport]');
  await page.keyboard.press('ArrowLeft');
  await wait(page, 2400);
  check('gallery responds to arrow keys', (await activeCommunity(page)) === order[order.indexOf(from) - 1], { from, now: await activeCommunity(page) });
  const scrollBefore = await page.evaluate(() => scrollY);
  await page.mouse.move(1100, 420);
  await page.mouse.down();
  await page.mouse.move(900, 422, { steps: 6 });
  await page.mouse.move(600, 425, { steps: 6 });
  await page.mouse.up();
  await wait(page, 1200);
  check('dragging the gallery moves it along', (await page.evaluate(() => scrollY)) - scrollBefore > 300);
  await page.click('[data-gcard].is-active [data-find]');
  await wait(page, 2200);
  check('"Find a home" carries the community into the search', await page.evaluate(() => document.querySelector('[data-select="community"] input').value !== '' && document.querySelector('#find').getBoundingClientRect().top < innerHeight * 0.5));
  await toTrack(page, '[data-gallery-track]', 1);
  check('the rail ends on its closing panel', await page.evaluate(() => { const box = document.querySelector('.gallery__end').getBoundingClientRect(); return box.right <= innerWidth + 1 && box.left > innerWidth * 0.4; }));

  // Our businesses
  await goTo(page, '#ecosystem', 0);
  await wait(page, 1600);
  await shot(page, 'desktop-ecosystem-1');
  check('all seven businesses are on screen at once, side by side, numbered', await page.evaluate(() => {
    const panels = [...document.querySelectorAll('[data-eco-row]')];
    const boxes = panels.map((p) => p.getBoundingClientRect());
    return panels.length === 7 && [...document.querySelectorAll('.eco-panel__num')].map((n) => n.textContent).join(' ') === '01 02 03 04 05 06 07' && boxes.every((b, i) => b.top >= 0 && b.bottom <= innerHeight && (i === 0 || b.left > boxes[i - 1].right - 1));
  }));
  check('nothing in the section is pinned: the page scrolls normally', await page.evaluate(() => [...document.querySelectorAll('#ecosystem, #ecosystem *')].every((el) => getComputedStyle(el).position !== 'sticky')));
  check('it opens on Real Estate, wide, with its name, words, figure and link', (await activeVertical(page)) === 'real-estate' && await page.evaluate(() => {
    const open = document.querySelector('#panel-real-estate');
    const others = [...document.querySelectorAll('[data-eco-row]:not(.is-active)')].map((p) => p.getBoundingClientRect().width);
    const detail = open.querySelector('.eco-panel__detail');
    return open.getBoundingClientRect().width > Math.max(...others) * 4 && Number(getComputedStyle(detail).opacity) > 0.95 && detail.querySelector('.eco-row__fact') && detail.querySelector('[data-demo-page]');
  }));
  await page.hover('#panel-hospitality');
  await wait(page, 1800);
  await shot(page, 'desktop-ecosystem-2');
  check('pointing at a business opens it and the counter follows', (await activeVertical(page)) === 'hospitality' && await page.evaluate(() => document.querySelector('[data-eco-num]').textContent === '03' && document.querySelector('#panel-hospitality .eco-panel__tab').getAttribute('aria-expanded') === 'true' && Number(getComputedStyle(document.querySelector('#eco-detail-hospitality')).opacity) > 0.95));
  check('the closed panels show their names, the open one fills with colour', await page.evaluate(() => {
    const closed = document.querySelector('#panel-retail');
    return getComputedStyle(closed.querySelector('.eco-panel__name')).writingMode === 'vertical-rl' && getComputedStyle(closed.querySelector('#eco-detail-retail')).visibility === 'hidden' && getComputedStyle(document.querySelector('#panel-hospitality .eco-panel__img')).filter === 'none';
  }));
  await page.mouse.move(700, 120);
  await page.focus('#panel-hospitality .eco-panel__tab');
  await page.keyboard.press('ArrowRight');
  await wait(page, 600);
  check('arrow keys move between businesses', (await activeVertical(page)) === 'retail' && await page.evaluate(() => document.activeElement === document.querySelector('#panel-retail .eco-panel__tab')));
  await page.click('#panel-landscaping');
  await wait(page, 1600);
  check('clicking a business opens it', (await activeVertical(page)) === 'landscaping');

  // Life at Bloom
  await toTrack(page, '[data-life-track]', 0.15);
  await shot(page, 'desktop-life-1');
  check('life stage holds still with the headline in the middle', await page.evaluate(() => {
    const title = document.querySelector('.life__title').getBoundingClientRect();
    return Math.abs(document.querySelector('[data-life-stage]').getBoundingClientRect().top) < 2 && title.top > innerHeight * 0.2 && title.bottom < innerHeight * 0.8;
  }));
  check('six photographs from across Bloom drift past at different depths', await page.evaluate(() => {
    const shots = [...document.querySelectorAll('[data-lshot]')];
    return shots.length === 6 && new Set(shots.map((s) => Math.round(new DOMMatrix(getComputedStyle(s).transform).m42))).size === 6;
  }));
  await toTrack(page, '[data-life-track]', 1, 2000);
  await shot(page, 'desktop-life-2');
  check('the last frame opens to fill the screen with its closing line', await page.evaluate(() => {
    const clip = getComputedStyle(document.querySelector('[data-life-open]')).clipPath;
    return /^inset\(0(px|%)?( 0(px|%)?)*( round 0px)?\)$/.test(clip.replace(/\s+/g, ' ')) && Number(getComputedStyle(document.querySelector('.life__open-title')).opacity) > 0.95;
  }));

  // Figures: the band, then the ledger. Each number is read the way a person sees it: for every
  // odometer window, the digit that sits in the window once it has stopped rolling.
  const shownFigures = () => page.evaluate(() => [...document.querySelectorAll('.impact .figure__value')].map((value) => {
    const digits = [...value.querySelectorAll('.odo__digit, .odo__sep, .figure__suffix')].map((part) => {
      if (!part.classList.contains('odo__digit')) return part.textContent;
      const top = part.getBoundingClientRect().top;
      const cell = [...part.querySelectorAll('.odo__strip span')].find((c) => Math.abs(c.getBoundingClientRect().top - top) < 2);
      return cell ? cell.textContent : '?';
    });
    return { label: value.getAttribute('aria-label'), shown: digits.join('') };
  }));
  await goTo(page, '[data-impact-band]', 0);
  await wait(page, 1200);
  await shot(page, 'desktop-figures-band');
  check('the band opens to the full width of the screen', await page.evaluate(() => getComputedStyle(document.querySelector('[data-impact-media]')).clipPath.replace(/\s+/g, ' ').startsWith('inset(0') && document.querySelector('[data-impact-media]').getBoundingClientRect().width >= innerWidth - 1));
  await goTo(page, '.ledger', 200);
  await wait(page, 3400);
  const figures = await shownFigures();
  check('every figure rolls to its RFP value, and says so to screen readers', figures.map((f) => f.shown).join(' ') === '25,000+ 6,500+ 1,000+ 15 20,000+ 851 8,500+' && figures.every((f) => f.label === f.shown), figures);
  check('every digit window is sized by the browser (never measured in script), so none can collapse to zero width', await page.evaluate(() => [...document.querySelectorAll('.impact .odo__digit')].every((digit) => !digit.style.width && digit.getBoundingClientRect().width > 5)));
  await page.hover('[data-ledger-cell] >> nth=4');
  await wait(page, 900);
  check('hovering a ledger cell fills it with brick red and brings its photo into colour', await page.evaluate(() => {
    const cell = document.querySelectorAll('[data-ledger-cell]')[4];
    return new DOMMatrix(getComputedStyle(cell, '::before').transform).d > 0.99 && getComputedStyle(cell.querySelector('.ledger__photo img')).filter === 'none';
  }));
  await shot(page, 'desktop-figures');
  await page.click('.impact__aside .btn');
  await wait(page, 400);
  check('About Bloom call to action gives demo feedback', (await toastText(page)).includes('About Bloom'));

  // Customer services
  await goTo(page, '#services', 0);
  await wait(page, 1200);
  await shot(page, 'desktop-services');
  check('six numbered pathways', await page.evaluate(() => document.querySelectorAll('[data-path]').length === 6));
  await page.hover('#service-super-app .path__row');
  await page.mouse.move(700, await page.evaluate(() => { const b = document.querySelector('#service-super-app').getBoundingClientRect(); return b.top + b.height / 2 + 4; }), { steps: 4 });
  await wait(page, 800);
  check('pointing at an app shows its screenshot by the pointer', await page.evaluate(() => document.querySelector('[data-path-preview]').classList.contains('is-visible') && document.querySelector('[data-path-preview] img').getAttribute('src').includes('super-app')));
  await shot(page, 'desktop-services-hover');
  await page.click('#service-community-app .path__row');
  await wait(page, 500);
  check('an app pathway opens its app (explained in the prototype)', (await toastText(page)).includes('Bloom Community App'));
  await page.click('#service-enquiry .path__row');
  await wait(page, 900);
  check('"Make an enquiry" opens the enquiry panel', await page.evaluate(() => document.querySelector('[data-enquiry]').open && document.querySelector('input[name="interest"][value="support"]').checked));

  // Enquiry
  await page.click('.enquiry__submit');
  await wait(page, 300);
  check('enquiry form validates required fields', await page.evaluate(() => !document.querySelector('#enquiry-name-error').hidden && !document.querySelector('#enquiry-email-error').hidden && document.activeElement.id === 'enquiry-name'));
  await page.fill('#enquiry-name', 'Test Visitor');
  await page.fill('#enquiry-email', 'visitor@example.com');
  await shot(page, 'desktop-enquiry');
  await page.click('.enquiry__submit');
  await wait(page, 500);
  check('enquiry confirms without sending anything', await page.evaluate(() => !document.querySelector('[data-enquiry-done]').hidden && document.querySelector('[data-enquiry-done]').textContent.includes('Thank you, Test')));
  await page.keyboard.press('Escape');
  await wait(page, 900);
  check('Escape closes the enquiry panel', await page.evaluate(() => !document.querySelector('[data-enquiry]').open && !document.documentElement.classList.contains('is-locked')));
  await page.click('.site-header__enquire');
  await wait(page, 800);
  check('header Enquire button opens the panel', await page.evaluate(() => document.querySelector('[data-enquiry]').open));
  await page.click('.enquiry__close');
  await wait(page, 900);

  // Menu link into a service
  await page.hover('[data-nav-item="services"] .nav-item__link');
  await wait(page, 800);
  await page.click('#mega-services a[data-service-jump="construction-updates"]');
  await wait(page, 1500);
  check('menu link brings its pathway forward', await page.evaluate(() => { const path = document.querySelector('#service-construction-updates'); const box = path.getBoundingClientRect(); return path.classList.contains('is-called') && box.top > 0 && box.bottom < innerHeight; }));

  // Closing and footer
  await toTrack(page, '[data-closing]', 1, 1800);
  await shot(page, 'desktop-closing');
  check('the closing photograph opens to the whole screen behind the enquiry', await page.evaluate(() => {
    const box = document.querySelector('[data-closing-window]').getBoundingClientRect();
    return getComputedStyle(document.querySelector('[data-closing-window]')).clipPath.replace(/\s+/g, ' ').startsWith('inset(0') && box.width >= innerWidth - 1 && document.querySelector('.closing__title').getBoundingClientRect().bottom < innerHeight;
  }));
  await page.evaluate(() => window.scrollTo({ top: document.documentElement.scrollHeight, behavior: 'instant' }));
  await wait(page, 1800);
  await shot(page, 'desktop-footer');
  check('the footer shows the wordmark only at a size it stays sharp at, and no giant wordmark', await page.evaluate(() => { const logo = document.querySelector('.footer__logo img'); return logo.getBoundingClientRect().width * 2 <= logo.naturalWidth && getComputedStyle(document.querySelector('[data-footer-mark]')).display === 'none'; }));
  await page.click('.lang--footer [data-lang-option="ar"]');
  await wait(page, 400);
  check('language switch explains Arabic is out of scope', (await toastText(page)).includes('Arabic'));
  await page.click('.footer__link[data-vertical-jump="education"]');
  await wait(page, 3200);
  check('footer business link selects it in the ecosystem', (await activeVertical(page)) === 'education', await activeVertical(page));
  await page.evaluate(() => window.scrollTo({ top: document.documentElement.scrollHeight, behavior: 'instant' }));
  await wait(page, 900);
  await page.click('.footer__top');
  await wait(page, 4000);
  check('back to top returns to the hero', (await page.evaluate(() => window.scrollY)) < 5);

  // The nav stays on screen however you scroll
  await goTo(page, '#about', 0);
  await page.mouse.move(700, 600);
  await page.mouse.wheel(0, 500);
  await wait(page, 900);
  check('nav stays fully visible while scrolling down', await page.evaluate(() => {
    const bar = document.querySelector('.site-header__bar').getBoundingClientRect();
    return bar.top >= 0 && bar.bottom > 0 && getComputedStyle(document.querySelector('.primary-nav')).display !== 'none';
  }));
  check('the bar keeps exactly the same size and place when scrolled', await page.evaluate(async () => {
    const box = () => JSON.stringify(document.querySelector('.site-header__bar').getBoundingClientRect());
    const scrolled = box();
    window.scrollTo(0, 0);
    await new Promise((r) => setTimeout(r, 700));
    return box() === scrolled && !document.querySelector('[data-header]').classList.contains('is-solid');
  }));
  check('nothing in the nav is marked while the hero is on screen', await page.evaluate(() => !document.querySelector('.nav-item.is-current') && Number(document.querySelector('[data-nav-indicator]').style.getPropertyValue('--o') || 0) === 0 && Number(getComputedStyle(document.querySelector('.site-header__bar'), '::before').opacity) < 0.01));

  check('there is no floating section dock', await page.evaluate(() => !document.querySelector('[data-dock], .dock')));

  await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }));
  await wait(page, 900);
  check('buttons carry a rolling label', await page.evaluate(() => document.querySelectorAll('.btn .roll__inner').length > 5));
  check('pointer follower is active for mouse users', await page.evaluate(() => document.documentElement.classList.contains('has-cursor')));
  await page.click('.hero__actions a[href="#find"]');
  await wait(page, 2400);
  check('hero "Find a Home" scrolls to the search', await page.evaluate(() => document.querySelector('#find').getBoundingClientRect().top < 120));

  check('no horizontal overflow', (await overflow(page)) === 0, await overflow(page));
  const broken = await page.evaluate(() => [...document.images].filter((image) => image.complete && !image.naturalWidth && image.getAttribute('src')).map((image) => image.getAttribute('src')));
  check('no broken images', broken.length === 0, broken);
  check('no console errors or failed requests', problems.length === 0, problems);
  await context.close();
}

async function opening(browser) {
  console.log('\nOpening (no loader)');
  const { context, page } = await open(browser, { width: 1440, height: 900, ready: false });
  check('there is no loading screen', await page.evaluate(() => !document.querySelector('[data-intro]') && !document.documentElement.classList.contains('is-locked')));
  const textAtOnce = await page.evaluate(() => document.querySelector('.hero__title').textContent.replace(/\s+/g, ' ').trim());
  check('the headline is in the page from the first paint', textAtOnce === 'Welcome to Bloom World', textAtOnce);
  await wait(page, 1600);
  check('the headline has risen within a second and a half', await page.evaluate(() => [...document.querySelectorAll('.hero__word')].every((word) => {
    const offset = word.getBoundingClientRect().top - word.parentElement.getBoundingClientRect().top - parseFloat(getComputedStyle(word.parentElement).paddingTop);
    return offset < word.offsetHeight * 0.1;
  })));
  check('the proposition and actions are visible by then', await page.evaluate(() => [...document.querySelectorAll('[data-hero-fade]')].every((el) => Number(getComputedStyle(el).opacity) > 0.9)));
  await shot(page, 'opening');
  await context.close();
}

async function laptop(browser) {
  for (const [width, height] of [[1440, 900], [1536, 730], [1366, 768], [1280, 800]]) {
    console.log(`\nScreen ${width} x ${height}`);
    const { context, page, problems } = await open(browser, { width, height });
    await wait(page, 1500);
    check(`${width}: all five nav destinations fit between the wordmark and the tools`, await page.evaluate(() => {
      const items = [...document.querySelectorAll('.nav-item')].map((i) => i.getBoundingClientRect());
      return items.length === 5 && items[0].left > document.querySelector('.brand').getBoundingClientRect().right + 8 && items.at(-1).right < document.querySelector('.site-header__tools').getBoundingClientRect().left - 8;
    }));
    check(`${width}: hero headline and actions fit the first screen, with the photograph below`, await page.evaluate(() => [...document.querySelectorAll('.hero__title, .hero__actions > *')].every((el) => el.getBoundingClientRect().bottom <= innerHeight * 0.62) && document.querySelector('[data-hero-media]').getBoundingClientRect().height >= innerHeight * 0.3));
    check(`${width}: "Bloom World" never runs into the introduction`, await page.evaluate(() => [...document.querySelectorAll('.hero__line--name .hero__word')].at(-1).getBoundingClientRect().right <= document.querySelector('.hero__aside').getBoundingClientRect().left));
    await goTo(page, '#find', 0);
    const findFold = await page.evaluate(() => {
      const section = document.querySelector('#find').getBoundingClientRect();
      const deepest = Math.max(...[...document.querySelectorAll('.find__intro, .qrow, .search__submit, .search__quick > *')].map((el) => el.getBoundingClientRect().bottom));
      return { top: Math.round(section.top), height: Math.round(section.height), deepest: Math.round(deepest), limit: innerHeight };
    });
    check(`${width}: Find a Home sits on one screen, quick starts included`, Math.abs(findFold.top) < 2 && findFold.height <= findFold.limit + 1 && findFold.deepest <= findFold.limit, findFold);
    await shot(page, `laptop-${width}-find`);
    await goTo(page, '#story', 0);
    const story = await page.evaluate(() => ({ deepest: Math.round(Math.max(...[...document.querySelectorAll('[data-pcard]')].map((card) => card.getBoundingClientRect().bottom))), limit: innerHeight }));
    check(`${width}: philosophy and its three cards fit one screen`, story.deepest <= story.limit, story);
    for (const fraction of [0.2, 0.5, 0.8]) {
      await toTrack(page, '[data-gallery-track]', fraction);
      const fit = await stageFits(page, '[data-gallery-stage]', '[data-gcard] .gcard__actions > *, [data-gcard] .gcard__media');
      check(`${width}: gallery cards fit the screen at ${fraction}`, fit.deepest <= fit.limit - 8, fit);
    }
    await shot(page, `laptop-${width}-gallery`);
    await goTo(page, '#ecosystem', 0);
    await wait(page, 900);
    const eco = await page.evaluate(() => ({ deepest: Math.round(Math.max(...[...document.querySelectorAll('[data-eco-row], .eco-row__detail [data-demo-page]')].filter((el) => getComputedStyle(el).visibility === 'visible').map((el) => el.getBoundingClientRect().bottom))), limit: innerHeight }));
    check(`${width}: the seven businesses and the open one's link fit one screen`, eco.deepest <= eco.limit, eco);
    await shot(page, `laptop-${width}-ecosystem`);
    check(`${width}: no horizontal overflow`, (await overflow(page)) === 0, await overflow(page));
    check(`${width}: no console errors`, problems.length === 0, problems);
    await context.close();
  }
}

async function phone(browser) {
  console.log('\nPhone 390 x 844 (touch)');
  const { context, page, problems } = await open(browser, { width: 390, height: 844, touch: true });
  await wait(page, 2200);
  await shot(page, 'phone-hero');
  check('phone: headline and both actions fit on the first screen', await page.evaluate(() => [...document.querySelectorAll('.hero__title, .hero__actions > *')].every((element) => { const box = element.getBoundingClientRect(); return box.left >= 0 && box.right <= innerWidth && box.bottom <= innerHeight; })));
  check('phone: "Bloom World" fits the screen on one line', await page.evaluate(() => { const words = [...document.querySelectorAll('.hero__line--name .hero__word')].map((w) => w.getBoundingClientRect()); return Math.abs(words[0].top - words[1].top) < 2 && words[1].right <= innerWidth - 8; }));
  check('desktop navigation is replaced by the menu button', await page.evaluate(() => getComputedStyle(document.querySelector('.primary-nav')).display === 'none' && getComputedStyle(document.querySelector('[data-menu-toggle]')).display !== 'none'));
  await page.tap('[data-menu-toggle]');
  await wait(page, 1500);
  check('full-screen menu opens and locks the page', await page.evaluate(() => !document.querySelector('[data-mobile-menu]').hidden && document.documentElement.classList.contains('is-locked') && document.querySelector('[data-menu-toggle]').getAttribute('aria-expanded') === 'true'));
  await shot(page, 'phone-menu');
  await page.tap('.mobile-menu__link[href="#communities"]');
  await wait(page, 2400);
  check('menu link closes the menu and scrolls', await page.evaluate(() => document.querySelector('[data-mobile-menu]').hidden && Math.abs(document.querySelector('#communities').getBoundingClientRect().top) < 90 && !document.documentElement.classList.contains('is-locked')));

  await goTo(page, '#story', 0);
  await shot(page, 'phone-story');
  check('philosophy cards stack on a phone, photograph above the words, inside the screen', await page.evaluate(() => [...document.querySelectorAll('[data-pcard]')].every((card) => {
    const box = card.getBoundingClientRect();
    return box.left >= 0 && box.right <= innerWidth && card.querySelector('[data-pcard-media]').getBoundingClientRect().bottom <= card.querySelector('.pcard__title').getBoundingClientRect().top;
  })));

  await goTo(page, '#communities', 0);
  await shot(page, 'phone-communities');
  check('communities are a native swipe rail on a phone, not pinned', await page.evaluate(() => {
    const viewport = document.querySelector('[data-gallery-viewport]');
    const style = getComputedStyle(viewport);
    return style.overflowX === 'auto' && style.scrollSnapType.startsWith('x') && viewport.scrollWidth > viewport.clientWidth * 3 && document.querySelector('[data-gallery-track]').offsetHeight < innerHeight * 1.3;
  }));
  await page.evaluate(() => { const v = document.querySelector('[data-gallery-viewport]'); const card = document.querySelector('#place-al-bateen-marina'); v.scrollTo({ left: card.offsetLeft - (v.clientWidth - card.offsetWidth) / 2, behavior: 'instant' }); });
  await wait(page, 900);
  check('swiping the rail moves the counter and progress', (await activeCommunity(page)) === 'al-bateen-marina' && (await page.textContent('[data-gallery-now]')) === '03');
  await page.tap('[data-gallery-next]');
  await wait(page, 1400);
  check('next button scrolls the rail on a phone', (await activeCommunity(page)) === 'jumeirah-village-circle', await activeCommunity(page));

  await goTo(page, '[data-search]', 90);
  await page.tap('.mode__option:has(input[value="rent"])');
  await page.tap('#button-community');
  await wait(page, 500);
  await page.tap('#community-jumeirah-village-circle');
  await page.tap('.beds__chip:has(input[value="1"])');
  await shot(page, 'phone-search');
  await page.tap('[data-search-submit]');
  await wait(page, 1900);
  check('search works by touch', (await page.textContent('[data-result-summary]')) === 'Homes to rent in Jumeirah Village Circle, 1 bedroom', await page.textContent('[data-result-summary]'));
  const devs = await page.textContent('.search-result__devs');
  check('result names that community\'s developments', devs === 'Bloom developments in Jumeirah Village Circle: Bloom Towers, Bloom Heights', devs);

  await goTo(page, '#ecosystem', 0);
  await shot(page, 'phone-ecosystem');
  check('on a phone the businesses are cards to swipe, each with its photograph and words', await page.evaluate(() => {
    const list = document.querySelector('[data-eco-panels]');
    return getComputedStyle(list).overflowX === 'auto' && list.scrollWidth > list.clientWidth * 3 && [...document.querySelectorAll('[data-eco-row]')].every((row) => row.getBoundingClientRect().height > 300 && getComputedStyle(row.querySelector('.eco-row__detail')).visibility === 'visible') && document.documentElement.scrollWidth === innerWidth;
  }));

  await toTrack(page, '[data-life-track]', 0.4);
  await shot(page, 'phone-life');
  check('life stage pins on a phone', await page.evaluate(() => Math.abs(document.querySelector('[data-life-stage]').getBoundingClientRect().top) < 2));

  await goTo(page, '#services', 0);
  await wait(page, 1600);
  await shot(page, 'phone-services');
  check('pathways stack as full-width rows on a phone', await page.evaluate(() => [...document.querySelectorAll('.path__row')].every((row) => { const b = row.getBoundingClientRect(); return b.width >= innerWidth - 60 && b.right <= innerWidth; })));
  check('header stays on screen while scrolling on a phone', await page.evaluate(() => document.querySelector('.site-header__bar').getBoundingClientRect().top >= 0));
  await page.tap('.site-header__enquire');
  await wait(page, 1000);
  check('enquiry opens as a bottom sheet', await page.evaluate(() => {
    const box = document.querySelector('[data-enquiry]').getBoundingClientRect();
    return document.querySelector('[data-enquiry]').open && Math.abs(box.bottom - window.innerHeight) < 2 && box.width === window.innerWidth;
  }));
  await page.tap('.enquiry__close');
  await wait(page, 900);

  await goTo(page, '[data-figures]', 200);
  await wait(page, 2600);
  await shot(page, 'phone-figures');
  await page.evaluate(() => window.scrollTo({ top: document.documentElement.scrollHeight, behavior: 'instant' }));
  await wait(page, 1500);
  await shot(page, 'phone-footer');

  const small = await page.evaluate(() => [...document.querySelectorAll('a, button, label.beds__chip, label.mode__option')].filter((element) => {
    const box = element.getBoundingClientRect();
    return box.width > 0 && box.height > 0 && (box.height < 40 || box.width < 40) && getComputedStyle(element).visibility === 'visible' && !element.closest('[hidden]');
  }).map((element) => `${element.className || element.tagName} ${Math.round(element.getBoundingClientRect().width)}x${Math.round(element.getBoundingClientRect().height)}`));
  check('touch targets are at least 40px', small.length === 0, small.slice(0, 12));
  check('no horizontal overflow', (await overflow(page)) === 0, await overflow(page));
  check('no console errors or failed requests', problems.length === 0, problems);
  await context.close();
}

async function tablet(browser) {
  console.log('\nTablet 834 x 1112 (touch)');
  const { context, page, problems } = await open(browser, { width: 834, height: 1112, touch: true });
  await shot(page, 'tablet-hero');
  for (const id of ['story', 'find', 'communities', 'ecosystem', 'life', 'about', 'services', 'footer']) {
    await goTo(page, `#${id}`, 0);
    await shot(page, `tablet-${id}`);
  }
  await goTo(page, '#story', 0);
  check('philosophy cards sit as rows on a tablet, photograph beside the words', await page.evaluate(() => [...document.querySelectorAll('[data-pcard]')].every((card) => {
    const box = card.getBoundingClientRect();
    return box.right <= innerWidth && card.querySelector('[data-pcard-media]').getBoundingClientRect().right <= card.querySelector('.pcard__title').getBoundingClientRect().left;
  })));
  check('communities swipe natively on a tablet', await page.evaluate(() => getComputedStyle(document.querySelector('[data-gallery-viewport]')).overflowX === 'auto'));
  await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }));
  await wait(page, 800);
  await page.tap('[data-menu-toggle]');
  await wait(page, 1300);
  check('menu opens on a tablet', await page.evaluate(() => !document.querySelector('[data-mobile-menu]').hidden));
  await page.keyboard.press('Escape');
  await wait(page, 900);
  check('no horizontal overflow', (await overflow(page)) === 0, await overflow(page));
  check('no console errors or failed requests', problems.length === 0, problems);
  await context.close();
}

async function reducedMotion(browser) {
  console.log('\nReduced motion');
  const { context, page, problems } = await open(browser, { width: 1280, height: 800, reducedMotion: 'reduce' });
  check('animated mode is off', await page.evaluate(() => !document.documentElement.classList.contains('motion')));
  const hidden = await page.evaluate(() => [...document.querySelectorAll('[data-reveal], [data-split], .hero__word, [data-hero-fade], [data-pcard], [data-pcard-media], .pcard__body > *, .gcard, .eco-panel, .lshot, .life__open-copy > *, .figure__value, .path, .closing__title')].filter((element) => {
    const style = getComputedStyle(element);
    return style.visibility === 'hidden' || Number(style.opacity) < 0.99;
  }).map((el) => el.className));
  check('all content is visible without animation', hidden.length === 0, hidden.slice(0, 8));
  check('no section is pinned or scroll-jacked', await page.evaluate(() => ['#story', '[data-gallery-stage]', '[data-eco-panels]', '[data-life-stage]', '.closing__stage'].every((sel) => getComputedStyle(document.querySelector(sel)).position !== 'sticky')));
  await goTo(page, '[data-search]', 200);
  await page.click('[data-search-submit]');
  await wait(page, 400);
  check('search still works', (await page.textContent('[data-result-summary]')) === 'Homes to buy across all Bloom communities');
  await goTo(page, '#ecosystem', 0);
  await page.click('#panel-landscaping');
  await wait(page, 300);
  check('businesses still open by click', (await activeVertical(page)) === 'landscaping' && await page.evaluate(() => getComputedStyle(document.querySelector('#eco-detail-landscaping')).visibility === 'visible'));
  await goTo(page, '#communities', 0);
  await page.click('[data-gallery-next]');
  await wait(page, 500);
  check('gallery still moves with its buttons', (await activeCommunity(page)) !== 'zayed-city', await activeCommunity(page));
  check('no console errors or failed requests', problems.length === 0, problems);
  await context.close();
}

/**
 * No text is cut off: for every visible line of text, its glyph box (which for Playfair includes
 * the descenders of g and y) must sit inside every clipping ancestor it overlaps. Sideways cuts
 * in the communities rail are its intended edges; Life at Bloom captions drift through the stage
 * edge on purpose.
 */
const scanClipping = () => {
  const out = [];
  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  while (walker.nextNode()) {
    const node = walker.currentNode;
    if (!node.textContent.trim()) continue;
    const el = node.parentElement;
    if (!el || el.closest('[aria-hidden="true"], script, style, [hidden], dialog:not([open]), .sr-only, .cursor, .lshot')) continue;
    let hidden = false;
    for (let a = el; a; a = a.parentElement) {
      const cs = getComputedStyle(a);
      if (cs.visibility === 'hidden' || cs.display === 'none' || Number(cs.opacity) < 0.05) { hidden = true; break; }
    }
    if (hidden) continue;
    const range = document.createRange();
    range.selectNodeContents(node);
    for (const r of range.getClientRects()) {
      if (r.width < 2 || r.height < 2 || r.bottom < 0 || r.top > innerHeight || r.right < 0 || r.left > innerWidth) continue;
      // Up to and including <body>, which clips anything pushed past the right edge of the page.
      for (let a = el; a && a !== document.documentElement; a = a.parentElement) {
        const cs = getComputedStyle(a);
        if (cs.overflowX === 'visible' && cs.overflowY === 'visible') continue;
        const b = a.getBoundingClientRect();
        if (!(r.right > b.left && r.left < b.right && r.bottom > b.top && r.top < b.bottom)) break;
        const sideways = a.closest('[data-gallery-viewport]') ? 0 : Math.max(r.right - b.right, b.left - r.left);
        const cut = Math.max(r.bottom - b.bottom, b.top - r.top, sideways);
        if (cut > 1.5) out.push(`${node.textContent.trim().slice(0, 24)} (${Math.round(cut)}px, ${String(a.className).slice(0, 24)})`);
        break;
      }
    }
  }
  return out;
};

async function clipping(browser) {
  for (const [width, height, touch] of [[1440, 900], [1536, 730], [1366, 768], [1280, 800], [834, 1112, true], [390, 844, true]]) {
    console.log(`\nClipping ${width} x ${height}`);
    const { context, page } = await open(browser, { width, height, touch });
    await wait(page, 2200);
    const total = await page.evaluate(() => document.documentElement.scrollHeight);
    const cut = new Set();
    for (let y = 0; y < total; y += Math.round(height * 0.45)) {
      await page.evaluate((v) => window.scrollTo(0, v), y);
      await wait(page, 1300);
      (await page.evaluate(scanClipping)).forEach((item) => cut.add(item));
    }
    check(`${width}: no text or button is cut off anywhere on the page`, cut.size === 0, [...cut].slice(0, 8));
    await context.close();
  }
}

// One website for every business, and a clear route for each kind of visitor (client feedback):
// Our Businesses in the nav, business pages on the main domain, "Start here" routes in the hero,
// enquiry topics for investors and corporate visitors, and a footer column of the same routes.
async function audiences(browser) {
  console.log('\nBusinesses and audiences 1440 x 900');
  const { context, page, problems } = await open(browser, { width: 1440, height: 900 });
  await wait(page, 1800);
  check('the nav has five destinations, Our Businesses among them', await page.evaluate(() => [...document.querySelectorAll('.nav-item__link')].map((a) => a.textContent.trim()).join('|') === 'Find a Home|Communities|Our Businesses|Customer Services|About Bloom'));
  await page.hover('[data-nav-item="businesses"] .nav-item__link');
  await wait(page, 1000);
  await shot(page, 'audiences-businesses-menu');
  check('Our Businesses lists all seven business pages, each at its own address on the main site', await page.evaluate(() => {
    const links = [...document.querySelectorAll('#mega-businesses [data-demo-page]')];
    const slugs = links.map((a) => a.dataset.demoPage).join(' ');
    return !document.querySelector('#mega-businesses').hidden && links.length === 7 && slugs === '/businesses/real-estate /businesses/education /businesses/hospitality /businesses/retail /businesses/healthcare /businesses/facilities-management /businesses/landscaping';
  }));
  await page.click('#mega-businesses [data-demo-page="/businesses/healthcare"]');
  await wait(page, 500);
  check('a business page link names its address on the main domain', (await toastText(page)).includes('/businesses/healthcare'), await toastText(page));
  await page.mouse.move(700, 600);
  await wait(page, 900);

  check('"Start here" offers a route for buyers, investors, tenants, brokers and corporate visitors, on the first screen', await page.evaluate(() => {
    const chips = [...document.querySelectorAll('.audience__chip')];
    return chips.map((c) => c.textContent.trim()).join('|') === 'Buy a home|Invest with Bloom|Rent a home|Brokers and agencies|Corporate and media' && chips.every((c) => { const b = c.getBoundingClientRect(); return b.bottom <= innerHeight && b.right <= innerWidth && b.height >= 40; });
  }));
  await page.click('.audience__chip:has-text("Rent a home")');
  await wait(page, 2600);
  check('"Rent a home" opens the search in rent mode', await page.evaluate(() => document.querySelector('input[name="mode"][value="rent"]').checked && (() => { const b = document.querySelector('[data-search]').getBoundingClientRect(); return b.top >= 0 && b.top < innerHeight / 2; })()));
  await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }));
  await wait(page, 900);
  await page.click('.audience__chip:has-text("Invest with Bloom")');
  await wait(page, 900);
  check('"Invest with Bloom" opens an enquiry about investing', await page.evaluate(() => document.querySelector('[data-enquiry]').open && document.querySelector('input[name="interest"][value="invest"]').checked));
  await page.keyboard.press('Escape');
  await wait(page, 900);
  await page.click('.audience__chip:has-text("Corporate and media")');
  await wait(page, 900);
  check('"Corporate and media" opens an enquiry for the corporate team', await page.evaluate(() => document.querySelector('[data-enquiry]').open && document.querySelector('input[name="interest"][value="corporate"]').checked));
  await page.keyboard.press('Escape');
  await wait(page, 900);
  await page.click('.audience__chip:has-text("Brokers and agencies")');
  await wait(page, 2600);
  check('"Brokers and agencies" goes to the Bloom Partners App', await page.evaluate(() => { const row = document.querySelector('#service-partners-app'); const b = row.getBoundingClientRect(); return b.top >= 0 && b.bottom <= innerHeight; }));

  await goTo(page, '#ecosystem', 0);
  await wait(page, 1400);
  check('Our Businesses is marked while the businesses are on screen', await page.evaluate(() => document.querySelector('[data-nav-item="businesses"]').classList.contains('is-current')));
  check('the counter reads the number of businesses, not a fixed seven', await page.evaluate(() => document.querySelector('[data-eco-total]').textContent === String(document.querySelectorAll('[data-eco-row]').length).padStart(2, '0')));
  const ecoLink = await page.evaluate(() => { const link = document.querySelector('[data-eco-row].is-active .eco-row__detail [data-demo-page]'); return link && link.dataset.demoPage; });
  await page.click('[data-eco-row].is-active .eco-row__detail [data-demo-page]');
  await wait(page, 500);
  check('each business row links to that business page', Boolean(ecoLink) && ecoLink.startsWith('/businesses/') && (await toastText(page)).includes(ecoLink), ecoLink);
  check('Retail and Healthcare are marked as sample content, with more to come in discovery', await page.evaluate(() => ['retail', 'healthcare'].every((id) => document.querySelector(`#eco-detail-${id} .tag`).textContent.includes('discovery'))));

  check('the footer offers the same five routes', await page.evaluate(() => {
    const col = document.querySelector('.footer__col[aria-label="I\'m here to"]');
    return col && col.querySelectorAll('.footer__link').length === 5 && col.querySelector('[data-interest="invest"]') && col.querySelector('[data-mode="rent"]');
  }));
  check('About Bloom serves investors, brokers and corporate visitors', await page.evaluate(() => Boolean(document.querySelector('#mega-about [data-interest="invest"]') && document.querySelector('#mega-about [data-service-jump="partners-app"]') && document.querySelector('#mega-about [data-interest="corporate"]'))));
  check('no console errors', problems.length === 0, problems);
  await context.close();

  console.log('\nBusinesses and audiences 390 x 844 (touch)');
  const phone = await open(browser, { width: 390, height: 844, touch: true });
  await wait(phone.page, 2000);
  check('phone: all five "Start here" routes are visible below the photograph, none cut off', await phone.page.evaluate(() => [...document.querySelectorAll('.audience__chip')].every((c) => { const b = c.getBoundingClientRect(); return b.left >= 0 && b.right <= innerWidth && b.height >= 40; }) && document.documentElement.scrollWidth === innerWidth));
  await phone.page.tap('[data-menu-toggle]');
  await wait(phone.page, 1400);
  check('phone: the menu lists Our Businesses with all seven business pages', await phone.page.evaluate(() => {
    const item = [...document.querySelectorAll('.mobile-menu__word')].find((w) => w.textContent.trim() === 'Our Businesses');
    return Boolean(item) && item.closest('.mobile-menu__item').querySelectorAll('[data-demo-page]').length === 7;
  }));
  check('phone: no console errors', phone.problems.length === 0, phone.problems);
  await phone.context.close();
}

// Marketing will add, remove and reorder content in the CMS, so the big visual sections must hold
// up with more and longer content than today. This serves the page with an eighth business (long
// name, long description) and a longer heading, then checks the business panels and the pinned
// stages still fit the screen.
async function content(browser) {
  for (const [width, height] of [[1366, 768], [1536, 730], [1280, 800]]) {
    console.log(`\nMore content ${width} x ${height}`);
    const context = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: 1 });
    const page = await context.newPage();
    const problems = [];
    page.on('pageerror', (error) => problems.push(error.message));
    await page.route(PAGE, async (route) => {
      const res = await route.fetch();
      let html = await res.text();
      const start = html.indexOf('<li class="eco-panel" id="panel-landscaping"');
      const end = html.indexOf('</li>', start) + 5;
      const extra = html.slice(start, end)
        .replace(/panel-landscaping/g, 'panel-extra').replace(/eco-detail-landscaping/g, 'eco-detail-extra')
        .replace('data-vertical-item="landscaping"', 'data-vertical-item="extra"').replace('data-name="Landscaping"', 'data-name="Extra business"')
        .replace('data-eco-go="6"', 'data-eco-go="7"').replace(/>07</g, '>08<')
        .replace(/<span class="eco-panel__name">[^<]*<\/span>/, '<span class="eco-panel__name">Sustainability and Community Services</span>')
        .replace(/<h3 class="eco-panel__title">[^<]*<\/h3>/, '<h3 class="eco-panel__title">Sustainability and Community Services</h3>')
        .replace(/<p class="eco-row__text">[^<]*<\/p>/, '<p class="eco-row__text">A longer description, the length Marketing might reasonably enter: services that look after the parks, streets and shared spaces of every community, every day of the year.</p>');
      html = html.slice(0, end) + extra + html.slice(end);
      html = html.replace('Seven businesses. One connected <em>world.</em>', 'Seven businesses and more. One connected, curated <em>world.</em>');
      await route.fulfill({ response: res, body: html, headers: { ...res.headers(), 'content-type': 'text/html' } });
    });
    await page.goto(PAGE, { waitUntil: 'load' });
    await page.waitForFunction(() => document.documentElement.classList.contains('is-ready'), null, { timeout: 15000 });
    await wait(page, 1500);
    const textBottom = (stage) => page.evaluate((st) => {
      let deepest = 0;
      for (const el of document.querySelector(st).querySelectorAll('h2, h3, p, a, button')) {
        const cs = getComputedStyle(el);
        if (cs.visibility === 'hidden' || cs.display === 'none' || Number(cs.opacity) < 0.05 || el.closest('[aria-hidden="true"], .lshot, .gallery__viewport')) continue;
        const b = el.getBoundingClientRect();
        if (b.width && b.height) deepest = Math.max(deepest, b.bottom);
      }
      return { deepest: Math.round(deepest), limit: innerHeight };
    }, stage);
    await goTo(page, '#ecosystem', 0);
    await wait(page, 1600);
    const ecoFit = await page.evaluate(() => ({ deepest: Math.round(Math.max(...[...document.querySelectorAll('[data-eco-row]')].map((p) => p.getBoundingClientRect().bottom))), limit: innerHeight, panels: document.querySelectorAll('[data-eco-row]').length }));
    check(`${width}: eight businesses and a longer heading still fit one screen`, ecoFit.panels === 8 && ecoFit.deepest <= ecoFit.limit, ecoFit);
    check(`${width}: a long business name still fits its closed panel`, await page.evaluate(() => { const panel = document.querySelector('#panel-extra'); const name = panel.querySelector('.eco-panel__name').getBoundingClientRect(); const box = panel.getBoundingClientRect(); return name.top >= box.top && name.bottom <= box.bottom; }));
    await page.click('#panel-extra');
    await wait(page, 1600);
    await shot(page, `content-${width}-ecosystem`);
    check(`${width}: the eighth business opens with its longer words inside its panel, and the counter reads 08`, await page.evaluate(() => {
      const panel = document.querySelector('#panel-extra').getBoundingClientRect();
      const detail = document.querySelector('#eco-detail-extra').getBoundingClientRect();
      return detail.top >= panel.top && detail.bottom <= panel.bottom + 1 && detail.right <= panel.right + 1 && document.querySelector('[data-eco-num]').textContent === '08' && document.querySelector('[data-eco-total]').textContent === '08';
    }), await page.evaluate(() => {
      const r = (el) => { const b = el.getBoundingClientRect(); return [b.left, b.top, b.right, b.bottom].map(Math.round).join(','); };
      return { panel: r(document.querySelector('#panel-extra')), detail: r(document.querySelector('#eco-detail-extra')), num: document.querySelector('[data-eco-num]').textContent };
    }));
    for (const [track, stage] of [['[data-gallery-track]', '[data-gallery-stage]'], ['[data-life-track]', '[data-life-stage]']]) {
      await toTrack(page, track, 0.5, 1400);
      const fit = await textBottom(stage);
      check(`${width}: ${stage.slice(6, -7)} stage still fits`, fit.deepest <= fit.limit, fit);
    }
    check(`${width}: no horizontal overflow and no script errors`, (await overflow(page)) === 0 && problems.length === 0, problems);
    await context.close();
  }
}

(async () => {
  await ensureServer();
  if (SHOTS) fs.mkdirSync(OUT, { recursive: true });
  const proxy = process.env.HTTPS_PROXY || process.env.https_proxy;
  const browser = await chromium.launch(proxy ? { proxy: { server: proxy, bypass: 'localhost,127.0.0.1' } } : {});
  try {
    const only = process.argv[2];
    const suites = { desktop, opening, laptop, phone, tablet, reducedMotion, clipping, audiences, content };
    for (const [name, suite] of Object.entries(suites)) {
      if (!only || only === name) await suite(browser);
    }
  } finally {
    await browser.close();
    server?.kill();
  }
  const failed = results.filter((result) => !result.pass);
  console.log(`\n${results.length - failed.length} of ${results.length} checks passed`);
  process.exit(failed.length ? 1 : 0);
})().catch((error) => {
  console.error(error);
  server?.kill();
  process.exit(1);
});
