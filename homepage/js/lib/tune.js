// Scroll tuning. The feel of the page (glide, speed, how strong and how laggy the section
// hand-overs are, whether the deck and Our Story settle) comes from these numbers. Opening the
// page with #tune shows a panel to adjust them live (js/ui/tuner.js); the values are kept in this
// browser only, and only while #tune is in the address, so ordinary visits always get the
// defaults below.

export const DEFAULTS = {
  smooth: true, // smooth (eased) wheel and trackpad scrolling
  lerp: 0.065, // glide: lower is longer and softer
  speed: 0.68, // how far one flick of the wheel travels
  strength: 1, // how strong the section hand-overs are (0 = none)
  lag: 0.5, // seconds the hand-overs trail the scroll by
  settle: true, // the deck and Our Story settle onto a card or a year
};

const KEY = 'bloom-tune';

export const tuning = typeof location !== 'undefined' && location.hash === '#tune';

function read() {
  if (!tuning) return { ...DEFAULTS };
  try {
    return { ...DEFAULTS, ...JSON.parse(localStorage.getItem(KEY) || '{}') };
  } catch {
    return { ...DEFAULTS };
  }
}

export const tune = read();

export function saveTune(values) {
  Object.assign(tune, values);
  try {
    localStorage.setItem(KEY, JSON.stringify(tune));
  } catch {
    /* Private windows may refuse storage: the values still apply until the page reloads. */
  }
}

export function resetTune() {
  try {
    localStorage.removeItem(KEY);
  } catch {
    /* nothing kept */
  }
  Object.assign(tune, DEFAULTS);
}
