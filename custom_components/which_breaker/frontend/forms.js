// Forms for editing and testing, and the electrician list. The dashboard card does not load these.
import {
  TYPES,
  PROBLEMS,
  HANDLES,
  NOTE_GROUPS,
  typeName,
  isRound,
  isNew,
  isSwitch,
  isLoad,
  cap,
  spot,
  joinWords,
  topOf,
} from './model.js';
import { esc, icon, tag, colors } from './draw.js';
import { ib, btn, link, opts } from './views.js';

// ---- Editing
const fld = (k, t, inner, wide) => /* HTML */ `<label class="fl ${wide ? 'wide' : ''}">${t}${inner}</label>`;
const sel = (c, v, l, x = '') =>
  /* HTML */ `<select data-c="${c}" data-f="${c}${x}" ${x}>
    ${opts(l, v)}
  </select>`;
const breakerOpts = (M, none) => [
  ['', none],
  ...M.circuits.map(b => [b.id, `${M.name(b.id)}: ${M.where(b.id)}. ${M.label(b.id)}`]),
];
const FILL = [
    ['outlet', 'Outlet'],
    ['gfci', 'GFCI'],
    ['sw', 'Switch'],
    ['dim', 'Dimmer'],
    ['pin', 'Pico, no wires'],
    ['pover', 'Pico, live wires'],
  ],
  FILL1 = [
    ['d240', 'Dryer'],
    ['wh', 'Water heater'],
    ['range', 'Range'],
  ],
  FILLR = [
    ['light', 'Light'],
    ['cfan', 'Fan'],
    ['cfl', 'Fan with light'],
    ['vent', 'Exhaust fan'],
    ['smoke', 'Smoke alarm'],
    ['cond', 'AC outdoor unit'],
    ['ahu', 'Air handler'],
    ['tstat', 'Thermostat'],
    ['jbox', 'Just a box'],
  ];
export const TOOLS = [
  ['1', '1-gang', ['new']],
  ['2', '2-gang', ['new', 'new']],
  ['3', '3-gang', ['new', 'new', 'new']],
  ['4', '4-gang', ['new', 'new', 'new', 'new']],
  ['round', 'Round', ['rnew']],
  ['pico', 'Pico, no box', ['pico']],
];
export const palette = t =>
  /* HTML */ `<div class="pal" role="group" aria-label="Add a box">
    ${TOOLS.map(([k, n, s]) =>
      btn(
        'tool',
        `${icon(
          s.map(x => ({ k: x })),
          24,
        )}${n}`,
        { v: k, on: t === k },
      ),
    ).join('')}
  </div>`;
export function editMark(M, id, o) {
  const m = M.marks[id],
    rd = isRound(m.slots[0]?.k),
    w = M.wired(m),
    bs = M.breakersOf(m),
    un = m.slots.findIndex(s => isNew(s.k));
  const head = /* HTML */ `<div class="row" style="flex-wrap:nowrap">
    ${icon(m.slots)}
    <div class="g">
      <h3>${esc(M.room(m) || 'No room')}: ${esc(M.sum(m))}</h3>
      ${o.save}
    </div>
    ${ib('close', 'clear', 'Close')}
  </div>`;
  const types = Object.keys(TYPES)
    .filter(k => !isNew(k) && (k === 'other' || isRound(k) === rd))
    .map(k => [k, typeName(k)]);
  if (un >= 0) {
    const n = w.indexOf(m.slots[un]),
      prev = un > 0 ? m.slots[un - 1].k : '';
    return /* HTML */ `${head}
      <h3>
        ${rd ? 'What is on it?' : w.length === 1 ? 'What is in it?' : `Gang ${n + 1}, ${spot(n, w.length)}: what is in it?`}
      </h3>
      <div class="row">
        ${(rd ? FILLR : w.length === 1 ? [...FILL, ...FILL1] : FILL)
          .map(([k, t]) => btn('fill', `${icon([{ k }], 26)}${t}`, { v: k }))
          .join('')}
      </div>
      <select data-c="filltype" data-f="filltype" aria-label="Other types">
        ${opts([['', 'Other types…'], ...types], '')}</select
      >${prev ? btn('rest', `${typeName(prev)} for the rest too`, { v: prev }) : ''}${btn('delmark', 'Delete', { v: id })}`;
  }
  const gang = (s, i) => {
    const wi = w.indexOf(s),
      title =
        s.k === 'pico'
          ? 'Pico beside it'
          : rd
            ? ''
            : w.length > 1
              ? `Gang ${wi + 1}, ${spot(wi, w.length)}`
              : '',
      dry = ['pico', 'pin', 'tstat', 'blank'].includes(s.k),
      x = `data-i="${i}" aria-label="${esc((title || 'This') + ' ')}`,
      eff = M.eff(s),
      a = M.switches(s),
      l = isSwitch(s.k) ? M.loads(id, s) : [];
    return /* HTML */ `<div class="gang">
      ${
        title || m.slots.length > 1
          ? /* HTML */ `<div class="row">
              <h4 class="g">${title}</h4>
              ${
                wi >= 0 && w.length > 1
                  ? link('gl', '←', i, `Move gang ${wi + 1} left`) +
                    link('gr', '→', i, `Move gang ${wi + 1} right`)
                  : ''
              }${m.slots.length > 1 ? link('gdel', 'Remove', i, `Remove ${title}`) : ''}
            </div>`
          : ''
      }
      <div class="two">
        <div class="${dry ? 'wide' : ''}">${sel('k', s.k, types, `${x}type"`)}</div>
        ${
          dry
            ? ''
            : /* HTML */ `<div>
                ${sel(
                  'b',
                  s.b ? M.cid(s.b) : '',
                  breakerOpts(M, !s.b && eff ? `Same as its switch (${M.name(eff)})` : 'Breaker not known'),
                  `${x}breaker"`,
                )}
              </div>`
        }
        <input
          class="wide"
          data-c="t"
          data-f="t${i}"
          data-i="${i}"
          value="${esc(s.t || '')}"
          placeholder="Name, if it helps"
          aria-label="Name"
          autocomplete="off"
          maxlength="80"
        />
      </div>
      ${
        s.k === 'tstat'
          ? /* HTML */ `<p class="sm">
              Low voltage. It goes off with the air handler${eff ? `, ${esc(M.name(eff))}` : ''}.
            </p>`
          : ''
      }
      ${
        isLoad(s.k)
          ? /* HTML */ `<div>
              <p class="sm" style="font-weight:600">${a.length ? 'Controlled by' : 'No wall switch'}</p>
              ${a
                .map(
                  q =>
                    /* HTML */ `<div class="row">
                      <span class="g">${esc(M.slotName(M.marks[q.d], q.s))}</span
                      >${link('unlink', 'Unlink', `${id}|${i}|${q.d}/${q.s.i}`)}
                    </div>`,
                )
                .join('')}
              <div class="row">
                ${btn('linksw', a.length ? 'Add another switch' : 'Pick its switch', { v: i })}${
                  a.length && !rd
                    ? /* HTML */ `<div class="g">
                        ${sel(
                          'h',
                          s.h || '',
                          [
                            ['', 'Whole outlet is switched'],
                            ['top', 'Only the top half'],
                            ['bottom', 'Only the bottom half'],
                          ],
                          `${x}switched part"`,
                        )}
                      </div>`
                    : ''
                }
              </div>
            </div>`
          : ''
      }
      ${
        isSwitch(s.k)
          ? /* HTML */ `<div>
              ${
                l.length
                  ? /* HTML */ `<p class="sm" style="font-weight:600">
                      ${s.k === 'pover' ? 'Feeds, always on' : 'Controls'}
                    </p>`
                  : ''
              }${l
                .map(
                  q =>
                    /* HTML */ `<div class="row">
                      <span class="g">${esc(M.slotName(M.marks[q.d], q.s))}</span
                      >${link('unlink', 'Unlink', `${q.d}|${q.n}|${id}/${s.i}`)}
                    </div>`,
                )
                .join('')}${btn('linkload', l.length ? 'Change what it controls' : 'Pick what it controls', {
                v: i,
              })}
            </div>`
          : ''
      }
    </div>`;
  };
  return /* HTML */ `${head}${
      bs.length > 1
        ? /* HTML */ `<p class="warn">
            ${bs.length} breakers feed this box: ${esc(joinWords(bs.map(b => M.name(b))))}. Turn off
            ${bs.length === 2 ? 'both' : 'all of them'} before opening it.
          </p>`
        : ''
    }${m.slots.map(gang).join('')}
    <div class="gang">
      <div class="two">
        ${fld(
          'r',
          'Room',
          /* HTML */ `<input
              data-c="room"
              data-f="mroom"
              list="rooms"
              value="${esc(M.room(m))}"
              autocomplete="off"
              maxlength="60"
            /><datalist id="rooms">${M.rooms.map(r => `<option value="${esc(r)}">`).join('')}</datalist>`,
        )}${fld(
          'pb',
          'Problem',
          sel('pb', m.pb || '', [
            ['', 'None found'],
            ...PROBLEMS.map(p => [p, p]),
            ...(m.pb && !PROBLEMS.includes(m.pb) ? [[m.pb, m.pb]] : []),
          ]),
        )}${fld(
          'n',
          'Notes',
          `<textarea data-c="note" data-f="mnote" rows="2" maxlength="2000">${esc(m.note || '')}</textarea>`,
          1,
        )}
      </div>
      <label class="tick"
        ><input type="checkbox" data-c="ok" data-f="mok" ${m.ok ? 'checked' : ''} /><span
          >Tested. Changing its type or breaker clears this.</span
        ></label
      >
    </div>
    <div class="row">
      ${btn('move', 'Move', { on: !!o.moving })}${rd ? '' : btn('turn', 'Turn')}${btn('copy', 'Duplicate')}${
        rd ? '' : btn('gadd', 'Add a gang') + btn('padd', 'Add a Pico')
      }${btn('delmark', 'Delete', { v: id, c: 'bad' })}
    </div>`;
}
const SIZES = [
  ['1|1', 'Slim, half a space'],
  ['2|1', 'One full space'],
  ['2|2', '2-pole, two slim halves'],
  ['4|2', '2-pole, two full spaces'],
];
export function editBreaker(M, id, o) {
  const b = M.by[id],
    c = M.info(id),
    g = M.group(id),
    others = M.circuits.filter(x => !g.includes(x)),
    hs = HANDLES.some(h => h[0] === b.handle) ? HANDLES : [[b.handle, 'Its own color'], ...HANDLES],
    sz = `${b.halfRows}|${b.poles}`;
  return /* HTML */ `<div class="row" style="flex-wrap:nowrap;gap:14px">
      <span class="hnd" style="${colors(b)};margin:3px">${esc(b.amps)}</span>
      <div class="g">
        <h3>${esc(M.where(id))}</h3>
        <p class="sm sec">
          ${esc(b.number)}${
            g.length > 1
              ? `, clipped to ${esc(
                  g
                    .filter(x => x !== b)
                    .map(x => x.number)
                    .join(' and '),
                )}`
              : ''
          }
        </p>
        ${o.save}
      </div>
      ${ib('close', 'clear', 'Close')}
    </div>
    <div class="two">
      ${fld(
        '',
        'Label',
        /* HTML */ `<input
          data-c="cname"
          data-f="cname"
          value="${esc(c.name)}"
          placeholder="Leave empty to show its rooms"
          autocomplete="off"
          maxlength="80"
        />`,
        1,
      )}
      ${fld(
        '',
        'Amps',
        /* HTML */ `<input
          type="number"
          inputmode="numeric"
          min="5"
          max="400"
          data-c="amps"
          data-f="amps"
          value="${esc(b.amps)}"
        />`,
      )}${fld(
        '',
        'Switch is',
        sel('pos', c.pos, [
          ['on', 'On'],
          ['off', 'Off'],
        ]),
      )}
      ${fld('', 'Handle color', sel('handle', b.handle, hs))}${fld(
        '',
        'Size',
        sel('size', sz, SIZES.some(s => s[0] === sz) ? SIZES : [[sz, `${b.halfRows / 2} spaces`], ...SIZES]),
      )}
      ${fld(
        '',
        'Side of the box',
        sel('side', b.side, [
          ['left', 'Left'],
          ['right', 'Right'],
        ]),
      )}
      <div class="fl" style="display:grid;gap:4px;font-weight:600;font-size:14px">
        Position
        <div class="row" style="flex-wrap:nowrap">
          ${btn('bup', 'Up', { off: topOf(b) === 0 })}${btn('bdown', 'Down')}
        </div>
      </div>
      ${fld(
        '',
        'Brand',
        /* HTML */ `<input
          data-c="hardware"
          data-f="hardware"
          value="${esc(b.hardware || '')}"
          autocomplete="off"
          maxlength="80"
        />`,
      )}${fld(
        '',
        'Clipped to',
        sel('clip', g.find(x => x !== b)?.id || '', [
          ['', 'Nothing'],
          ...[...g.filter(x => x !== b), ...others].map(x => [x.id, `${x.number}: ${x.side}, ${x.amps} amp`]),
        ]),
      )}
      ${fld(
        '',
        'Notes',
        `<textarea data-c="cnote" data-f="cnote" rows="3" maxlength="2000">${esc(c.note)}</textarea>`,
        1,
      )}${fld(
        '',
        'Warning to show when it is picked',
        `<textarea data-c="cwarn" data-f="cwarn" rows="2" maxlength="500">${esc(c.warn || '')}</textarea>`,
        1,
      )}
      ${
        M.count(id)
          ? fld(
              '',
              'Move everything on it to',
              sel('moveall', '', [
                ['', 'Choose a breaker…'],
                ...others.map(x => [x.id, `${M.name(x.id)}: ${M.where(x.id)}`]),
              ]),
              1,
            )
          : ''
      }
    </div>
    <label class="tick"
      ><input type="checkbox" data-c="status" data-f="status" ${c.status === 'done' ? 'checked' : ''} /><span
        >I found everything on this breaker</span
      ></label
    >
    <div class="row">${btn('askdel', 'Remove this breaker', { v: id, c: 'bad' })}</div>`;
}
// ---- Testing
export function testParts(M, id, b) {
  const m = M.marks[id],
    w = M.wired(m),
    ps = M.parts(m);
  if (ps.length < 2) return '';
  return /* HTML */ `<div>
    ${ps
      .map(n => {
        const s = m.slots[n],
          e = M.eff(s),
          on = e === M.cid(b),
          l = isSwitch(s.k) ? M.loads(id, s) : [];
        return /* HTML */ `<label class="li"
          ><input type="checkbox" data-c="part" data-i="${n}" data-f="part${n}" ${on ? 'checked' : ''} /><span
            class="g"
            ><b>${esc(cap(spot(w.indexOf(s), w.length)))}: ${esc(s.t || TYPES[s.k][1])}</b>${
              l.length
                ? `<br><span class="sec sm">Goes with ${esc(joinWords(l.map(x => M.slotName(M.marks[x.d], x.s))))}</span>`
                : ''
            }</span
          ><span class="sm">${on ? 'Went dead' : e ? 'On ' + esc(M.name(e)) : 'Still has power'}</span></label
        >`;
      })
      .join('')}
  </div>`;
}
// ---- For the electrician
export function fixList(M, o) {
  const p = M.problems(),
    notes = M.doc.notes || [],
    gs = [...new Set([...NOTE_GROUPS, ...notes.map(n => n.group)])];
  const form = n =>
    /* HTML */ `<div class="gang">
      <div class="two">
        ${fld(
          '',
          'About',
          /* HTML */ `<input
            id="non"
            value="${esc(n.on || '')}"
            placeholder="Breaker or part"
            maxlength="60"
          />`,
        )}${fld(
          '',
          'List it under',
          /* HTML */ `<select id="ngr">
            ${opts(
              NOTE_GROUPS.map(g => [g, g]),
              n.group,
            )}
          </select>`,
        )}${fld(
          '',
          'Title',
          /* HTML */ `<input id="nti" value="${esc(n.title || '')}" maxlength="120" />`,
          1,
        )}${fld(
          '',
          'Details',
          `<textarea id="ntx" rows="3" maxlength="2000">${esc(n.text || '')}</textarea>`,
          1,
        )}
      </div>
      <div class="row">
        ${btn('nsave', 'Save', { v: n.id, c: 'p' })}${btn('ncancel', 'Cancel')}${
          n.title ? btn('ndel', 'Delete', { v: n.id, c: 'bad' }) : ''
        }
      </div>
    </div>`;
  return /* HTML */ `<div class="row">
      <h2 class="g">For the electrician</h2>
      ${btn('copyfix', 'Copy')}${ib('close', 'closedlg', 'Close')}
    </div>
    <h3>Outlets and switches to fix</h3>
    <div>
      ${
        p
          .map(
            ([id, m]) =>
              /* HTML */ `<button
                type="button"
                class="li"
                data-a="mark"
                data-v="${esc(id)}"
                data-f="fix-${esc(id)}"
              >
                ${icon(m.slots, 30)}<span class="g"
                  ><b>${esc(m.pb)}</b><br />${esc(M.room(m))},
                  ${esc(M.sum(m).toLowerCase())}${m.note ? `. ${esc(m.note)}` : ''}</span
                >${M.breakersOf(m)
                  .map(b => tag(M, b))
                  .join('')}
              </button>`,
          )
          .join('') || '<p class="sec">None found.</p>'
      }
    </div>
    ${gs
      .map(g => {
        const l = notes.filter(n => n.group === g);
        return l.length
          ? /* HTML */ `<h3>${esc(g)}</h3>
              <div>
                ${l
                  .map(n =>
                    o.note === n.id
                      ? form(n)
                      : /* HTML */ `<div class="li" style="align-items:flex-start">
                          <span class="g"><b>${esc(n.on)}: ${esc(n.title)}</b><br />${esc(n.text)}</span
                          >${o.edit ? link('nedit', 'Edit', n.id, 'Edit ' + n.title) : ''}
                        </div>`,
                  )
                  .join('')}
              </div>`
          : '';
      })
      .join('')}${
      o.note === 'new'
        ? form({ id: 'new', group: NOTE_GROUPS[0] })
        : o.edit
          ? btn('nedit', 'Add a note', { v: 'new' })
          : ''
    }`;
}
export const fixText = M =>
  [
    'Breaker panel: for the electrician',
    '',
    'Outlets and switches to fix',
    ...M.problems().map(
      ([, m]) =>
        `- ${m.pb}: ${M.room(m)}, ${M.sum(m)}, breaker ${
          M.breakersOf(m)
            .map(b => `${M.name(b)} (${M.where(b)})`)
            .join(', ') || 'not known'
        }${m.note ? '. ' + m.note : ''}`,
    ),
    ...[...new Set((M.doc.notes || []).map(n => n.group))].flatMap(g => [
      '',
      g,
      ...M.doc.notes.filter(n => n.group === g).map(n => `- ${n.on}: ${n.title}. ${n.text}`),
    ]),
  ].join('\n');
