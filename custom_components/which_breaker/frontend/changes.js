// Everything that changes the data goes through do(), which saves it and remembers how to undo it.
import { Model, checkDoc, uid, sid, isNew, isSwitch, isLoad, spot } from './model.js';
import { snap } from './draw.js';
import * as Forms from './forms.js';

export const Changes = Base =>
  class extends Base {
    apply(changes, msg) {
      const back = this.sync.set(changes);
      this.undos.push(back);
      if (this.undos.length > 60) this.undos.shift();
      if (msg) this.toast(msg, true);
      return back;
    }

    undo() {
      const b = this.undos.pop();
      if (!b) return;
      const u = this.ui;
      if (b.doc) {
        this.sync.replace(b.doc).then(
          () => this.toast('Put back.'),
          e => this.toast(e.message),
        );
        return;
      }
      u.last = null;
      u.linking = null;
      this.sync.set(b);
      if (b.marks) for (const i in b.marks) if (!b.marks[i]?.ok) u.seen.delete(i);
      this.toast('Undone.');
    }

    editMark(f) {
      const id = this.ui.sel.id,
        n = structuredClone(this.M.marks[id]);
      f(n);
      this.apply(this.M.setMark(id, n));
    }

    editBreaker(p) {
      const id = this.ui.sel.id;
      this.apply({ breakers: this.M.breakers.map(b => (b.id === id ? { ...b, ...p } : b)) });
    }

    editCircuit(p) {
      const c = this.M.cid(this.ui.sel.id);
      this.apply({ circuits: { [c]: { ...this.M.info(c), ...p } } });
    }

    addMark(x, y, tool, at) {
      const u = this.ui,
        M = this.M,
        L = M.levels[u.lvl],
        k = Forms.TOOLS.find(t => t[0] === tool)[2],
        [X, Y] = snap(L, x, y, k[0]),
        id = uid('d'),
        room = M.zone(X, Y, u.lvl) || u.room;
      this.apply({
        marks: {
          [id]: {
            lvl: u.lvl,
            x: X,
            y: Y,
            room,
            note: '',
            ok: false,
            slots: k.map(q => (q === 'pico' ? { i: sid(), k: q, t: '' } : { i: sid(), k: q, b: '', t: '' })),
          },
        },
      });
      u.tool = '';
      u.sel = { t: 'mark', id };
      if (u.room) u.room = room;
      this.toast(`Added to ${room || 'the plan'}.`, true);
    }

    moveTo(id, x, y, exact) {
      const M = this.M,
        m = structuredClone(M.marks[id]),
        L = M.levels[m.lvl],
        v = M.doc.plan.viewBox;
      [m.x, m.y] = exact ? [x, y] : snap(L, x, y, m.slots[0]?.k);
      m.x = Math.max(v[0] + 10, Math.min(v[0] + v[2] - 10, m.x));
      m.y = Math.max(v[1] + 10, Math.min(v[1] + v[3] - 10, m.y));
      delete m.a;
      const z = M.zone(m.x, m.y, m.lvl),
        from = M.zone(M.marks[id].x, M.marks[id].y, m.lvl);
      if (z !== from) {
        delete m.r;
        m.room = z;
        if (this.ui.room) this.ui.room = z;
      }
      this.ui.moving = false;
      this.apply({ marks: { [id]: m } }, 'Moved.');
    }

    delMark(id) {
      const M = this.M,
        w = { [id]: null };
      for (const [d, m] of Object.entries(M.marks))
        if (d !== id && m.slots.some(s => (s.c || []).some(c => c.startsWith(id + '/')))) {
          const n = structuredClone(m);
          n.ok = false;
          n.slots.forEach(s => {
            if (s.c) s.c = s.c.filter(c => !c.startsWith(id + '/'));
          });
          w[d] = n;
        }
      this.ui.sel = null;
      this.apply({ marks: w }, 'Deleted.');
    }

    fillGang(k) {
      this.editMark(m => {
        const q = m.slots.find(x => isNew(x.k));
        q.k = k;
        if (['pin', 'blank'].includes(k)) delete q.b;
      });
    }

    swapGangs(i, d) {
      this.editMark(m => {
        const q = m.slots[i];
        if (i + d < 0 || m.slots[i + d]?.k === 'pico' || !m.slots[i + d]) return;
        m.slots.splice(i, 1);
        m.slots.splice(i + d, 0, q);
      });
    }

    delBreaker(id) {
      const M = this.M,
        g = M.group(id),
        alone = g.length === 1,
        keep = g.find(b => b.id !== id),
        pairs = Object.fromEntries(Object.entries(M.pairs).filter(([a, b]) => a !== id && b !== id)),
        ch = { breakers: M.breakers.filter(b => b.id !== id), pairs };
      // Taking off one of a clipped pair leaves everything on the one that stays.
      if (alone) Object.assign(ch, M.clear(id), { circuits: { [id]: null } });
      else {
        const lead = M.cid(id) === id ? keep.id : M.cid(id);
        ch.marks = Object.fromEntries(
          M.boxes(id).map(([i, m]) => [
            i,
            { ...m, slots: m.slots.map(s => (s.b && M.cid(s.b) === M.cid(id) ? { ...s, b: lead } : s)) },
          ]),
        );
        ch.circuits = { [lead]: M.info(id), [id]: null };
        g.filter(b => b.id !== id && b.id !== lead).forEach(b => (pairs[b.id] = lead));
      }
      this.ui.sel = null;
      this.apply(ch, 'Removed.');
    }

    startLink(dir, n) {
      const u = this.ui,
        id = u.sel.id;
      if (!this.M.marks[id].slots[n].i) this.editMark(m => (m.slots[n].i = sid()));
      u.linking = { dir, id, n };
      u.sel = null;
      u.view = 'house';
      this.draw();
      if (!this.wide) this.app.querySelector('.scroll').scrollTop = 0;
    }

    linkedMarks() {
      const L = this.ui.linking,
        m = this.M.marks[L.id],
        s = m?.slots[L.n];
      return !s ? [] : L.dir === 'sw' ? this.M.switches(s) : this.M.loads(L.id, s);
    }

    linkTap(id) {
      const L = this.ui.linking,
        M = this.M,
        m = M.marks[id],
        ok = L.dir === 'sw' ? isSwitch : isLoad,
        c = m.slots.map((s, n) => [n, s]).filter(([n, s]) => ok(s.k) && !(id === L.id && n === L.n));
      L.ask = null;
      L.msg = '';
      if (!c.length) {
        L.msg = L.dir === 'sw' ? 'That one is not a wired switch.' : 'That one cannot be switched.';
        return this.draw();
      }
      if (c.length > 1) {
        L.at = id;
        const w = M.wired(m);
        L.ask = c.map(([n, s]) => [
          n,
          `${w.indexOf(s) + 1}, ${spot(w.indexOf(s), w.length)}${s.t ? ': ' + s.t : ''}`,
        ]);
        return this.draw();
      }
      this.toggleLink(id, c[0][0]);
    }

    toggleLink(id, n) {
      const L = this.ui.linking,
        M = this.M,
        [sd, sn, ld, ln] = L.dir === 'sw' ? [id, n, L.id, L.n] : [L.id, L.n, id, n],
        marks = {},
        get = d => (marks[d] = marks[d] || structuredClone(M.marks[d])),
        sw = get(sd).slots[sn];
      sw.i = sw.i || sid();
      const q = get(ld).slots[ln],
        key = `${sd}/${sw.i}`,
        had = (q.c || []).includes(key),
        was = M.eff(M.marks[ld].slots[ln]);
      q.c = had ? q.c.filter(x => x !== key) : [...M.switches(q).map(w => `${w.d}/${w.s.i}`), key];
      if (!q.c.length) delete q.h;
      const N = new Model({ ...M.doc, marks: { ...M.marks, ...marks } });
      if (N.eff(N.marks[ld].slots[ln]) !== was) get(ld).ok = false;
      L.ask = null;
      L.msg = `${had ? 'Unlinked' : 'Linked'}: ${M.slotName(M.marks[ld], M.marks[ld].slots[ln])}.`;
      if (L.dir === 'sw' && !had) {
        const t = L.id;
        this.ui.linking = null;
        this.apply({ marks });
        return this.pick('mark', t);
      }
      this.apply({ marks });
    }

    async import(f) {
      if (!f) return;
      let d;
      try {
        d = JSON.parse(await f.text());
      } catch {
        return this.toast('That file could not be read.');
      }
      const bad = checkDoc(d);
      if (bad) return this.toast(bad);
      const go = async () => {
        const old = this.sync.doc;
        try {
          await this.sync.replace(d);
          this.undos = old ? [{ doc: old }] : [];
          Object.assign(this.ui, { sel: null, room: '', mode: 'look' });
          this.toast('Imported.', !!old);
        } catch (e) {
          this.toast(`Not imported: ${e.message || 'no connection'}`);
        }
      };
      if (!this.M) return go();
      this.ui.dialog = {
        k: 'imp',
        title: 'Replace everything?',
        text: `The file has ${d.breakers.length} breakers and ${Object.keys(d.marks).length} marks. It replaces the ${this.M.breakers.length} breakers and ${Object.keys(this.M.marks).length} marks here now.`,
        yes: 'Replace',
        go,
      };
      this.draw();
    }
  };
