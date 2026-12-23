# Padel Racket Recommender — GUI

[![CI](https://github.com/JoelDin/padel-racket-recommender-gui/actions/workflows/ci.yml/badge.svg)](https://github.com/JoelDin/padel-racket-recommender-gui/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/license-MIT-green.svg)](LICENSE)

The web version of [padel-racket-recommender](https://github.com/JoelDin/padel-racket-recommender).
Answer a few questions about how you play and get the **three padel rackets that suit you best**,
with photos, the reasons they fit, and a **price ranking across Spanish shops**, cheapest first.

It works on **any device**: phones, tablets and computers, in any modern browser. It can be installed
as an app, keeps working without a connection, and speaks **English and Spanish**.

**Website:** https://joeldin.github.io/padel-racket-recommender-gui/

![The app on a phone: questionnaire, top rackets, price ranking and "why not this racket?"](docs/mobile.png)

<details>
<summary>On a computer</summary>

![The results on a desktop browser](docs/desktop.png)

</details>

## Contents

- [Features](#features)
- [Use it](#use-it)
- [How it works](#how-it-works)
- [Where prices come from](#where-prices-come-from)
- [Project structure](#project-structure)
- [Development](#development)
- [Deployment](#deployment)
- [Privacy](#privacy)
- [License](#license)

## Features

- **One question per screen**, with big touch-friendly options. Tap an answer and it moves to the
  next question. Every question has a sensible default, and you can jump to the results at any
  time.
- **Your top 3 rackets**, each with a photo, a match percentage, its specs (shape, sweet spot,
  balance, feel, style, level), a description, the reasons it suits you and warnings when
  something doesn't (for example a hard racket if you have elbow pain).
- **Price ranking** for every racket across Padel Nuestro, PadelPoint and Zona de Padel, cheapest
  first, with stock, the difference from the cheapest shop and a direct link. Shops that don't
  allow automated price reading (Decathlon, Padel Market, Street Padel, Time2Padel, Padel Pro
  Shop) get a one-tap search link instead.
- **"Expected another racket?"** Search any of the 650+ rackets to see where it ranks for your
  answers, where it loses points, and which answers would make it your perfect match. One tap
  applies those answers.
- **Shareable results**: your answers live in the link, so you can send your results to a friend
  or bookmark them. The browser's back button works as expected.
- **Installable and offline**: add it to your home screen; it opens instantly and works without a
  connection, with the last downloaded catalog.
- **English and Spanish** (*español*): it starts in your device's language and the EN / ES switch
  in the top bar changes it at any time (remembered for your next visit). Questions, reasons,
  descriptions and explanations are all translated, and prices and dates follow the language.
- **Light and dark themes** following your device, keyboard navigation, screen-reader labels and
  reduced motion when your system asks for it.
- **Live prices** when you run it on your computer with the included server (see below).

## Use it

### On the website

Open https://joeldin.github.io/padel-racket-recommender-gui/ on any device. To install it:

- **iPhone / iPad (Safari):** Share → *Add to Home Screen*.
- **Android (Chrome):** menu → *Install app* (or *Add to Home screen*).
- **Computer (Chrome / Edge):** the install icon at the right of the address bar.

### On your computer, with live prices

The included server checks every recommended racket's price and stock in the shops right
before showing it, like the terminal version does. You need Python 3.10 or newer. With
[pipx](https://pipx.pypa.io), the same two lines work on Windows, macOS and Linux:

```bash
pipx install https://github.com/JoelDin/padel-racket-recommender-gui/archive/refs/heads/main.zip
padel-recommender-gui
```

<details>
<summary><b>I don't have pipx yet</b></summary>

| System | Commands |
|---|---|
| Windows | Install [Python](https://www.python.org/downloads/), then `py -m pip install --user pipx` and `py -m pipx ensurepath`, and open a new terminal |
| macOS | `brew install pipx` and `pipx ensurepath`, and open a new terminal |
| Fedora | `sudo dnf install pipx` |
| Debian, Ubuntu | `sudo apt install pipx` and `pipx ensurepath`, and open a new terminal |

</details>

To update the app and its racket catalog, `pipx upgrade padel-recommender-gui`. To remove it,
`pipx uninstall padel-recommender-gui`.

Or, with [uv](https://docs.astral.sh/uv/) and without installing anything permanently:

```bash
uvx --from https://github.com/JoelDin/padel-racket-recommender-gui/archive/refs/heads/main.zip padel-recommender-gui
```

Your browser opens at http://127.0.0.1:8765. Options:

| Option | What it does |
| --- | --- |
| `--host 0.0.0.0` | Let other devices on your Wi-Fi use it: open the address it prints on your phone. |
| `--port N` | Use another port (default 8765). |
| `--offline` | Never contact the shops: use the catalog prices. |
| `--no-browser` | Don't open a browser window. |

## How it works

```
padel-racket-recommender (Python)              this repository
┌───────────────────────────────┐   export     ┌──────────────────────────────────────┐
│ catalog: 650+ rackets, specs, │ ───────────▶ │ site/data/catalog.json               │
│ prices from 3 shops           │              │                                      │
│ questionnaire, scoring engine │   ported     │ site/js/engine.js  (same engine, JS) │
│ live price checker            │ ───────────▶ │ site/js/app.js     (user interface)  │
└───────────────────────────────┘              │ site/sw.js         (offline support) │
              ▲                                └──────────────────────────────────────┘
              │ live prices (POST /api/prices)                  ▲
              └──────────── padel-recommender-gui (local server) ┘
```

- **The data** (racket specs, photos, prices, the questions and the shops) comes from the
  [padel-recommender](https://github.com/JoelDin/padel-racket-recommender) package, which this
  project installs from GitHub. `scripts/export_data.py` turns it into one JSON file (about
  60 KB once compressed).
- **The recommendation runs in your browser.** `site/js/engine.js` is a line-by-line port of the
  Python scoring engine, so the website needs no server and answers instantly.
- **Both engines give exactly the same answers.** `scripts/make_golden.py` runs the Python engine
  on 400+ player profiles and 600+ "why not?" questions, and the JavaScript tests check that
  every racket, score, reason, note and explanation is identical. Even rounding follows Python
  (exact ties round to even, scores are summed with an exactly-rounded `fsum`). The CI repeats
  this against the latest version of the recommender, so the two can't drift apart.
- **Translations** live in `site/js/i18n.js`. The engine writes its texts through a message table
  (`useMessages`), so the Spanish version runs exactly the same scoring; a test checks that every
  text, question and engine message is translated and that both languages recommend the same
  rackets for all the golden profiles.
- **No framework, no build step**: plain HTML, CSS and JavaScript modules.

## Where prices come from

| Where you use it | Prices shown |
| --- | --- |
| Website | Those stored in the recommender's catalog; the date is shown above the results and next to each shop. |
| Your computer (`padel-recommender-gui`) | Checked live in each shop for every recommended racket. If a racket turns out to be sold out, the next best one takes its place. |
| Your computer, shops unreachable | The last price downloaded from each shop, then the catalog price. |

A browser can't read the shops' pages directly (they don't allow requests from other websites),
which is why live prices need the small local server. The shops are read politely, with the
recommender's scraper: an honest user agent, `robots.txt` respected, and pauses between requests.

Always confirm the final price in the shop.

## Project structure

```
padel-racket-recommender-gui/
├── site/                       # The web app (served as-is)
│   ├── index.html
│   ├── css/app.css             # Mobile-first styles, light and dark themes
│   ├── js/engine.js            # Recommendation engine (port of the Python one)
│   ├── js/app.js               # Views: home, questionnaire, results, "why not?"
│   ├── js/i18n.js              # English and Spanish texts, language switch
│   ├── js/prices.js            # Live prices through the local server
│   ├── sw.js                   # Service worker: offline support
│   ├── manifest.webmanifest    # Installable app
│   ├── icons/
│   └── data/catalog.json       # Exported catalog (generated)
├── src/padel_recommender_gui/
│   ├── export.py               # Catalog → JSON for the web app
│   └── server.py               # Local server with live prices
├── scripts/
│   ├── export_data.py          # Refresh site/data/catalog.json
│   ├── make_golden.py          # Python engine results for the JS tests
│   └── build_site.py           # Build _site/ for GitHub Pages
├── tests/
│   ├── engine.test.mjs         # JS engine vs. Python golden results (node --test)
│   ├── i18n.test.mjs           # The Spanish version is complete and recommends the same
│   ├── golden.json             # Generated by make_golden.py
│   └── test_server.py          # Server, catalog JSON and price API (pytest)
└── .github/workflows/          # CI and GitHub Pages deployment
```

## Development

```bash
git clone https://github.com/JoelDin/padel-racket-recommender-gui
cd padel-racket-recommender-gui
python -m venv .venv && . .venv/bin/activate     # or: uv venv && . .venv/bin/activate
pip install -e ".[dev]"

padel-recommender-gui          # run the app with live prices
pytest                         # Python tests
npm test                       # JavaScript engine tests (Node 20+, no dependencies)
ruff check . && ruff format --check .
```

After the recommender changes (new catalog, new rules), refresh the data and the golden
results, and check that the JavaScript engine still agrees:

```bash
pip install --force-reinstall --no-deps "padel-recommender @ https://github.com/JoelDin/padel-racket-recommender/archive/refs/heads/main.zip"
python scripts/export_data.py
python scripts/make_golden.py
npm test
```

## Deployment

`.github/workflows/pages.yml` publishes the site to GitHub Pages on every push to `main`, with the
catalog of the latest recommender. After rebuilding the recommender's catalog, run the workflow by
hand (*Actions → Deploy website → Run workflow*) to publish the new rackets and prices.

To publish a fork, enable Pages once in *Settings → Pages → Build and deployment → Source:
GitHub Actions*.

## Privacy

No accounts, cookies, analytics or tracking. Your answers stay in your browser (in the page's
link and in local storage, so you can come back to your last results). Racket photos are loaded
from the shops' websites.

## Disclaimer

Not affiliated with any shop or brand. Specs and prices come from the shops' public pages and
may contain mistakes; always check the shop before buying.

## License

[MIT](LICENSE) © 2026 JoelDin
