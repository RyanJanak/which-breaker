// Reads and writes through Home Assistant's own signed-in connection. Nothing here has its own web address.
export class HaStore {
  constructor(hass, host) {
    this.hass = hass;
    this.host = host;
    this.canEdit = !!hass.user?.is_admin;
    this.key = `which-breaker-pending-${hass.user?.id}`;
    this.menu = () =>
      host.dispatchEvent(new CustomEvent('hass-toggle-menu', { bubbles: true, composed: true }));
  }
  subscribe(cb) {
    const c = this.hass.connection,
      ready = () => cb.status(true),
      lost = () => cb.status(false);
    let dead = false,
      stop,
      timer;
    c.addEventListener('ready', ready);
    c.addEventListener('disconnected', lost);
    // The library sends this again by itself after a dropped connection.
    const go = () =>
      c
        .subscribeMessage(
          m => {
            cb.doc(m.data);
          },
          { type: 'which_breaker/subscribe' },
        )
        .then(
          u => {
            if (dead) u();
            else {
              stop = u;
              cb.status(true);
            }
          },
          () => {
            if (!dead) {
              cb.status(false);
              timer = setTimeout(go, 5000);
            }
          },
        );
    go();
    return () => {
      dead = true;
      clearTimeout(timer);
      c.removeEventListener('ready', ready);
      c.removeEventListener('disconnected', lost);
      try {
        stop?.()?.catch?.(() => {});
      } catch {}
    };
  }
  async send(msg) {
    let t;
    try {
      return await Promise.race([
        this.hass.connection.sendMessagePromise(msg),
        new Promise((_, n) => {
          t = setTimeout(() => n(new Error('No answer yet')), 15000);
        }),
      ]);
    } catch (e) {
      const err = new Error(e?.message || 'No connection');
      err.refused = ['invalid_format', 'unauthorized'].includes(e?.code);
      throw err;
    } finally {
      clearTimeout(t);
    }
  }
  patch(changes) {
    return this.send({ type: 'which_breaker/patch', changes });
  }
  replace(data) {
    return this.send({ type: 'which_breaker/replace', data });
  }
}
