"""Local server for the web app, with live prices.

    padel-recommender-gui                  # http://127.0.0.1:8765, opens your browser
    padel-recommender-gui --host 0.0.0.0   # also reachable from your phone on the same Wi-Fi
    padel-recommender-gui --offline        # never contact the shops

It serves the same static site as the public website, plus:

* ``GET  /data/catalog.json``  built from the installed ``padel-recommender`` package;
* ``POST /api/prices``         ``{"ids": [...]}`` -> today's offers for those rackets,
  read from each shop like the terminal version does (with the same offline
  fallback to the last downloaded prices).
"""

from __future__ import annotations

import argparse
import dataclasses
import json
import socket
import sys
import threading
import webbrowser
from functools import partial
from http import HTTPStatus
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

from padel_recommender.catalog import load_catalog
from padel_recommender.models import Racket
from padel_recommender.prices.live import refresh_rackets

from padel_recommender_gui import __version__
from padel_recommender_gui.export import DATA_FILE, build_payload

LIVE_META = '<meta name="live-prices" content="api" />'
MAX_IDS = 12  # a results page shows at most 9 rackets, plus one explained racket


def site_dir() -> Path:
    """The web app's files: inside the installed package, or the repository's site/."""
    packaged = Path(__file__).resolve().parent / "site"
    if (packaged / "index.html").exists():
        return packaged
    return Path(__file__).resolve().parents[2] / "site"


class App:
    """State shared by every request: the catalog and its JSON payload."""

    def __init__(self, live: bool, refresh=refresh_rackets) -> None:
        self.live = live
        self.refresh = refresh
        self.rackets: dict[str, Racket] = {r.id: r for r in load_catalog()}
        self.lock = threading.Lock()
        self.payload = json.dumps(
            build_payload(list(self.rackets.values())), ensure_ascii=False, separators=(",", ":")
        ).encode()

    def prices(self, ids: list[str]) -> dict:
        rackets = [self.rackets[i] for i in dict.fromkeys(ids) if i in self.rackets]
        with self.lock:  # rackets are refreshed in place
            report = self.refresh(rackets)
            offers = {r.id: [dataclasses.asdict(o) for o in r.sorted_offers()] for r in rackets}
        return {
            "offers": offers,
            "report": {"live": report.live, "cached": report.cached, "snapshot": report.snapshot},
        }


class Handler(SimpleHTTPRequestHandler):
    app: App
    server_version = f"padel-recommender-gui/{__version__}"

    def log_message(self, format: str, *args) -> None:  # noqa: A002 - stdlib signature
        if "--verbose" in sys.argv:
            super().log_message(format, *args)

    def end_headers(self) -> None:
        self.send_header("Cache-Control", "no-cache")
        super().end_headers()

    def _send(self, body: bytes, content_type: str, status: HTTPStatus = HTTPStatus.OK) -> None:
        self.send_response(status)
        self.send_header("Content-Type", content_type)
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def _json(self, data: dict, status: HTTPStatus = HTTPStatus.OK) -> None:
        self._send(json.dumps(data, ensure_ascii=False).encode(), "application/json", status)

    def do_GET(self) -> None:  # noqa: N802 - stdlib name
        path = self.path.split("?", 1)[0]
        if path in ("/", "/index.html"):
            html = (Path(self.directory) / "index.html").read_text(encoding="utf-8")
            if self.app.live:
                html = html.replace("</head>", f"    {LIVE_META}\n  </head>", 1)
            self._send(html.encode(), "text/html; charset=utf-8")
        elif path == f"/{DATA_FILE}":
            self._send(self.app.payload, "application/json")
        else:
            super().do_GET()

    def do_POST(self) -> None:  # noqa: N802 - stdlib name
        if self.path != "/api/prices":
            self._json({"error": "not found"}, HTTPStatus.NOT_FOUND)
            return
        if not self.app.live:
            self._json({"error": "live prices are off (--offline)"}, HTTPStatus.FORBIDDEN)
            return
        try:
            length = int(self.headers.get("Content-Length", "0"))
            ids = json.loads(self.rfile.read(min(length, 10_000)) or b"{}").get("ids", [])
            if not isinstance(ids, list) or not all(isinstance(i, str) for i in ids):
                raise ValueError
        except (ValueError, AttributeError):
            self._json({"error": 'expected {"ids": ["racket-id", ...]}'}, HTTPStatus.BAD_REQUEST)
            return
        self._json(self.app.prices(ids[:MAX_IDS]))


def make_server(host: str, port: int, app: App) -> ThreadingHTTPServer:
    handler = partial(type("BoundHandler", (Handler,), {"app": app}), directory=str(site_dir()))
    return ThreadingHTTPServer((host, port), handler)


def lan_address() -> str | None:
    """This computer's address on the local network (for opening the app on a phone)."""
    try:
        with socket.socket(socket.AF_INET, socket.SOCK_DGRAM) as s:
            s.connect(("192.0.2.1", 9))  # TEST-NET address: nothing is sent
            return s.getsockname()[0]
    except OSError:
        return None


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(description="Run the padel racket recommender web app.")
    parser.add_argument("--host", default="127.0.0.1", help="use 0.0.0.0 to allow other devices")
    parser.add_argument("--port", type=int, default=8765)
    parser.add_argument("--offline", action="store_true", help="don't check prices in the shops")
    parser.add_argument("--no-browser", action="store_true", help="don't open a browser")
    parser.add_argument("--verbose", action="store_true", help="log every request")
    parser.add_argument("--version", action="version", version=f"%(prog)s {__version__}")
    args = parser.parse_args(argv)

    app = App(live=not args.offline)
    try:
        server = make_server(args.host, args.port, app)
    except OSError as exc:
        print(f"Could not start the server on port {args.port}: {exc}", file=sys.stderr)
        return 1
    url = f"http://127.0.0.1:{server.server_port}/"
    print(f"Padel Racket Recommender running at {url}", flush=True)
    if args.host in ("0.0.0.0", "::") and (ip := lan_address()):
        print(f"On your phone (same Wi-Fi): http://{ip}:{server.server_port}/")
    print("Prices: " + ("checked live in the shops" if app.live else "offline, from the catalog"))
    print("Press Ctrl+C to stop.", flush=True)
    if not args.no_browser:
        threading.Timer(0.6, webbrowser.open, args=(url,)).start()
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        print("\nBye!")
    finally:
        server.server_close()
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
