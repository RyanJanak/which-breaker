// The page itself: what is on screen, when to redraw, and what is picked. Works on any store (see sync.js).
// The rest of its methods live in the files named below, one job each.
import { Model } from './model.js';
import { CSS } from './styles.js';
import { Sync } from './sync.js';
import * as V from './views.js';
import { Changes } from './changes.js';
import { PlanView } from './plan-view.js';
import { Screens } from './screens.js';
import { Testing } from './testing.js';
import { Touch } from './touch.js';

export class WhichBreakerApp extends Touch(Testing(Changes(PlanView(Screens(HTMLElement))))) {
  constructor() {
    super();
    this.attachShadow({ mode: 'open' }).innerHTML = `<style>${CSS}</style><div class="app"></div>`;
    this.app = this.shadowRoot.lastChild;
    this.undos = [];
    this.ui = {
      mode: 'look',
      view: 'box',
      lvl: 'main',
      room: '',
      sel: null,
      q: '',
      dialog: '',
      tool: '',
      moving: false,
      linking: null,
      testBreaker: '',
      last: null,
      seen: new Set(),
      toast: null,
    };
    const on = (t, f) => this.app.addEventListener(t, f);
    on('click', e => this.click(e));
    on('change', e => this.change(e));
    on('input', e => {
      if (e.target.id === 'q') {
        this.ui.q = e.target.value;
        this.app.querySelector('#hits').innerHTML = V.results(this.M, this.ui.q);
      }
    });
    on('pointerdown', e => this.pointerDown(e));
    on('pointermove', e => this.pointerMove(e));
    on('pointerup', e => this.pointerUp(e));
    on('pointercancel', e => this.pointerUp(e));
    on('keydown', e => this.keyDown(e));
    // Two fingers on the plan zoom it, not the page. A trackpad pinch arrives as a wheel with ctrl held.
    this.fingers = new Map();
    this.app.addEventListener(
      'touchmove',
      e => {
        if (e.touches.length > 1 && e.cancelable && e.target.closest('.plan')) e.preventDefault();
      },
      { passive: false },
    );
    this.app.addEventListener('wheel', e => this.wheel(e), { passive: false });
  }

  // Whether to show a button that opens Home Assistant's sidebar
  set menuButton(on) {
    if (on === this.hasMenu) return;
    this.hasMenu = on;
    this.draw();
  }

  set store(s) {
    this._store = s;
    if (this.isConnected) this.start();
  }

  connectedCallback() {
    this.sizeWatcher = new ResizeObserver(() => {
      const w = this.clientWidth,
        h = window.innerHeight;
      if (w && (w !== this.pageWidth || Math.abs(h - this.pageHeight) > 120)) {
        this.pageWidth = w;
        this.pageHeight = h;
        this.draw();
      }
    });
    this.sizeWatcher.observe(this);
    if (this._store) this.start();
  }

  disconnectedCallback() {
    this.sizeWatcher?.disconnect();
    this.sync?.close();
    this.sync = null;
  }

  start() {
    this.sync?.close();
    this.sync = new Sync(this._store, () => this.changed());
    this.draw();
  }

  changed() {
    const d = this.sync?.doc;
    if (d !== this.shownDoc) {
      this.shownDoc = d;
      this.M = d ? new Model(d) : null;
      const s = this.ui.sel;
      if (this.M && s && !(s.t === 'mark' ? this.M.marks : this.M.by)[s.id]) this.ui.sel = null;
      if (this.M && !this.M.by[this.ui.testBreaker]) this.ui.testBreaker = '';
    }
    this.draw();
  }

  get wide() {
    return this.pageWidth >= 900;
  }

  get canEdit() {
    return !!this._store?.canEdit;
  }

  draw() {
    if (!this.pageWidth || !this.sync || this.drag?.on || this.gesture?.on) return;
    const u = this.ui,
      A = this.app,
      a = this.shadowRoot.activeElement,
      f = a?.dataset?.f,
      typed =
        a && 'value' in a && a.type !== 'checkbox' && a.tagName !== 'SELECT'
          ? [a.value, a.selectionStart, a.selectionEnd]
          : null,
      was = a?.defaultValue,
      keep = {},
      mk = a?.closest?.('.mk')?.dataset.m;
    A.querySelectorAll('[data-s]').forEach(
      e => (keep[e.dataset.s] = [e.scrollTop, e.scrollLeft, e.dataset.k]),
    );
    A.className = `app ${this.wide ? 'wide' : 'narrow'}`;
    A.innerHTML = this.page();
    A.querySelectorAll('[data-s]').forEach(e => {
      const k = keep[e.dataset.s];
      if (k && k[2] === e.dataset.k) {
        e.scrollTop = k[0];
        e.scrollLeft = k[1];
      }
    });
    this.drawPlan();
    const el =
      (f && [...A.querySelectorAll('[data-f]')].find(e => e.dataset.f === f)) ||
      (mk && [...A.querySelectorAll('.mk')].find(e => e.dataset.m === mk));
    if (el) {
      el.focus({ preventScroll: true });
      if (typed && 'value' in el && typed[0] !== was) {
        el.value = typed[0];
        try {
          el.setSelectionRange(typed[1], typed[2]);
        } catch {}
      }
    }
  }

  toast(msg, undo) {
    this.ui.toast = { msg, undo };
    clearTimeout(this.toastTimer);
    this.toastTimer = setTimeout(() => {
      this.ui.toast = null;
      this.app.querySelector('.toast')?.remove();
    }, 7000);
    this.draw();
  }

  pick(t, id) {
    const u = this.ui,
      M = this.M;
    u.sel = id ? { t, id } : null;
    u.moving = false;
    u.tool = '';
    u.dialog = '';
    if (!id) return this.draw();
    if (t === 'mark') {
      const m = M.marks[id];
      u.lvl = m.lvl;
      const stay = this.zoomed && !u.room && this.zoomAt.key === `${m.lvl}|`;
      if (!stay && (!this.wide || u.mode === 'edit' || (u.room && u.room !== M.room(m)))) u.room = M.room(m);
      if (!this.wide) u.view = 'house';
      if (this.zoom > 1) {
        const v = this.planView.view;
        if (m.x < v[0] || m.y < v[1] || m.x > v[0] + v[2] || m.y > v[1] + v[3]) this.zoomTo(v[2], [m.x, m.y]);
      }
    } else {
      u.room = '';
      const l = M.boxes(id).map(x => x[1].lvl);
      if (l.length && !l.includes(u.lvl)) u.lvl = l[0];
    }
    this.draw();
    if (!this.wide && u.view === 'box')
      this.app.querySelector('.br.on')?.scrollIntoView({ block: 'nearest' });
    else if (t === 'mark' && this.wide === false) this.app.querySelector('.scroll').scrollTop = 0;
  }

  setRoom(r) {
    const u = this.ui,
      M = this.M;
    u.room = r || '';
    if (r) {
      const l =
        Object.keys(M.levels).find(k => M.levels[k].rooms?.[r]) ||
        Object.values(M.marks).find(m => M.room(m) === r)?.lvl;
      if (l) u.lvl = l;
    }
    if (u.mode === 'look' || (u.sel?.t === 'mark' && M.room(M.marks[u.sel.id]) !== r))
      u.sel = u.linking ? u.sel : null;
    if (!this.wide && u.mode === 'look') u.view = 'house';
    u.dialog = '';
    this.draw();
  }
}
if (!customElements.get('which-breaker-app')) customElements.define('which-breaker-app', WhichBreakerApp);
