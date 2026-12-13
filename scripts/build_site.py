"""Build the website for GitHub Pages into _site/.

Usage::

    python scripts/build_site.py
    python scripts/build_site.py --output public

It copies site/, writes data/catalog.json from the installed padel-recommender
package (racket specs and the prices stored in its catalog) and stamps the
service worker with a new version so browsers pick up the new release.
"""

from __future__ import annotations

import argparse
import shutil
import subprocess
import sys
from datetime import datetime, timezone
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "src"))

from padel_recommender_gui.export import build_payload, write_payload  # noqa: E402


def version() -> str:
    try:
        sha = subprocess.run(
            ["git", "rev-parse", "--short", "HEAD"], capture_output=True, text=True, cwd=ROOT
        ).stdout.strip()
    except OSError:
        sha = ""
    stamp = datetime.now(timezone.utc).strftime("%Y%m%d%H%M")
    return f"{sha or 'local'}-{stamp}"


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    parser.add_argument("--output", type=Path, default=ROOT / "_site")
    args = parser.parse_args()

    out: Path = args.output
    if out.exists():
        shutil.rmtree(out)
    shutil.copytree(ROOT / "site", out)
    payload = build_payload()
    write_payload(payload, out)

    sw = out / "sw.js"
    sw.write_text(
        sw.read_text().replace('const VERSION = "dev";', f'const VERSION = "{version()}";')
    )
    (out / ".nojekyll").write_text("")
    rackets, checked = len(payload["rackets"]), payload["prices_checked_at"]
    print(f"Built {out} ({rackets} rackets, prices of {checked})", file=sys.stderr)
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
