// Everything but the breaker handles and the plates takes its look from the active Home Assistant theme.
export const CSS = `
:host {
  /* Room for the status bar, home bar and notch. Home Assistant's app sets its own values. */
  --top: var(--safe-area-inset-top, env(safe-area-inset-top, 0px));
  --bottom: var(--safe-area-inset-bottom, env(safe-area-inset-bottom, 0px));
  --left: var(--safe-area-content-inset-left, var(--safe-area-inset-left, env(safe-area-inset-left, 0px)));
  --right: var(--safe-area-content-inset-right, var(--safe-area-inset-right, env(safe-area-inset-right, 0px)));
  --p: var(--primary-color, #009ac7);
  --pt: var(--text-primary-color, #fff);
  --bg: var(--primary-background-color, #fafafa);
  --card: var(--ha-card-background, var(--card-background-color, #fff));
  --floor: var(--card-background-color, #fff);
  --ink: var(--primary-text-color, #141414);
  --sec: var(--secondary-text-color, #5e5e5e);
  --line: var(--divider-color, #0000001f);
  --r: var(--ha-card-border-radius, 12px);
  --rs: min(var(--r), 10px);
  --sh: var(--ha-card-box-shadow, none);
  --bw: var(--ha-card-border-width, 1px);
  --bc: var(--ha-card-border-color, var(--line));
  --warn: var(--warning-color, #c77700);
  --err: var(--error-color, #c62828);
  --good: var(--success-color, #2e7d32);
  --f: var(--ha-font-family-body, var(--mdc-typography-font-family, Roboto, system-ui, sans-serif));
  display: block;
  color: var(--ink);
  font: 16px/1.4 var(--f);
  -webkit-text-size-adjust: 100%;
}
* {
  box-sizing: border-box;
  min-width: 0;
}
h2,
h3,
h4,
p,
ul {
  margin: 0;
  padding: 0;
}
h2 {
  font-size: 20px;
  line-height: 1.2;
  font-weight: 600;
}
h3 {
  font-size: 18px;
  line-height: 1.25;
  font-weight: 600;
}
h4 {
  font-size: 15px;
  font-weight: 600;
}
button,
input,
select,
textarea {
  font: inherit;
  color: inherit;
  letter-spacing: inherit;
}
button {
  cursor: pointer;
  touch-action: manipulation;
  -webkit-tap-highlight-color: transparent;
}
[hidden] {
  display: none !important;
}
:focus-visible {
  outline: 3px solid var(--p);
  outline-offset: 2px;
}
.mk {
  outline: none;
}
.mk:focus-visible .foc {
  stroke: var(--p);
  stroke-width: 3;
}
.app {
  height: 100vh;
  height: 100dvh;
  display: flex;
  flex-direction: column;
  background: var(--bg);
}
header {
  flex: none;
  min-height: calc(56px + var(--top));
  padding: var(--top) max(10px, var(--right)) 0 max(10px, var(--left));
  display: flex;
  align-items: center;
  gap: 6px;
  background: var(--app-header-background-color, var(--card));
  color: var(--app-header-text-color, var(--ink));
  border-bottom: var(--app-header-border-bottom, 1px solid var(--line));
}
header h2 {
  flex: 1;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  padding-left: 4px;
}
.ib {
  width: 44px;
  height: 44px;
  border: 0;
  background: none;
  border-radius: 50%;
  display: grid;
  place-items: center;
  flex: none;
}
.ib svg {
  width: 24px;
  height: 24px;
  fill: currentColor;
}
.btn {
  min-height: 44px;
  padding: 6px 14px;
  border: 1px solid var(--sec);
  border-radius: var(--rs);
  background: transparent;
  font-weight: 600;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
}
.btn.p {
  background: var(--p);
  border-color: var(--p);
  color: var(--pt);
}
.btn.bad {
  border-color: var(--err);
  color: var(--ink);
}
.btn:disabled {
  opacity: 0.4;
  cursor: default;
}
.btn[aria-pressed='true'],
.seg [aria-pressed='true'] {
  background: var(--p);
  color: var(--pt);
  border-color: var(--p);
}
header .btn:not(.p) {
  border-color: currentColor;
}
.row {
  display: flex;
  gap: 8px;
  align-items: center;
  flex-wrap: wrap;
}
.g {
  flex: 1;
}
.sec {
  color: var(--sec);
}
.sm {
  font-size: 14px;
}
.net {
  flex: none;
  padding: 8px 16px;
  background: color-mix(in srgb, var(--warn) 22%, var(--card));
  display: flex;
  gap: 10px;
  align-items: center;
  flex-wrap: wrap;
  font-weight: 500;
}
.scroll {
  flex: 1;
  overflow: auto;
  overscroll-behavior: contain;
  padding: 12px max(12px, var(--right)) calc(16px + var(--bottom)) max(12px, var(--left));
  position: relative;
}
.card {
  background: var(--card);
  border: var(--bw) solid var(--bc);
  border-radius: var(--r);
  box-shadow: var(--sh);
  padding: 14px;
  display: grid;
  gap: 12px;
  align-content: start;
}
.seg {
  display: grid;
  grid-auto-flow: column;
  grid-auto-columns: 1fr;
  border: 1px solid var(--sec);
  border-radius: var(--rs);
  overflow: hidden;
  flex: none;
}
.seg button {
  font-size: 15px;
  white-space: nowrap;
  min-height: 44px;
  border: 0;
  background: none;
  font-weight: 600;
  padding: 4px 8px;
}
.stack {
  display: grid;
  gap: 12px;
  align-content: start;
}
input:not([type='checkbox']),
select,
textarea {
  width: 100%;
  min-height: 44px;
  padding: 9px 12px;
  border: 1px solid var(--sec);
  border-radius: var(--rs);
  background: var(--bg);
  font-size: 16px;
}
select {
  text-overflow: ellipsis;
}
textarea {
  resize: vertical;
}
input[type='checkbox'] {
  width: 24px;
  height: 24px;
  flex: none;
  accent-color: var(--p);
  margin: 0;
}
.tick {
  display: flex;
  gap: 12px;
  align-items: center;
  min-height: 44px;
  font-weight: 500;
}
label.fl {
  display: grid;
  gap: 4px;
  font-weight: 600;
  font-size: 14px;
}
.two {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 10px;
}
.two > .wide {
  grid-column: 1/-1;
}
.box {
  --rh: 44px;
  background: #1b1c1c;
  border: 4px solid #6d746f;
  border-radius: min(var(--r), 8px);
  padding: 5px;
  display: grid;
  grid-template-columns: 1fr 1fr;
  grid-auto-rows: var(--rh);
  gap: 0 6px;
  font-family: system-ui, sans-serif;
}
.br {
  display: flex;
  flex-direction: row-reverse;
  align-items: center;
  gap: 6px;
  border: 0;
  border-top: 1px solid #ffffff38;
  background: #232525;
  color: #f3f4f1;
  padding: 0 6px 0 4px;
  text-align: left;
  overflow: hidden;
  position: relative;
}
.br.right {
  flex-direction: row;
}
.br:focus-visible {
  outline-offset: -3px;
  z-index: 2;
}
.slot {
  flex: none;
  align-self: stretch;
  width: 44px;
  margin: 4px 0;
  background: #000;
  border-radius: 3px;
  display: flex;
  justify-content: flex-end;
}
.right .slot {
  justify-content: flex-start;
}
.off .slot {
  justify-content: flex-start;
}
.right.off .slot {
  justify-content: flex-end;
}
.slot i {
  width: 34px;
  border-radius: 3px;
  background: var(--h);
  color: var(--t);
  display: grid;
  place-items: center;
  font:
    700 15px system-ui,
    sans-serif;
  box-shadow:
    inset 0 2px 0 #ffffff50,
    inset 0 -3px 0 #0004;
}
.br .tx {
  flex: 1;
  font-size: 14px;
  line-height: 1.15;
  font-weight: 500;
  display: -webkit-box;
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 2;
  overflow: hidden;
}
.br small {
  flex: none;
  font-size: 11px;
  color: #b9bdb7;
  max-width: 34px;
  text-align: center;
  line-height: 1.1;
}
.br.dim .tx,
.br.dim small {
  opacity: 0.45;
}
.br.dim .slot i {
  opacity: 0.35;
}
.br.on {
  background: var(--p);
  color: var(--pt);
  box-shadow: inset 0 0 0 3px #fff;
}
.br.on small {
  color: inherit;
}
.blank {
  border-top: 1px solid #ffffff20;
  background: repeating-linear-gradient(45deg, #2c2e2e 0 6px, #262828 6px 12px);
}
.clip {
  pointer-events: none;
  z-index: 1;
  width: 9px;
  margin: 16px 0;
  border: 3px solid #f0e2dc;
  border-radius: 7px;
}
.clip.right {
  justify-self: start;
  margin-left: 3px;
  border-right: 0;
}
.clip.left {
  justify-self: end;
  margin-right: 3px;
  border-left: 0;
}
.box.mini {
  --rh: 12px;
  width: 112px;
  flex: none;
  border-width: 3px;
  padding: 3px;
  gap: 0 4px;
  align-self: start;
}
.mini .br {
  padding: 0;
  justify-content: flex-start;
  border-top-width: 1px;
}
.mini .br i {
  width: 15px;
  align-self: stretch;
  margin: 1px 0;
  background: var(--h);
  border-radius: 1.5px;
}
.mini .br.dim i {
  opacity: 0.65;
}
.mini .br.on {
  box-shadow:
    0 0 0 2px #fff,
    0 0 0 4px var(--p);
  z-index: 2;
  border-radius: 2px;
}
.mini .br.on i {
  opacity: 1;
}
.mini .clip {
  display: none;
}
.hnds {
  display: inline-flex;
  gap: 5px;
  flex: none;
}
.hnd {
  width: 38px;
  height: 52px;
  border-radius: 4px;
  background: var(--h);
  color: var(--t);
  display: grid;
  place-items: center;
  font:
    700 18px system-ui,
    sans-serif;
  box-shadow:
    inset 0 3px 0 #ffffff50,
    inset 0 -4px 0 #0004,
    0 0 0 3px #1b1c1c;
}
.hnds .hnd {
  margin: 3px;
}
.tag {
  display: inline-block;
  background: var(--h);
  color: var(--t);
  border-radius: 4px;
  padding: 1px 6px;
  font:
    700 13px/1.35 system-ui,
    sans-serif;
  white-space: nowrap;
  box-shadow:
    0 0 0 1px #0007,
    inset 0 0 0 1px #ffffff60;
  flex: none;
}
.planw {
  background: var(--bg);
  border: var(--bw) solid var(--bc);
  border-radius: var(--r);
  box-shadow: var(--sh);
  overflow: hidden;
  position: relative;
}
.plan {
  display: block;
  width: 100%;
  height: auto;
  user-select: none;
  -webkit-user-select: none;
}
.plan {
  touch-action: pan-x pan-y;
}
.zoomed .plan {
  touch-action: none;
  cursor: grab;
}
.zbar {
  display: flex;
  align-items: center;
  gap: 4px;
  height: 45px;
  padding: 0 4px 0 12px;
  border-top: 1px solid var(--line);
  background: var(--card);
}
.zbar .ib {
  font-size: 26px;
  line-height: 1;
  color: var(--ink);
}
.zbar .ib:disabled {
  opacity: 0.35;
}
.zbar .x {
  min-width: 44px;
  min-height: 44px;
}
.arm .plan {
  cursor: crosshair;
}
.drag .mk {
  touch-action: none;
  cursor: grab;
}
.mk {
  cursor: pointer;
}
.li {
  display: flex;
  gap: 10px;
  align-items: center;
  width: 100%;
  min-height: 44px;
  padding: 6px 0;
  border: 0;
  border-top: 1px solid var(--line);
  background: none;
  text-align: left;
}
.li:first-child {
  border-top: 0;
}
.li .mhn {
  width: 22px;
  height: 30px;
  font-size: 12px;
  border-radius: 3px;
  box-shadow:
    inset 0 2px 0 #ffffff50,
    0 0 0 2px #1b1c1c;
}
.dead {
  display: grid;
  grid-template-columns: auto 1fr;
  gap: 0 14px;
}
.dead > * {
  padding: 6px 0;
  border-top: 1px solid var(--line);
}
.dead > :nth-child(-n + 2) {
  border-top: 0;
}
.dead b {
  font-weight: 600;
}
.warn {
  border-left: 5px solid var(--warn);
  background: color-mix(in srgb, var(--warn) 15%, var(--card));
  padding: 9px 12px;
  border-radius: min(var(--r), 6px);
  font-weight: 500;
}
.live {
  border-left-color: #ffd23f;
  background: color-mix(in srgb, #ffd23f 24%, var(--card));
}
.ans {
  display: flex;
  gap: 14px;
}
.ans > .t {
  flex: 1;
  display: grid;
  gap: 6px;
  align-content: start;
}
.hw {
  display: flex;
  gap: 14px;
  align-items: center;
}
.m .hw {
  display: grid;
  gap: 8px;
  justify-items: start;
}
.m .hnd {
  width: 32px;
  height: 42px;
  font-size: 16px;
}
.ans {
  position: relative;
}
.ans .ib {
  position: absolute;
  right: -8px;
  top: -8px;
}
.ans .big {
  padding-right: 36px;
}
.big {
  font-size: 21px;
  line-height: 1.2;
  font-weight: 700;
}
.pal {
  display: flex;
  gap: 8px;
  overflow-x: auto;
  padding: 3px;
  scrollbar-width: thin;
}
.pal .btn {
  flex: none;
  background: var(--card);
  padding: 4px 11px;
}
.ic {
  flex: none;
  overflow: visible;
}
.btn[aria-pressed='true'] {
  background: var(--p);
}
.gang {
  border-top: 1px solid var(--line);
  padding-top: 12px;
  display: grid;
  gap: 10px;
}
.x {
  border: 0;
  background: none;
  min-height: 44px;
  min-width: 44px;
  padding: 0 6px;
  font-weight: 600;
  text-decoration: underline;
  text-underline-offset: 3px;
}
.save {
  font-weight: 600;
  font-size: 14px;
  white-space: nowrap;
}
.toast {
  position: absolute;
  left: 50%;
  bottom: calc(16px + var(--bottom));
  transform: translateX(-50%);
  z-index: 20;
  background: #1d1f1f;
  color: #fff;
  border-radius: var(--rs);
  padding: 4px 8px 4px 16px;
  display: flex;
  align-items: center;
  gap: 8px;
  max-width: calc(100% - 24px);
  min-height: 52px;
  box-shadow: 0 6px 24px #0007;
}
.toast .x {
  color: #fff;
}
.over {
  position: absolute;
  inset: 0;
  z-index: 30;
  background: #0008;
  display: grid;
  place-items: center;
  padding: max(12px, var(--top)) max(12px, var(--right)) max(12px, var(--bottom)) max(12px, var(--left));
}
.dlg {
  background: var(--card);
  border: var(--bw) solid var(--bc);
  border-radius: var(--r);
  width: min(560px, 100%);
  max-height: 100%;
  overflow: auto;
  padding: 16px;
  display: grid;
  gap: 12px;
  align-content: start;
}
.over.top {
  place-items: start center;
}
.sheet {
  flex: none;
  max-height: 52%;
  overflow: auto;
  background: var(--card);
  border-top: 2px solid var(--p);
  box-shadow: 0 -6px 24px #0005;
  padding: 14px max(14px, var(--right)) calc(14px + var(--bottom)) max(14px, var(--left));
  display: grid;
  gap: 12px;
  align-content: start;
  z-index: 3;
  overscroll-behavior: contain;
}
.narrow .stick {
  position: sticky;
  top: -12px;
  z-index: 3;
  background: var(--bg);
  margin: -12px -12px 0;
  padding: 12px 12px 8px;
  display: grid;
  gap: 8px;
}
.narrow .inner {
  max-width: 680px;
  margin: auto;
}
.cols {
  display: grid;
  gap: 14px;
  grid-template-columns: minmax(330px, 400px) minmax(0, 1fr);
  align-items: start;
  max-width: 1700px;
  margin: auto;
}
.cols.three {
  grid-template-columns: minmax(250px, 320px) minmax(0, 1fr) minmax(330px, 390px);
}
.wide .pal {
  flex-wrap: wrap;
}
@media (min-height: 790px) {
  .wide .stay {
    position: sticky;
    top: 0;
  }
}
@media (max-width: 1149px) {
  .cols.three {
    grid-template-columns: 300px minmax(0, 1fr);
  }
  .cols.three > :last-child {
    grid-column: 2;
  }
}
@media (prefers-reduced-motion: reduce) {
  * {
    transition: none !important;
    scroll-behavior: auto !important;
  }
}
`;
