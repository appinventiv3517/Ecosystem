// The #tune panel: sliders for the feel of the scroll, so it can be tuned by hand. Glide and
// speed apply at once; the rest reload the page (they shape animations built on load). The
// settings line at the foot is what to send back so the chosen values become the defaults.

import { DEFAULTS, tune, tuning, saveTune, resetTune } from '../lib/tune.js';
import { smoothScroller } from '../lib/scroll.js';

const CONTROLS = [
  { key: 'smooth', label: 'Smooth scrolling', type: 'toggle', reload: true },
  { key: 'lerp', label: 'Glide', hint: 'left: long and soft · right: short and tight', min: 0.03, max: 0.2, step: 0.005, live: true },
  { key: 'speed', label: 'Speed per flick', hint: 'left: slower · right: faster', min: 0.3, max: 1.4, step: 0.02, live: true },
  { key: 'strength', label: 'Section transitions', hint: 'left: none · right: strong', min: 0, max: 1.6, step: 0.05, reload: true },
  { key: 'lag', label: 'Transition lag', hint: 'left: locked to the scroll · right: trails behind', min: 0, max: 1.5, step: 0.05, reload: true },
  { key: 'settle', label: 'Deck and Our Story settle', type: 'toggle', reload: true },
];

const css = `
.tuner{position:fixed;left:max(16px,env(safe-area-inset-left,0px));bottom:max(16px,env(safe-area-inset-bottom,0px));z-index:200;width:min(330px,calc(100vw - 32px));max-height:calc(100vh - 32px);overflow:auto;padding:16px 16px 14px;border-radius:16px;background:#FFFDF7;color:#1D1A17;box-shadow:0 20px 50px -20px rgba(0,0,0,.55),0 0 0 1px rgba(29,26,23,.08);font:14px/1.4 "DM Sans",system-ui,sans-serif}
.tuner h2{margin:0 0 2px;font:400 20px/1.1 "Playfair Display",Georgia,serif}
.tuner p{margin:0 0 12px;color:#6B655C;font-size:12.5px}
.tuner label{display:grid;gap:4px;margin:0 0 12px}
.tuner .row{display:flex;justify-content:space-between;gap:8px;font-weight:600}
.tuner .row output{font-variant-numeric:tabular-nums;color:#962B23}
.tuner small{color:#6B655C;font-size:11.5px}
.tuner input[type=range]{width:100%;accent-color:#962B23}
.tuner .toggle{display:flex;align-items:center;justify-content:space-between;font-weight:600}
.tuner .toggle input{width:20px;height:20px;accent-color:#962B23}
.tuner .line{margin:10px 0;padding:8px 10px;border-radius:8px;background:#F1ECDF;font:12px/1.45 ui-monospace,Menlo,monospace;user-select:all;overflow-wrap:anywhere}
.tuner .actions{display:flex;gap:8px}
.tuner button{flex:1;min-height:40px;border:1px solid #DDD3BD;border-radius:999px;background:#fff;color:#1D1A17;font:600 13px "DM Sans",sans-serif;cursor:pointer}
.tuner button.primary{background:#962B23;border-color:#962B23;color:#fff}
.tuner.is-min>*:not(.tuner__head){display:none}
.tuner__head{display:flex;justify-content:space-between;align-items:baseline;gap:8px}
.tuner__head button{flex:none;min-height:32px;padding:0 12px}
`;

export function initTuner() {
  if (!tuning) return;
  const style = document.createElement('style');
  style.textContent = css;
  document.head.append(style);

  const panel = document.createElement('aside');
  panel.className = 'tuner';
  panel.setAttribute('aria-label', 'Scroll tuning');
  panel.setAttribute('data-lenis-prevent', '');
  const pending = { ...tune };

  const line = () => CONTROLS.map(({ key }) => `${key}=${typeof pending[key] === 'boolean' ? (pending[key] ? 'on' : 'off') : pending[key]}`).join(' · ');

  panel.innerHTML = `
    <div class="tuner__head"><h2>Scroll tuning</h2><button type="button" data-min>Hide</button></div>
    <p>Scroll the page and move these until it feels right. Glide and speed change at once; “Apply” reloads for the rest.</p>
    ${CONTROLS.map((c) => (c.type === 'toggle'
      ? `<label class="toggle">${c.label}<input type="checkbox" data-key="${c.key}" ${pending[c.key] ? 'checked' : ''}></label>`
      : `<label><span class="row">${c.label}<output data-out="${c.key}">${pending[c.key]}</output></span><input type="range" data-key="${c.key}" min="${c.min}" max="${c.max}" step="${c.step}" value="${pending[c.key]}"><small>${c.hint}</small></label>`)).join('')}
    <div class="line" data-line></div>
    <div class="actions"><button type="button" data-reset>Reset</button><button type="button" class="primary" data-apply>Apply</button></div>`;
  document.body.append(panel);

  const lineEl = panel.querySelector('[data-line]');
  const refresh = () => { lineEl.textContent = line(); };
  refresh();

  panel.querySelectorAll('[data-key]').forEach((input) => {
    const control = CONTROLS.find((c) => c.key === input.dataset.key);
    input.addEventListener('input', () => {
      const value = control.type === 'toggle' ? input.checked : Number(input.value);
      pending[control.key] = value;
      const out = panel.querySelector(`[data-out="${control.key}"]`);
      if (out) out.textContent = value;
      refresh();
      if (control.live) {
        saveTune({ [control.key]: value });
        const lenis = smoothScroller();
        if (lenis) {
          if (control.key === 'lerp') lenis.options.lerp = value;
          if (control.key === 'speed') lenis.options.wheelMultiplier = value;
        }
      }
    });
  });

  panel.querySelector('[data-apply]').addEventListener('click', () => {
    saveTune(pending);
    location.reload();
  });
  panel.querySelector('[data-reset]').addEventListener('click', () => {
    resetTune();
    Object.assign(pending, DEFAULTS);
    location.reload();
  });
  panel.querySelector('[data-min]').addEventListener('click', (event) => {
    panel.classList.toggle('is-min');
    event.currentTarget.textContent = panel.classList.contains('is-min') ? 'Show' : 'Hide';
  });
}
