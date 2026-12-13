// Live prices. The static website can't read the shops' pages from the browser
// (they don't allow cross-site requests), so on the website prices come from
// the recommender's catalog. When the app runs with its local server
// (`padel-recommender-gui`), that server checks prices live with the
// recommender package, like the terminal version does.

/**
 * True when the page is served by the local server, which can check prices
 * live. That server adds <meta name="live-prices" content="api"> to the page,
 * so the static website never makes a request that is bound to fail.
 */
export async function liveAvailable() {
  return document.querySelector('meta[name="live-prices"]')?.content === "api";
}

/**
 * Ask the local server for today's offers of the given rackets.
 * Resolves to {offers: {id: [offer, ...]}, report: {live, cached, snapshot}}.
 */
export async function fetchLivePrices(ids) {
  const response = await fetch("api/prices", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ ids }),
  });
  if (!response.ok) throw new Error(`Price check failed (HTTP ${response.status})`);
  return response.json();
}

/**
 * Mirror of prices.live.recommend_with_live_prices: recommend, check the prices
 * of the picks, and recommend again with them, so a racket that turns out to be
 * sold out or over budget today is replaced (up to `maxRounds` times).
 */
export async function recommendWithLivePrices(recommend, rackets, refreshed, maxRounds = 3) {
  const byId = new Map(rackets.map((r) => [r.id, r]));
  const report = { live: 0, cached: 0, snapshot: 0 };
  let result = recommend();
  for (let round = 0; round < maxRounds; round++) {
    const pending = result.recs.map((rec) => rec.racket.id).filter((id) => !refreshed.has(id));
    if (!pending.length) break;
    const answer = await fetchLivePrices(pending);
    for (const [id, offers] of Object.entries(answer.offers)) {
      const racket = byId.get(id);
      if (racket) racket.offers = offers;
    }
    for (const key of Object.keys(report)) report[key] += answer.report[key] || 0;
    pending.forEach((id) => refreshed.add(id));
    result = recommend();
  }
  return { ...result, report };
}
