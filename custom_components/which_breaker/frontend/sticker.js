// A 4 x 6 inch sticker for inside the panel door: every breaker in its real position, and what it feeds.
// Black only, because shipping label printers have no color. Handle colors are written as words.
import { cap, colorName, topOf } from './model.js';
import { esc } from './draw.js';
import { printPage } from './print.js';

const STYLE = `
@page {
  size: 4in 6in;
  margin: 0;
}
* {
  box-sizing: border-box;
  margin: 0;
  -webkit-print-color-adjust: exact;
  print-color-adjust: exact;
}
body {
  background: #fff;
  color: #000;
  font: 7pt/1.15 Arial, Helvetica, sans-serif;
}
.sticker {
  width: 4in;
  height: 5.99in;
  padding: 0.12in;
  overflow: hidden;
  display: flex;
  flex-direction: column;
  gap: 0.05in;
}
h1 {
  font-size: 13pt;
  line-height: 1;
}
.top {
  display: flex;
  justify-content: space-between;
  align-items: baseline;
}
.box {
  flex: 1;
  min-height: 0;
  display: grid;
  grid-template-columns: 1fr 1fr;
  border: 1.5pt solid #000;
}
.b {
  display: flex;
  min-width: 0;
  min-height: 0;
  overflow: hidden;
  border-bottom: 0.5pt solid #000;
}
.b.right {
  flex-direction: row-reverse;
  border-left: 1.5pt solid #000;
}
.t {
  flex: 1;
  min-width: 0;
  overflow: hidden;
  align-self: center;
  max-height: 100%;
  padding: 0 0.04in;
  font-weight: 600;
  overflow-wrap: break-word;
}
.h {
  flex: none;
  width: 0.36in;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  border: 0 solid #000;
  line-height: 1;
}
.left .h {
  border-left-width: 0.5pt;
}
.right .h {
  border-right-width: 0.5pt;
}
.h b {
  font-size: 11pt;
}
.h span {
  font-size: 5.5pt;
  margin-top: 0.5pt;
}
.clipped .h {
  border-width: 0 2.5pt;
}
`;

// One room gets its details too, so two breakers for the same room do not read the same.
const says = (M, id) => {
  const label = M.label(id),
    feeds = M.feeds(id);
  return feeds.length === 1 && label === feeds[0][0] ? `${label}: ${M.tally(feeds[0][1])}` : label;
};

export function stickerHTML(M) {
  const rows = Math.ceil(Math.max(2, ...M.breakers.map(b => topOf(b) + b.halfRows)) / 2) * 2,
    when = new Date().toLocaleDateString(undefined, { dateStyle: 'medium' }),
    clipped = M.ordered.some(b => M.group(b.id).length > 1);
  const breakers = M.ordered
    .map(b => {
      const off = M.info(b.id).pos === 'off';
      return /* HTML */ `<div
        class="b ${b.side} ${M.group(b.id).length > 1 ? 'clipped' : ''}"
        style="grid-column:${b.side === 'left' ? 1 : 2};grid-row:${topOf(b) + 1}/span ${b.halfRows}"
      >
        <div class="t">${esc(cap(says(M, b.id)))}${off ? ' (off)' : ''}</div>
        <div class="h"><b>${esc(b.amps)}</b><span>${esc(cap(colorName(b.handle)))}</span></div>
      </div>`;
    })
    .join('');
  return /* HTML */ `<!DOCTYPE html>
    <html>
      <head>
        <meta charset="utf-8" />
        <title>Breaker sticker</title>
        <style>
          ${STYLE}
        </style>
      </head>
      <body>
        <div class="sticker">
          <div class="top">
            <h1>Breaker panel</h1>
            <span>${esc(when)}</span>
          </div>
          <div class="box" style="grid-template-rows:repeat(${rows},minmax(0,1fr))">${breakers}</div>
          <p>
            ${clipped ? 'Thick bars: clipped together, so they switch as one. ' : ''}<b
              >This is what was found, not proof a wire is dead. Test before touching.</b
            >
          </p>
        </div>
      </body>
    </html>`;
}

// Each label gets the largest type that fits its space.
export function fitText(doc) {
  for (const t of doc.querySelectorAll('.t')) {
    const space = t.parentElement.clientHeight - 2;
    for (let size = 9; size >= 5; size -= 0.25) {
      t.style.fontSize = `${size}pt`;
      if (t.scrollHeight <= space && t.scrollWidth <= t.clientWidth) break;
    }
  }
}

export const printSticker = M => printPage(stickerHTML(M), fitText);
