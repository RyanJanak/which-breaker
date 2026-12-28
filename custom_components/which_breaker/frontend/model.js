// Rules for working out what is on which breaker. Pure functions, and no house data in here.
export const TYPES = {
  outlet: ['Regular outlet', 'outlet'],
  gfci: ['GFCI outlet', 'GFCI outlet'],
  prot: ['Regular outlet, protected by a GFCI elsewhere', 'outlet'],
  usb: ['Outlet with USB', 'outlet'],
  d240: ['Dryer, 240 volt', 'dryer'],
  wh: ['Water heater, 240 volt', 'water heater'],
  range: ['Range, 240 volt', 'range'],
  sw: ['Switch', 'switch'],
  way3: ['3-way switch', 'switch'],
  dim: ['Dimmer', 'dimmer'],
  cas: ['Caseta wired switch or dimmer', 'switch'],
  fan: ['Fan control', 'fan control'],
  pin: ['Pico in the box, no wires behind', 'Pico'],
  pico: ['Pico outside the box', 'Pico'],
  pover: ['Pico over always-on wires', 'always-on box'],
  blank: ['Blank cover', 'blank cover'],
  light: ['Light fixture', 'light'],
  cfan: ['Ceiling fan', 'fan'],
  cfl: ['Ceiling fan with light', 'fan'],
  vent: ['Exhaust fan', 'exhaust fan'],
  smoke: ['Wired smoke alarm', 'smoke alarm'],
  jbox: ['Electrical box, nothing on it', 'electrical box'],
  cond: ['AC outdoor unit', 'AC outdoor unit'],
  ahu: ['Air handler', 'air handler'],
  tstat: ['Thermostat', 'thermostat'],
  other: ['Something else', 'other item'],
  new: ['Not chosen yet', 'empty gang'],
  rnew: ['Not chosen yet', 'empty round box'],
};
export const PROBLEMS = [
  'Open ground',
  'Open neutral',
  'Open hot',
  'Hot and ground reversed',
  'Hot and neutral reversed',
  'No power',
  'Loose or damaged',
  'Other, see notes',
];
export const NOTE_GROUPS = ['Breakers to check', 'The panel itself'];
export const HANDLES = [
  ['#3a3b3b', 'Black'],
  ['#7fb2e6', 'Blue'],
  ['#d63a34', 'Red'],
  ['#dcdcd2', 'White'],
  ['#e8b93c', 'Yellow'],
  ['#4f9a5b', 'Green'],
  ['#d9812f', 'Orange'],
];
const UNWIRED = ['pico', 'pin', 'blank'];
export const typeName = k => (TYPES[k] || TYPES.other)[0];
export const isRound = k =>
  ['rnew', 'light', 'cfan', 'cfl', 'vent', 'smoke', 'jbox', 'cond', 'ahu', 'tstat'].includes(k);
export const isNew = k => k === 'new' || k === 'rnew';
export const isSwitch = k => ['sw', 'way3', 'dim', 'cas', 'fan', 'pover'].includes(k);
export const isLoad = k =>
  (isRound(k) && !['cond', 'ahu', 'tstat'].includes(k)) ||
  ['outlet', 'gfci', 'prot', 'usb', 'other'].includes(k);
export const isBig = k => ['d240', 'wh', 'range'].includes(k);
export const cap = t => (t ? t[0].toUpperCase() + t.slice(1) : '');
export const uid = p => p + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
export const sid = () => Math.random().toString(36).slice(2, 8);
export const spot = (i, n) =>
  n < 2
    ? ''
    : n === 2
      ? ['left', 'right'][i]
      : n === 3
        ? ['left', 'middle', 'right'][i]
        : ['far left', 'left of middle', 'right of middle', 'far right'][i] || `${i + 1} from the left`;
const ordinal = n => n + (n % 100 > 10 && n % 100 < 14 ? 'th' : ['th', 'st', 'nd', 'rd'][n % 10] || 'th');
const plural = (n, t) => (n < 2 ? t : `${n} ${/(ch|x)$/.test(t) ? t + 'es' : t + 's'}`);
const list = a => (a.length < 2 ? a.join('') : a.slice(0, -1).join(', ') + ' and ' + a[a.length - 1]);
export const joinWords = list;

export function colorName(hex) {
  const n = parseInt(String(hex).slice(1), 16),
    r = n >> 16,
    g = (n >> 8) & 255,
    b = n & 255,
    hi = Math.max(r, g, b),
    lo = Math.min(r, g, b);
  if (hi - lo < 40) return hi < 100 ? 'black' : hi < 180 ? 'gray' : 'white';
  const d = hi - lo,
    h = hi === r ? ((g - b) / d + 6) % 6 : hi === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return h < 0.35 || h > 5.5
    ? 'red'
    : h < 0.7
      ? 'orange'
      : h < 1.2
        ? 'yellow'
        : h < 2.7
          ? 'green'
          : h < 4.3
            ? 'blue'
            : 'purple';
}
export const textOn = hex => {
  const n = parseInt(hex.slice(1), 16);
  return (n >> 16) * 0.3 + ((n >> 8) & 255) * 0.59 + (n & 255) * 0.11 > 140 ? '#10150f' : '#ffffff';
};

// ---- Where a breaker sits. `top` counts half spaces down its side of the box.
export const topOf = b => b.firstSpace - (b.side === 'left' ? 1 : 2) + b.halfRowsFromTopOfUnit;
export function numberAt(side, top, h) {
  const n = Math.floor(top / 2) * 2 + (side === 'left' ? 1 : 2),
    half = top % 2;
  if (h === 1) return n + (half ? 'B' : 'A');
  const end = top + h - 1,
    m = Math.floor(end / 2) * 2 + (side === 'left' ? 1 : 2),
    eh = end % 2;
  return n === m ? String(n) : n + (half ? 'B' : '') + '+' + m + (eh ? '' : 'A');
}
const setTop = (b, side, top) => ({
  ...b,
  side,
  firstSpace: Math.floor(top / 2) * 2 + (side === 'left' ? 1 : 2),
  halfRowsFromTopOfUnit: top % 2,
  number: numberAt(side, top, b.halfRows),
});
const onSide = (bs, side, not) =>
  bs.filter(b => b.side === side && b.id !== not).sort((a, b) => topOf(a) - topOf(b));
// Put a breaker somewhere, pushing whatever is under it down.
export function placeBreaker(bs, b, side, top) {
  let end = top + b.halfRows;
  const moved = { [b.id]: setTop(b, side, top) };
  for (const o of onSide(bs, side, b.id)) {
    const t = topOf(o);
    if (t + o.halfRows <= top) continue;
    if (t < end) moved[o.id] = setTop(o, side, end);
    end = Math.max(end, (moved[o.id] ? end : t) + o.halfRows);
  }
  const out = bs.map(x => moved[x.id] || x);
  if (!bs.some(x => x.id === b.id)) out.push(moved[b.id]);
  return out;
}
export function freeTop(bs, side, h) {
  let t = 0;
  for (const o of onSide(bs, side)) {
    if (topOf(o) - t >= h) return t;
    t = Math.max(t, topOf(o) + o.halfRows);
  }
  return t;
}
// One step up or down. Into a gap it moves half a space; next to another breaker the two trade places.
export function nudge(bs, id, dir) {
  const b = bs.find(x => x.id === id),
    t = topOf(b),
    l = onSide(bs, b.side, id);
  const n = dir < 0 ? l.filter(o => topOf(o) < t).pop() : l.find(o => topOf(o) > t);
  const touching = n && (dir < 0 ? topOf(n) + n.halfRows === t : t + b.halfRows === topOf(n));
  if (!touching) return t + dir < 0 ? bs : bs.map(x => (x === b ? setTop(b, b.side, t + dir) : x));
  const [mine, theirs] = dir < 0 ? [topOf(n), topOf(n) + b.halfRows] : [t + n.halfRows, t];
  return bs.map(x => (x === b ? setTop(b, b.side, mine) : x === n ? setTop(n, n.side, theirs) : x));
}

const inside = (x, y, p) => {
  let c = false;
  for (let i = 0, j = p.length - 1; i < p.length; j = i++) {
    const [a, b] = p[i],
      [d, e] = p[j];
    if (b > y !== e > y && x < ((d - a) * (y - b)) / (e - b) + a) c = !c;
  }
  return c;
};

export class Model {
  constructor(doc) {
    this.doc = doc;
    this.marks = doc.marks || {};
    this.breakers = doc.breakers || [];
    this.pairs = doc.pairs || {};
    this.by = Object.fromEntries(this.breakers.map(b => [b.id, b]));
    // Every breaker once, in the order you meet them: left side down, then right side down.
    this.ordered = ['left', 'right'].flatMap(s => onSide(this.breakers, s));
    this.circuits = this.ordered.filter(b => this.cid(b.id) === b.id);
    this._thermo = Object.values(this.marks).find(m => m.slots[0]?.k === 'ahu');
    this.levels = doc.plan?.levels || {};
    const used = [
        ...new Set(
          Object.values(this.marks)
            .map(m => this.room(m))
            .filter(Boolean),
        ),
      ],
      areas = doc.areas || [],
      known = areas.flatMap(a => a[1]);
    this.rooms = [...known, ...used.filter(r => !known.includes(r)).sort()];
    this.areas = [...areas, ['Other', this.rooms.filter(r => !known.includes(r))]].filter(a => a[1].length);
    this._feeds = {};
  }
  cid(id) {
    return this.pairs[id] && this.by[this.pairs[id]] ? this.pairs[id] : id;
  }
  group(id) {
    const c = this.cid(id);
    return this.ordered.filter(b => this.cid(b.id) === c);
  }
  name(id) {
    return this.group(id)
      .map(b => b.number)
      .join(' & ');
  }
  info(id) {
    return {
      name: '',
      note: '',
      pos: 'on',
      status: 'unknown',
      items: [],
      ...(this.doc.circuits || {})[this.cid(id)],
    };
  }
  amps(id) {
    const g = this.group(id);
    return g.length > 1 ? `${g[0].amps} amp each` : `${g[0]?.amps} amp`;
  }
  // Words you can check against the real box, where none of our numbers are printed.
  where(id) {
    const g = this.group(id),
      sides = [...new Set(g.map(b => b.side))];
    return cap(
      sides
        .map(
          s =>
            `${s} side, ${list(
              g.filter(b => b.side === s).map(b => ordinal(onSide(this.breakers, s).indexOf(b) + 1)),
            )} from the top`,
        )
        .join('; '),
    );
  }
  looks(id) {
    const g = this.group(id);
    return `${cap(
      list([...new Set(g.map(b => colorName(b.handle)))]),
    )}, ${this.amps(id)}${g.length > 1 ? ', clipped together' : ''}`;
  }
  room(m) {
    return m.r || m.room || '';
  }
  zone(x, y, lvl) {
    return ((this.levels[lvl]?.zones || []).find(z => inside(x, y, z[1])) || [''])[0];
  }
  ref(key) {
    const [d, i] = String(key).split('/'),
      m = this.marks[d],
      n = m ? m.slots.findIndex(s => s.i === i) : -1;
    return n < 0 || !isSwitch(m.slots[n].k) ? null : { d, n, s: m.slots[n] };
  }
  switches(s) {
    return (s.c || []).map(k => this.ref(k)).filter(Boolean);
  }
  loads(id, s) {
    return s.i
      ? Object.entries(this.marks).flatMap(([d, m]) =>
          m.slots.flatMap((q, n) => ((q.c || []).includes(id + '/' + s.i) ? [{ d, n, s: q }] : [])),
        )
      : [];
  }
  eff(s) {
    if (UNWIRED.includes(s.k)) return '';
    if (s.k === 'tstat') return this._thermo ? this.eff(this._thermo.slots[0]) : '';
    const b =
      s.b ||
      (s.h
        ? ''
        : this.switches(s)
            .map(w => w.s.b)
            .find(Boolean)) ||
      '';
    return b && this.by[b] ? this.cid(b) : '';
  }
  wired(m) {
    return m.slots.filter(s => s.k !== 'pico');
  }
  parts(m) {
    return m.slots.map((s, n) => n).filter(n => !UNWIRED.includes(m.slots[n].k));
  }
  breakersOf(m) {
    return [...new Set(m.slots.map(s => this.eff(s)).filter(Boolean))];
  }
  on(m, b) {
    return m.slots.some(s => this.eff(s) === this.cid(b));
  }
  unknown(m) {
    return this.parts(m).some(n => !this.eff(m.slots[n]));
  }
  boxes(b) {
    return Object.entries(this.marks).filter(([, m]) => this.on(m, b));
  }
  tally(slots) {
    const c = new Map();
    for (const s of slots) {
      const t = s.t || (TYPES[s.k] || TYPES.other)[1];
      c.set(t, (c.get(t) || 0) + 1);
    }
    return [...c].map(([t, n]) => plural(n, t)).join(', ');
  }
  // What goes dead with a breaker, room by room: [room, slots]
  feeds(id) {
    const b = this.cid(id);
    if (this._feeds[b]) return this._feeds[b];
    const m = new Map(this.rooms.map(r => [r, []]));
    for (const k of Object.values(this.marks))
      for (const s of k.slots)
        if (this.eff(s) === b) (m.get(this.room(k)) || m.set(this.room(k), []).get(this.room(k))).push(s);
    for (const i of this.info(b).items) {
      const r = i.r || 'Not on the plan';
      (m.get(r) || m.set(r, []).get(r)).push({ k: 'other', t: i.t });
    }
    return (this._feeds[b] = [...m].filter(x => x[1].length));
  }
  count(id) {
    return this.feeds(id).reduce((n, f) => n + f[1].length, 0);
  }
  inRoom(r) {
    return this.circuits
      .map(b => [b.id, (this.feeds(b.id).find(f => f[0] === r) || [0, []])[1]])
      .filter(x => x[1].length);
  }
  // The short text beside a handle in the drawing.
  label(id) {
    const c = this.info(id);
    if (c.name) return c.name;
    const f = this.feeds(id);
    if (!f.length) return 'Nothing found';
    const big = [
      ...new Set(
        f
          .flatMap(x => x[1])
          .filter(s => ['d240', 'wh', 'range', 'cond', 'ahu'].includes(s.k))
          .map(s => cap(TYPES[s.k][1])),
      ),
    ];
    if (big.length) return big.join(', ');
    return f.length === 1 && f[0][1].length === 1 && f[0][1][0].t
      ? f[0][1][0].t
      : f.map(x => x[0]).join(', ');
  }
  sum(m) {
    const w = this.wired(m),
      p = m.slots.length - w.length,
      k = w[0]?.k;
    if (w.length && w.every(s => isNew(s.k))) return isRound(k) ? 'Round box' : `${w.length}-gang box`;
    const one =
      w.length === 1 ? w[0].t || typeName(k) : w.length ? `${w.length}-gang box: ${this.tally(w)}` : '';
    return [one, p ? (p > 1 ? p + ' Picos' : w.length ? 'Pico' : 'Pico remote') : '']
      .filter(Boolean)
      .join(' and ');
  }
  slotName(m, s) {
    const w = this.wired(m);
    return `${this.room(m)} ${s.t || TYPES[s.k][1]}${
      w.length > 1 ? ` (${spot(w.indexOf(s), w.length)})` : ''
    }${s.h ? `, ${s.h} half` : ''}`;
  }
  problems() {
    return Object.entries(this.marks).filter(([, m]) => m.pb);
  }
  search(q) {
    const w = q.toLowerCase().split(/\s+/).filter(Boolean);
    if (!w.length) return null;
    const hit = t => {
      t = ' ' + t.toLowerCase();
      return w.every(x => t.includes(x));
    };
    return {
      rooms: this.rooms.filter(hit),
      breakers: this.circuits
        .filter(b =>
          hit([this.name(b.id), this.info(b.id).name, this.looks(b.id), this.info(b.id).note].join(' ')),
        )
        .map(b => b.id),
      marks: Object.entries(this.marks)
        .filter(([, m]) =>
          hit(
            [this.room(m), m.note, m.pb, ...m.slots.flatMap(s => [s.t, typeName(s.k), TYPES[s.k]?.[1]])]
              .filter(Boolean)
              .join(' '),
          ),
        )
        .map(x => x[0]),
    };
  }
  // ---- Changes. Each returns { marks: {id: mark or null} } to hand to the store.
  // A switch and what it controls are confirmed together, one step away.
  mates(id, n) {
    const q = this.marks[id].slots[n],
      th = k =>
        Object.keys(this.marks)
          .filter(d => this.marks[d].slots[0]?.k === k)
          .map(d => ({ d, n: 0 }));
    if (q.k === 'tstat') return th('ahu').slice(0, 1);
    if (q.k === 'ahu') return th('tstat');
    return [...this.switches(q), ...(isSwitch(q.k) ? this.loads(id, q) : [])].filter(x => x.d !== id);
  }
  // Say which parts of a box are on breaker b. A switched light is fed through its switch, so that is where its breaker is kept.
  setParts(id, b, want, tested) {
    if (this.marks[id].slots[0]?.k === 'tstat' && this._thermo)
      id = Object.keys(this.marks).find(k => this.marks[k] === this._thermo);
    b = this.cid(b);
    const w = {},
      take = i => (w[i] = w[i] || structuredClone(this.marks[i]));
    take(id);
    for (const n in want) {
      const q = w[id].slots[n],
        sw = isLoad(q.k) && !q.h ? this.switches(q) : [],
        v = want[n] ? b : '';
      if (!sw.length) q.b = v;
      else {
        q.b = '';
        for (const x of sw) {
          const t = take(x.d);
          if (this.cid(t.slots[x.n].b || '') !== v) {
            t.slots[x.n].b = v;
            if (x.d !== id) t.ok = false;
          }
        }
      }
    }
    const M = new Model({ ...this.doc, marks: { ...this.marks, ...w } }),
      me = w[id];
    me.ok = !!(tested && M.on(me, b) && !M.unknown(me));
    const linked = [];
    for (const n of M.parts(me))
      for (const x of M.mates(id, n)) {
        const p = M.marks[x.d],
          both = M.eff(me.slots[n]) === b && M.eff(p.slots[x.n]) === b,
          ok = both && tested && !M.unknown(p) ? true : want[n] === 0 && M.unknown(p) ? false : !!p.ok;
        if (both) linked.push(x.d);
        if (ok !== !!p.ok) take(x.d).ok = ok;
      }
    return { changes: { marks: w }, linked: [...new Set(linked)], id };
  }
  clear(b) {
    const w = {};
    b = this.cid(b);
    for (const [id, m] of Object.entries(this.marks))
      if (this.on(m, b))
        w[id] = {
          ...m,
          ok: false,
          slots: m.slots.map(s => (s.b && this.cid(s.b) === b ? { ...s, b: '' } : s)),
        };
    return { marks: w };
  }
  moveAll(from, to) {
    const w = {};
    from = this.cid(from);
    for (const [id, m] of Object.entries(this.marks))
      if (this.on(m, from))
        w[id] = {
          ...m,
          ok: false,
          slots: m.slots.map(s => (s.b && this.cid(s.b) === from ? { ...s, b: to } : s)),
        };
    return { marks: w };
  }
  setTested(id, ok) {
    const w = { [id]: { ...this.marks[id], ok } };
    for (const n of this.parts(this.marks[id]))
      for (const x of this.mates(id, n)) {
        const p = this.marks[x.d];
        if (!!p.ok !== ok && (!ok || !this.unknown(p) || this.parts(p).length === 1)) w[x.d] = { ...p, ok };
      }
    return { marks: w };
  }
  // Save an edited mark. If a gang's breaker changed, everything it switches is untested too.
  setMark(id, next) {
    const w = { [id]: next },
      M = new Model({ ...this.doc, marks: { ...this.marks, [id]: next } });
    for (const [d, m] of Object.entries(this.marks))
      if (d !== id && m.ok && m.slots.some((s, n) => this.eff(s) !== M.eff(M.marks[d].slots[n])))
        w[d] = { ...m, ok: false };
    return { marks: w };
  }
}
// A light look over a file before it replaces everything.
export function checkDoc(d) {
  if (
    !d ||
    typeof d !== 'object' ||
    !Array.isArray(d.breakers) ||
    typeof d.marks !== 'object' ||
    !d.plan?.levels
  )
    return 'That is not a breaker panel file.';
  if (d.version !== 1) return `This file is version ${d.version}. This app reads version 1.`;
  return '';
}
