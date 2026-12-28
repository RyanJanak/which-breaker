// Test mode: a breaker is off, and a tap says what went dead.
export const Testing = Base =>
  class extends Base {
    testTap(id, want) {
      const u = this.ui,
        M = this.M,
        m = M.marks[id],
        b = u.testBreaker,
        ps = M.parts(m),
        room = M.room(m);
      if (!ps.length) {
        u.last = { id, msg: 'A battery remote with no house wiring, so no breaker feeds it.' };
        return this.draw();
      }
      const mine = ps.filter(n => M.eff(m.slots[n]) === b),
        free = ps.filter(n => !M.eff(m.slots[n])),
        from = [...new Set(ps.map(n => M.eff(m.slots[n])).filter(x => x && x !== b))];
      let x = '';
      if (!want) {
        if (!mine.length && !free.length) {
          want = Object.fromEntries(ps.map(n => [n, 1]));
          x = ` It was on ${from.map(i => M.name(i)).join(' and ')}.`;
        } else if (free.length) want = Object.fromEntries(free.map(n => [n, 1]));
        else if (!u.seen.has(id)) want = {};
        else if (ps.length === 1) want = { [ps[0]]: 0 };
        else {
          u.last = { id, msg: 'Turn off any part that still works.' };
          return this.draw();
        }
      }
      const r = M.setParts(id, b, want, true);
      this.apply(r.changes);
      const N = this.M,
        now = N.on(N.marks[id], b);
      for (const i of [id, r.id, ...r.linked]) N.on(N.marks[i], b) ? u.seen.add(i) : u.seen.delete(i);
      for (const i of [...u.seen]) if (!N.on(N.marks[i], b)) u.seen.delete(i);
      u.last = {
        id,
        msg:
          (!now
            ? 'Taken off this breaker.'
            : ps.length > 1
              ? 'Marked as dead. Turn off any part that still works.'
              : 'Marked as dead.') +
          x +
          (r.linked.length
            ? ` ${r.linked.length} linked ${r.linked.length === 1 ? 'mark' : 'marks'} confirmed too.`
            : ''),
      };
      this.draw();
    }
  };
