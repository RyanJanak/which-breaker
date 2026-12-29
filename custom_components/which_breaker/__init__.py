"""Which Breaker: a page for looking up and editing what each breaker feeds.

The JavaScript is public, as all frontend code is, and holds no house data.
The panel, notes and floor plan only travel over the signed-in websocket.
Nothing here controls a device or a breaker.
"""

from __future__ import annotations

import asyncio
from collections.abc import Callable
from functools import partial
import hashlib
import json
from pathlib import Path
from typing import Any

from homeassistant.components import frontend, panel_custom, websocket_api
from homeassistant.components.http import StaticPathConfig
from homeassistant.config_entries import ConfigEntry
from homeassistant.core import HomeAssistant, callback
from homeassistant.helpers import config_validation as cv
from homeassistant.helpers.storage import Store
from homeassistant.helpers.typing import ConfigType

from .const import DATA_URL, DOMAIN, PANEL_URL, STATIC_URL, STORAGE_VERSION
from .data import DOCUMENT, apply_patch, vol

FRONTEND = Path(__file__).parent / "frontend"
CONFIG_SCHEMA = cv.config_entry_only_config_schema(DOMAIN)


class PanelData:
    """The one stored document, and whoever is watching it."""

    def __init__(self, hass: HomeAssistant) -> None:
        self._hass = hass
        self._store: Store[dict[str, Any]] = Store(hass, STORAGE_VERSION, DOMAIN, private=True, atomic_writes=True)
        self._lock = asyncio.Lock()
        self._watchers: set[Callable[[], None]] = set()
        self.document: dict[str, Any] | None = None

    async def async_load(self) -> None:
        self.document = await self._store.async_load()

    async def async_change(self, make: Callable[[dict[str, Any] | None], dict[str, Any]]) -> None:
        """Save first, then tell everyone, so "saved" always means on disk."""
        async with self._lock:
            document = make(self.document)
            await self._store.async_save(document)
            # Home Assistant only logs a failed write, so look at the file before calling it saved.
            if not await self._hass.async_add_executor_job(self._on_disk, document):
                raise OSError("Home Assistant could not write the file. Its log says why.")
            self.document = document
        for watcher in list(self._watchers):
            watcher()

    def _on_disk(self, document: dict[str, Any]) -> bool:
        try:
            return json.loads(Path(self._store.path).read_bytes())["data"] == document
        except (OSError, ValueError, KeyError):
            return False

    @callback
    def async_watch(self, watcher: Callable[[], None]) -> Callable[[], None]:
        self._watchers.add(watcher)
        return lambda: self._watchers.discard(watcher)


def _fingerprint() -> str:
    """A short code for the page's files. It changes when they do, so browsers can cache them safely."""
    digest = hashlib.sha256()
    for file in sorted(FRONTEND.glob("*.js")):
        digest.update(file.name.encode() + file.read_bytes())
    return digest.hexdigest()[:12]


async def async_setup(hass: HomeAssistant, config: ConfigType) -> bool:
    """Register what must only be registered once."""
    url = f"{STATIC_URL}/{await hass.async_add_executor_job(_fingerprint)}"
    await hass.http.async_register_static_paths([StaticPathConfig(url, str(FRONTEND), True)])
    hass.data[DATA_URL] = url
    for command in (ws_subscribe, ws_patch, ws_replace):
        websocket_api.async_register_command(hass, command)
    return True


async def async_setup_entry(hass: HomeAssistant, entry: ConfigEntry) -> bool:
    """Load the data and add the page."""
    data = PanelData(hass)
    await data.async_load()
    hass.data[DOMAIN] = data
    url = hass.data[DATA_URL]
    await panel_custom.async_register_panel(
        hass,
        frontend_url_path=PANEL_URL,
        webcomponent_name="which-breaker-page",
        module_url=f"{url}/page.js",
        sidebar_title="Breakers",
        sidebar_icon="which-breaker:hat",
        require_admin=False,
        config={},
        handle_safe_area=True,  # styles.js leaves room for the status bar; without this it is added twice
    )
    for file in ("icon.js", "card.js"):  # the sidebar icon and the dashboard card
        script = f"{url}/{file}"
        frontend.add_extra_js_url(hass, script)
        entry.async_on_unload(partial(frontend.remove_extra_js_url, hass, script))
    return True


async def async_unload_entry(hass: HomeAssistant, entry: ConfigEntry) -> bool:
    """Take the page away. The stored data stays."""
    frontend.async_remove_panel(hass, PANEL_URL)
    hass.data.pop(DOMAIN, None)
    return True


def _data(hass: HomeAssistant, connection: websocket_api.ActiveConnection, msg: dict[str, Any]) -> PanelData | None:
    if (data := hass.data.get(DOMAIN)) is None:
        connection.send_error(msg["id"], websocket_api.ERR_NOT_FOUND, "Which Breaker is not loaded")
    return data


@websocket_api.websocket_command({vol.Required("type"): "which_breaker/subscribe"})
@callback
def ws_subscribe(hass: HomeAssistant, connection: websocket_api.ActiveConnection, msg: dict[str, Any]) -> None:
    """Send the document now and after every change. Any signed-in user may read."""
    if (data := _data(hass, connection, msg)) is None:
        return

    @callback
    def send() -> None:
        connection.send_message(websocket_api.event_message(msg["id"], {"data": data.document}))

    connection.subscriptions[msg["id"]] = data.async_watch(send)
    connection.send_result(msg["id"])
    send()


async def _change(hass, connection, msg, make) -> None:
    if (data := _data(hass, connection, msg)) is None:
        return
    try:
        await data.async_change(make)
    except vol.Invalid as err:
        connection.send_error(msg["id"], websocket_api.ERR_INVALID_FORMAT, str(err)[:300])
        return
    except OSError as err:
        connection.send_error(msg["id"], "not_saved", str(err))
        return
    connection.send_result(msg["id"])


@websocket_api.websocket_command({vol.Required("type"): "which_breaker/patch", vol.Required("changes"): dict})
@websocket_api.require_admin
@websocket_api.async_response
async def ws_patch(hass: HomeAssistant, connection: websocket_api.ActiveConnection, msg: dict[str, Any]) -> None:
    """Merge some changes."""

    def make(document: dict[str, Any] | None) -> dict[str, Any]:
        if document is None:
            raise vol.Invalid("import a panel first")
        return apply_patch(document, msg["changes"])

    await _change(hass, connection, msg, make)


@websocket_api.websocket_command({vol.Required("type"): "which_breaker/replace", vol.Required("data"): dict})
@websocket_api.require_admin
@websocket_api.async_response
async def ws_replace(hass: HomeAssistant, connection: websocket_api.ActiveConnection, msg: dict[str, Any]) -> None:
    """Replace everything, for import."""
    await _change(hass, connection, msg, lambda _: DOCUMENT(msg["data"]))
