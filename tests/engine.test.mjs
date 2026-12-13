// The JavaScript engine must answer exactly like the Python package it ports.
// tests/golden.json is produced by scripts/make_golden.py from the Python engine.
//
//   node --test tests/

import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";

import {
  buildProfile,
  explain,
  findRackets,
  fsum,
  profileAnswers,
  pyFixed,
  pyRound,
  rankRackets,
  recommend,
  tokens,
} from "../site/js/engine.js";

const read = (path) => JSON.parse(readFileSync(new URL(path, import.meta.url), "utf8"));
const catalog = read("../site/data/catalog.json");
const golden = read("./golden.json");
const { rackets, questions } = catalog;

test("golden results come from the same catalog as the site", () => {
  assert.equal(rackets.length, golden.catalog.count);
  assert.equal(catalog.generated_at, golden.catalog.generated_at);
});

test("name tokens match Python", () => {
  for (const [name, expected] of golden.tokens) assert.deepEqual(tokens(name), expected, name);
});

test("racket search matches Python", () => {
  for (const [query, ids] of golden.find) {
    assert.deepEqual(findRackets(rackets, query).slice(0, 6).map((r) => r.id), ids, query);
  }
});

test("top picks, scores, reasons and notes match Python for every profile", () => {
  for (const c of golden.cases) {
    const profile = buildProfile(c.answers, questions);
    const { recs, notes } = recommend(rackets, profile, c.top_n);
    const label = JSON.stringify(c.answers);
    assert.deepEqual(
      recs.map((r) => ({ id: r.racket.id, score: r.score, reasons: r.reasons, warnings: r.warnings })),
      c.picks,
      label,
    );
    assert.deepEqual(notes, c.notes, label);
    const { scored } = rankRackets(rackets, profile, c.top_n);
    assert.equal(scored.length, c.eligible, label);
    assert.deepEqual(scored.slice(0, 15).map((r) => [r.racket.id, r.score]), c.ranking, label);
  }
});

test("explanations match Python", () => {
  let checked = 0;
  for (const c of golden.cases) {
    const profile = buildProfile(c.answers, questions);
    for (const expected of c.explanations) {
      if (expected === null) continue;
      const exp = explain(rackets, profile, expected.query, c.top_n);
      const label = `${expected.query} for ${JSON.stringify(c.answers)}`;
      assert.equal(exp.racket.id, expected.id, label);
      assert.equal(exp.score, expected.score, label);
      assert.equal(exp.rank, expected.rank, label);
      assert.equal(exp.inTop, expected.in_top, label);
      assert.equal(exp.verdict, expected.verdict, label);
      assert.equal(exp.gaps.length, expected.gaps.length, label);
      exp.gaps.forEach((gap, i) => {
        const [lbl, detail, points] = expected.gaps[i];
        assert.equal(gap.label, lbl, label);
        assert.equal(gap.detail, detail, label);
        assert.ok(Math.abs(gap.points - points) < 1e-6, label);
      });
      assert.deepEqual(exp.idealAnswers, expected.ideal_answers, label);
      assert.deepEqual(exp.changes, expected.changes, label);
      assert.equal(exp.idealRank, expected.ideal_rank, label);
      assert.deepEqual(exp.others.map((r) => r.id), expected.others, label);
      checked++;
    }
  }
  assert.ok(checked > 100, `only ${checked} explanations checked`);
});

test("profiles round-trip through their answers", () => {
  for (const c of golden.cases.slice(0, 50)) {
    const profile = buildProfile(c.answers, questions);
    assert.deepEqual(buildProfile(profileAnswers(profile), questions), profile);
  }
});

test("invalid answers are rejected like in Python", () => {
  assert.throws(() => buildProfile({ colour: "red" }, questions), /Unknown question/);
  assert.throws(() => buildProfile({ level: "god" }, questions), /Invalid answer 'god'/);
});

test("Python-style rounding of exact ties", () => {
  assert.equal(pyRound(87.25, 1), 87.2);
  assert.equal(pyRound(87.75, 1), 87.8);
  assert.equal(pyFixed(72.5, 0), "72");
  assert.equal(pyFixed(73.5, 0), "74");
  assert.equal(pyRound(72.05, 1), 72.0);
});

test("fsum is exactly rounded like Python's math.fsum", () => {
  assert.equal(fsum([0.1, 0.1, 0.1, 0.1, 0.1, 0.1, 0.1, 0.1, 0.1, 0.1]), 1.0);
  assert.equal(fsum([1e100, 1.0, -1e100, 1e-100, 1e50, -1.0, -1e50]), 1e-100);
  assert.equal(fsum([2.0 ** 53, -0.5, -(2.0 ** -54)]), 2.0 ** 53 - 1.0);
  assert.equal(fsum([1, 2 ** -53, 2 ** -105]), 1 + 2 ** -52); // exact half-way correction
  assert.equal(fsum([]), 0);
});
