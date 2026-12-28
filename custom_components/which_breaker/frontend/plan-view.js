// Draws the floor plan for the current screen, and zooms it. Fingers only move the view; the marks are
// redrawn at the right size on letting go.
import { isSwitch, isLoad } from './model.js';
import { planSVG, frame } from './draw.js';

export const PlanView = Base =>
  class extends Base {
    get zoom() {
      return this.zoomAt?.key === this.zoomKey ? this.zoomAt.s : 1;
    }

    get zoomKey() {
      return `${this.ui.lvl}|${this.ui.room}`;
    }

    // Zoomed in far enough that marks can be tapped one by one
    get zoomed() {
      return this.zoom >= 1.5;
    }

    get tooSmallToTap() {
      return !this.wide && !this.ui.room && !this.zoomed;
    }

    drawPlan() {
      const el = this.app.querySelector('.planw'),
        u = this.ui,
        M = this.M;
      if (!el) return;
      const px = el.clientWidth,
        H = window.innerHeight,
        wide = this.wide,
        b = u.mode === 'test' ? u.testBreaker : u.sel?.t === 'breaker' ? u.sel.id : '';
      const maxH = wide ? H * (u.mode === 'look' ? 0.62 : 0.74) : H * (u.mode === 'look' ? 0.42 : 0.36) - 45,
        ratio = Math.max(u.room ? 1.2 : 1, px / maxH);
      let view = frame(M, u.lvl, u.room, ratio);
      if (!u.room) view = [view[0] - 12, view[1] - 10, view[2] + 24, view[3] + 20];
      if (!u.room && view[2] / view[3] < ratio) {
        const W = view[3] * ratio;
        view = [view[0] - (W - view[2]) / 2, view[1], W, view[3]];
      }
      const base = view,
        zs = this.zoom;
      if (zs > 1) view = this.clampView(base, view[2] / zs, this.zoomAt.x, this.zoomAt.y);
      else this.zoomAt = null;
      const inR = m => !u.room || M.room(m) === u.room,
        size = Math.min(1.5, zs ** 0.35) * (u.room ? (wide ? 1.25 : 1.05) : wide ? 1 : 0.72),
        lk = u.linking;
      const o = {
        lvl: u.lvl,
        view,
        px,
        size,
        room: u.room,
        sel: u.sel?.t === 'mark' ? u.sel.id : u.last && u.mode === 'test' ? u.last.id : '',
        names: wide || !u.room,
        act: 1,
        tagSize: wide ? 13 : 12,
      };
      if (lk) {
        o.sel = lk.ask ? lk.at : lk.id;
        o.nums = o.sel;
        o.hot = (m, id) => id === lk.id || m.slots.some(s => (lk.dir === 'sw' ? isSwitch(s.k) : isLoad(s.k)));
        o.ring = (m, id) => this.linkedMarks().some(x => x.d === id);
        o.wires = (m, id) => id === lk.id || this.linkedMarks().some(x => x.d === id);
      } else if (u.mode === 'test') {
        o.hot = inR;
        o.ring = m => M.on(m, b);
        o.ok = (m, id) => u.seen.has(id);
        o.nums = u.last?.id;
      } else if (b) {
        o.hot = m => M.on(m, b);
        o.ring = 1;
        o.dots = !u.room;
      } else {
        o.hot = inR;
        o.tags = u.room || zs >= (wide ? 1.5 : 2.2) ? inR : null;
        o.nums = u.mode === 'edit' ? u.sel?.id : '';
        const id = o.sel;
        if (u.mode === 'edit' && (wide || u.room))
          o.wires = (m, i) => !id || i === id || m.slots.some(s => M.switches(s).some(x => x.d === id));
        else if (id) o.wires = (m, i) => i === id || m.slots.some(s => M.switches(s).some(x => x.d === id));
      }
      o.pick = !lk && u.mode !== 'test' && u.sel?.t === 'mark';
      this.planView = { base, view, px, k: (view[2] / px) * size };
      el.classList.toggle('zoomed', zs > 1);
      const z = (a, t, l, off) =>
        /* HTML */ `<button
          type="button"
          class="ib"
          data-a="${a}"
          data-f="${a}"
          aria-label="${l}"
          ${off ? 'disabled' : ''}
        >
          ${t}
        </button>`;
      el.innerHTML = `${planSVG(M, o)}<div class="zbar"><span class="g sec sm">${
        zs > 1 ? 'Drag to move around' : wide ? '' : 'Pinch to zoom'
      }</span>${
        zs > 1 ? '<button type="button" class="x" data-a="zoomfit" data-f="zoomfit">Fit</button>' : ''
      }${z(
        'zoomout',
        '−',
        u.room && zs === 1 ? 'Show all rooms' : 'Zoom out',
        zs === 1 && !u.room,
      )}${z('zoomin', '+', 'Zoom in', zs >= 8)}</div>`;
    }

    clampView(b, W, x, y) {
      W = Math.min(b[2], Math.max(b[2] / 8, W));
      const H = (W * b[3]) / b[2];
      return [
        Math.max(b[0], Math.min(b[0] + b[2] - W, x)),
        Math.max(b[1], Math.min(b[1] + b[3] - H, y)),
        W,
        H,
      ];
    }

    setView(W, x, y) {
      const { base } = this.planView,
        v = (this.planView.view = this.clampView(base, W, x, y)),
        s = base[2] / v[2];
      this.zoomAt = s > 1.02 ? { key: this.zoomKey, s, x: v[0], y: v[1] } : null;
      this.app.querySelector('.plan')?.setAttribute('viewBox', v.join(' '));
    }

    // Zoom so the plan point [x, y] sits at a fraction [fx, fy] of the picture
    zoomTo(W, [x, y], fx = 0.5, fy = 0.5) {
      const { base } = this.planView;
      W = Math.min(base[2], Math.max(base[2] / 8, W));
      this.setView(W, x - fx * W, y - (fy * W * base[3]) / base[2]);
    }

    zoomBy(f) {
      const v = this.planView.view,
        s = this.ui.sel,
        m = s?.t === 'mark' && this.M.marks[s.id],
        at = m && m.lvl === this.ui.lvl && f > 1 ? [m.x, m.y] : [v[0] + v[2] / 2, v[1] + v[3] / 2];
      this.zoomTo(v[2] / f, at);
      this.draw();
    }

    wheel(e) {
      if (!e.ctrlKey || !this.planView || !e.target.closest('.plan')) return;
      e.preventDefault();
      const p = this.planPoint(e),
        r = this.app.querySelector('.plan').getBoundingClientRect();
      this.zoomTo(
        this.planView.view[2] * Math.exp(Math.max(-40, Math.min(40, e.deltaY)) * 0.01),
        p,
        (e.clientX - r.left) / r.width,
        (e.clientY - r.top) / r.height,
      );
      clearTimeout(this.wheelTimer);
      this.wheelTimer = setTimeout(() => this.draw(), 180);
    }

    startGesture() {
      const p = [...this.fingers.values()],
        r = this.app.querySelector('.plan').getBoundingClientRect(),
        on = !!this.gesture?.on;
      if (p.length > 1) {
        const x = (p[0][0] + p[1][0]) / 2,
          y = (p[0][1] + p[1][1]) / 2;
        this.gesture = {
          on: true,
          r,
          W: this.planView.view[2],
          d: Math.max(20, Math.hypot(p[0][0] - p[1][0], p[0][1] - p[1][1])),
          at: this.planPoint({ clientX: x, clientY: y }),
        };
      } else
        this.gesture =
          p.length && (on || this.zoom > 1)
            ? {
                on,
                r,
                W: this.planView.view[2],
                sx: p[0][0],
                sy: p[0][1],
                at: this.planPoint({ clientX: p[0][0], clientY: p[0][1] }),
              }
            : null;
    }

    followFingers(e) {
      const g = this.gesture,
        p = [...this.fingers.values()],
        r = g.r;
      let x = p[0][0],
        y = p[0][1],
        W = g.W;
      if (g.d) {
        x = (x + p[1][0]) / 2;
        y = (y + p[1][1]) / 2;
        W = (g.W * g.d) / Math.max(20, Math.hypot(p[0][0] - p[1][0], p[0][1] - p[1][1]));
      } else if (!g.on) {
        if (Math.hypot(x - g.sx, y - g.sy) < 8) return;
        g.on = true;
        try {
          this.app.querySelector('.planw').setPointerCapture(e.pointerId);
        } catch {}
      }
      this.zoomTo(W, g.at, (x - r.left) / r.width, (y - r.top) / r.height);
    }
  };
