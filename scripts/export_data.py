"""Write site/data/catalog.json from the installed padel-recommender package.

Usage::

    python scripts/export_data.py
    python scripts/export_data.py --output _site   # write into another site folder

Run it after updating padel-recommender (for example after rebuilding its
catalog) so the committed data and tests/golden.json match it.
"""

from __future__ import annotations

import argparse
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "src"))

from padel_recommender_gui.export import SITE_DIR, build_payload, write_payload  # noqa: E402


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    parser.add_argument("--output", type=Path, default=SITE_DIR, help="site folder")
    args = parser.parse_args()
    payload = build_payload()
    path = write_payload(payload, args.output)
    print(f"Wrote {path} ({len(payload['rackets'])} rackets)", file=sys.stderr)
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
