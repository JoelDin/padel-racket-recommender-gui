"""The local server: static files, catalog JSON, live price API (no network)."""

import json
import threading
import urllib.error
import urllib.request

import pytest
from padel_recommender.prices.live import RefreshReport

from padel_recommender_gui.server import LIVE_META, App, make_server


def fake_refresh(rackets):
    """Stands in for the shops: every price drops by 10 EUR and is marked live."""
    from dataclasses import replace

    for racket in rackets:
        racket.offers = [replace(o, price=o.price - 10, live=True) for o in racket.offers]
    return RefreshReport(live=sum(len(r.offers) for r in rackets))


@pytest.fixture(scope="module")
def app():
    return App(live=True, refresh=fake_refresh)


@pytest.fixture
def base(app):
    server = make_server("127.0.0.1", 0, app)
    threading.Thread(target=server.serve_forever, daemon=True).start()
    yield f"http://127.0.0.1:{server.server_port}"
    server.shutdown()
    server.server_close()


def get(url):
    with urllib.request.urlopen(url) as response:
        return response.status, response.headers.get("Content-Type"), response.read()


def post(url, body):
    request = urllib.request.Request(
        url, data=json.dumps(body).encode(), headers={"Content-Type": "application/json"}
    )
    try:
        with urllib.request.urlopen(request) as response:
            return response.status, json.loads(response.read())
    except urllib.error.HTTPError as exc:
        return exc.code, json.loads(exc.read())


def test_index_announces_live_prices(base):
    status, ctype, body = get(base + "/")
    assert status == 200 and ctype.startswith("text/html")
    assert LIVE_META.encode() in body


def test_offline_index_has_no_live_flag(app):
    offline = App(live=False)
    server = make_server("127.0.0.1", 0, offline)
    threading.Thread(target=server.serve_forever, daemon=True).start()
    try:
        url = f"http://127.0.0.1:{server.server_port}"
        assert LIVE_META.encode() not in get(url + "/")[2]
        assert post(url + "/api/prices", {"ids": ["x"]})[0] == 403
    finally:
        server.shutdown()
        server.server_close()


def test_catalog_json_comes_from_the_installed_package(base, app):
    status, ctype, body = get(base + "/data/catalog.json")
    data = json.loads(body)
    assert status == 200 and ctype == "application/json"
    assert len(data["rackets"]) == len(app.rackets)
    assert {"questions", "stores", "prices_checked_at"} <= set(data)


def test_static_files_are_served(base):
    status, ctype, body = get(base + "/js/engine.js")
    assert status == 200 and b"export function recommend" in body


def test_live_prices_api(base, app):
    racket = next(iter(app.rackets.values()))
    before = min(o.price for o in racket.offers)
    status, data = post(base + "/api/prices", {"ids": [racket.id, "does-not-exist"]})
    assert status == 200
    assert list(data["offers"]) == [racket.id]
    offers = data["offers"][racket.id]
    assert min(o["price"] for o in offers) == pytest.approx(before - 10)
    assert all(o["live"] for o in offers)
    assert data["report"]["live"] == len(offers)


@pytest.mark.parametrize("body", [{"ids": "abc"}, {"ids": [1, 2]}, ["not", "an", "object"]])
def test_live_prices_api_rejects_bad_input(base, body):
    assert post(base + "/api/prices", body)[0] == 400


def test_unknown_api_path(base):
    assert post(base + "/api/nothing", {})[0] == 404
