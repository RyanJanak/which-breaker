// The HTML for each screen. Nothing here changes any data.
import { esc, boxHTML, handle } from './draw.js';
import * as Forms from './forms.js';
import * as V from './views.js';
import { btn, ib } from './views.js';

export const Screens = Base =>
  class extends Base {
    page() {
      const u = this.ui,
        M = this.M,
        s = this.sync,
        title = u.mode === 'edit' ? 'Editing' : u.mode === 'test' ? 'Testing' : 'Which Breaker';
      const right = !M
        ? ''
        : u.mode === 'look'
          ? `${
              this.wide
                ? (this.canEdit ? btn('test', 'Test breakers') : '') +
                  btn('fix', 'To fix') +
                  btn('print', 'Print or PDF')
                : ''
            }${ib('search', 'search', 'Search')}${this.wide && this.canEdit ? btn('edit', 'Edit') : ''}${ib('more', 'menu', 'More')}`
          : `${btn('undo', 'Undo', { off: !this.undos.length })}${btn(
              'done',
              u.mode === 'edit' ? 'Done' : 'Stop',
              { c: 'p' },
            )}`;
      const bar =
        s.state === 'error'
          ? /* HTML */ `<div class="net" role="alert">
              <span class="g">Home Assistant would not save a change: ${esc(s.error)}</span
              >${btn('discard', 'Drop unsaved changes')}
            </div>`
          : s.state === 'waiting'
            ? /* HTML */ `<div class="net" role="status">
                ${s.waiting} ${s.waiting === 1 ? 'change' : 'changes'} waiting. They are kept on this device
                and will save when the connection is back.
              </div>`
            : !s.online
              ? '<div class="net" role="status">No connection. Showing the last copy.</div>'
              : '';
      return /* HTML */ `<header>
          ${this.hasMenu ? ib('menu', 'hamenu', 'Open the sidebar') : ''}
          <h2>${title}</h2>
          ${right}
        </header>
        ${bar}${!M ? this.empty() : this.wide ? this.pageWide() : this.pageNarrow()}${
          u.toast
            ? /* HTML */ `<div class="toast" role="status">
                <span class="g">${esc(u.toast.msg)}</span
                >${u.toast.undo ? '<button type="button" class="x" data-a="undo" data-f="tundo">Undo</button>' : ''}
              </div>`
            : ''
        }${this.dialog()}`;
    }

    empty() {
      if (!this.sync.loaded)
        return /* HTML */ `<div class="scroll">
          <p>${this.sync.online ? 'Loading…' : 'Waiting for Home Assistant…'}</p>
        </div>`;
      return /* HTML */ `<div class="scroll">
        <div class="card" style="max-width:560px;margin:auto">
          <h2>No panel yet</h2>
          ${
            this.canEdit
              ? /* HTML */ `<p>
                    Choose your breaker panel file to start. It is stored inside Home Assistant and only shown
                    to people who sign in.
                  </p>
                  ${this.fileBtn('Choose the file')}`
              : '<p>Ask an admin to open this page and import the panel.</p>'
          }
        </div>
      </div>`;
    }

    fileBtn(t) {
      return /* HTML */ `<label class="btn p" style="cursor:pointer"
        >${t}<input
          type="file"
          accept=".json,application/json"
          data-c="file"
          style="position:absolute;opacity:0;width:1px;height:1px;min-height:0;padding:0"
      /></label>`;
    }

    saveLine() {
      const t = {
        saved: '✓ Saved to Home Assistant',
        saving: 'Saving…',
        waiting: 'Not saved yet. Waiting for a connection',
        error: 'Not saved',
      }[this.sync.state];
      return /* HTML */ `<p class="save" role="status">
        ${this._store.label ? t.replace('Home Assistant', this._store.label) : t}
      </p>`;
    }

    boxSel() {
      const u = this.ui,
        M = this.M;
      return u.mode === 'test'
        ? u.testBreaker
          ? [u.testBreaker]
          : []
        : !u.sel
          ? u.room && u.mode === 'look'
            ? M.inRoom(u.room).map(x => x[0])
            : []
          : u.sel.t === 'breaker'
            ? [u.sel.id]
            : M.breakersOf(M.marks[u.sel.id]);
    }

    box() {
      return boxHTML(this.M, { sel: this.boxSel(), act: this.ui.mode === 'test' ? 'testpick' : 'breaker' });
    }

    roomPicker() {
      const u = this.ui,
        M = this.M,
        b = u.mode === 'test' ? u.testBreaker : u.sel?.t === 'breaker' ? u.sel.id : '',
        n = l => (b ? ` (${M.boxes(b).filter(([, m]) => m.lvl === l).length})` : '');
      return /* HTML */ `<div class="row">
        <div class="seg" role="group" aria-label="Level">
          ${Object.entries(M.levels)
            .map(
              ([k, l]) =>
                /* HTML */ `<button
                  type="button"
                  data-a="lvl"
                  data-v="${esc(k)}"
                  data-f="lvl-${esc(k)}"
                  aria-pressed="${u.lvl === k}"
                >
                  ${esc(l.name)}${n(k)}
                </button>`,
            )
            .join('')}
        </div>
        <select class="g" style="min-width:88px;width:auto" data-c="toroom" data-f="toroom" aria-label="Room">
          <option value="">All rooms</option>
          ${M.areas
            .map(
              ([a, r]) =>
                `<optgroup label="${esc(a)}">${V.opts(
                  r.map(x => [x, x]),
                  u.room,
                )}</optgroup>`,
            )
            .join('')}
        </select>
      </div>`;
    }

    plan() {
      const u = this.ui;
      return /* HTML */ `<div
        class="planw ${u.tool || u.moving ? 'arm' : ''} ${u.mode === 'edit' && !u.tool ? 'drag' : ''}"
      ></div>`;
    }

    hint() {
      const u = this.ui,
        M = this.M;
      if (u.linking) {
        const L = u.linking;
        return /* HTML */ `<div class="card" style="gap:8px">
          <p style="font-weight:600">
            ${
              L.ask
                ? 'Which one, facing the wall?'
                : L.dir === 'sw'
                  ? 'Tap the switch that controls it.'
                  : 'Tap everything this switch controls. Tap again to unlink.'
            }
          </p>
          ${L.msg ? /* HTML */ `<p>${esc(L.msg)}</p>` : ''}
          <div class="row">
            ${(L.ask || []).map(([n, t]) => btn('linkto', esc(t), { v: n })).join('')}${btn('linkend', 'Done', { c: 'p' })}
          </div>
        </div>`;
      }
      if (u.moving) return '<p style="font-weight:600">Tap where it goes.</p>';
      if (u.tool)
        return /* HTML */ `<p style="font-weight:600">
          ${this.tooSmallToTap ? 'Tap the room it is in.' : 'Tap where it goes on the plan.'}
        </p>`;
      return u.sel
        ? ''
        : /* HTML */ `<p class="sec">
            ${
              this.tooSmallToTap
                ? 'Tap a room to open it.'
                : 'Pick a box above, then tap where it goes. Tap a mark to change it, or drag it to move it.'
            }
          </p>`;
    }

    // The answer for whatever is picked, in the current mode.
    details(o = {}) {
      const u = this.ui,
        M = this.M,
        s = u.sel;
      if (u.mode === 'edit')
        return s
          ? s.t === 'mark'
            ? Forms.editMark(M, s.id, { save: this.saveLine(), moving: u.moving })
            : Forms.editBreaker(M, s.id, { save: this.saveLine() })
          : o.bare
            ? ''
            : /* HTML */ `<h3>Pick something to change</h3>
                <p class="sec">Tap a mark on the plan or a breaker in the box.</p>
                ${this.saveLine()}${btn('addbrk', 'Add a breaker')}`;
      if (!s)
        return u.room
          ? V.roomAns(M, u.room)
          : o.bare
            ? ''
            : /* HTML */ `<h3>
                  ${!this.tooSmallToTap ? 'Tap an outlet or a breaker' : 'Tap the room you are in'}
                </h3>
                <p class="sec">
                  ${
                    this.wide
                      ? 'Tap anything on the plan to see its breaker. Tap a breaker to see what goes dead.'
                      : !this.tooSmallToTap
                        ? 'Tap anything on the plan to see its breaker.'
                        : 'Or pinch to zoom in. Then tap the outlet, switch or light. Standing at the panel? Switch to the breaker box above.'
                  }
                </p>`;
      const foot = o.sheet
        ? /* HTML */ `<div class="row">${btn('tohouse', 'Show on the floor plan')}</div>`
        : '';
      return s.t === 'mark'
        ? V.ansMark(M, s.id, { ...o, close: 1, foot })
        : V.ansBreaker(M, s.id, { ...o, close: 1, foot });
    }

    testHead() {
      const b = this.ui.testBreaker,
        M = this.M;
      return /* HTML */ `<div class="row" style="flex-wrap:nowrap;gap:12px">
        ${handle(M, b)}
        <div class="g">
          <h3>${esc(M.where(b))} is off</h3>
          <p class="sec sm">Tap everything that went dead.</p>
        </div>
        ${btn('testpick', 'Change', { v: '' })}
      </div>`;
    }

    testSide() {
      const u = this.ui,
        M = this.M,
        b = u.testBreaker,
        m = u.last && M.marks[u.last.id],
        left = M.boxes(b).filter(([i]) => !u.seen.has(i)),
        n = M.boxes(b).length - left.length;
      return /* HTML */ `<div class="card">
          ${
            m
              ? /* HTML */ `<h3>${esc(M.room(m))}: ${esc(M.sum(m))}</h3>
                  <p role="status">${esc(u.last.msg)}</p>
                  ${Forms.testParts(M, u.last.id, b)}`
              : '<p>Nothing tapped yet.</p>'
          }${this.saveLine()}
        </div>
        <div class="card">
          <h3>${n} confirmed</h3>
          ${
            left.length
              ? /* HTML */ `<div>
                  <h4>Recorded on this breaker, not tapped yet</h4>
                  ${left
                    .map(
                      ([i, x]) =>
                        /* HTML */ `<div class="row">
                          <button
                            type="button"
                            class="li g"
                            style="width:auto;border:0"
                            data-a="goto"
                            data-v="${esc(i)}"
                            data-f="goto-${esc(i)}"
                          >
                            ${esc(M.room(x))}: ${esc(M.sum(x))}</button
                          ><button
                            type="button"
                            class="x"
                            data-a="testoff"
                            data-v="${esc(i)}"
                            data-f="off-${esc(i)}"
                            aria-label="${esc('Take off ' + M.room(x) + ' ' + M.sum(x))}"
                          >
                            Still has power
                          </button>
                        </div>`,
                    )
                    .join('')}
                </div>`
              : n
                ? '<p>Everything recorded on this breaker is confirmed.</p>'
                : ''
          }
          <div class="row">
            ${btn('testdone', 'Done with this breaker', { c: 'p' })}${
              M.boxes(b).length ? btn('askclear', 'Clear it…', { c: 'bad' }) : ''
            }
          </div>
        </div>`;
    }

    breakerWarning() {
      const w = this.M.info(this.ui.testBreaker).warn;
      return w ? /* HTML */ `<p class="warn">${esc(w)}</p>` : '';
    }

    allWarnings() {
      const l = this.M.circuits.filter(b => this.M.info(b.id).warn);
      return l
        .map(
          b =>
            /* HTML */ `<p class="warn">
              <b>${esc(this.M.where(b.id))}:</b> ${esc(this.M.info(b.id).warn)}
            </p>`,
        )
        .join('');
    }

    pageWide() {
      const u = this.ui,
        look = u.mode === 'look',
        box = /* HTML */ `<div class="stay stack">
          ${this.box()}${u.mode === 'edit' ? btn('addbrk', 'Add a breaker') : ''}
        </div>`;
      if (u.mode === 'test' && !u.testBreaker)
        return /* HTML */ `<div class="scroll" data-s="m">
          <div class="cols">
            ${box}
            <div class="card">
              <h2>Which breaker did you turn off?</h2>
              <p>Tap it in the same spot as in the real box.</p>
              ${this.allWarnings()}
            </div>
          </div>
        </div>`;
      const mid = /* HTML */ `<div class="stack">
        ${u.mode === 'edit' ? Forms.palette(u.tool) + this.hint() : ''}${this.roomPicker()}${this.plan()}${
          look ? /* HTML */ `<div class="card">${this.details()}</div>` : ''
        }
      </div>`;
      return /* HTML */ `<div class="scroll" data-s="m" data-k="${u.mode}">
        <div class="cols ${look ? '' : 'three'}">
          ${box}${mid}${
            look
              ? ''
              : /* HTML */ `<div class="stack">
                  ${
                    u.mode === 'test'
                      ? /* HTML */ `<div class="card">${this.testHead()}${this.breakerWarning()}</div>
                          ${this.testSide()}`
                      : /* HTML */ `<div class="card">${this.details()}</div>`
                  }
                </div>`
          }
        </div>
      </div>`;
    }

    pageNarrow() {
      const u = this.ui,
        seg = /* HTML */ `<div class="seg" role="group" aria-label="View">
          ${[
            ['box', 'Breaker box'],
            ['house', 'Floor plan'],
          ]
            .map(
              ([k, t]) =>
                /* HTML */ `<button
                  type="button"
                  data-a="view"
                  data-v="${k}"
                  data-f="view-${k}"
                  aria-pressed="${u.view === k}"
                >
                  ${t}
                </button>`,
            )
            .join('')}
        </div>`,
        wrap = (h, k) =>
          /* HTML */ `<div class="scroll" data-s="m" data-k="${k}"><div class="inner stack">${h}</div></div>`;
      if (u.mode === 'test')
        return u.testBreaker
          ? wrap(
              /* HTML */ `<div class="card">${this.testHead()}${this.breakerWarning()}</div>
                <div class="stick" style="top:-12px;margin-top:0">${this.roomPicker()}${this.plan()}</div>
                ${this.testSide()}`,
              'test' + u.testBreaker,
            )
          : wrap(
              /* HTML */ `<h3>Which breaker did you turn off?</h3>
                <p>Tap it in the same spot as in the real box.</p>
                ${this.box()}${this.allWarnings()}`,
              'pick',
            );
      if (u.view === 'box' && !u.linking) {
        const s = u.sel && this.details({ sheet: 1, bare: 1, mini: 1 });
        return (
          wrap(`${seg}${this.box()}${u.mode === 'edit' ? btn('addbrk', 'Add a breaker') : ''}`, 'box') +
          (s ? /* HTML */ `<div class="sheet" data-s="sheet" data-k="${esc(u.sel.id)}">${s}</div>` : '')
        );
      }
      return wrap(
        /* HTML */ `<div class="stick">
            ${seg}${u.mode === 'edit' ? Forms.palette(u.tool) : ''}${this.roomPicker()}${this.plan()}
          </div>
          ${u.mode === 'edit' ? this.hint() : ''}
          <div class="card">${this.details({ mini: 1 })}</div>`,
        'house' + u.mode,
      );
    }

    dialog() {
      const u = this.ui,
        M = this.M,
        d = u.dialog;
      if (!d) return '';
      const w = (h, c = '') =>
          /* HTML */ `<div class="over ${c}" data-a="closedlg">
            <div class="dlg" role="dialog" aria-modal="true" data-s="dlg" data-k="${esc(String(d.k || d))}">
              ${h}
            </div>
          </div>`,
        x = ib('close', 'closedlg', 'Close');
      if (d === 'search')
        return w(
          /* HTML */ `<div class="row" style="flex-wrap:nowrap">
              <input
                id="q"
                type="search"
                data-f="q"
                value="${esc(u.q)}"
                placeholder="Try dryer, bedroom, red"
                aria-label="Search"
                autocomplete="off"
              />${x}
            </div>
            <div id="hits">${V.results(M, u.q)}</div>`,
          'top',
        );
      if (d === 'fix') return w(Forms.fixList(M, { edit: this.canEdit, note: u.note }));
      if (d === 'print')
        return w(
          /* HTML */ `<div class="row">
              <h2 class="g">Print</h2>
              ${x}
            </div>
            <div>
              <h3>Sticker for the panel door</h3>
              <p class="sec">
                One 4 × 6 inch shipping label. Every breaker where it sits in the box, and what it feeds.
                Black only, with no floor plan. Choose 4 × 6 paper and 100% size when you print.
              </p>
            </div>
            ${btn('printsticker', 'Print the sticker', { c: 'p' })}
            <div>
              <h3>Everything</h3>
              <p class="sec">
                Letter size pages with the box, each breaker, every room, the floor plans and the electrician
                list. You can save it as a PDF. Keep it somewhere private.
              </p>
            </div>
            ${btn('printfull', 'Print everything')}`,
        );
      if (d === 'menu')
        return w(
          /* HTML */ `<div class="row">
              <h2 class="g">More</h2>
              ${x}
            </div>
            ${
              this.canEdit ? (this.wide ? '' : btn('edit', 'Edit')) + btn('test', 'Test breakers') : ''
            }${btn('fix', 'For the electrician')}${btn('print', 'Print or save a PDF')}${btn('export', 'Export everything to a file')}${
              this.canEdit ? this.fileBtn('Import a file').replace('btn p', 'btn') : ''
            }
            <p class="sec sm">
              The print version and exports contain your floor plan. Keep them somewhere private.
            </p>`,
        );
      return w(
        /* HTML */ `<h2>${esc(d.title)}</h2>
          <p>${esc(d.text)}</p>
          <div class="row">${btn('yes', esc(d.yes), { c: 'p' })}${btn('closedlg', 'Cancel')}</div>`,
      );
    }
  };
