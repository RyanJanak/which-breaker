// What each button and form field does. A button's data-a, or a field's data-c, is its name here.
// app is the page, u its screen state, M the panel, s what is picked, v the button's or field's value.
import { Model, uid, sid, isNew, isLoad, textOn, topOf, placeBreaker, freeTop, nudge } from './model.js';
import { place, plate, snap } from './draw.js';
import * as Forms from './forms.js';

// Getting around: the top bar, switching views, the plan's zoom and the search and menu windows.
const pageButtons = ({ app, u, M, s, v }) => ({
  hamenu: () => app._store.menu(),
  menu: () => {
    u.dialog = 'menu';
    app.draw();
  },
  closedlg: () => {
    u.dialog = '';
    u.note = '';
    app.draw();
  },
  yes: () => {
    const f = u.dialog.go;
    u.dialog = '';
    f();
  },
  search: () => {
    u.dialog = 'search';
    u.q = '';
    app.draw();
    app.app.querySelector('#q').focus();
  },
  fix: () => {
    u.dialog = 'fix';
    app.draw();
  },
  edit: () => {
    Object.assign(u, { mode: 'edit', dialog: '' });
    app.draw();
  },
  test: () => {
    Object.assign(u, {
      mode: 'test',
      dialog: '',
      sel: null,
      testBreaker: '',
      last: null,
      room: '',
      seen: new Set(),
    });
    app.draw();
  },
  done: () => {
    Object.assign(u, {
      mode: 'look',
      tool: '',
      moving: false,
      linking: null,
      testBreaker: '',
      last: null,
      sel: u.mode === 'test' ? null : u.sel,
    });
    app.draw();
  },
  view: () => {
    u.view = v;
    if (v === 'box' && s?.t === 'mark') {
      const b = M.breakersOf(M.marks[s.id])[0];
      u.sel = b && u.mode === 'look' ? { t: 'breaker', id: b } : null;
    }
    app.draw();
    if (v === 'box') app.app.querySelector('.br.on')?.scrollIntoView({ block: 'nearest' });
  },
  tobox: () => {
    u.view = 'box';
    if (s?.t === 'mark') u.sel = { t: 'breaker', id: M.breakersOf(M.marks[s.id])[0] };
    app.draw();
    app.app.querySelector('.br.on')?.scrollIntoView({ block: 'nearest' });
  },
  tohouse: () => {
    u.view = 'house';
    app.draw();
  },
  lvl: () => {
    u.lvl = v;
    u.room = '';
    if (u.sel?.t === 'mark' && u.mode === 'look') u.sel = null;
    app.draw();
  },
  room: () => app.setRoom(v),
  mark: () => {
    if (u.mode === 'test') u.mode = 'look';
    app.pick('mark', v);
  },
  breaker: () => app.pick('breaker', s?.t === 'breaker' && s.id === v ? '' : v),
  clear: () => app.pick(),
  zoomin: () => app.zoomBy(1.6),
  zoomout: () => (app.zoom > 1 ? app.zoomBy(1 / 1.6) : app.setRoom('')),
  zoomfit: () => {
    app.zoomAt = null;
    app.draw();
  },
});

// Closes the window, then prints. The print code is only loaded when it is needed.
const print = async (app, start) => {
  app.ui.dialog = '';
  app.draw();
  try {
    await start();
  } catch {
    app.toast('Printing did not open. Check your connection, or try it on a computer.');
  }
};

// Undo, printing, exporting and copying.
const fileButtons = ({ app, u, M }) => ({
  undo: () => app.undo(),
  discard: () => {
    app.sync.discard();
    app.undos = [];
  },
  print: () => {
    u.dialog = 'print';
    app.draw();
  },
  printfull: () => print(app, async () => (await import('./print.js')).printPanel(M)),
  printsticker: () => print(app, async () => (await import('./sticker.js')).printSticker(M)),
  export: () => {
    const n = { ...M.doc, exported: new Date().toISOString().slice(0, 10) },
      l = document.createElement('a');
    l.href = URL.createObjectURL(new Blob([JSON.stringify(n, null, 1)], { type: 'application/json' }));
    l.download = `which-breaker-${n.exported}.json`;
    l.click();
    setTimeout(() => URL.revokeObjectURL(l.href), 9000);
    u.dialog = '';
    app.toast('Exported to your downloads.');
  },
  copyfix: () =>
    navigator.clipboard?.writeText(Forms.fixText(M)).then(
      () => app.toast('Copied.'),
      () => app.toast('Could not copy here.'),
    ) ?? app.toast('Copying needs a secure (https) address.'),
});

// Editing an outlet, switch or light.
const markButtons = ({ app, u, M, s, v }) => ({
  tool: () => {
    u.tool = u.tool === v ? '' : v;
    u.sel = null;
    u.linking = null;
    u.moving = false;
    app.draw();
  },
  fill: () => app.fillGang(v),
  rest: () =>
    app.editMark(m =>
      m.slots.forEach(q => {
        if (isNew(q.k)) q.k = v;
      }),
    ),
  move: () => {
    u.moving = !u.moving;
    app.draw();
    if (!app.wide) app.app.querySelector('.scroll').scrollTop = 0;
  },
  turn: () =>
    app.editMark(m => {
      m.a = (Math.round(place(M.levels[m.lvl], m, plate(m.slots)[1], 1).a) + 90) % 360;
    }),
  copy: () => {
    const o = M.marks[s.id],
      id = uid('d'),
      n = structuredClone(o);
    n.ok = false;
    n.slots.forEach(q => (q.i = sid()));
    [n.x, n.y] = snap(M.levels[o.lvl], o.x + 34, o.y + 34, o.slots[0].k);
    n.room = M.zone(n.x, n.y, n.lvl) || o.room;
    delete n.r;
    app.apply({ marks: { [id]: n } });
    u.sel = { t: 'mark', id };
    if (u.room) u.room = n.room;
    app.toast('Copied. Drag it into place.', true);
  },
  gadd: () =>
    app.editMark(m => {
      m.slots = [...M.wired(m), { i: sid(), k: 'new', b: '', t: '' }, ...m.slots.filter(q => q.k === 'pico')];
      m.ok = false;
    }),
  padd: () => app.editMark(m => m.slots.push({ i: sid(), k: 'pico', t: '' })),
  gdel: () => app.editMark(m => m.slots.splice(+v, 1)),
  gl: () => app.swapGangs(+v, -1),
  gr: () => app.swapGangs(+v, 1),
  delmark: () => app.delMark(v),
  linksw: () => app.startLink('sw', +v),
  linkload: () => app.startLink('load', +v),
  linkto: () => app.toggleLink(u.linking.at, +v),
  linkend: () => {
    const id = u.linking.id;
    u.linking = null;
    app.pick('mark', id);
  },
  unlink: () => {
    const [d, n, key] = v.split('|');
    const m = structuredClone(M.marks[d]),
      q = m.slots[+n];
    q.c = q.c.filter(x => x !== key);
    if (!q.c.length) delete q.h;
    const N = new Model({ ...M.doc, marks: { ...M.marks, [d]: m } });
    if (N.eff(q) !== M.eff(M.marks[d].slots[+n])) m.ok = false;
    app.apply({ marks: { [d]: m } });
  },
});

// Editing a breaker.
const breakerButtons = ({ app, u, M, s, v }) => ({
  addbrk: () => {
    const h = 2,
      l = freeTop(M.breakers, 'left', h),
      r = freeTop(M.breakers, 'right', h),
      side = l <= r ? 'left' : 'right',
      id = uid('b');
    app.apply({
      breakers: placeBreaker(
        M.breakers,
        { id, amps: 20, halfRows: h, poles: 1, handle: '#3a3b3b', handleText: '#ffffff', hardware: '' },
        side,
        Math.min(l, r),
      ),
    });
    u.view = 'box';
    app.pick('breaker', id);
    app.toast('Added. Set its size and move it into place.', true);
  },
  bup: () => app.apply({ breakers: nudge(M.breakers, s.id, -1) }),
  bdown: () => app.apply({ breakers: nudge(M.breakers, s.id, 1) }),
  askdel: () => {
    const n = M.group(v).length > 1 ? 0 : M.boxes(v).length;
    u.dialog = {
      k: 'del',
      title: 'Remove app breaker?',
      text: `${M.where(v)}. ${
        n
          ? `${n} marks on it stay on the plan with no breaker, untested. To keep them, move them to another breaker first.`
          : 'It leaves an empty space.'
      }`,
      yes: 'Remove',
      go: () => app.delBreaker(v),
    };
    app.draw();
  },
});

// Testing: one breaker is off, tap what went dead.
const testButtons = ({ app, u, M, v }) => ({
  testpick: () => {
    Object.assign(u, { testBreaker: v ? M.cid(v) : '', last: null, seen: new Set(), room: '' });
    if (v) {
      const l = M.boxes(v).map(x => x[1].lvl);
      if (l.length && !l.includes(u.lvl)) u.lvl = l[0];
    }
    app.draw();
  },
  goto: () => {
    u.room = M.room(M.marks[v]);
    u.lvl = M.marks[v].lvl;
    u.last = null;
    app.draw();
  },
  testoff: () => {
    const m = M.marks[v];
    app.testTap(
      v,
      Object.fromEntries(
        M.parts(m)
          .filter(n => M.eff(m.slots[n]) === u.testBreaker)
          .map(n => [n, 0]),
      ),
    );
  },
  testdone: () => {
    app.apply({ circuits: { [u.testBreaker]: { ...M.info(u.testBreaker), status: 'done' } } });
    Object.assign(u, { testBreaker: '', last: null, room: '', seen: new Set() });
    app.toast('Finished with that breaker. Turn it back on.');
  },
  askclear: () => {
    const n = M.boxes(u.testBreaker).length;
    u.dialog = {
      k: 'clear',
      title: 'Clear app breaker?',
      text: `This takes ${n} ${n === 1 ? 'mark' : 'marks'} off ${M.where(u.testBreaker).toLowerCase()}. They stay on the plan, untested and with no breaker.`,
      yes: 'Clear it',
      go: () => {
        u.last = null;
        u.seen = new Set();
        app.apply(M.clear(u.testBreaker), 'Cleared.');
      },
    };
    app.draw();
  },
});

// Notes for the electrician.
const noteButtons = ({ app, u, M, v }) => ({
  nedit: () => {
    u.note = v;
    app.draw();
  },
  ncancel: () => {
    u.note = '';
    app.draw();
  },
  ndel: () => {
    u.note = '';
    app.apply({ notes: M.doc.notes.filter(n => n.id !== v) }, 'Deleted.');
  },
  nsave: () => {
    const g = i => app.app.querySelector('#' + i).value.trim(),
      n = {
        id: v === 'new' ? uid('n') : v,
        group: g('ngr'),
        on: g('non'),
        title: g('nti'),
        text: g('ntx'),
      };
    if (!n.title) return app.toast('Give it a title.');
    u.note = '';
    const l = M.doc.notes || [];
    app.apply({ notes: v === 'new' ? [...l, n] : l.map(o => (o.id === v ? n : o)) });
  },
});

// The room list, a chosen file, and the ticks while testing.
const pageFields = ({ app, u, v, i, t }) => ({
  toroom: () => app.setRoom(v),
  file: () => app.import(t.files[0]),
  part: () => app.testTap(u.last.id, { [i]: v ? 1 : 0 }),
});

// The form for an outlet, switch or light.
const markFields = ({ app, u, M, v, i, b, t }) => ({
  filltype: () => v && app.fillGang(v),
  k: () =>
    app.editMark(m => {
      const s = m.slots[i];
      s.k = v;
      m.ok = false;
      if (!isLoad(v)) {
        delete s.c;
        delete s.h;
      }
      if (['pico', 'pin', 'blank', 'tstat'].includes(v)) delete s.b;
      m.slots = [...m.slots.filter(q => q.k !== 'pico'), ...m.slots.filter(q => q.k === 'pico')];
    }),
  b: () =>
    app.editMark(m => {
      m.slots[i].b = v;
      m.ok = false;
    }),
  h: () =>
    app.editMark(m => {
      if (v) m.slots[i].h = v;
      else delete m.slots[i].h;
      m.ok = false;
    }),
  t: () => app.editMark(m => (m.slots[i].t = v)),
  pb: () =>
    app.editMark(m => {
      if (v) m.pb = v;
      else delete m.pb;
    }),
  note: () => app.editMark(m => (m.note = v)),
  room: () => {
    const id = u.sel.id;
    app.editMark(m => {
      const z = M.zone(m.x, m.y, m.lvl);
      if (v && v !== z) {
        m.r = v;
        m.room = v;
      } else {
        delete m.r;
        m.room = z;
      }
    });
    if (u.room) {
      u.room = app.M.room(app.M.marks[id]);
      app.draw();
    }
  },
  ok: () => app.apply(M.setTested(u.sel.id, v)),
});

// The form for a breaker.
const breakerFields = ({ app, u, M, v, b }) => ({
  cname: () => app.editCircuit({ name: v }),
  cnote: () => app.editCircuit({ note: v }),
  cwarn: () => app.editCircuit({ warn: v }),
  pos: () => app.editCircuit({ pos: v }),
  status: () => app.editCircuit({ status: v ? 'done' : 'part' }),
  amps: () => (+v >= 1 && +v <= 400 ? app.editBreaker({ amps: Math.round(+v) }) : app.draw()),
  handle: () => app.editBreaker({ handle: v, handleText: textOn(v) }),
  hardware: () => app.editBreaker({ hardware: v }),
  size: () => {
    const [h, p] = v.split('|').map(Number);
    app.apply({ breakers: placeBreaker(M.breakers, { ...b, halfRows: h, poles: p }, b.side, topOf(b)) });
  },
  side: () => app.apply({ breakers: placeBreaker(M.breakers, b, v, freeTop(M.breakers, v, b.halfRows)) }),
  clip: () => {
    const ids = x => M.group(x).map(q => q.id),
      mine = ids(b.id),
      theirs = v ? ids(v) : [];
    if (mine.includes(v)) return;
    const free = x => !mine.includes(x) && !theirs.includes(x),
      pairs = Object.fromEntries(Object.entries(M.pairs).filter(([x, y]) => free(x) && free(y)));
    for (const x of theirs) pairs[x] = b.id;
    app.apply({ pairs }, v ? 'Clipped together. They now count as one.' : 'No longer clipped.');
  },
  moveall: () => {
    if (v) {
      const n = M.boxes(b.id).length;
      u.dialog = {
        k: 'moveall',
        title: 'Move everything?',
        text: `${n} marks go from ${M.where(b.id).toLowerCase()} to ${M.where(v).toLowerCase()}. They will need testing again.`,
        yes: 'Move them',
        go: () => app.apply(M.moveAll(b.id, v), 'Moved.'),
      };
      app.draw();
    }
  },
});

const BUTTONS = [pageButtons, fileButtons, markButtons, breakerButtons, testButtons, noteButtons];
const FIELDS = [pageFields, markFields, breakerFields];
const run = (groups, name, about) => groups.map(g => g(about)[name]).find(Boolean)?.();

export function pressButton(app, name, v) {
  return run(BUTTONS, name, { app, u: app.ui, M: app.M, s: app.ui.sel, v });
}

export function changeField(app, t) {
  const u = app.ui,
    M = app.M,
    v = t.type === 'checkbox' ? t.checked : (t.value.trim?.() ?? t.value),
    b = u.sel?.t === 'breaker' ? M.by[u.sel.id] : null;
  return run(FIELDS, t.dataset.c, { app, u, M, v, b, i: +t.dataset.i, t });
}
