// A paper version: the box, what is on each breaker, rooms, both floors and the electrician list.
// It is built in this page from data already loaded, so there is no address anyone could open.
import { cap } from './model.js';
import { esc, planSVG, boxHTML, tag, handle } from './draw.js';
import { CSS } from './styles.js';
const PAGE = `
@page {
  size: letter;
  margin: 11mm;
}
@page wide {
  size: letter landscape;
  margin: 9mm;
}
body {
  margin: 0;
  background: #fff;
}
* {
  -webkit-print-color-adjust: exact;
  print-color-adjust: exact;
}
.pg {
  break-after: page;
  --p: #0a6;
  --bg: #fff;
  --card: #fff;
  --floor: #fff;
  --ink: #111;
  --sec: #444;
  --line: #bbb;
  font:
    10.5pt/1.35 system-ui,
    sans-serif;
  color: #111;
}
.pg:last-child {
  break-after: auto;
}
.pg.w {
  page: wide;
}
h1 {
  font-size: 18pt;
  margin: 0 0 2mm;
}
h2 {
  font-size: 13pt;
  margin: 4mm 0 1mm;
}
p {
  margin: 0;
}
.box {
  --rh: 13.2mm;
  font-size: 10pt;
}
.br .tx {
  font-size: 10pt;
  -webkit-line-clamp: 3;
}
.br small {
  font-size: 9pt;
  color: #fff;
  max-width: 44px;
}
table {
  border-collapse: collapse;
  width: 100%;
}
td,
th {
  border-top: 1px solid #999;
  padding: 1.3mm 1.5mm;
  text-align: left;
  vertical-align: top;
}
th {
  border-top: 0;
}
tr {
  break-inside: avoid;
}
td:nth-child(2) {
  width: 74mm;
}
td .tag {
  margin-left: 1mm;
}
.hnd {
  width: 22px;
  height: 28px;
  font-size: 10px;
  margin: 2px;
  box-shadow: 0 0 0 2px #1b1c1c;
}
.rooms {
  columns: 2;
  column-gap: 8mm;
}
.rm {
  break-inside: avoid;
  margin-bottom: 3mm;
}
.rm h3 {
  font-size: 11.5pt;
  border-bottom: 1px solid #111;
}
.rm p {
  padding: 0.6mm 0;
}
.plan {
  width: 100%;
  max-height: 172mm;
}
`;
// Prints a page of its own from a hidden frame. `ready` can adjust it first.
export async function printPage(html, ready) {
  if (typeof window.print !== 'function') throw new Error('no print');
  document.getElementById('bp-print')?.remove();
  const f = document.createElement('iframe');
  f.id = 'bp-print';
  f.style.cssText = 'position:fixed;width:0;height:0;border:0;right:0;bottom:0';
  f.srcdoc = html;
  await new Promise(r => {
    f.onload = r;
    document.body.append(f);
  });
  ready?.(f.contentDocument);
  if (window.bpNoPrint) return html;
  f.contentWindow.focus();
  f.contentWindow.print();
  return html;
}

export async function printPanel(M) {
  const when = new Date().toLocaleDateString(undefined, { dateStyle: 'medium' }),
    foot = /* HTML */ `<p style="margin-top:2mm;color:#444">
      Printed ${esc(when)}. This is what was found, not proof a wire is dead. Test before touching.
    </p>`;
  const warn = M.circuits
    .filter(b => M.info(b.id).warn)
    .map(
      b =>
        /* HTML */ `<p style="border-left:4px solid #c70;padding-left:3mm;margin-bottom:2mm">
          <b>${esc(M.where(b.id))}:</b> ${esc(M.info(b.id).warn)}
        </p>`,
    )
    .join('');
  const sched = M.circuits
    .map(b => {
      const c = M.info(b.id),
        f = M.feeds(b.id);
      return /* HTML */ `<tr>
        <td>${handle(M, b.id)}</td>
        <td>
          <b>${esc(M.where(b.id))}</b><br />${esc(M.looks(b.id))}${c.pos === 'off' ? ', switched off' : ''}
          ${tag(M, b.id)}
        </td>
        <td>
          ${c.name ? `<b>${esc(c.name)}.</b> ` : ''}${
            f.map(([r, s]) => `<b>${esc(r)}:</b> ${esc(M.tally(s))}`).join('. ') ||
            (c.name ? '' : 'Nothing found')
          }
        </td>
      </tr>`;
    })
    .join('');
  const rooms = M.areas
    .map(
      ([a, rs]) =>
        /* HTML */ `<h2>${esc(a)}</h2>
          <div class="rooms">
            ${rs
              .filter(r => M.inRoom(r).length)
              .map(
                r =>
                  /* HTML */ `<div class="rm">
                    <h3>${esc(r)}</h3>
                    ${M.inRoom(r)
                      .map(
                        ([b, s]) =>
                          /* HTML */ `<p>
                            ${tag(M, b)} ${esc(cap(M.tally(s)))}.
                            <span style="color:#444">${esc(M.where(b))}</span>
                          </p>`,
                      )
                      .join('')}
                  </div>`,
              )
              .join('')}
          </div>`,
    )
    .join('');
  const plans = Object.keys(M.levels)
    .map(l => {
      const v = M.doc.plan.viewBox,
        view = [v[0] - 12, v[1] - 10, v[2] + 24, v[3] + 20];
      return /* HTML */ `<section class="pg w">
        <h1>${esc(M.levels[l].name)}</h1>
        ${planSVG(M, { lvl: l, view, px: 1000, size: 0.85, tags: () => true, tagSize: 9.5 })}
      </section>`;
    })
    .join('');
  const fix = /* HTML */ `<h2>Outlets and switches to fix</h2>
    ${
      M.problems()
        .map(
          ([, m]) =>
            /* HTML */ `<p>
              ${M.breakersOf(m)
                .map(b => tag(M, b))
                .join(' ')} <b>${esc(m.pb)}:</b> ${esc(M.room(m))},
              ${esc(M.sum(m).toLowerCase())}${m.note ? `. ${esc(m.note)}` : ''}
            </p>`,
        )
        .join('') || '<p>None found.</p>'
    }${[...new Set((M.doc.notes || []).map(n => n.group))]
      .map(
        g =>
          /* HTML */ `<h2>${esc(g)}</h2>
            ${M.doc.notes
              .filter(n => n.group === g)
              .map(
                n =>
                  /* HTML */ `<p style="margin-bottom:1.5mm">
                    <b>${esc(n.on)}: ${esc(n.title)}.</b> ${esc(n.text)}
                  </p>`,
              )
              .join('')}`,
      )
      .join('')}`;
  const html = `<!DOCTYPE html><html>
<head>
<meta charset="utf-8">
<title>Breaker panel ${esc(when)}</title>
<style>${CSS.replace(':host', '.pg')}${PAGE}</style>
</head>
<body>
<section class="pg">
<h1>Breaker panel</h1>${warn}${boxHTML(M)}
<p style="margin-top:2mm">Drawn as it looks with the door open. The small codes match the floor plans. They are not printed on the real box.</p>${foot}
</section>
<section class="pg">
<h1>What each breaker feeds</h1><table><tr><th></th><th>Where</th><th>What goes dead</th></tr>${sched}</table>
</section>
<section class="pg">
<h1>Room by room</h1>${rooms}
</section>${plans}
<section class="pg">
<h1>For the electrician</h1>${fix}${foot}
</section>
</body></html>`;
  return printPage(html);
}
