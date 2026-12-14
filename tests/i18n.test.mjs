// The Spanish version must be complete: every interface text, question, option
// and engine message translated, and the same recommendations as in English.
//
// Run with: npm test

import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { after, test } from "node:test";

import { buildProfile, explain, MESSAGES_EN, recommend, useMessages } from "../site/js/engine.js";
import { _test, describeEs, MESSAGES_ES } from "../site/js/i18n.js";

const read = (path) => JSON.parse(readFileSync(new URL(path, import.meta.url), "utf8"));
const catalog = read("../site/data/catalog.json");
const golden = read("./golden.json");
const { rackets, questions } = catalog;
const { EN, ES, QUESTIONS_ES } = _test;

after(() => useMessages(MESSAGES_EN));

const LEFTOVER = /undefined|null|NaN|\[object/;

test("every interface text has a Spanish version", () => {
  assert.deepEqual(Object.keys(ES).sort(), Object.keys(EN).sort());
  for (const key of ["answerLabels", "specs"]) {
    assert.deepEqual(Object.keys(ES[key]).sort(), Object.keys(EN[key]).sort(), key);
  }
  for (const [key, value] of Object.entries(ES)) {
    assert.equal(typeof value, typeof EN[key], key);
    if (typeof value === "function") {
      assert.equal(value.length, EN[key].length, `${key} takes the same arguments`);
    }
  }
});

test("every question and option of the recommender is translated", () => {
  for (const q of questions) {
    const es = QUESTIONS_ES[q.id];
    assert.ok(es, `question ${q.id}`);
    assert.ok(es.prompt, `prompt of ${q.id}`);
    if (q.help) assert.ok(es.help, `help of ${q.id}`);
    for (const o of q.options) {
      const [label, hint] = es.options[o.key] ?? [];
      assert.ok(label, `option ${q.id}=${o.key}`);
      if (o.hint) assert.ok(hint, `hint of ${q.id}=${o.key}`);
    }
  }
});

test("the engine's Spanish messages have the same keys as the English ones", () => {
  assert.deepEqual(Object.keys(MESSAGES_ES).sort(), Object.keys(MESSAGES_EN).sort());
  assert.deepEqual(
    Object.keys(MESSAGES_ES.criterion).sort(),
    Object.keys(MESSAGES_EN.criterion).sort(),
  );
});

test("Spanish recommendations and explanations: same rackets, fully translated texts", () => {
  let texts = 0;
  for (const c of golden.cases) {
    const profile = buildProfile(c.answers, questions);
    useMessages(MESSAGES_EN);
    const en = recommend(rackets, profile, c.top_n);
    const enExplained = c.explanations.filter(Boolean).map((e) => explain(rackets, profile, e.query, c.top_n));
    useMessages(MESSAGES_ES);
    const es = recommend(rackets, profile, c.top_n);
    const esExplained = c.explanations.filter(Boolean).map((e) => explain(rackets, profile, e.query, c.top_n));

    const label = JSON.stringify(c.answers);
    assert.deepEqual(
      es.recs.map((r) => [r.racket.id, r.score]),
      en.recs.map((r) => [r.racket.id, r.score]),
      label,
    );
    const pairs = [
      ...es.notes.map((n, i) => [n, en.notes[i]]),
      ...es.recs.flatMap((r, i) => [
        ...r.reasons.map((x, j) => [x, en.recs[i].reasons[j]]),
        ...r.warnings.map((x, j) => [x, en.recs[i].warnings[j]]),
      ]),
    ];
    esExplained.forEach((exp, i) => {
      const other = enExplained[i];
      assert.equal(exp.rank, other.rank, label);
      assert.deepEqual(exp.changes, other.changes, label);
      pairs.push([exp.verdict, other.verdict]);
      exp.gaps.forEach((gap, j) => {
        pairs.push([gap.label, other.gaps[j].label], [gap.detail, other.gaps[j].detail]);
      });
    });
    for (const [spanish, english] of pairs) {
      assert.ok(spanish && !LEFTOVER.test(spanish), `${spanish} (${label})`);
      if (!/^(Balance|Popularidad)$/.test(spanish)) {
        assert.notEqual(spanish, english, `not translated: ${english}`);
      }
      texts++;
    }
  }
  assert.ok(texts > 3000, `only ${texts} texts checked`);
});

test("Spanish descriptions exist for every racket", () => {
  for (const racket of rackets) {
    const text = describeEs(racket);
    assert.ok(text.startsWith("Pala "), racket.id);
    assert.ok(!LEFTOVER.test(text), `${racket.id}: ${text}`);
  }
});

test("Spanish numbers use a decimal comma", () => {
  assert.equal(MESSAGES_ES.overBudget("249.95", "200"), "Cuesta 249,95 €, por encima de tu presupuesto de 200 €.");
  assert.equal(ES.matchPercent("87.5"), "87,5 % de afinidad");
});
