import { TYPES, isSwitch, cap, spot, joinWords } from './model.js';
import { esc, icon, boxHTML, handle, tag, colors } from './draw.js';
// The pieces of screen, as HTML strings. The app and the dashboard card share these.
const I = {
  menu: 'M3 6h18v2H3zm0 5h18v2H3zm0 5h18v2H3z',
  search:
    'M9.5 3a6.5 6.5 0 0 1 5.2 10.4l5.3 5.3-1.4 1.4-5.3-5.3A6.5 6.5 0 1 1 9.5 3m0 2a4.500 4.500 0 1 0 0 9 4.500 4.500 0 0 0 0-9',
  more: 'M12 8a2 2 0 1 0 0-4 2 2 0 0 0 0 4m0 6a2 2 0 1 0 0-4 2 2 0 0 0 0 4m0 6a2 2 0 1 0 0-4 2 2 0 0 0 0 4',
  close:
    'M19 6.400 17.600 5 12 10.600 6.400 5 5 6.400 10.600 12 5 17.600 6.400 19 12 13.400 17.600 19 19 17.600 13.400 12z',
};
export const ib = (i, a, label) =>
  /* HTML */ `<button type="button" class="ib" data-a="${a}" data-f="${a}" aria-label="${label}">
    <svg viewBox="0 0 24 24" aria-hidden="true"><path d="${I[i]}" /></svg>
  </button>`;
export const btn = (a, t, o = {}) =>
  /* HTML */ `<button
    type="button"
    class="btn ${o.c || ''}"
    data-a="${a}"
    ${o.v != null ? `data-v="${esc(o.v)}"` : ''}
    data-f="${a}-${esc(o.v ?? '')}"
    ${o.on != null ? `aria-pressed="${o.on}"` : ''}
    ${o.off ? 'disabled' : ''}
    ${o.l ? `aria-label="${esc(o.l)}"` : ''}
  >
    ${t}
  </button>`;
export const link = (a, t, v, l) =>
  /* HTML */ `<button
    type="button"
    class="x"
    data-a="${a}"
    data-v="${esc(v ?? '')}"
    data-f="${a}-${esc(v ?? '')}"
    ${l ? `aria-label="${esc(l)}"` : ''}
  >
    ${t}
  </button>`;
export const opts = (l, v) =>
  l
    .map(
      ([k, t]) =>
        `<option value="${esc(k)}" ${String(k) === String(v ?? '') ? 'selected' : ''}>${esc(t)}</option>`,
    )
    .join('');
export const mini = (M, id) =>
  `<span class="mhn hnd" style="${colors(M.by[M.cid(id)])}">${esc(M.by[M.cid(id)].amps)}</span>`;
const FOOT = '<p class="sec sm">This is what was found, not proof a wire is dead. Test before touching.</p>';
const dead = (M, b) => {
  const f = M.feeds(b);
  return f.length
    ? /* HTML */ `<div class="dead">
        ${f.map(([r, s]) => `<b>${esc(r)}</b><span>${esc(cap(M.tally(s)))}</span>`).join('')}
      </div>`
    : '<p class="sec">Nothing found on this one.</p>';
};
const warnOf = (M, b) => (M.info(b).warn ? /* HTML */ `<p class="warn">${esc(M.info(b).warn)}</p>` : '');
const noteOf = t => (t ? /* HTML */ `<p class="sm"><b>Note:</b> ${esc(t)}</p>` : '');
const miniBox = (M, ids) =>
  /* HTML */ `<button
    type="button"
    class="x"
    style="padding:0;text-decoration:none"
    data-a="tobox"
    data-f="tobox"
    aria-label="Show the breaker box"
  >
    ${boxHTML(M, { mini: 1, sel: ids })}
  </button>`;

export function ansBreaker(M, b, o = {}) {
  const c = M.info(b),
    n = M.count(b);
  return /* HTML */ `<div class="ans ${o.mini ? 'm' : ''}">
      ${o.mini ? miniBox(M, [b]) : ''}
      <div class="t">
        <div class="hw">
          ${handle(M, b)}
          <div class="g">
            <p class="big">${esc(M.where(b))}</p>
            <p class="sec">${esc(M.looks(b))}${c.pos === 'off' ? ', switched off' : ''} ${tag(M, b)}</p>
          </div>
          ${o.close ? ib('close', 'clear', 'Close') : ''}
        </div>
        ${c.name ? /* HTML */ `<h3>${esc(c.name)}</h3>` : ''}
        <p style="font-weight:600">${n ? `${n} ${n === 1 ? 'thing goes' : 'things go'} dead with it` : ''}</p>
      </div>
    </div>
    ${warnOf(M, b)}${dead(M, b)}${noteOf(c.note)}${o.foot || ''}${FOOT}`;
}
export function ansMark(M, id, o = {}) {
  const m = M.marks[id],
    bs = M.breakersOf(m),
    w = M.wired(m),
    live = m.slots.some(s => s.k === 'pover');
  const head = /* HTML */ `<div class="row" style="flex-wrap:nowrap">
    ${icon(m.slots)}
    <div class="g">
      <h3>${esc(M.room(m))}: ${esc(M.sum(m))}</h3>
      <p class="sec sm">${m.ok ? 'Tested' : 'Not tested yet'}</p>
    </div>
    ${o.close ? ib('close', 'clear', 'Close') : ''}
  </div>`;
  const each = bs
    .map(
      b =>
        /* HTML */ `<div class="hw">
          ${handle(M, b)}
          <div class="g">
            <p class="big">${esc(M.where(b))}</p>
            <p class="sec">${esc(M.looks(b))} ${tag(M, b)}</p>
            ${
              bs.length > 1
                ? /* HTML */ `<p class="sm">
                    Feeds
                    ${esc(
                      joinWords(
                        m.slots
                          .filter(s => M.eff(s) === b)
                          .map(
                            s =>
                              s.t ||
                              `the ${spot(w.indexOf(s), w.length)} ${TYPES[s.k][1]}`.replace('  ', ' '),
                          ),
                      ),
                    )}
                  </p>`
                : ''
            }
          </div>
        </div>`,
    )
    .join('');
  const joins = m.slots
    .flatMap(s => {
      const a = M.switches(s),
        l = isSwitch(s.k) ? M.loads(id, s) : [],
        p = w.length > 1 ? cap(spot(w.indexOf(s), w.length)) + ': ' : '';
      return [
        a.length ? p + 'Switched by ' + joinWords(a.map(x => M.slotName(M.marks[x.d], x.s))) : '',
        l.length
          ? p +
            (s.k === 'pover' ? 'Feeds ' : 'Controls ') +
            joinWords(l.map(x => M.slotName(M.marks[x.d], x.s)))
          : '',
      ];
    })
    .filter(Boolean);
  return /* HTML */ `${head}${
    bs.length > 1
      ? /* HTML */ `<p class="warn">
          ${bs.length} breakers feed this box. Turn off ${bs.length === 2 ? 'both' : 'all of them'} before
          opening it.
        </p>`
      : ''
  }${
    live
      ? '<p class="warn live">Always live. The wires behind this Pico stay on even when the light or fan is off.</p>'
      : ''
  }
  ${
    bs.length
      ? /* HTML */ `<div class="ans ${o.mini ? 'm' : ''}">
          ${o.mini ? miniBox(M, bs) : ''}
          <div class="t" style="gap:12px">${each}</div>
        </div>`
      : /* HTML */ `<p>
          ${
            M.parts(m).length
              ? 'Its breaker is not known yet.'
              : 'A battery remote with no house wiring, so no breaker feeds it.'
          }
        </p>`
  }
  ${bs.map(b => warnOf(M, b)).join('')}${m.pb ? /* HTML */ `<p class="warn">Problem: ${esc(m.pb)}</p>` : ''}${
    joins.length
      ? `<ul class="sm" style="list-style:none">${joins.map(j => `<li>${esc(j)}</li>`).join('')}</ul>`
      : ''
  }${noteOf(m.note)}
  ${bs
    .map(
      b =>
        /* HTML */ `<div>
          <h4>Goes dead with ${bs.length > 1 ? esc(M.where(b).toLowerCase()) : 'it'}</h4>
          ${dead(M, b)}
        </div>`,
    )
    .join('')}${o.foot || ''}${bs.length ? FOOT : ''}`;
}
const breakerRow = (M, b, t) =>
  /* HTML */ `<button type="button" class="li" data-a="breaker" data-v="${esc(b)}" data-f="r-${esc(b)}">
    ${mini(M, b)}<span class="g">${t}</span>${tag(M, b)}
  </button>`;
export const roomAns = (M, r) => {
  const l = M.inRoom(r);
  return /* HTML */ `<h3>${esc(r)}</h3>
    <p class="sec">
      ${
        l.length === 1
          ? 'Everything here is on one breaker.'
          : `${l.length} breakers feed this room. Tap your spot on the plan.`
      }
    </p>
    <div>
      ${l
        .map(([b, s]) =>
          breakerRow(M, b, `${esc(cap(M.tally(s)))}<br><span class="sec sm">${esc(M.where(b))}</span>`),
        )
        .join('')}
    </div>`;
};
export function results(M, q) {
  const r = M.search(q);
  if (!r) return '';
  const none = !r.rooms.length && !r.breakers.length && !r.marks.length;
  return none
    ? '<p>Nothing matches. Try a room, a color, or a thing like dryer.</p>'
    : /* HTML */ `<div>
        ${r.rooms
          .map(
            x =>
              /* HTML */ `<button
                type="button"
                class="li"
                data-a="room"
                data-v="${esc(x)}"
                data-f="room-${esc(x)}"
              >
                <span class="g"><b>${esc(x)}</b></span
                ><span class="sec"
                  >${M.inRoom(x).length} ${M.inRoom(x).length === 1 ? 'breaker' : 'breakers'}</span
                >
              </button>`,
          )
          .join('')}
        ${r.marks
          .slice(0, 40)
          .map(i => {
            const m = M.marks[i];
            return /* HTML */ `<button
              type="button"
              class="li"
              data-a="mark"
              data-v="${esc(i)}"
              data-f="m-${esc(i)}"
            >
              ${icon(m.slots, 28)}<span class="g"
                >${esc(M.room(m))}: ${esc(M.sum(m))}<br /><span class="sec sm"
                  >${esc(
                    M.breakersOf(m)
                      .map(b => M.where(b))
                      .join(' and ') || 'No breaker',
                  )}</span
                ></span
              >${M.breakersOf(m)
                .map(b => tag(M, b))
                .join('')}
            </button>`;
          })
          .join('')}
        ${r.breakers
          .map(b => breakerRow(M, b, `${esc(M.where(b))}<br><span class="sec sm">${esc(M.label(b))}</span>`))
          .join('')}
      </div>`;
}
