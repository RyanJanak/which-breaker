// Drawing: marks, the floor plan and the breaker box. All text from the data goes through esc().
import { isRound, isSwitch, isBig, topOf, colorName } from './model.js';
export const esc = t =>
  String(t ?? '').replace(
    /[&<>"']/g,
    c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c],
  );
export const hex = (c, d = '#3a3b3b') => (/^#[0-9a-f]{3,8}$/i.test(c || '') ? c : d);
const num = v => (Number.isFinite(+v) ? +v : 0),
  path = d => (/^[MLHVAZCQSmlhvazcqs0-9 ,.\-]*$/.test(d) ? d : '');
export const colors = b => `--h:${hex(b.handle)};--t:${hex(b.handleText, '#fff')}`;

const INK = '#2b2f2b',
  dots = (x, ys, r) => ys.map(y => `<circle cx="${x + 7}" cy="${y}" r="${r}" fill="${INK}"/>`).join('');
function face(k, x) {
  const o = y => `<rect x="${x + 3.5}" y="${y}" width="7" height="7" rx="2.5" fill="${INK}"/>`;
  if (isBig(k))
    return `<circle cx="${x + 7}" cy="12" r="6.2" fill="${INK}"/><path d="M${x + 4.6} 9.5v4M${x + 9.4} 9.5v4M${x + 7} 14.5v1.6" stroke="#fff" stroke-width="1.5"/>`;
  if (k === 'pin' || k === 'pover')
    return (
      `<rect x="${x + 2.5}" y="3" width="9" height="18" rx="2" fill="${k === 'pin' ? '#fff' : '#ffd23f'}" stroke="${INK}" ${
        k === 'pin' ? 'stroke-dasharray="2.4 1.6"' : ''
      }/>` + dots(x, [6.6, 10.2, 13.8, 17.4], 1.4)
    );
  if (isSwitch(k))
    return `<rect x="${x + 3.5}" y="4" width="7" height="16" rx="1.5" fill="${
      k === 'sw' || k === 'way3' ? '#d5d9d2' : '#8fbbe8'
    }" stroke="${INK}"/><path d="M${x + 3.5} 12h7" stroke="${INK}"/>`;
  if (k === 'pico') return dots(x, [5.5, 9.8, 14.2, 18.5], 1.7);
  if (k === 'new') return `<path d="M${x + 7} 8v8M${x + 3} 12h8" stroke="#6b746b" stroke-width="1.6"/>`;
  if (k === 'blank') return '';
  if (k === 'other')
    return `<text x="${x + 7}" y="16.5" text-anchor="middle" font-size="13" font-weight="700" fill="${INK}">?</text>`;
  const mid = { gfci: [10.9, 2.2, '#d63a34'], prot: [11.4, 1.2, '#d63a34'], usb: [11, 2, '#1f6fc4'] }[k];
  return (
    o(3.2) +
    o(13.8) +
    (mid ? `<rect x="${x + 4}" y="${mid[0]}" width="6" height="${mid[1]}" fill="${mid[2]}"/>` : '')
  );
}
function roundFace(k, red) {
  const q = `stroke="${INK}" stroke-width="1.7" fill="none"`,
    fan = c =>
      [45, 135, 225, 315]
        .map(
          a => `<ellipse cx="12" cy="6.6" rx="2.3" ry="4.2" fill="${INK}" transform="rotate(${a} 12 12)"/>`,
        )
        .join('') + `<circle cx="12" cy="12" r="3" fill="${c}" stroke="${INK}"/>`;
  const L = { cond: 'AC', ahu: 'AH', tstat: 'T', vent: 'V', smoke: 'S', jbox: 'J', rnew: '+' };
  return (
    `<circle cx="12" cy="12" r="12" fill="${
      k === 'light' ? '#ffe98a' : ['cond', 'ahu', 'tstat'].includes(k) ? '#cfe5f7' : '#fff'
    }" stroke="${red ? '#d63a34' : '#10150f'}" stroke-width="${red ? 2.4 : 1.4}"/>` +
    (k === 'light'
      ? `<path d="M5.5 5.5l13 13M18.5 5.5l-13 13" ${q}/>`
      : k === 'cfan'
        ? fan('#fff')
        : k === 'cfl'
          ? fan('#ffd23f')
          : `<text x="12" y="16.2" text-anchor="middle" font-size="${L[k]?.length > 1 ? 10.5 : 13}" font-weight="700" fill="${INK}">${L[k] || '?'}</text>`)
  );
}
// Wired gangs share one plate. Each Pico gets its own dashed plate beside it. Returns [svg, width].
export function plate(slots, red) {
  if (isRound(slots[0]?.k)) return [roundFace(slots[0].k, red), 24];
  let x = 0,
    o = '';
  const w = slots.filter(s => s.k !== 'pico'),
    p = slots.length - w.length;
  if (w.length) {
    const W = w.length * 14 + 2;
    o +=
      `<rect width="${W}" height="24" rx="3" fill="#fff" stroke="${red ? '#d63a34' : '#10150f'}" stroke-width="${red ? 2.4 : 1.4}"/>` +
      w.map((s, i) => face(s.k, 1 + i * 14)).join('');
    x = W + 2;
  }
  for (let i = 0; i < p; i++) {
    o +=
      `<rect x="${x}" width="14" height="24" rx="3" fill="#fff" stroke="#10150f" stroke-width="1.4" stroke-dasharray="3 2"/>` +
      face('pico', x);
    x += 16;
  }
  return [o, x - 2];
}
export const icon = (slots, h = 34) => {
  const [o, w] = plate(slots);
  return `<svg class="ic" viewBox="-2 -2 ${w + 4} 28" height="${h}" aria-hidden="true">${o}</svg>`;
};

// ---- Marks near a wall turn so their top touches it, which makes gang 1 the left one when you face it.
function wallAt(L, m) {
  let b = null;
  for (const [x1, y1, x2, y2, t] of L.walls || []) {
    const len = Math.hypot(x2 - x1, y2 - y1),
      ux = (x2 - x1) / len,
      uy = (y2 - y1) / len,
      s = (m.x - x1) * ux + (m.y - y1) * uy,
      k = Math.max(0, Math.min(len, s)),
      o = (m.y - y1) * ux - (m.x - x1) * uy,
      D = Math.hypot(s - k, Math.max(0, Math.abs(o) - t / 2));
    if (Math.abs(o) > t / 2 && (!b || D < b.D - 0.6)) b = { D, t, ux, uy, o, s, x1, y1 };
  }
  return b && b.D <= (isRound(m.slots[0]?.k) ? 12.5 : 14) ? b : null;
}
export function place(L, m, w, k) {
  const b = wallAt(L, m),
    R = isRound(m.slots[0]?.k);
  if (!b) return { x: m.x, y: m.y, a: R ? 0 : m.a || 0, nx: 0, ny: 1 };
  const g = b.o > 0 ? 1 : -1,
    nx = -b.uy * g,
    ny = b.ux * g,
    auto = (Math.round((Math.atan2(-ny, -nx) * 180) / Math.PI) + 450) % 360,
    a = R ? 0 : (m.a ?? auto),
    h = b.t / 2 + k * ((a - auto) % 180 ? w / 2 : 12) + k;
  return { x: b.x1 + b.ux * b.s + nx * h, y: b.y1 + b.uy * b.s + ny * h, a, nx, ny };
}
// Pull a point to the near side of the closest wall.
export function snap(L, x, y, k) {
  let best = null;
  for (const [a, b, c, d, t] of L.walls || []) {
    const n = (c - a) ** 2 + (d - b) ** 2,
      q = Math.max(0, Math.min(1, ((x - a) * (c - a) + (y - b) * (d - b)) / n)),
      px = a + q * (c - a),
      py = b + q * (d - b),
      D = Math.hypot(x - px, y - py);
    if (!best || D - t / 2 < best.D - best.t / 2) best = { D, t, px, py };
  }
  if (!best || best.D > (isRound(k) ? 13 : 22) + best.t / 2 || best.D < 0.01)
    return [Math.round(x), Math.round(y)];
  const r = (best.t / 2 + 11) / best.D;
  return [Math.round(best.px + (x - best.px) * r), Math.round(best.py + (y - best.py) * r)];
}
// The part of the plan to show for one room, shaped to fit the space.
export function frame(M, lvl, room, ratio) {
  const L = M.levels[lvl];
  if (!L) return [0, 0, 100, 100];
  if (!room) return M.doc.plan.viewBox.map(num);
  const r = L.rooms?.[room];
  let [x, y, X, Y] = r ? [r[0], r[1], r[0] + r[2], r[1] + r[3]] : [1e9, 1e9, -1e9, -1e9];
  for (const m of Object.values(M.marks))
    if (m.lvl === lvl && M.room(m) === room) {
      x = Math.min(x, m.x - (r ? 0 : 60));
      y = Math.min(y, m.y - (r ? 0 : 60));
      X = Math.max(X, m.x + (r ? 0 : 60));
      Y = Math.max(Y, m.y + (r ? 0 : 60));
    }
  if (x > X) return M.doc.plan.viewBox.map(num);
  const p = 26;
  let b = [x - p, y - p, X - x + 2 * p, Y - y + 2 * p],
    H = b[2] / ratio;
  if (H > b[3]) {
    b[1] -= (H - b[3]) / 2;
    b[3] = H;
  } else {
    const W = b[3] * ratio;
    b[0] -= (W - b[2]) / 2;
    b[2] = W;
  }
  return b;
}
/* o: lvl, view [x,y,w,h], px (drawn width), size, room, hot(m,id), sel, ring, dots, tags(m,id), ok(m,id), wires(m,id), names, nums:id */
export function planSVG(M, o) {
  const L = M.levels[o.lvl];
  if (!L) return '';
  const [X, Y, W, H] = o.view,
    U = W / Math.max(o.px, 1),
    k = U * (o.size || 1),
    fs = Math.min(14 * U, 26),
    taken = [];
  const E = Object.entries(M.marks)
    .filter(([, m]) => m.lvl === o.lvl)
    .map(([id, m]) => {
      const [g, w] = plate(m.slots, M.unknown(m));
      const z = o.pick && id === o.sel ? k * 1.35 : k;
      return { id, m, g, w, k: z, q: place(L, m, w, z) };
    });
  // With one mark picked, it and whatever it is linked to stay bright and the rest fade back.
  const P = o.pick && E.find(e => e.id === o.sel),
    kin = (m, id) =>
      !P ||
      id === P.id ||
      m.slots.some(q => M.switches(q).some(x => x.d === P.id)) ||
      P.m.slots.some(q => M.switches(q).some(x => x.d === id));
  E.sort((a, b) => (a.id === o.sel) - (b.id === o.sel)); // the picked one goes on top
  const lines = (a, extra = '') =>
    (a || [])
      .map(
        w =>
          `<path d="M${num(w[0])} ${num(w[1])}L${num(w[2])} ${num(w[3])}" stroke-width="${num(w[4]) || 2}" stroke-linecap="${w[4] > 5 ? 'butt' : 'square'}" ${extra}/>`,
      )
      .join('');
  const under = o.lvl !== 'main' && M.levels.main ? `<g opacity=".2">${lines(M.levels.main.walls)}</g>` : '';
  let s = `<g fill="none" stroke="var(--ink)">${under}</g><g fill="var(--floor)">${(L.fill || [])
    .map(d => `<path d="${path(d)}"/>`)
    .join('')}</g><g fill="none" stroke="var(--ink)">${lines(L.walls)}${lines(L.thin)}${(L.doors || [])
    .map(d => `<path d="${path(d)}" stroke-width="1.6"/>`)
    .join('')}${lines(
    (L.openEdges || []).map(e => [...e.slice(0, 4), 2.5]),
    'stroke-dasharray="9 7"',
  )}</g>`;
  if (o.names !== false)
    s += (L.labels || [])
      .map(([n, x, y0]) => {
        const y =
            y0 +
            ([0, 34, -34, 62].find(
              d =>
                !E.some(
                  e => Math.abs(e.q.x - x) < 38 * U && Math.abs(e.q.y - y0 - d * U + fs * 0.35) < 20 * U,
                ),
            ) || 0) *
              U,
          hw = String(n).length * fs * 0.28;
        if (o.tags) taken.push([x - hw, y - fs * 0.8, x + hw, y + fs * 0.2]);
        return `<text x="${num(x)}" y="${y}" font-size="${fs}" text-anchor="middle" font-weight="600" fill="var(--sec)" paint-order="stroke" stroke="var(--floor)" stroke-width="${4 * U}">${esc(n)}</text>`;
      })
      .join('');
  if (o.wires)
    for (const e of E)
      if (o.wires(e.m, e.id))
        for (const q of e.m.slots)
          for (const w of M.switches(q)) {
            const a = E.find(z => z.id === w.d);
            if (!a || a === e) continue;
            const r = (a.q.a * Math.PI) / 180,
              lx = isRound(a.m.slots[0].k) ? 0 : (8 + 14 * M.wired(a.m).indexOf(w.s) - a.w / 2) * a.k,
              ly = 12 * a.k,
              ax = a.q.x + lx * Math.cos(r) - ly * Math.sin(r),
              ay = a.q.y + lx * Math.sin(r) + ly * Math.cos(r);
            s += `<path d="M${ax} ${ay}Q${(ax + e.q.x) / 2 + (e.q.y - ay) * 0.16} ${(ay + e.q.y) / 2 - (e.q.x - ax) * 0.16} ${e.q.x} ${e.q.y}" fill="none" stroke="var(--p)" stroke-width="${2 * U}" stroke-dasharray="${7 * U} ${4 * U}"/>`;
          }
  if (P)
    s += `<circle cx="${P.q.x}" cy="${P.q.y}" r="${Math.hypot(P.w / 2, 12) * P.k + 13 * U}" fill="var(--p)" fill-opacity=".25" stroke="var(--p)" stroke-width="${2.5 * U}"/>`;
  for (const e of E) {
    const w = (e.w / 2) * e.k + (e === P ? 9 : 3) * U,
      r = (e === P ? 19 : 15) * e.k,
      v = Math.abs(Math.sin((e.q.a * Math.PI) / 180)) > 0.5;
    taken.push([e.q.x - (v ? r : w), e.q.y - (v ? w : r), e.q.x + (v ? r : w), e.q.y + (v ? w : r)]);
  }
  let tags = '';
  for (const { id, m, g, w, q, k: z } of E) {
    const h = o.hot ? o.hot(m, id) : true,
      sl = o.sel === id,
      dim = kin(m, id) ? 1 : 0.4;
    if (o.dots && !h && !sl) {
      s += `<circle cx="${q.x}" cy="${q.y}" r="${3 * U}" fill="var(--sec)" opacity=".5"/>`;
      continue;
    }
    const wn = M.wired(m).length;
    s +=
      `<g class="mk" data-m="${esc(id)}" ${
        o.act
          ? `tabindex="0" role="button" aria-label="${esc(`${M.room(m)}, ${M.sum(m)}${m.pb ? ', problem: ' + m.pb : ''}`)}"`
          : ''
      } transform="translate(${q.x} ${q.y}) rotate(${q.a}) scale(${z}) translate(${-w / 2} -12)" opacity="${h || sl ? dim : 0.25}">${
        sl || (typeof o.ring === 'function' ? o.ring(m, id) : o.ring && h)
          ? `<rect x="-5" y="-5" width="${w + 10}" height="34" rx="6" fill="var(--p)" stroke="var(--${P && sl ? 'ink' : 'floor'})" stroke-width="${P && sl ? 2 : 1}"/>`
          : ''
      }<rect class="foc" x="-6" y="-6" width="${w + 12}" height="36" rx="7" fill="none"/>${g}` +
      (m.pb
        ? `<path transform="translate(${w} 24) rotate(${-q.a})" d="M0-8.5L8.5 6.5H-8.5ZM0-3v5M0 3.8v1.2" fill="#ff9500" stroke="#10150f" stroke-width="1.3"/>`
        : '') +
      (o.ok?.(m, id)
        ? `<g transform="rotate(${-q.a} ${w} 0)"><circle cx="${w}" r="6.5" fill="#14713d" stroke="#fff"/><path d="M${w - 2.8} 0l2 2.2 3.8-4.2" fill="none" stroke="#fff" stroke-width="1.7"/></g>`
        : '') +
      (o.nums === id && wn > 1
        ? M.wired(m)
            .map(
              (_, i) =>
                `<g transform="translate(${8 + 14 * i} 32) rotate(${-q.a})"><circle r="6.6" fill="#10150f" stroke="#fff"/><text y="3.5" text-anchor="middle" font-size="10" font-weight="700" fill="#fff">${i + 1}</text></g>`,
            )
            .join('')
        : '') +
      '</g>';
  }
  for (const { id, m, q } of P ? [P, ...E.filter(e => e !== P)] : E) {
    // the picked one gets the closest spot for its tag
    const h = o.hot ? o.hot(m, id) : true,
      sl = o.sel === id,
      dim = kin(m, id) ? 1 : 0.4;
    const bs = o.tags?.(m, id) ? M.breakersOf(m) : [];
    if (!bs.length || q.x < X || q.y < Y || q.x > X + W || q.y > Y + H) continue;
    const f = (o.tagSize || 12) * U,
      ws = bs.map(b => M.name(b).length * f * 0.6 + 8 * U),
      tw = ws.reduce((a, b) => a + b),
      th = f * 1.45;
    let p = null;
    out: for (const dist of [20, 32, 44, 56, 68, 80])
      for (const side of [0, 0.6, -0.6, 1.57, -1.57]) {
        const c = Math.cos(side),
          n = Math.sin(side),
          dx = q.nx * c - q.ny * n,
          dy = q.nx * n + q.ny * c,
          cx = q.x + dx * (dist * U + (Math.abs(dx) > 0.5 ? tw / 2 - 6 * U : 0)),
          cy = q.y + dy * (dist * U + 4 * U),
          b = [cx - tw / 2, cy - th / 2, cx + tw / 2, cy + th / 2];
        if (b[0] < X || b[1] < Y || b[2] > X + W || b[3] > Y + H) continue;
        if (taken.every(t => b[0] > t[2] || b[2] < t[0] || b[1] > t[3] || b[3] < t[1])) {
          p = b;
          break out;
        }
      }
    if (!p) continue;
    taken.push(p);
    let x = p[0];
    tags +=
      `<g opacity="${h || sl ? dim : 0.35}" pointer-events="none"><path d="M${q.x} ${q.y}L${(p[0] + p[2]) / 2} ${(p[1] + p[3]) / 2}" stroke="var(--sec)" stroke-width="${U}" opacity=".5"/>` +
      bs
        .map((b, i) => {
          const B = M.by[b],
            r = `<rect x="${x}" y="${p[1]}" width="${ws[i]}" height="${th}" rx="${4 * U}" fill="${hex(B.handle)}" stroke="#0009" stroke-width="${U}"/><text x="${x + ws[i] / 2}" y="${p[1] + th * 0.72}" text-anchor="middle" font-size="${f}" font-weight="700" fill="${hex(B.handleText, '#fff')}">${esc(M.name(b))}</text>`;
          x += ws[i];
          return r;
        })
        .join('') +
      '</g>';
  }
  return `<svg class="plan" viewBox="${[X, Y, W, H].join(' ')}" font-family="system-ui,sans-serif" role="group" aria-label="${esc(L.name)} plan">${s}${tags}</svg>`;
}
/* The breaker box as it looks. o: sel [ids], mini, act (data-a name), dim */
export function boxHTML(M, o = {}) {
  const sel = (o.sel || []).map(x => M.cid(x)),
    rows = Math.ceil(Math.max(2, ...M.breakers.map(b => topOf(b) + b.halfRows)) / 2) * 2;
  let h = '';
  for (const side of ['left', 'right']) {
    const col = side === 'left' ? 1 : 2,
      used = Array(rows).fill(0);
    M.breakers.filter(b => b.side === side).forEach(b => used.fill(1, topOf(b), topOf(b) + b.halfRows));
    for (let i = 0; i < rows; i++)
      if (!used[i]) h += `<div class="blank" style="grid-column:${col};grid-row:${i + 1}"></div>`;
    M.ordered
      .filter(b => b.side === side)
      .forEach((b, i) => {
        const on = sel.includes(M.cid(b.id)),
          off = M.info(b.id).pos === 'off',
          st = `style="${colors(b)};grid-column:${col};grid-row:${topOf(b) + 1}/span ${b.halfRows}"`,
          cls = `br ${side} ${on ? 'on' : sel.length || o.dim ? 'dim' : ''} ${off ? 'off' : ''}`;
        h += o.mini
          ? `<div class="${cls}" ${st}><i></i></div>`
          : `<button type="button" class="${cls}" ${st} data-a="${o.act || 'breaker'}" data-v="${esc(b.id)}" data-f="b-${esc(b.id)}" aria-pressed="${on}" aria-label="${esc(
              `${side} side, number ${i + 1} from the top, ${colorName(b.handle)}, ${b.amps} amp${off ? ', off' : ''}. ${M.label(b.id)}`,
            )}"><span class="slot"><i>${esc(b.amps)}</i></span><span class="tx">${esc(M.label(b.id))}${off ? ' (off)' : ''}</span><small>${esc(b.number).replace('+', '+<wbr>')}</small></button>`;
      });
  }
  for (const c of new Set(Object.values(M.pairs)))
    for (const side of ['left', 'right']) {
      const g = M.group(c).filter(b => b.side === side);
      if (g.length > 1)
        h += `<div class="clip ${side}" style="grid-column:${side === 'left' ? 1 : 2};grid-row:${topOf(g[0]) + 1}/${
          topOf(g[g.length - 1]) + g[g.length - 1].halfRows + 1
        }"></div>`;
    }
  return `<div class="box ${o.mini ? 'mini' : ''}" ${
    o.mini ? 'aria-hidden="true"' : 'role="group" aria-label="Breaker box"'
  }>${h}</div>`;
}
export const handle = (M, id) =>
  `<span class="hnds">${M.group(id)
    .map(b => `<span class="hnd" style="${colors(b)}">${esc(b.amps)}</span>`)
    .join('')}</span>`;
export const tag = (M, id) =>
  `<span class="tag" style="${colors(M.by[M.cid(id)])}">${esc(M.name(id))}</span>`;
