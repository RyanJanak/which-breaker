// Optional dashboard card for quick lookups. Reads only.
import { Model } from './model.js';
import { CSS } from './styles.js';
import { HaStore } from './store-ha.js';
import * as V from './views.js';
import { esc } from './draw.js';
class WhichBreakerCard extends HTMLElement {
  constructor() {
    super();
    this.attachShadow({ mode: 'open' }).innerHTML = /* HTML */ `<style>
        ${CSS}ha-card {
          display: block;
        }
        .in {
          padding: 16px;
          display: grid;
          gap: 12px;
        }
      </style>
      <ha-card>
        <div class="in">
          <h2 id="t"></h2>
          <input
            id="q"
            type="search"
            placeholder="What lost power? Try dryer"
            aria-label="Search breakers and rooms"
            autocomplete="off"
          />
          <select id="r" aria-label="Room"></select>
          <div id="o" class="stack"></div>
        </div>
      </ha-card>`;
    this.$ = i => this.shadowRoot.getElementById(i);
    this.pick = null;
    this.$('q').oninput = () => {
      this.pick = null;
      this.$('r').value = '';
      this.draw();
    };
    this.$('r').onchange = e => {
      this.$('q').value = '';
      this.pick = e.target.value ? ['room', e.target.value] : null;
      this.draw();
    };
    this.$('o').onclick = e => {
      const b = e.target.closest('[data-a]');
      if (!b) return;
      const { a, v } = b.dataset;
      if (a === 'open' || a === 'tobox') {
        history.pushState(null, '', '/which-breaker');
        window.dispatchEvent(new CustomEvent('location-changed', { detail: { replace: false } }));
        return;
      }
      this.pick = a === 'clear' ? null : ['room', 'breaker', 'mark'].includes(a) ? [a, v] : this.pick;
      this.draw();
    };
  }
  setConfig(c) {
    this.cfg = c || {};
    this.$('t').textContent = this.cfg.title || 'Which Breaker';
    if (this.cfg.room) this.pick = ['room', this.cfg.room];
  }
  set hass(h) {
    this._h = h;
    if (this.isConnected) this.start();
  }
  connectedCallback() {
    if (this._h) this.start();
  }
  disconnectedCallback() {
    this.stop?.();
    this.stop = null;
  }
  start() {
    if (this.stop) return;
    this.stop = new HaStore(this._h, this).subscribe({
      doc: d => {
        this.M = d ? new Model(d) : null;
        this.$('r').innerHTML = this.M
          ? '<option value="">Pick a room…</option>' +
            this.M.areas
              .map(
                ([a, r]) =>
                  `<optgroup label="${esc(a)}">${V.opts(
                    r.map(x => [x, x]),
                    this.pick?.[1],
                  )}</optgroup>`,
              )
              .join('')
          : '';
        this.draw();
      },
      status: () => {},
    });
  }
  draw() {
    const M = this.M,
      q = this.$('q').value,
      p = this.pick,
      open = V.btn('open', 'Open the full page');
    if (!M) {
      this.$('o').innerHTML = /* HTML */ `<p>No panel yet.</p>
        ${open}`;
      return;
    }
    this.$('o').innerHTML =
      (p?.[0] === 'mark' && M.marks[p[1]]
        ? V.ansMark(M, p[1], { mini: 1, close: 1 })
        : p?.[0] === 'breaker' && M.by[p[1]]
          ? V.ansBreaker(M, p[1], { mini: 1, close: 1 })
          : p?.[0] === 'room'
            ? V.roomAns(M, p[1]).replace('Tap your spot on the plan.', '')
            : q
              ? V.results(M, q)
              : '') + open;
  }
  getCardSize() {
    return 4;
  }
  getGridOptions() {
    return { columns: 12, min_columns: 6 };
  }
  static getStubConfig() {
    return {};
  }
}
if (!customElements.get('which-breaker-card')) customElements.define('which-breaker-card', WhichBreakerCard);
(window.customCards = window.customCards || []).push({
  type: 'which-breaker-card',
  name: 'Which Breaker',
  description: 'Look up which breaker something is on.',
});
