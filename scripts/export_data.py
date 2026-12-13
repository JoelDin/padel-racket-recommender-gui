"""Write site/data/catalog.json from the installed padel-recommender package.

Usage::

    python scripts/export_data.py                 # catalog prices as they are
    python scripts/export_data.py --live          # check every price in the shops first
    python scripts/export_data.py --output _site  # write into another site folder

``--live`` reads every product page once, politely (robots.txt, crawl delays,
one request at a time per shop), so it takes around half an hour. The website's
daily GitHub Actions job runs it; for local use the server checks prices live
for each recommendation instead.
"""

from __future__ import annotations

import argparse
import sys
import time
from datetime import datetime, timezone
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "src"))

from padel_recommender.catalog import load_catalog  # noqa: E402
from padel_recommender.http import HttpClient  # noqa: E402
from padel_recommender.prices.live import refresh_rackets  # noqa: E402

from padel_recommender_gui.export import SITE_DIR, build_payload, write_payload  # noqa: E402


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    parser.add_argument("--live", action="store_true", help="check every price in the shops")
    parser.add_argument("--output", type=Path, default=SITE_DIR, help="site folder")
    args = parser.parse_args()

    rackets = load_catalog()
    checked_at = None
    if args.live:
        start = time.monotonic()
        # A patient client: unlike the interactive app, nobody is waiting here.
        client = HttpClient(min_interval=1.0, timeout=20, retries=2)
        report = refresh_rackets(rackets, client)
        minutes = (time.monotonic() - start) / 60
        print(
            f"Prices: {report.live} checked live, {report.snapshot} kept from the catalog "
            f"({minutes:.0f} min)",
            file=sys.stderr,
        )
        if report.live:
            checked_at = datetime.now(timezone.utc).strftime("%Y-%m-%d")
    path = write_payload(build_payload(rackets, checked_at), args.output)
    print(f"Wrote {path} ({len(rackets)} rackets)", file=sys.stderr)
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
