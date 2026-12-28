// The sidebar page. Home Assistant sets .hass and .narrow on this element.
import './app.js';
import { HaStore } from './store-ha.js';
class WhichBreakerPage extends HTMLElement {
  set hass(h) {
    const first = !this._h,
      who = this._h?.user?.is_admin !== h.user?.is_admin || this._h?.connection !== h.connection;
    this._h = h;
    if (first || who) this.build();
    this.showMenu();
  }
  set narrow(n) {
    this._narrow = n;
    this.showMenu();
  }
  // The same rule as Home Assistant's own pages: a menu button only where its sidebar is out of sight.
  showMenu() {
    if (!this.app) return;
    const h = this._h,
      hidden = this._narrow || h.dockedSidebar === 'always_hidden',
      elsewhere = h.kioskMode || h.auth?.external?.config?.hasSidebar;
    this.app.menuButton = !!hidden && !elsewhere;
  }
  build() {
    this.style.display = 'block';
    if (!this.app) {
      this.app = document.createElement('which-breaker-app');
      this.append(this.app);
    }
    this.app.store = new HaStore(this._h, this);
  }
}
if (!customElements.get('which-breaker-page')) customElements.define('which-breaker-page', WhichBreakerPage);
