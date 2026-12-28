// Keeps the server's copy plus any changes that have not been saved yet.
// A store has: subscribe({doc, status}) -> unsubscribe, patch(changes), replace(doc), canEdit, key.
const KEYED = ['marks', 'circuits'];
const put = (doc, k, v) => {
  const [s, id] = k.split('/');
  if (!id) return { ...doc, [s]: v };
  const o = { ...doc[s] };
  if (v == null) delete o[id];
  else o[id] = v;
  return { ...doc, [s]: o };
};
const flat = ch =>
  Object.entries(ch).flatMap(([s, v]) =>
    KEYED.includes(s) ? Object.entries(v).map(([i, x]) => [`${s}/${i}`, x]) : [[s, v]],
  );
export class Sync {
  constructor(store, onChange) {
    this.store = store;
    this.onChange = onChange;
    this.server = null;
    this.doc = null;
    this.loaded = false;
    this.online = true;
    this.error = '';
    this.busy = false;
    this.pending = {};
    try {
      this.pending = JSON.parse(localStorage.getItem(store.key)) || {};
    } catch {}
    this.stop = store.subscribe({
      doc: d => {
        this.server = d;
        this.loaded = true;
        this.rebuild();
        this.flush();
      },
      status: ok => {
        this.online = ok;
        if (ok) this.flush();
        onChange();
      },
    });
  }
  close() {
    this.closed = true;
    this.stop?.();
    clearTimeout(this.timer);
  }
  get waiting() {
    return Object.keys(this.pending).length;
  }
  get state() {
    return this.error ? 'error' : !this.waiting ? 'saved' : this.online && !this.stuck ? 'saving' : 'waiting';
  }
  keep() {
    try {
      this.waiting
        ? localStorage.setItem(this.store.key, JSON.stringify(this.pending))
        : localStorage.removeItem(this.store.key);
    } catch {}
  }
  rebuild() {
    let d = this.server;
    if (d) for (const k in this.pending) d = put(d, k, this.pending[k]);
    this.doc = d;
    this.onChange();
  }
  // Apply changes now, save them after. Returns what would put things back.
  set(changes) {
    const back = {};
    for (const [k, v] of flat(changes)) {
      const [s, id] = k.split('/');
      if (id) (back[s] = back[s] || {})[id] = this.doc[s]?.[id] ?? null;
      else back[s] = this.doc[s] ?? (s === 'pairs' ? {} : []);
      this.pending[k] = v ?? null;
    }
    this.keep();
    this.rebuild();
    this.flush();
    return back;
  }
  async flush() {
    if (this.busy || !this.waiting || !this.server || !this.online || this.error) return;
    this.busy = true;
    const sent = { ...this.pending },
      ch = {};
    for (const [k, v] of Object.entries(sent)) {
      const [s, id] = k.split('/');
      if (id) (ch[s] = ch[s] || {})[id] = v;
      else ch[s] = v;
    }
    let again = true; // Once the page is left, its next visit owns the queue, so this copy must not touch it.
    try {
      await this.store.patch(ch);
      if (this.closed) return;
      this.stuck = false;
      for (const k in sent) {
        this.server = put(this.server, k, sent[k]);
        if (this.pending[k] === sent[k]) delete this.pending[k];
      }
      this.keep();
    } catch (e) {
      if (this.closed) return;
      if (e?.refused) {
        this.error = e.message;
        again = false;
      } else {
        this.stuck = true;
        clearTimeout(this.timer);
        this.timer = setTimeout(() => this.flush(), 5000);
        again = false;
      }
    }
    this.busy = false;
    this.rebuild();
    if (again && this.waiting) this.flush();
  }
  discard() {
    this.pending = {};
    this.error = '';
    this.keep();
    this.rebuild();
  }
  async replace(doc) {
    await this.store.replace(doc);
    this.pending = {};
    this.error = '';
    this.keep();
    this.server = doc;
    this.rebuild();
  }
}
