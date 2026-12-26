// Styles for the customizer, injected once. Everything is scoped under .gcg-cz.

const CSS = `
.gcg-cz {
  --ink: #1b1726;
  --cream: #fff8ea;
  --paper: #fffdf6;
  --sun: #ffc93c;
  --leaf: #1fa67a;
  --sky-a: #7fd0ff;
  --sky-b: #d8f3ff;
  position: fixed; inset: 0; z-index: 1000;
  display: grid; grid-template-columns: minmax(0, 1fr) clamp(320px, 34vw, 440px);
  font-family: ui-rounded, "Nunito", "Baloo 2", "Segoe UI", system-ui, -apple-system, sans-serif;
  color: var(--ink); background: linear-gradient(180deg, var(--sky-a) 0%, var(--sky-b) 62%, #b9e6a0 62%, #8fd07f 100%);
  user-select: none; -webkit-user-select: none; touch-action: manipulation;
}
.gcg-cz[hidden] { display: none; }
.gcg-cz *, .gcg-cz *::before, .gcg-cz *::after { box-sizing: border-box; }
.gcg-cz-stage { position: relative; min-width: 0; min-height: 0; overflow: hidden; }
.gcg-cz-stage canvas { position: absolute; inset: 0; width: 100%; height: 100%; display: block; cursor: grab; touch-action: none; }
.gcg-cz-stage canvas:active { cursor: grabbing; }
.gcg-cz-title {
  position: absolute; left: 20px; top: 16px; margin: 0; pointer-events: none;
  font-size: clamp(22px, 3.2vw, 38px); font-weight: 900; letter-spacing: 0.01em; line-height: 1;
  color: var(--paper); -webkit-text-stroke: 7px var(--ink); paint-order: stroke fill;
}
.gcg-cz-hint {
  position: absolute; left: 20px; bottom: 16px; margin: 0; pointer-events: none;
  font-size: 13px; font-weight: 700; color: var(--ink); opacity: 0.6;
}
.gcg-cz-actions { position: absolute; right: 16px; bottom: 14px; display: flex; gap: 10px; }
.gcg-cz-btn {
  appearance: none; font: inherit; font-weight: 800; font-size: 15px; color: var(--ink);
  background: var(--paper); border: 3px solid var(--ink); border-radius: 14px; padding: 9px 16px;
  box-shadow: 0 4px 0 var(--ink); cursor: pointer; transition: transform 0.06s, box-shadow 0.06s, background 0.1s;
}
.gcg-cz-btn:hover { background: #fff3c9; }
.gcg-cz-btn:active, .gcg-cz-btn.is-held { transform: translateY(3px); box-shadow: 0 1px 0 var(--ink); }
.gcg-cz-btn:focus-visible, .gcg-cz-opt:focus-visible, .gcg-cz-tab:focus-visible, .gcg-cz-swatch:focus-visible {
  outline: 3px solid #3a6ff7; outline-offset: 2px;
}
.gcg-cz-btn--go { background: var(--sun); }
.gcg-cz-btn--go:hover { background: #ffd866; }
.gcg-cz-panel {
  display: flex; flex-direction: column; min-height: 0; min-width: 0;
  background: var(--cream); border-left: 4px solid var(--ink);
}
.gcg-cz-tabs {
  display: flex; flex-wrap: wrap; gap: 6px; padding: 12px 12px 10px;
  border-bottom: 3px solid var(--ink); background: #ffeec2;
}
.gcg-cz-tab {
  appearance: none; font: inherit; font-weight: 800; font-size: 13px; color: var(--ink);
  background: var(--paper); border: 2.5px solid var(--ink); border-radius: 999px; padding: 6px 12px; cursor: pointer;
}
.gcg-cz-tab:hover { background: #fff3c9; }
.gcg-cz-tab[aria-selected="true"] { background: var(--ink); color: var(--paper); }
.gcg-cz-body { flex: 1; min-height: 0; overflow-y: auto; padding: 14px 14px 18px; overscroll-behavior: contain; }
.gcg-cz-section + .gcg-cz-section { margin-top: 18px; }
.gcg-cz-label { margin: 0 0 8px; font-size: 12px; font-weight: 900; text-transform: uppercase; letter-spacing: 0.09em; opacity: 0.7; }
.gcg-cz-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(104px, 1fr)); gap: 8px; }
.gcg-cz-opt {
  appearance: none; font: inherit; font-weight: 800; font-size: 14px; color: var(--ink); text-align: center;
  background: var(--paper); border: 2.5px solid var(--ink); border-radius: 12px; padding: 11px 6px; min-height: 46px;
  box-shadow: 0 3px 0 var(--ink); cursor: pointer; transition: transform 0.06s, box-shadow 0.06s;
}
.gcg-cz-opt:hover { background: #fff3c9; }
.gcg-cz-opt:active { transform: translateY(2px); box-shadow: 0 1px 0 var(--ink); }
.gcg-cz-opt[aria-pressed="true"] { background: var(--sun); transform: translateY(2px); box-shadow: 0 1px 0 var(--ink); }
.gcg-cz-opt small { display: block; font-size: 10px; font-weight: 900; text-transform: uppercase; letter-spacing: 0.06em; opacity: 0.6; }
.gcg-cz-opt.is-locked { background: #e9e2d2; border-style: dashed; box-shadow: none; }
.gcg-cz-opt.is-locked::after { content: "🔒"; margin-left: 5px; font-size: 12px; }
.gcg-cz-opt.is-locked:hover { background: #fff3c9; }
.gcg-cz-opt.is-locked[aria-pressed="true"] { background: #ffe7a3; }
.gcg-cz-try {
  position: absolute; left: 50%; bottom: 74px; transform: translateX(-50%); margin: 0; width: max-content; max-width: calc(100% - 32px);
  background: var(--paper); border: 3px solid var(--ink); border-radius: 14px; padding: 8px 14px; font-size: 15px; font-weight: 800; text-align: center; pointer-events: none;
}
.gcg-cz-try[hidden] { display: none; }
.gcg-cz-note { margin: 0 0 14px; font-size: 14px; font-weight: 700; line-height: 1.4; }
.gcg-cz-world { background: var(--paper); border: 3px solid var(--ink); border-radius: 16px; padding: 12px; }
.gcg-cz-world + .gcg-cz-world { margin-top: 12px; }
.gcg-cz-world > .gcg-cz-btn { width: 100%; margin-top: 12px; padding: 7px 10px; }
.gcg-cz-worldhead { display: flex; justify-content: space-between; align-items: baseline; font-size: 13px; font-weight: 800; }
.gcg-cz-worldhead h2 { margin: 0; font-size: 19px; font-weight: 900; }
.gcg-cz-bar { height: 12px; margin: 8px 0 12px; border: 2.5px solid var(--ink); border-radius: 999px; overflow: hidden; background: #e9e2d2; }
.gcg-cz-bar i { display: block; height: 100%; background: var(--leaf); }
.gcg-cz-swatches { display: grid; grid-template-columns: repeat(9, minmax(0, 1fr)); gap: 6px; }
.gcg-cz-swatch {
  appearance: none; aspect-ratio: 1; width: 100%; padding: 0; border: 2.5px solid var(--ink); border-radius: 9px;
  background: var(--c); cursor: pointer; position: relative;
}
.gcg-cz-swatch[aria-pressed="true"] { box-shadow: 0 0 0 3px var(--cream), 0 0 0 6px var(--ink); z-index: 1; }
.gcg-cz-swatch--custom {
  background: conic-gradient(#e63946, #ffc93c, #7bd389, #2ec4e6, #7b4dff, #ff5fa2, #e63946); overflow: hidden;
}
.gcg-cz-swatch--custom input { position: absolute; inset: -6px; width: calc(100% + 12px); height: calc(100% + 12px); opacity: 0; cursor: pointer; }
.gcg-cz-swatch--custom[aria-pressed="true"] { background: var(--c); }
.gcg-cz-swatch--custom::after { content: "+"; position: absolute; inset: 0; display: grid; place-items: center; font-weight: 900; color: #fff; text-shadow: 0 0 3px var(--ink), 0 0 3px var(--ink); pointer-events: none; }
.gcg-cz-stepper { display: flex; align-items: center; gap: 10px; }
.gcg-cz-stepper output { min-width: 52px; text-align: center; font-size: 26px; font-weight: 900; font-variant-numeric: tabular-nums; }
.gcg-cz-stepper .gcg-cz-btn { padding: 6px 14px; font-size: 18px; }
.gcg-cz-foot { display: flex; gap: 8px; padding: 12px; border-top: 3px solid var(--ink); background: #ffeec2; }
.gcg-cz-foot .gcg-cz-btn { flex: 1; padding: 11px 8px; }
.gcg-cz-foot .gcg-cz-btn--go { flex: 1.6; }
@media (max-width: 760px), (orientation: portrait) {
  .gcg-cz { grid-template-columns: minmax(0, 1fr); grid-template-rows: minmax(0, 42fr) minmax(0, 58fr); }
  .gcg-cz-panel { border-left: 0; border-top: 4px solid var(--ink); }
  .gcg-cz-tabs { flex-wrap: nowrap; overflow-x: auto; padding: 8px 10px; scrollbar-width: none; }
  .gcg-cz-tab { flex: none; }
  .gcg-cz-hint { display: none; }
  .gcg-cz-title { left: 12px; top: 10px; }
  .gcg-cz-actions { right: 10px; bottom: 10px; }
  .gcg-cz-body { padding: 12px; }
}
@media (prefers-reduced-motion: reduce) {
  .gcg-cz-btn, .gcg-cz-opt { transition: none; }
}
`;

let injected = false;

export function injectStyles() {
  if (injected || typeof document === 'undefined') return;
  injected = true;
  const style = document.createElement('style');
  style.dataset.gcg = 'customizer';
  style.textContent = CSS;
  document.head.appendChild(style);
}
