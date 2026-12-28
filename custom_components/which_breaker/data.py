"""Checks and changes to the stored panel. No Home Assistant imports, so it can be tested alone."""

from __future__ import annotations

import re
from typing import Any

try:  # Home Assistant moved to probatio in 2026. Older versions have voluptuous.
    import probatio as vol
except ImportError:
    import voluptuous as vol

HEX = vol.All(str, vol.Match(re.compile(r"^#[0-9a-fA-F]{3,8}\Z")))
ID = vol.All(str, vol.Match(re.compile(r"^[A-Za-z0-9_-]{1,64}\Z")))
REF = vol.All(str, vol.Match(re.compile(r"^[A-Za-z0-9_-]{1,64}/[A-Za-z0-9_-]{1,64}\Z")))
PATH = vol.All(str, vol.Match(re.compile(r"^[MLHVAZCQSmlhvazcqs0-9 ,.\-]{1,4000}\Z")))
SHORT = vol.All(str, vol.Length(max=200))
LONG = vol.All(str, vol.Length(max=4000))


def _number(value: Any) -> int | float:
    if isinstance(value, bool) or not isinstance(value, (int, float)) or not -100000 < value < 100000:
        raise vol.Invalid("expected a sensible number")
    return value


def _some(schema: Any, most: int) -> Any:
    return vol.All([schema], vol.Length(max=most))


SLOT = vol.Schema(
    {vol.Required("k"): ID, "i": ID, "b": vol.Any("", ID), "t": SHORT, "c": _some(REF, 20), "h": vol.Any("", "top", "bottom")}
)
MARK = vol.Schema(
    {
        vol.Required("lvl"): ID, vol.Required("x"): _number, vol.Required("y"): _number,
        vol.Required("slots"): vol.All([SLOT], vol.Length(min=1, max=12)),
        "room": SHORT, "r": SHORT, "note": LONG, "pb": SHORT, "ok": bool, "a": _number,
    }
)
CIRCUIT = vol.Schema(
    {"name": SHORT, "note": LONG, "warn": LONG, "pos": vol.Any("on", "off"), "status": SHORT,
     "items": _some({vol.Required("t"): SHORT, "r": SHORT, "id": SHORT}, 200)}
)
BREAKER = vol.Schema(
    {
        vol.Required("id"): ID, vol.Required("number"): SHORT,
        vol.Required("amps"): vol.All(int, vol.Range(1, 1000)), vol.Required("side"): vol.Any("left", "right"),
        vol.Required("firstSpace"): vol.All(int, vol.Range(1, 200)), vol.Required("halfRowsFromTopOfUnit"): vol.All(int, vol.Range(0, 20)),
        vol.Required("halfRows"): vol.All(int, vol.Range(1, 20)), vol.Required("poles"): vol.All(int, vol.Range(1, 4)),
        vol.Required("handle"): HEX, vol.Required("handleText"): HEX, "hardware": SHORT,
    }
)
NOTE = vol.Schema({vol.Required("id"): ID, vol.Required("group"): SHORT, "on": SHORT, vol.Required("title"): SHORT, "text": LONG})
LEVEL = vol.Schema(
    {
        vol.Required("name"): SHORT, vol.Required("walls"): _some(vol.All([_number], vol.Length(min=5, max=5)), 1000),
        "thin": _some(vol.All([_number], vol.Length(min=4, max=5)), 1000), "openEdges": _some(vol.All([_number], vol.Length(min=4, max=5)), 1000),
        "doors": _some(PATH, 500), "fill": _some(PATH, 100), "labels": _some(vol.ExactSequence([SHORT, _number, _number]), 200),
        "rooms": {SHORT: vol.All([_number], vol.Length(min=4, max=4))},
        "zones": _some(vol.ExactSequence([SHORT, vol.All([vol.All([_number], vol.Length(min=2, max=2))], vol.Length(min=3, max=200))]), 200),
    }
)
SECTIONS = {
    "breakers": _some(BREAKER, 200),
    "pairs": vol.Schema({ID: ID}),
    "circuits": vol.Schema({ID: CIRCUIT}),
    "marks": vol.All(vol.Schema({ID: MARK}), vol.Length(max=5000)),
    "notes": _some(NOTE, 500),
    "areas": _some(vol.ExactSequence([SHORT, _some(SHORT, 200)]), 50),
}
DOCUMENT = vol.Schema(
    {
        vol.Required("version"): 1, "exported": SHORT, "types": {ID: SHORT},
        vol.Required("breakers"): SECTIONS["breakers"], vol.Required("marks"): SECTIONS["marks"],
        **{key: SECTIONS[key] for key in ("pairs", "circuits", "notes", "areas")},
        vol.Required("plan"): {vol.Required("viewBox"): vol.All([_number], vol.Length(min=4, max=4)), vol.Required("levels"): {ID: LEVEL}},
    }
)
PATCH = vol.Schema(
    {
        **{key: SECTIONS[key] for key in ("breakers", "pairs", "notes", "areas")},
        "marks": {ID: vol.Any(None, MARK)}, "circuits": {ID: vol.Any(None, CIRCUIT)},
    }
)


def apply_patch(document: dict[str, Any], changes: dict[str, Any]) -> dict[str, Any]:
    """Return a new document with checked changes merged in, one mark or circuit at a time."""
    merged = dict(document)
    for section, value in PATCH(changes).items():
        if section in ("marks", "circuits"):
            items = {**merged.get(section, {}), **value}
            merged[section] = {key: item for key, item in items.items() if item is not None}
        else:
            merged[section] = value
    return DOCUMENT(merged)
