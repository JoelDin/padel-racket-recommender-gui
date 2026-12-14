// Padel Racket Recommender — user interface.
//
// Views are addressed by the URL hash, so the browser's back button, reloads
// and shared links all work:
//   #                      home
//   #quiz/3                question 3 of the questionnaire
//   #results?level=pro&…   recommendations for those answers

import {
  bestPrice,
  buildProfile,
  explainRacket,
  recommend,
  sortedOffers,
  tokens,
} from "./engine.js";
import { liveAvailable, recommendWithLivePrices } from "./prices.js";

const DATA_URL = "data/catalog.json";
const STORAGE_KEY = "padel-recommender:answers";
const MEDALS = ["1st", "2nd", "3rd"];

const state = {
  data: null,
  answers: {},
  topN: 3,
  refreshed: new Set(), // rackets whose prices were checked live in this session
  priceStatus: null, // {kind: "catalog"|"checking"|"live"|"partial"|"offline-live", ...}
  renderToken: 0,
};

const view = document.getElementById("view");

// ------------------------------------------------------------------ helpers

const esc = (value) =>
  String(value ?? "").replace(
    /[&<>"']/g,
    (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c],
  );

const euros = (value) =>
  `${value.toLocaleString("en-GB", { minimumFractionDigits: 2, maximumFractionDigits: 2 })} €`;

const today = () => new Date().toISOString().slice(0, 10);

function formatDate(iso) {
  if (!iso) return "";
  const [date, time] = iso.split(" ");
  const parsed = new Date(`${date}T00:00:00`);
  if (Number.isNaN(parsed.getTime())) return iso;
  const label = parsed.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
  return time ? `${label}, ${time}` : label;
}

function quotePlus(text) {
  return encodeURIComponent(text).replace(/%20/g, "+");
}

function questions() {
  return state.data.questions;
}

function questionById(id) {
  return questions().find((q) => q.id === id);
}

function optionLabel(questionId, key) {
  const option = questionById(questionId)?.options.find((o) => o.key === key);
  return option ? option.label : key;
}

function brandList() {
  const counts = new Map();
  for (const r of state.data.rackets) counts.set(r.brand, (counts.get(r.brand) || 0) + 1);
  return [...counts.entries()].sort((a, b) => a[0].localeCompare(b[0]));
}

function brandDisplayName(lower) {
  return state.data.rackets.find((r) => r.brand.toLowerCase() === lower)?.brand ?? lower;
}

function toast(message) {
  document.querySelector(".toast")?.remove();
  const el = document.createElement("div");
  el.className = "toast fade-in";
  el.setAttribute("role", "status");
  el.textContent = message;
  document.body.append(el);
  setTimeout(() => el.remove(), 2400);
}

// ------------------------------------------------------------------ answers

function cleanAnswers(raw) {
  const clean = {};
  for (const q of questions()) {
    const value = raw[q.id];
    if (value === undefined || value === null) continue;
    if (q.free_text) {
      const known = new Set(state.data.rackets.map((r) => r.brand.toLowerCase()));
      const brands = String(value)
        .split(",")
        .map((b) => b.trim().toLowerCase())
        .filter((b) => known.has(b));
      if (brands.length) clean[q.id] = [...new Set(brands)].join(",");
    } else if (q.options.some((o) => o.key === value)) {
      clean[q.id] = value;
    }
  }
  return clean;
}

function answerOf(q) {
  return state.answers[q.id] ?? q.default;
}

function saveAnswers() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state.answers));
  } catch {
    /* private mode: nothing to do */
  }
}

function loadSavedAnswers() {
  try {
    return cleanAnswers(JSON.parse(localStorage.getItem(STORAGE_KEY) || "{}"));
  } catch {
    return {};
  }
}

function resultsHash(answers = state.answers) {
  const params = new URLSearchParams();
  for (const q of questions()) {
    const value = answers[q.id];
    if (value !== undefined && value !== q.default) params.set(q.id, value);
  }
  if (state.topN !== 3) params.set("top", String(state.topN));
  const query = params.toString();
  return query ? `#results?${query}` : "#results";
}

// ------------------------------------------------------------------ routing

function parseHash() {
  const hash = decodeURIComponent(location.hash.slice(1));
  if (hash.startsWith("quiz")) {
    const step = Number.parseInt(hash.split("/")[1] || "1", 10);
    return { name: "quiz", step: Number.isFinite(step) ? step : 1 };
  }
  if (hash.startsWith("results")) {
    const params = new URLSearchParams(location.hash.split("?")[1] || "");
    return { name: "results", params };
  }
  return { name: "home" };
}

function go(hash) {
  if (location.hash === hash) route();
  else location.hash = hash;
}

function route() {
  const where = parseHash();
  state.renderToken++;
  if (where.name === "quiz") {
    renderQuiz(Math.min(Math.max(where.step, 1), questions().length));
  } else if (where.name === "results") {
    const raw = Object.fromEntries(where.params.entries());
    state.topN = Math.min(Math.max(Number.parseInt(raw.top || "3", 10) || 3, 1), 9);
    delete raw.top;
    state.answers = cleanAnswers(raw);
    saveAnswers();
    renderResults();
  } else {
    renderHome();
  }
  window.scrollTo({ top: 0 });
}

// ---------------------------------------------------------------------- home

function renderHome() {
  const { rackets } = state.data;
  const showcase = rackets.filter((r) => r.image_url && r.offers.some((o) => o.in_stock)).slice(0, 3);
  const brands = brandList().length;
  const saved = loadSavedAnswers();
  const hasSaved = Object.keys(saved).length > 0;
  view.innerHTML = `
    <section class="hero fade-in">
      <div>
        <h1>Find the padel racket that fits your game</h1>
        <p class="lead">Answer a few quick questions about how you play. Get your top 3 rackets,
          why each one suits you, and the cheapest Spanish shop to buy it.</p>
        <div class="hero-actions">
          <a class="btn btn-primary" href="#quiz/1" data-action="start">Find my racket</a>
          ${
            hasSaved
              ? `<a class="btn" href="${esc(resultsHash(saved))}">See my last results</a>`
              : `<a class="btn btn-ghost" href="#results">Skip the questions</a>`
          }
        </div>
        <div class="stats">
          <div class="stat"><strong>${rackets.length}</strong><span>rackets</span></div>
          <div class="stat"><strong>${brands}</strong><span>brands</span></div>
          <div class="stat"><strong>3</strong><span>shops compared</span></div>
        </div>
      </div>
      <div class="hero-art" aria-hidden="true">
        ${showcase
          .map(
            (r) =>
              `<img src="${esc(r.image_url)}" alt="" loading="lazy" decoding="async" referrerpolicy="no-referrer" class="racket-img" />`,
          )
          .join("")}
      </div>
    </section>
    <ol class="steps-how">
      <li><span class="num">1</span><span><b>Tell us how you play</b><br /><span class="muted">Level, style, feel and budget. Every question has a sensible default.</span></span></li>
      <li><span class="num">2</span><span><b>Get your top 3</b><br /><span class="muted">Scored on ${rackets.length} rackets, with the reasons and a match percentage.</span></span></li>
      <li><span class="num">3</span><span><b>Buy it for less</b><br /><span class="muted">Prices from each shop, cheapest first, with direct links.</span></span></li>
    </ol>`;
}

// ---------------------------------------------------------------------- quiz

function renderQuiz(step) {
  const qs = questions();
  const q = qs[step - 1];
  const total = qs.length;
  const isLast = step === total;
  const body = q.free_text ? brandPicker(q) : optionList(q);
  view.innerHTML = `
    <section class="wizard fade-in" aria-labelledby="question-title">
      <div class="progress">
        <span>Question ${step} of ${total}</span>
        <div class="progress-bar" role="progressbar" aria-valuemin="0" aria-valuemax="${total}" aria-valuenow="${step}" aria-label="Progress">
          <span style="width:${(step / total) * 100}%"></span>
        </div>
      </div>
      <h2 class="question-title" id="question-title">${esc(q.free_text ? "Any favourite brands?" : q.prompt)}</h2>
      ${q.help ? `<p class="question-help">${esc(q.help)}</p>` : ""}
      ${q.free_text ? `<p class="question-help">Optional: pick any brands you like and they get a bonus. Leave it empty for any brand.</p>` : ""}
      ${body}
      <div class="wizard-nav">
        <a class="btn btn-ghost" href="${step === 1 ? "#" : `#quiz/${step - 1}`}">← Back</a>
        <div class="right">
          ${isLast ? "" : `<a class="btn btn-ghost" href="${esc(resultsHash())}" data-action="finish">See results</a>`}
          <a class="btn btn-primary" href="${isLast ? esc(resultsHash()) : `#quiz/${step + 1}`}" data-action="${isLast ? "finish" : "next"}">
            ${isLast ? "Show my rackets" : "Next →"}
          </a>
        </div>
      </div>
    </section>`;
  const checked = view.querySelector("input:checked") || view.querySelector("input, button.chip");
  checked?.focus({ preventScroll: true });
}

function optionList(q) {
  const current = answerOf(q);
  const compact = q.options.length > 4;
  return `
    <fieldset class="options${compact ? " compact" : ""}" data-question="${esc(q.id)}">
      <legend class="visually-hidden">${esc(q.prompt)}</legend>
      ${q.options
        .map(
          (o) => `
        <label class="option">
          <input type="radio" name="${esc(q.id)}" value="${esc(o.key)}" ${o.key === current ? "checked" : ""} />
          <span class="dot" aria-hidden="true"></span>
          <span class="option-text">
            <span class="option-label">${esc(o.label)}</span>
            ${o.hint ? `<span class="option-hint">${esc(o.hint)}</span>` : ""}
          </span>
          ${o.key === q.default ? `<span class="tag-default">Default</span>` : ""}
        </label>`,
        )
        .join("")}
    </fieldset>`;
}

function brandPicker(q) {
  const selected = new Set((state.answers[q.id] || "").split(",").filter(Boolean));
  return `
    <label class="visually-hidden" for="brand-filter">Filter brands</label>
    <input id="brand-filter" class="search-input" type="search" placeholder="Filter brands…" autocomplete="off" />
    <div class="chips" data-question="${esc(q.id)}" role="group" aria-label="Brands">
      ${brandList()
        .map(
          ([brand, count]) => `
        <button type="button" class="chip" data-brand="${esc(brand.toLowerCase())}" aria-pressed="${selected.has(brand.toLowerCase())}">
          ${esc(brand)} <small>${count}</small>
        </button>`,
        )
        .join("")}
    </div>`;
}

// ------------------------------------------------------------------- results

function summaryChips() {
  return questions()
    .map((q, i) => {
      const value = answerOf(q);
      if (q.free_text) {
        if (!value) return "";
        const names = value.split(",").map(brandDisplayName).join(", ");
        return chip(i, "Brands", names);
      }
      if (value === "any" || (q.id === "arm_issues" && value === "no")) return "";
      return chip(i, q.id === "play_style" ? "Style" : shortLabel(q.id), optionLabel(q.id, value));
    })
    .join("");

  function chip(index, label, value) {
    return `<li><a class="answer-chip" href="#quiz/${index + 1}" title="Change this answer">${esc(label)}: <b>${esc(value)}</b></a></li>`;
  }
}

function shortLabel(id) {
  return {
    level: "Level",
    sweet_spot: "Sweet spot",
    hardness: "Feel",
    balance: "Balance",
    arm_issues: "Arm pain",
    women_models: "Women's models",
    budget: "Budget",
    brands: "Brands",
  }[id];
}

function currentProfile() {
  return buildProfile(state.answers, questions());
}

function renderResults() {
  const token = state.renderToken;
  state.priceStatus = null;
  const profile = currentProfile();
  const compute = () => recommend(state.data.rackets, profile, state.topN);
  const first = compute();
  drawResults(first.recs, first.notes);

  liveAvailable().then(async (live) => {
    if (!live || token !== state.renderToken) return;
    setPriceStatus({ kind: "checking" });
    try {
      const result = await recommendWithLivePrices(compute, state.data.rackets, state.refreshed);
      if (token !== state.renderToken) return;
      const { live: ok, cached, snapshot } = result.report;
      const total = ok + cached + snapshot;
      state.priceStatus =
        total === 0 || ok === total
          ? { kind: "live" }
          : ok
            ? { kind: "partial" }
            : { kind: "offline-live", cached };
      drawResults(result.recs, result.notes);
    } catch {
      if (token === state.renderToken) setPriceStatus({ kind: "offline-live", cached: 0 });
    }
  });
}

function priceStatusText() {
  const status = state.priceStatus || { kind: "catalog" };
  const date = formatDate(state.data.prices_checked_at);
  switch (status.kind) {
    case "checking":
      return "Checking today's prices in the shops…";
    case "live":
      return "Prices checked live in each shop just now.";
    case "partial":
      return "Some shops could not be reached: for them the last downloaded price is shown.";
    case "offline-live":
      return status.cached
        ? "Could not reach the shops: showing the last downloaded prices."
        : `Could not reach the shops: showing prices from ${date}.`;
    default:
      return `Prices checked in the shops on ${date}. Always confirm the final price in the shop.`;
  }
}

function setPriceStatus(status) {
  state.priceStatus = status;
  const el = view.querySelector(".price-source");
  if (!el) return;
  el.classList.toggle("checking", status.kind === "checking");
  el.querySelector("span:last-child").textContent = priceStatusText();
}

function drawResults(recs, notes) {
  const chips = summaryChips();
  const status = state.priceStatus || { kind: "catalog" };
  view.innerHTML = `
    <section class="fade-in">
      <div class="results-head">
        <div>
          <h1>Your top rackets</h1>
          <ul class="answer-chips">${chips || `<li class="muted">Default answers — <a href="#quiz/1">answer the questions</a> for a closer match.</li>`}</ul>
        </div>
        <div class="results-actions">
          <a class="btn btn-small" href="#quiz/1">Edit answers</a>
          <button class="btn btn-small" type="button" data-action="share">Share</button>
        </div>
      </div>
      ${notes.length ? `<ul class="notes">${notes.map((n) => `<li>${esc(n)}</li>`).join("")}</ul>` : ""}
      <p class="price-source${status.kind === "checking" ? " checking" : ""}"><span class="pulse" aria-hidden="true"></span><span>${esc(priceStatusText())}</span></p>
      ${
        recs.length
          ? `<div class="cards">${recs.map((rec, i) => card(rec, i)).join("")}</div>`
          : `<p class="panel">No racket in the catalog matches those answers. <a href="#quiz/1">Try other answers</a>.</p>`
      }
      ${
        recs.length === state.topN && state.topN < 9
          ? `<div class="more-results"><button class="btn" type="button" data-action="more">Show 3 more rackets</button></div>`
          : ""
      }
      ${whyNotSection()}
    </section>`;
}

function card(rec, index) {
  const r = rec.racket;
  const from = bestPrice(r);
  const levels = r.levels.join(" / ");
  const media = r.image_url
    ? `<img class="racket-img" src="${esc(r.image_url)}" alt="${esc(r.name)}" loading="${index ? "lazy" : "eager"}" decoding="async" referrerpolicy="no-referrer" />`
    : `<span class="no-photo">No photo available</span>`;
  const medal = index < 3 ? MEDALS[index] : `#${index + 1}`;
  return `
    <article class="card" aria-labelledby="racket-${esc(r.id)}">
      <div class="card-top">
        <div class="card-media">
          <span class="medal rank-${index + 1}"><i>${index + 1}</i>${medal}</span>
          ${media}
        </div>
        <div class="card-body">
          <div class="card-title span">
            <div>
              <span class="brand-name">${esc(r.brand)}</span>
              <h2 id="racket-${esc(r.id)}">${esc(r.model)}</h2>
              ${from !== null ? `<p class="from-price">from <strong>${euros(from)}</strong></p>` : ""}
            </div>
            <div class="match" title="How well it matches your answers">
              <div class="match-ring" style="--p:${rec.score}">${Math.round(rec.score)}%</div>
              <small>match</small>
            </div>
          </div>
          <dl class="specs span">
            <div><dt>Shape</dt><dd>${esc(r.shape)}</dd></div>
            <div><dt>Sweet spot</dt><dd>${esc(r.sweet_spot)}</dd></div>
            <div><dt>Balance</dt><dd>${esc(r.balance)}</dd></div>
            <div><dt>Feel</dt><dd>${esc(r.hardness)}</dd></div>
            <div><dt>Style</dt><dd>${esc(r.play_style)}</dd></div>
            <div><dt>Level</dt><dd>${esc(levels)}</dd></div>
          </dl>
          <div>
            <p class="section-label">About it</p>
            <p class="description">${esc(r.description)}${r.weight ? ` Weight: ${esc(r.weight)}.` : ""}</p>
          </div>
          <div>
            <p class="section-label">Why it suits you</p>
            ${
              rec.reasons.length
                ? `<ul class="reasons">${rec.reasons.map((t) => `<li>${esc(t)}</li>`).join("")}</ul>`
                : `<p class="muted">A good all-round fit for your answers.</p>`
            }
            ${rec.warnings.length ? `<ul class="warnings">${rec.warnings.map((t) => `<li>${esc(t)}</li>`).join("")}</ul>` : ""}
          </div>
          <div class="span">
            <p class="section-label">Where to buy it · cheapest first</p>
            ${priceList(r)}
          </div>
        </div>
      </div>
    </article>`;
}

function priceList(racket) {
  const stores = state.data.stores;
  const offers = sortedOffers(racket);
  const cheapest = offers.find((o) => o.in_stock)?.price ?? offers[0]?.price;
  const rows = offers
    .map((o, i) => {
      const store = stores[o.store] || { name: o.store };
      const diff = o.price - cheapest;
      const checked = o.live ? "checked live" : o.checked_at === today() ? "checked today" : `checked ${formatDate(o.checked_at)}`;
      return `
      <li>
        <a class="price-row${i === 0 && o.in_stock ? " best" : ""}${o.in_stock ? "" : " sold-out"}" href="${esc(o.url)}" target="_blank" rel="noopener noreferrer">
          <span class="pos">${i + 1}</span>
          <span class="shop">${esc(store.name)}</span>
          <span class="amount">${euros(o.price)}</span>
          <span class="meta">
            ${o.in_stock ? "<span>In stock</span>" : `<span class="stock-out">Sold out</span>`}
            ${o.in_stock && diff > 0.004 ? `<span class="diff">+${euros(diff)}</span>` : ""}
            <span>${esc(checked)}</span>
          </span>
        </a>
      </li>`;
    })
    .join("");
  const linkOnly = Object.entries(stores)
    .filter(([, s]) => !s.priced)
    .map(
      ([, s]) =>
        `<a href="${esc(s.search_url.replace("{query}", quotePlus(racket.name)))}" target="_blank" rel="noopener noreferrer">${esc(s.name)}</a>`,
    )
    .join("");
  return `<ul class="prices">${rows}</ul>
    ${linkOnly ? `<div class="also-check"><span>Also check:</span>${linkOnly}</div>` : ""}`;
}

// ------------------------------------------------------------------- why not

function whyNotSection() {
  return `
    <section class="why panel" aria-labelledby="why-title">
      <h2 id="why-title">Expected another racket?</h2>
      <p class="muted">Search any racket to see how it fits your answers and what you would need to answer to get it.</p>
      <form role="search" data-action="why" autocomplete="off">
        <label class="visually-hidden" for="why-input">Racket name</label>
        <input id="why-input" class="search-input" type="search" placeholder="e.g. Nox ML10, Vertex 05…"
          role="combobox" aria-autocomplete="list" aria-expanded="false" aria-controls="why-suggestions" />
        <button class="btn btn-primary" type="submit">Check</button>
        <ul class="suggestions" id="why-suggestions" role="listbox" hidden></ul>
      </form>
      <div id="why-result"></div>
    </section>`;
}

/** Rackets whose name has words starting with every word typed (for suggestions). */
function suggest(query, limit = 8) {
  const wanted = tokens(query);
  if (!wanted.length) return [];
  const hits = [];
  for (const r of state.data.rackets) {
    const words = tokens(`${r.brand} ${r.model}`);
    if (wanted.every((w) => words.some((t) => t.startsWith(w)))) {
      hits.push([r, words.length - wanted.length]);
    }
  }
  hits.sort((a, b) => a[1] - b[1] || b[0].popularity - a[0].popularity);
  return hits.slice(0, limit).map(([r]) => r);
}

function showSuggestions(input) {
  const list = view.querySelector("#why-suggestions");
  const items = suggest(input.value);
  list.innerHTML = items
    .map((r, i) => {
      const price = bestPrice(r);
      return `<li role="option" id="sugg-${i}" data-id="${esc(r.id)}" aria-selected="false">
        ${r.image_url ? `<img src="${esc(r.image_url)}" alt="" loading="lazy" referrerpolicy="no-referrer" class="racket-img" />` : ""}
        <span>${esc(r.name)}</span>
        ${price !== null ? `<span class="price">${euros(price)}</span>` : ""}
      </li>`;
    })
    .join("");
  list.hidden = items.length === 0 || !input.value.trim();
  input.setAttribute("aria-expanded", String(!list.hidden));
}

function explainAndShow(racket, others = []) {
  const target = view.querySelector("#why-result");
  const list = view.querySelector("#why-suggestions");
  list.hidden = true;
  view.querySelector("#why-input")?.setAttribute("aria-expanded", "false");
  const exp = explainRacket(state.data.rackets, currentProfile(), racket, state.topN, others);
  const maxPoints = Math.max(...exp.gaps.map((g) => g.points), 1);
  const changes = Object.entries(exp.changes)
    .map(([key, value]) => {
      const shown =
        key === "brands" ? value.split(",").map(brandDisplayName).join(", ") : optionLabel(key, value);
      const label = key === "play_style" ? "Play style" : shortLabel(key) || key;
      return `<div><dt>${esc(label)}</dt><dd>${esc(shown)}</dd></div>`;
    })
    .join("");
  target.innerHTML = `
    <div class="explanation fade-in">
      <div class="explanation-head">
        ${racket.image_url ? `<img src="${esc(racket.image_url)}" alt="" referrerpolicy="no-referrer" class="racket-img" />` : ""}
        <div>
          <h3>${esc(racket.name)}</h3>
          <span class="muted">${exp.score.toFixed(1)}% match${bestPrice(racket) !== null ? ` · from ${euros(bestPrice(racket))}` : ""}</span>
        </div>
      </div>
      <p class="verdict${exp.inTop ? " ok" : ""}">${esc(exp.verdict)}</p>
      ${
        exp.gaps.length
          ? `<div><p class="section-label">Where it loses points for your answers</p>
        <ul class="gaps">${exp.gaps
          .map(
            (g) => `<li class="gap-row">
            <span class="what">${esc(g.label)}</span><span class="pts">−${Math.round(g.points)}</span>
            <span class="bar" aria-hidden="true"><span style="width:${(g.points / maxPoints) * 100}%"></span></span>
            <span class="detail">${esc(g.detail)}</span></li>`,
          )
          .join("")}</ul></div>`
          : ""
      }
      ${
        changes
          ? `<div><p class="section-label">Answers that make it a perfect match${exp.idealRank ? ` (it would be #${exp.idealRank})` : ""}</p>
        <dl class="changes">${changes}</dl></div>
        <div><a class="btn btn-primary" href="${esc(resultsHash(cleanAnswers(exp.idealAnswers)))}">Use these answers</a></div>`
          : ""
      }
    </div>`;
  const motion = matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth";
  target.scrollIntoView({ behavior: motion, block: "start" });
}

function handleWhySubmit(form) {
  const input = form.querySelector("#why-input");
  const selected = form.querySelector('.suggestions li[aria-selected="true"]');
  const id = selected?.dataset.id;
  const racket = id
    ? state.data.rackets.find((r) => r.id === id)
    : suggest(input.value, 1)[0];
  if (racket) {
    input.value = racket.name;
    explainAndShow(racket);
  } else {
    view.querySelector("#why-result").innerHTML = `<p class="muted fade-in">No racket called “${esc(input.value)}” in the catalog. It may be sold out in every shop, or not sold by them. Try fewer words, e.g. just the model name.</p>`;
  }
}

/** Add 3 more rackets below the current ones and scroll to the first new one. */
function showMore() {
  const shown = view.querySelectorAll(".card").length;
  const top = window.scrollY;
  state.topN = Math.min(state.topN + 3, 9);
  history.replaceState(null, "", resultsHash());
  state.renderToken++;
  renderResults();
  window.scrollTo({ top }); // stay where the reader was, then glide to the new rackets
  const first = view.querySelectorAll(".card")[shown];
  if (!first) return;
  first.setAttribute("tabindex", "-1");
  first.focus({ preventScroll: true });
  const motion = matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth";
  first.scrollIntoView({ behavior: motion, block: "start" });
}

// -------------------------------------------------------------------- events

view.addEventListener("change", (event) => {
  const input = event.target;
  if (input.type !== "radio") return;
  state.answers[input.name] = input.value;
  saveAnswers();
});

/** Tapping or clicking an option (even the one already selected) moves to the next question. */
function advanceFromOption(option) {
  const input = option.querySelector("input");
  input.checked = true;
  state.answers[input.name] = input.value;
  saveAnswers();
  const where = parseHash();
  if (where.name !== "quiz") return;
  const next = where.step < questions().length ? `#quiz/${where.step + 1}` : resultsHash();
  setTimeout(() => {
    const now = parseHash();
    if (now.name === "quiz" && now.step === where.step) go(next);
  }, 220);
}

view.addEventListener("click", (event) => {
  // Pointer clicks only (detail > 0): keyboard users move with the arrows and press Next.
  const option = event.target.closest(".option");
  if (option && event.target.tagName !== "INPUT" && event.detail > 0) {
    advanceFromOption(option);
    return;
  }

  const chipButton = event.target.closest("button.chip");
  if (chipButton) {
    const q = questions().find((x) => x.free_text);
    const selected = new Set((state.answers[q.id] || "").split(",").filter(Boolean));
    const brand = chipButton.dataset.brand;
    if (selected.has(brand)) selected.delete(brand);
    else selected.add(brand);
    chipButton.setAttribute("aria-pressed", String(selected.has(brand)));
    if (selected.size) state.answers[q.id] = [...selected].join(",");
    else delete state.answers[q.id];
    saveAnswers();
    view.querySelectorAll('[data-action="finish"]').forEach((a) => a.setAttribute("href", resultsHash()));
    return;
  }

  const actionEl = event.target.closest("[data-action]");
  const action = actionEl?.dataset.action;
  if (action === "start") {
    state.answers = {};
    saveAnswers();
  } else if (action === "finish") {
    event.preventDefault();
    go(resultsHash());
  } else if (action === "more") {
    showMore();
  } else if (action === "share") {
    share();
  }

  const suggestion = event.target.closest(".suggestions li");
  if (suggestion) {
    const racket = state.data.rackets.find((r) => r.id === suggestion.dataset.id);
    view.querySelector("#why-input").value = racket.name;
    explainAndShow(racket);
  }
});

view.addEventListener("input", (event) => {
  if (event.target.id === "why-input") showSuggestions(event.target);
  if (event.target.id === "brand-filter") {
    const filter = event.target.value.trim().toLowerCase();
    view.querySelectorAll("button.chip").forEach((chip) => {
      chip.hidden = Boolean(filter) && !chip.dataset.brand.includes(filter);
    });
  }
});

view.addEventListener("keydown", (event) => {
  if (event.target.id !== "why-input") return;
  const items = [...view.querySelectorAll(".suggestions li")];
  if (!items.length || view.querySelector("#why-suggestions").hidden) return;
  const index = items.findIndex((li) => li.getAttribute("aria-selected") === "true");
  let next = index;
  if (event.key === "ArrowDown") next = Math.min(index + 1, items.length - 1);
  else if (event.key === "ArrowUp") next = Math.max(index - 1, 0);
  else if (event.key === "Escape") {
    view.querySelector("#why-suggestions").hidden = true;
    return;
  } else return;
  event.preventDefault();
  items.forEach((li, i) => li.setAttribute("aria-selected", String(i === next)));
  event.target.setAttribute("aria-activedescendant", items[next].id);
  items[next].scrollIntoView({ block: "nearest" });
});

view.addEventListener("submit", (event) => {
  if (event.target.dataset.action !== "why") return;
  event.preventDefault();
  handleWhySubmit(event.target);
});

document.addEventListener("click", (event) => {
  if (!event.target.closest(".why form")) {
    const list = view.querySelector("#why-suggestions");
    if (list) list.hidden = true;
  }
});

// Broken product photos: show a placeholder instead of a broken image icon.
document.addEventListener(
  "error",
  (event) => {
    const img = event.target;
    if (!(img instanceof HTMLImageElement) || !img.classList.contains("racket-img")) return;
    if (img.closest(".card-media")) {
      img.replaceWith(Object.assign(document.createElement("span"), { className: "no-photo", textContent: "Photo not available" }));
    } else {
      img.remove();
    }
  },
  true,
);

async function share() {
  const url = location.href;
  const title = "My padel racket recommendations";
  if (navigator.share) {
    try {
      await navigator.share({ title, url });
      return;
    } catch {
      /* cancelled: fall back to copying */
    }
  }
  try {
    await navigator.clipboard.writeText(url);
    toast("Link copied");
  } catch {
    toast("Copy the link from the address bar to share it");
  }
}

function updateOnline() {
  document.getElementById("offline-badge").hidden = navigator.onLine;
}

// ---------------------------------------------------------------------- start

async function start() {
  updateOnline();
  window.addEventListener("online", updateOnline);
  window.addEventListener("offline", updateOnline);
  try {
    const response = await fetch(DATA_URL);
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    state.data = await response.json();
  } catch (error) {
    view.innerHTML = `<section class="panel"><h2>Could not load the racket catalog</h2>
      <p class="muted">${esc(error.message)}. Check your connection and <a href="">try again</a>.</p></section>`;
    return;
  }
  document.getElementById("footer-data").textContent =
    `${state.data.rackets.length} rackets · prices checked on ${formatDate(state.data.prices_checked_at)}`;
  window.addEventListener("hashchange", route);
  route();
}

start();

if ("serviceWorker" in navigator && location.protocol !== "file:") {
  window.addEventListener("load", () => {
    navigator.serviceWorker.register("sw.js").catch(() => {
      /* the app works without it, just not offline */
    });
  });
}
