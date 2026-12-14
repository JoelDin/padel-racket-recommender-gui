// Recommendation engine: a faithful port of padel_recommender.recommender and
// padel_recommender.explain (https://github.com/JoelDin/padel-racket-recommender).
//
// Every number and sentence must match the Python version exactly: the test
// suite (tests/engine.test.mjs) compares both against "golden" results that
// the Python package generates. Change the Python engine first, then port it.

export const WEIGHTS = {
  level: 24.0,
  style: 24.0,
  sweet_spot: 14.0,
  hardness: 14.0,
  balance: 10.0,
  arm: 12.0,
  audience: 6.0,
  brand: 8.0,
  popularity: 4.0,
};

export const LEVELS = ["beginner", "intermediate", "advanced", "pro"];
const LEVEL_RANK = Object.fromEntries(LEVELS.map((level, i) => [level, i]));
const SCALE = {
  balance: { low: 0, medium: 1, high: 2 },
  hardness: { soft: 0, medium: 1, hard: 2 },
  style: { control: 0, "all-round": 1, power: 2 },
};
const SWEET_SPOT_ORDER = { large: 0, medium: 1, small: 2 };
const STYLE_TO_BALANCE = { control: "low", "all-round": "medium", power: "high" };

export const LEVEL_TEXT = {
  beginner: "beginners",
  intermediate: "intermediate players",
  advanced: "advanced players",
  pro: "competition players",
};

export const CRITERION_LABELS = {
  level: "Level",
  style: "Play style",
  sweet_spot: "Sweet spot",
  hardness: "Feel",
  balance: "Balance",
  arm: "Arm comfort",
  audience: "Women's model",
  brand: "Brand",
  popularity: "Popularity",
};

const ANY = "any";

// --------------------------------------------------------------------------
// Texts. The engine writes its reasons, notes and explanations through this
// table so the interface can swap in a translation (useMessages). The English
// texts are exactly those of the Python engine.
// --------------------------------------------------------------------------

const capitalize = (s) => s.charAt(0).toUpperCase() + s.slice(1).toLowerCase();

export const MESSAGES_EN = {
  criterion: CRITERION_LABELS,
  // reasons and warnings
  levelFit: (level) => `Designed for ${LEVEL_TEXT[level]} like you.`,
  levelAbove: () => "Aimed at a higher level than yours: it will be more demanding.",
  levelBelow: () => "Aimed at a lower level: you may outgrow it soon.",
  style: (style) =>
    ({
      control: "Built for control: placement, lobs and a solid defensive game.",
      "all-round": "All-round racket: equally comfortable defending and attacking.",
      power: "Built for power: it rewards aggressive net play and smashes.",
    })[style],
  sweetSpotAsked: (sweetSpot, shape) =>
    `${capitalize(sweetSpot)} sweet spot (${shape} shape), as you asked.`,
  sweetSpotLearner: () => "Large sweet spot that forgives off-centre hits while you learn.",
  hardnessAsked: (hardness) => `${capitalize(hardness)} feel, matching your preference.`,
  balanceAsked: (balance) => `${capitalize(balance)} balance, just how you like it.`,
  armFriendly: () => "Arm-friendly: soft feel and a balance that limits vibrations to the elbow.",
  armUnfriendly: () => "Firm or head-heavy: not ideal if you have elbow or shoulder pain.",
  women: () => "Women's version: lighter and easier to swing.",
  favouriteBrand: (brand) => `From ${brand}, one of your preferred brands.`,
  popular: () => "One of the rackets the shops feature most.",
  // notes
  budgetRelaxed: (budget) =>
    `Few rackets fit a ${budget} EUR budget, ` +
    "so some slightly more expensive options are included.",
  // where a racket loses points
  levels: (levels) => {
    const names = levels.map((lv) => LEVEL_TEXT[lv]);
    return names.length === 1 ? names[0] : `${names[0]} to ${names[names.length - 1]}`;
  },
  gapLevelWide: (levels, level) =>
    `made for ${MESSAGES_EN.levels(levels)}, less specialised for ${level} players`,
  gapLevel: (levels, level) => `made for ${MESSAGES_EN.levels(levels)}; you are ${level}`,
  gapStyle: (racketStyle, playStyle) => `${racketStyle} racket; you play ${playStyle}`,
  gapSweetSpot: (sweetSpot, shape, asked, wanted) =>
    `${sweetSpot} sweet spot (${shape}); ${asked ? "you asked for" : "beginners do best with"} ${wanted}`,
  gapHardness: (hardness, asked, wanted) =>
    `${hardness} feel; ${asked ? "you asked for" : "beginners do best with"} ${wanted}`,
  gapBalance: (balance, asked, playStyle, wanted) =>
    `${balance} balance; ${asked ? "you asked for" : `${playStyle} players suit`} ${wanted}`,
  gapArm: (hardness, balance) => `${hardness} feel and ${balance} balance, with arm pain`,
  gapWantsWomen: () => "unisex model; you asked for women's models",
  gapWomenModel: () => "women's model; unisex models rank first unless you ask for women's ones",
  gapBrand: (brand) => `${brand} is not one of your brands`,
  gapPopularity: () => "not among the shop's best sellers",
  // verdicts
  inTop: (topN, position) => `It is in your top ${topN} (#${position}).`,
  soldOut: () => "It is sold out in every shop we check, so it can't be recommended.",
  womenExcluded: () => "It is a women's model and you answered no to women's models.",
  overBudget: (price, budget) => `It costs ${price} EUR, above your budget of ${budget} EUR.`,
  sameLine: (name) =>
    `A racket of the same line, ${name}, already takes its place ` +
    "(only one per line is shown).",
  brandCap: (brand) =>
    `It scores high enough, but there are already two ${brand} rackets ` +
    "in your top (add the brand to your favourites to allow more).",
  ranks: (rank, score, topN, worst) =>
    `It ranks #${rank} for your answers: it scores ${score}% ` +
    `and your top ${topN} starts at ${worst}%.`,
};

let M = MESSAGES_EN;

/** Write reasons, notes and explanations with another table of texts (same keys). */
export function useMessages(messages) {
  M = messages || MESSAGES_EN;
}

// --------------------------------------------------------------------------
// Python-compatible number formatting
// --------------------------------------------------------------------------

// Python's round() and "%.Nf" round exact ties to even; JavaScript's toFixed
// rounds them up. Both look at the exact binary value, so the only exact ties
// are values like x.5 (0 decimals) or x.25 / x.75 (1 decimal): x * 2^(d+1) is
// an odd integer. Multiplying by a power of two is exact, so this test is too.
function isExactTie(x, decimals) {
  const scaled = x * 2 ** (decimals + 1);
  return Number.isInteger(scaled) && Math.abs(scaled) % 2 === 1;
}

export function pyRound(x, decimals = 1) {
  if (isExactTie(x, decimals)) {
    const factor = 10 ** decimals;
    const down = Math.floor(x * factor);
    return (down % 2 === 0 ? down : down + 1) / factor;
  }
  return Number(x.toFixed(decimals));
}

export function pyFixed(x, decimals) {
  return pyRound(x, decimals).toFixed(decimals);
}

/**
 * Exactly rounded sum of floats: a port of CPython's math.fsum (Shewchuk's
 * algorithm with the same final rounding), which the Python engine uses so
 * that scores don't depend on summation order or Python version.
 */
export function fsum(values) {
  const partials = [];
  for (let x of values) {
    let i = 0;
    for (let j = 0; j < partials.length; j++) {
      let y = partials[j];
      if (Math.abs(x) < Math.abs(y)) [x, y] = [y, x];
      const hi = x + y;
      const lo = y - (hi - x);
      if (lo !== 0) partials[i++] = lo;
      x = hi;
    }
    partials.length = i;
    partials.push(x);
  }
  let n = partials.length;
  if (n === 0) return 0;
  let hi = partials[--n];
  let lo = 0;
  while (n > 0) {
    const x = hi;
    const y = partials[--n];
    hi = x + y;
    lo = y - (hi - x);
    if (lo !== 0) break;
  }
  // Round half-even when the remaining partials sit exactly halfway.
  if (n > 0 && ((lo < 0 && partials[n - 1] < 0) || (lo > 0 && partials[n - 1] > 0))) {
    const y = lo * 2;
    const x = hi + y;
    if (y === x - hi) hi = x;
  }
  return hi;
}

// --------------------------------------------------------------------------
// Racket helpers (mirror the Racket properties)
// --------------------------------------------------------------------------

export function bestPrice(racket) {
  const inStock = racket.offers.filter((o) => o.in_stock).map((o) => o.price);
  const prices = inStock.length ? inStock : racket.offers.map((o) => o.price);
  return prices.length ? Math.min(...prices) : null;
}

export function sortedOffers(racket) {
  return [...racket.offers].sort(
    (a, b) => Number(!a.in_stock) - Number(!b.in_stock) || a.price - b.price,
  );
}

const inStockAnywhere = (racket) => racket.offers.some((o) => o.in_stock);

// --------------------------------------------------------------------------
// Profile
// --------------------------------------------------------------------------

/** Turn {questionId: optionKey} answers into a profile (mirror of build_profile). */
export function buildProfile(answers, questions) {
  const known = new Set(questions.map((q) => q.id));
  const unknown = Object.keys(answers).filter((k) => !known.has(k)).sort();
  if (unknown.length) {
    throw new Error(`Unknown question(s): ${unknown.join(", ")}. Valid: ${[...known].join(", ")}`);
  }
  const resolved = {};
  for (const q of questions) {
    const value = String(answers[q.id] ?? q.default).trim();
    if (!q.free_text && !q.options.some((o) => o.key === value.toLowerCase())) {
      const valid = q.options.map((o) => o.key).join(", ");
      throw new Error(`Invalid answer '${value}' for '${q.id}'. Valid: ${valid}`);
    }
    resolved[q.id] = q.free_text ? value : value.toLowerCase();
  }
  const noneIfAny = (v) => (v === "" || v === ANY ? null : v);
  const women = noneIfAny(resolved.women_models);
  const budget = noneIfAny(resolved.budget);
  return {
    level: resolved.level,
    play_style: resolved.play_style,
    hardness: noneIfAny(resolved.hardness),
    sweet_spot: noneIfAny(resolved.sweet_spot),
    balance: noneIfAny(resolved.balance),
    arm_issues: resolved.arm_issues === "yes",
    women_models: women === null ? null : women === "yes",
    budget: budget === null ? null : Number(budget),
    brands: resolved.brands
      .split(",")
      .map((b) => b.trim().toLowerCase())
      .filter(Boolean),
  };
}

/** The answers that produce `profile` (mirror of explain.profile_answers). */
export function profileAnswers(profile) {
  const women = profile.women_models === null ? "any" : profile.women_models ? "yes" : "no";
  return {
    level: profile.level,
    play_style: profile.play_style,
    sweet_spot: profile.sweet_spot || "any",
    hardness: profile.hardness || "any",
    balance: profile.balance || "any",
    arm_issues: profile.arm_issues ? "yes" : "no",
    women_models: women,
    budget: profile.budget ? pyFixed(profile.budget, 0) : "any",
    brands: profile.brands.join(","),
  };
}

// --------------------------------------------------------------------------
// Criteria
// --------------------------------------------------------------------------

const criterion = (weight, score, reason = "", warning = "") => ({ weight, score, reason, warning });

function distanceScore(a, b, near = 0.45) {
  const d = Math.abs(a - b);
  return d === 0 ? 1.0 : d === 1 ? near : 0.0;
}

function levelCriterion(racket, profile) {
  const want = profile.level;
  if (racket.levels.includes(want)) {
    let score = 1.0;
    if (LEVEL_RANK[want] >= LEVEL_RANK.advanced && racket.levels.includes("beginner")) {
      score = 0.75;
    } else if (want === "beginner" && racket.levels.includes("pro")) {
      score = 0.9;
    }
    const reason = score === 1.0 ? M.levelFit(want) : "";
    return criterion(WEIGHTS.level, score, reason);
  }
  const gaps = racket.levels.map((lv) => LEVEL_RANK[lv] - LEVEL_RANK[want]);
  // min by absolute value, first one on ties (like Python's min with key=abs)
  let gap = 3;
  if (gaps.length) {
    gap = gaps[0];
    for (const g of gaps) if (Math.abs(g) < Math.abs(gap)) gap = g;
  }
  if (gap > 0) {
    const score = { 1: 0.45, 2: 0.1 }[gap] ?? 0.0;
    return criterion(WEIGHTS.level, score, "", M.levelAbove());
  }
  const score = { "-1": 0.55, "-2": 0.2 }[gap] ?? 0.0;
  return criterion(WEIGHTS.level, score, "", M.levelBelow());
}

function styleCriterion(racket, profile) {
  const score = distanceScore(SCALE.style[racket.play_style], SCALE.style[profile.play_style]);
  return criterion(WEIGHTS.style, score, score === 1.0 ? M.style(racket.play_style) : "");
}

function sweetSpotCriterion(racket, profile) {
  const explicit = profile.sweet_spot !== null;
  let wanted = profile.sweet_spot;
  if (wanted === null) wanted = profile.level === "beginner" ? "large" : null;
  if (wanted === null) return null;
  const score = distanceScore(
    SWEET_SPOT_ORDER[racket.sweet_spot],
    SWEET_SPOT_ORDER[wanted],
    0.5,
  );
  let reason = "";
  if (score === 1.0 && explicit) {
    reason = M.sweetSpotAsked(racket.sweet_spot, racket.shape);
  } else if (score === 1.0) {
    reason = M.sweetSpotLearner();
  }
  const weight = explicit ? WEIGHTS.sweet_spot : WEIGHTS.sweet_spot * 0.7;
  return criterion(weight, score, reason);
}

function hardnessCriterion(racket, profile) {
  let wanted = profile.hardness;
  const explicit = wanted !== null;
  if (wanted === null && profile.level === "beginner") wanted = "soft";
  if (wanted === null) return null;
  const score = distanceScore(SCALE.hardness[racket.hardness], SCALE.hardness[wanted], 0.5);
  const reason =
    score === 1.0 && explicit ? M.hardnessAsked(racket.hardness) : "";
  const weight = explicit ? WEIGHTS.hardness : WEIGHTS.hardness * 0.6;
  return criterion(weight, score, reason);
}

function balanceCriterion(racket, profile) {
  const explicit = profile.balance !== null;
  const wanted = profile.balance || STYLE_TO_BALANCE[profile.play_style];
  const score = distanceScore(SCALE.balance[racket.balance], SCALE.balance[wanted], 0.5);
  const reason =
    score === 1.0 && explicit ? M.balanceAsked(racket.balance) : "";
  const weight = explicit ? WEIGHTS.balance : WEIGHTS.balance * 0.6;
  return criterion(weight, score, reason);
}

function armCriterion(racket, profile) {
  if (!profile.arm_issues) return null;
  let score = { soft: 1.0, medium: 0.6, hard: 0.0 }[racket.hardness];
  if (racket.balance === "high") score *= 0.6;
  if (score >= 0.6) {
    return criterion(WEIGHTS.arm, score, M.armFriendly());
  }
  return criterion(WEIGHTS.arm, score, "", M.armUnfriendly());
}

function audienceCriterion(racket, profile) {
  if (profile.women_models) {
    const score = racket.audience === "women" ? 1.0 : 0.0;
    const reason = score === 1.0 ? M.women() : "";
    return criterion(WEIGHTS.audience * 3, score, reason);
  }
  if (profile.women_models === null && racket.audience === "women") {
    return criterion(WEIGHTS.audience, 0.0);
  }
  return null;
}

function brandCriterion(racket, profile) {
  if (!profile.brands.length) return null;
  const hit = profile.brands.includes(racket.brand.toLowerCase());
  return criterion(
    WEIGHTS.brand,
    hit ? 1.0 : 0.0,
    hit ? M.favouriteBrand(racket.brand) : "",
  );
}

function popularityCriterion(racket) {
  const reason = racket.popularity >= 0.9 ? M.popular() : "";
  return criterion(WEIGHTS.popularity, racket.popularity, reason);
}

const CRITERIA = {
  level: levelCriterion,
  style: styleCriterion,
  sweet_spot: sweetSpotCriterion,
  hardness: hardnessCriterion,
  balance: balanceCriterion,
  arm: armCriterion,
  audience: audienceCriterion,
  brand: brandCriterion,
  popularity: popularityCriterion,
};

function activeCriteria(racket, profile) {
  const active = [];
  for (const [key, fn] of Object.entries(CRITERIA)) {
    const c = fn(racket, profile);
    if (c !== null) active.push([key, c]);
  }
  return active;
}

/** Points (out of 100) the racket loses on each criterion that counts for this player. */
export function scoreBreakdown(racket, profile) {
  const active = activeCriteria(racket, profile);
  const total = fsum(active.map(([, c]) => c.weight));
  return active.map(([key, c]) => [key, (100.0 * c.weight * (1 - c.score)) / total]);
}

export function scoreRacket(racket, profile) {
  const active = activeCriteria(racket, profile).map(([, c]) => c);
  const total = fsum(active.map((c) => c.weight));
  const score = (100.0 * fsum(active.map((c) => c.weight * c.score))) / total;
  const byWeight = [...active].sort((a, b) => b.weight - a.weight);
  return {
    racket,
    score: pyRound(score, 1),
    reasons: byWeight.filter((c) => c.reason && c.score > 0.9).map((c) => c.reason),
    warnings: active.filter((c) => c.warning && c.score < 0.6).map((c) => c.warning),
  };
}

// --------------------------------------------------------------------------
// Ranking
// --------------------------------------------------------------------------

function eligible(racket, profile, budget) {
  if (profile.women_models === false && racket.audience === "women") return false;
  if (!inStockAnywhere(racket)) return false;
  const price = bestPrice(racket);
  return !(budget !== null && (price === null || price > budget));
}

const compareTuples = (a, b) => {
  for (let i = 0; i < a.length; i++) {
    if (a[i] < b[i]) return -1;
    if (a[i] > b[i]) return 1;
  }
  return 0;
};

/** Every eligible racket scored and sorted, best first, and global notes. */
export function rankRackets(rackets, profile, topN = 3) {
  const notes = [];
  const enough = (pool) => new Set(pool.map((r) => r.family)).size >= topN;
  let pool = rackets.filter((r) => eligible(r, profile, profile.budget));
  if (!enough(pool) && profile.budget !== null) {
    notes.push(M.budgetRelaxed(pyFixed(profile.budget, 0)));
    pool = rackets.filter((r) => eligible(r, profile, profile.budget * 1.25));
    if (!enough(pool)) pool = rackets.filter((r) => eligible(r, profile, null));
  }
  const key = (rec) => [
    -rec.score,
    Number((rec.racket.audience === "women") !== Boolean(profile.women_models)),
    -new Set(rec.racket.offers.filter((o) => o.in_stock).map((o) => o.store)).size,
    bestPrice(rec.racket) || 1e9,
  ];
  const scored = pool.map((r) => {
    const rec = scoreRacket(r, profile);
    rec._key = key(rec);
    return rec;
  });
  scored.sort((a, b) => compareTuples(a._key, b._key)); // stable, like Python
  return { scored, notes };
}

function diversePicks(scored, profile, topN, maxPerBrand = 2) {
  const picks = [];
  const families = new Set();
  const position = new Map(scored.map((rec, i) => [rec, i]));
  const ordered = () => [...picks].sort((a, b) => position.get(a) - position.get(b));
  for (const brandCap of [maxPerBrand, topN]) {
    for (const rec of scored) {
      const racket = rec.racket;
      const brandCount = picks.filter((p) => p.racket.brand === racket.brand).length;
      const preferred = profile.brands.includes(racket.brand.toLowerCase());
      if (families.has(racket.family) || (brandCount >= brandCap && !preferred)) continue;
      families.add(racket.family);
      picks.push(rec);
      if (picks.length === topN) return ordered();
    }
  }
  return ordered();
}

/** The `topN` best rackets (one per model line) and global notes. */
export function recommend(rackets, profile, topN = 3) {
  const { scored, notes } = rankRackets(rackets, profile, topN);
  return { recs: diversePicks(scored, profile, topN), notes };
}

// --------------------------------------------------------------------------
// Explanations ("why not this racket?")
// --------------------------------------------------------------------------

const NOISE = new Set(["pala", "palas", "padel", "racket", "raqueta", "de", "the", "smu", "p", "con", "and"]);

/** Normalised name tokens (mirror of naming.tokens). */
export function tokens(name) {
  const text = name
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9.]+/g, " ")
    .replaceAll(".", "");
  const out = [];
  for (let tok of text.split(/\s+/).filter(Boolean)) {
    if (NOISE.has(tok)) continue;
    if (/^20\d\d$/.test(tok)) tok = tok.slice(2);
    else if (/^\d{5,}$/.test(tok) || /^[a-z]?\d{5,}[a-z]?$/.test(tok)) continue;
    if (["mujer", "woman", "women", "womens"].includes(tok)) tok = "w";
    if (tok === "v" && out.length && /^\d+$/.test(out[out.length - 1])) continue;
    out.push(tok);
  }
  return out;
}

/** Rackets whose name contains every word of `query`, best match first. */
export function findRackets(rackets, query) {
  const wanted = new Set(tokens(query));
  if (!wanted.size) return [];
  const hits = [];
  for (const r of rackets) {
    const toks = tokens(`${r.brand} ${r.model}`);
    const set = new Set(toks);
    if ([...wanted].every((t) => set.has(t))) hits.push([r, toks.length - wanted.size]);
  }
  hits.sort((a, b) => a[1] - b[1] || b[0].popularity - a[0].popularity);
  return hits.map(([r]) => r);
}

function gapDetail(key, racket, profile) {
  switch (key) {
    case "level":
      return racket.levels.includes(profile.level)
        ? M.gapLevelWide(racket.levels, profile.level)
        : M.gapLevel(racket.levels, profile.level);
    case "style":
      return M.gapStyle(racket.play_style, profile.play_style);
    case "sweet_spot":
      return M.gapSweetSpot(
        racket.sweet_spot,
        racket.shape,
        Boolean(profile.sweet_spot),
        profile.sweet_spot || "large",
      );
    case "hardness":
      return M.gapHardness(racket.hardness, Boolean(profile.hardness), profile.hardness || "soft");
    case "balance":
      return M.gapBalance(
        racket.balance,
        Boolean(profile.balance),
        profile.play_style,
        profile.balance || STYLE_TO_BALANCE[profile.play_style],
      );
    case "arm":
      return M.gapArm(racket.hardness, racket.balance);
    case "audience":
      return profile.women_models ? M.gapWantsWomen() : M.gapWomenModel();
    case "brand":
      return M.gapBrand(racket.brand);
    default:
      return M.gapPopularity();
  }
}

function idealProfile(racket, profile, withBrand) {
  const levelFit = (level) => levelCriterion(racket, { ...profile, level }).score;
  let level = profile.level;
  if (levelFit(level) < 1) {
    // best fit, highest level on ties (Python: max(reversed(levels), key=...))
    const reversed = [...racket.levels].reverse();
    level = reversed[0];
    for (const lv of reversed) if (levelFit(lv) > levelFit(level)) level = lv;
  }
  let brands = profile.brands;
  if (withBrand && !brands.includes(racket.brand.toLowerCase())) {
    brands = [...brands, racket.brand.toLowerCase()];
  }
  return {
    ...profile,
    level,
    play_style: racket.play_style,
    sweet_spot: racket.sweet_spot,
    hardness: racket.hardness,
    balance: racket.balance,
    arm_issues: profile.arm_issues && racket.hardness === "soft",
    women_models: racket.audience === "women" ? true : profile.women_models,
    brands,
  };
}

function position(racket, rackets, profile, topN) {
  const { scored } = rankRackets(rackets, profile, topN);
  const picks = recommend(rackets, profile, topN).recs.map((rec) => rec.racket);
  const index = scored.findIndex((rec) => rec.racket.id === racket.id);
  return {
    rank: index === -1 ? null : index + 1,
    inTop: picks.some((p) => p.id === racket.id),
    picks,
    scored,
  };
}

/** How `racket` fits `profile`: rank, verdict, lost points and the answers that make it a match. */
export function explainRacket(rackets, profile, racket, topN = 3, others = []) {
  const rec = scoreRacket(racket, profile);
  const { rank, inTop, picks, scored } = position(racket, rackets, profile, topN);
  const pickIds = picks.map((p) => p.id);

  let verdict;
  if (inTop) {
    verdict = M.inTop(topN, pickIds.indexOf(racket.id) + 1);
  } else if (!inStockAnywhere(racket)) {
    verdict = M.soldOut();
  } else if (rank === null && profile.women_models === false && racket.audience === "women") {
    verdict = M.womenExcluded();
  } else if (rank === null) {
    const price = bestPrice(racket) || 0;
    verdict = M.overBudget(price.toFixed(2), pyFixed(profile.budget, 0));
  } else {
    const sameLine = picks.find((p) => p.family === racket.family);
    const sameBrand = picks.filter((p) => p.brand === racket.brand);
    const goodEnough = scored[rank - 1].score >= scored[Math.min(topN, scored.length) - 1].score;
    if (sameLine && goodEnough) {
      verdict = M.sameLine(sameLine.name);
    } else if (sameBrand.length >= 2 && goodEnough) {
      verdict = M.brandCap(racket.brand);
    } else {
      const worst = Math.min(...picks.map((p) => scoreRacket(p, profile).score));
      verdict = M.ranks(rank, pyFixed(rec.score, 0), topN, pyFixed(worst, 0));
    }
  }

  const gaps = scoreBreakdown(racket, profile)
    .map((entry, i) => [...entry, i])
    .sort((a, b) => b[1] - a[1] || a[2] - b[2])
    .filter(([, points]) => points >= 0.5)
    .map(([key, points]) => ({
      key,
      label: M.criterion[key],
      detail: gapDetail(key, racket, profile),
      points,
    }));

  let ideal = idealProfile(racket, profile, false);
  let idealPos = position(racket, rackets, ideal, topN);
  if (!idealPos.inTop) {
    const withBrand = idealProfile(racket, profile, true);
    const attempt = position(racket, rackets, withBrand, topN);
    if (attempt.inTop) {
      ideal = withBrand;
      idealPos = attempt;
    }
  }
  let idealRank = idealPos.rank;
  if (idealPos.inTop) idealRank = idealPos.picks.findIndex((p) => p.id === racket.id) + 1;

  const current = profileAnswers(profile);
  const wanted = profileAnswers(ideal);
  const changes = {};
  if (!inTop) for (const [k, v] of Object.entries(wanted)) if (current[k] !== v) changes[k] = v;
  return {
    racket,
    score: rec.score,
    rank,
    inTop,
    verdict,
    gaps,
    idealAnswers: wanted,
    changes,
    idealRank,
    others,
  };
}

/** Explain the racket best matching `query`; null if no racket matches. */
export function explain(rackets, profile, query, topN = 3) {
  const found = findRackets(rackets, query);
  if (!found.length) return null;
  return explainRacket(rackets, profile, found[0], topN, found.slice(1, 6));
}
