"""Export the recommender's catalog, questions and shops as one JSON file for the web app.

The web app runs entirely in the browser, so everything it needs is precomputed
here from the ``padel-recommender`` package: racket specs, prices, the derived
fields (name, model family, sweet spot) and the English description of each
racket. Scoring happens in the browser (``site/js/engine.js``), which mirrors
``padel_recommender.recommender`` and is tested against it.
"""

from __future__ import annotations

import json
from datetime import datetime, timezone
from pathlib import Path

from padel_recommender import __version__ as core_version
from padel_recommender.catalog import catalog_metadata, load_catalog, racket_to_dict
from padel_recommender.models import Racket
from padel_recommender.questionnaire import QUESTIONS
from padel_recommender.recommender import describe
from padel_recommender.stores import STORES

SITE_DIR = Path(__file__).resolve().parents[2] / "site"
DATA_FILE = "data/catalog.json"


def racket_payload(racket: Racket) -> dict:
    data = racket_to_dict(racket)
    data.update(
        name=racket.name,
        family=racket.family,
        sweet_spot=racket.sweet_spot,
        description=describe(racket),
    )
    return data


def questions_payload() -> list[dict]:
    return [
        {
            "id": q.id,
            "prompt": q.prompt,
            "help": q.help,
            "default": q.default,
            "free_text": q.free_text,
            "options": [{"key": o.key, "label": o.label, "hint": o.hint} for o in q.options],
        }
        for q in QUESTIONS
    ]


def stores_payload() -> dict:
    return {
        s.id: {
            "name": s.name,
            "homepage": s.homepage,
            "search_url": s.search_url,
            "priced": s.priced,
        }
        for s in STORES.values()
    }


def build_payload(
    rackets: list[Racket] | None = None, prices_checked_at: str | None = None
) -> dict:
    meta = catalog_metadata()
    rackets = load_catalog() if rackets is None else rackets
    return {
        "generated_at": meta.get("generated_at"),
        "prices_checked_at": prices_checked_at or meta.get("generated_at"),
        "exported_at": datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ"),
        "core_version": core_version,
        "currency": meta.get("currency", "EUR"),
        "stores": stores_payload(),
        "questions": questions_payload(),
        "rackets": [racket_payload(r) for r in rackets],
    }


def write_payload(payload: dict, site_dir: Path = SITE_DIR) -> Path:
    path = site_dir / DATA_FILE
    path.parent.mkdir(parents=True, exist_ok=True)
    text = json.dumps(payload, ensure_ascii=False, separators=(",", ":"))
    path.write_text(text + "\n", encoding="utf-8")
    return path
