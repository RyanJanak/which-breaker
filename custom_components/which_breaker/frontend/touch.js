// Taps, drags and keys on the page and the plan.
import { changeField, pressButton } from './actions.js';
import { place, plate, snap } from './draw.js';

export const Touch = Base =>
  class extends Base {
    click(e) {
      if (this.dragged) return;
      const t = e.target.closest('[data-a]');
      if (!t) {
        if (e.target.closest('.plan')) this.planTap(e);
        return;
      }
      // A tap inside a window is not a tap on the dark area around it.
      if (t.classList.contains('over') && e.target !== t) return;
      pressButton(this, t.dataset.a, t.dataset.v);
    }

    change(e) {
      if (e.target.dataset.c) changeField(this, e.target);
    }

    planPoint(e) {
      const s = this.app.querySelector('.plan'),
        p = new DOMPoint(e.clientX, e.clientY).matrixTransform(s.getScreenCTM().inverse());
      return [p.x, p.y];
    }

    markNear(x, y) {
      const u = this.ui,
        M = this.M,
        L = M.levels[u.lvl],
        { view, px, k } = this.planView,
        U = view[2] / px;
      let best = null;
      for (const [id, m] of Object.entries(M.marks))
        if (m.lvl === u.lvl) {
          const w = plate(m.slots)[1],
            q = place(L, m, w, k),
            r = (-q.a * Math.PI) / 180,
            dx = x - q.x,
            dy = y - q.y,
            lx = Math.abs(dx * Math.cos(r) - dy * Math.sin(r)),
            ly = Math.abs(dx * Math.sin(r) + dy * Math.cos(r)),
            D = Math.hypot(Math.max(0, lx - (w / 2 - 6) * k), Math.max(0, ly - 6 * k));
          if (D < 22 * U && (!best || D < best[1])) best = [id, D];
        }
      return best?.[0];
    }

    planTap(e) {
      const u = this.ui,
        M = this.M,
        [x, y] = this.planPoint(e),
        small = this.tooSmallToTap;
      if (small) {
        const r = M.zone(x, y, u.lvl);
        if (r && M.rooms.includes(r)) {
          const s = u.sel,
            md = u.mode;
          if (md === 'look') u.sel = null;
          u.room = r;
          if (md === 'edit' && s?.t === 'mark' && !u.linking && !u.moving) u.sel = null;
          return this.draw();
        }
        return;
      }
      if (u.tool) return this.addMark(x, y, u.tool);
      if (u.moving) return this.moveTo(u.sel.id, x, y);
      const id = this.markNear(x, y);
      if (id) return this.tapMark(id);
      if (u.linking || u.mode === 'test') return;
      if (u.sel) return this.pick();
    }

    tapMark(id) {
      const u = this.ui;
      return u.linking ? this.linkTap(id) : u.mode === 'test' ? this.testTap(id) : this.pick('mark', id);
    }

    pointerDown(e) {
      const g = e.target.closest?.('.mk');
      this.dragged = false;
      if (e.isPrimary) {
        this.fingers.clear();
        this.gesture = null;
      }
      if (e.target.closest?.('.plan') && !e.button) {
        this.fingers.set(e.pointerId, [e.clientX, e.clientY]);
        if (this.fingers.size > 1) this.drag = null;
        this.startGesture();
        if (this.fingers.size > 1) return;
      }
      if (
        !g ||
        this.ui.mode !== 'edit' ||
        this.ui.tool ||
        this.ui.linking ||
        this.ui.moving ||
        e.button ||
        this.tooSmallToTap
      )
        return;
      const id = this.markNear(...this.planPoint(e)) || g.dataset.m;
      this.drag = {
        id,
        g: [...this.app.querySelectorAll('.mk')].find(n => n.dataset.m === id),
        x: e.clientX,
        y: e.clientY,
      };
      this.gesture = null;
      try {
        e.target.setPointerCapture(e.pointerId);
      } catch {}
    }

    pointerMove(e) {
      if (this.fingers.has(e.pointerId)) {
        this.fingers.set(e.pointerId, [e.clientX, e.clientY]);
        if (this.gesture) return this.followFingers(e);
      }
      const d = this.drag;
      if (!d || (!d.on && Math.hypot(e.clientX - d.x, e.clientY - d.y) < 8)) return;
      d.on = true;
      const m = this.M.marks[d.id],
        L = this.M.levels[m.lvl],
        [x, y] = snap(L, ...this.planPoint(e), m.slots[0]?.k),
        w = plate(m.slots)[1],
        q = place(L, { ...m, x, y, a: undefined }, w, this.planView.k);
      d.g.setAttribute(
        'transform',
        `translate(${q.x} ${q.y}) rotate(${q.a}) scale(${this.planView.k}) translate(${-w / 2} -12)`,
      );
    }

    pointerUp(e) {
      this.fingers.delete(e.pointerId);
      if (this.gesture) {
        const on = this.gesture.on;
        if (this.fingers.size) return this.startGesture();
        this.gesture = null;
        if (on) {
          this.dragged = true;
          setTimeout(() => (this.dragged = false), 60);
          return this.draw();
        }
      }
      const d = this.drag;
      this.drag = null;
      if (!d?.on) return;
      this.dragged = true;
      setTimeout(() => (this.dragged = false), 60);
      if (e.type === 'pointercancel') return this.draw();
      this.moveTo(d.id, ...this.planPoint(e));
    }

    keyDown(e) {
      if (e.key === 'Escape') {
        const u = this.ui;
        if (u.dialog) u.dialog = '';
        else if (u.linking) u.linking = null;
        else if (u.tool || u.moving) {
          u.tool = '';
          u.moving = false;
        } else u.sel = null;
        return this.draw();
      }
      const g = e.target.closest?.('.mk');
      if (!g) return;
      const id = g.dataset.m;
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        return this.tapMark(id);
      }
      const a = { ArrowLeft: [-5, 0], ArrowRight: [5, 0], ArrowUp: [0, -5], ArrowDown: [0, 5] }[e.key];
      if (a && this.ui.mode === 'edit' && !this.ui.linking) {
        e.preventDefault();
        const m = this.M.marks[id];
        this.moveTo(id, m.x + a[0], m.y + a[1], true);
      }
    }
  };
