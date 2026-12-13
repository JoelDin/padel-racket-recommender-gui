"""Generate tests/golden.json: what the Python engine answers for many player profiles.

The JavaScript engine (site/js/engine.js) is a port of the Python one; its tests
replay every case below and must produce exactly the same rackets, scores,
reasons, notes and explanations.

Usage::

    python scripts/make_golden.py            # 400 random profiles (fixed seed)
    python scripts/make_golden.py --cases 50
"""

from __future__ import annotations

import argparse
import json
import random
import sys
from pathlib import Path

from padel_recommender.catalog import catalog_metadata, load_catalog
from padel_recommender.explain import explain, find_rackets
from padel_recommender.naming import tokens
from padel_recommender.questionnaire import QUESTIONS, build_profile
from padel_recommender.recommender import rank_rackets, recommend

OUTPUT = Path(__file__).resolve().parents[1] / "tests" / "golden.json"
QUERIES = ["vertex 05", "nox ml10 pro cup", "metalbone", "viper lebron", "siux", "head speed"]


def random_answers(rng: random.Random, brands: list[str]) -> dict[str, str]:
    answers = {}
    for q in QUESTIONS:
        if q.free_text:
            if rng.random() < 0.3:
                answers[q.id] = ",".join(rng.sample(brands, rng.choice([1, 2])))
            continue
        if rng.random() < 0.85:  # sometimes leave the default
            answers[q.id] = rng.choice(q.options).key
    return answers


def edge_answers() -> list[dict[str, str]]:
    return [
        {},
        {"level": "beginner"},
        {"level": "pro", "play_style": "power", "hardness": "hard", "balance": "high"},
        {"level": "advanced", "budget": "80"},
        {"level": "beginner", "budget": "80", "women_models": "yes"},
        {"women_models": "no", "arm_issues": "yes"},
        {"level": "intermediate", "brands": "nox,head"},
        {"level": "advanced", "play_style": "control", "brands": "bullpadel"},
    ]


def case(rackets, answers: dict[str, str], top_n: int, rng: random.Random, explain_ids: int):
    profile = build_profile(answers)
    recs, notes = recommend(rackets, profile, top_n=top_n)
    scored, _ = rank_rackets(rackets, profile, top_n)
    result = {
        "answers": answers,
        "top_n": top_n,
        "picks": [
            {"id": r.racket.id, "score": r.score, "reasons": r.reasons, "warnings": r.warnings}
            for r in recs
        ],
        "notes": notes,
        "ranking": [[r.racket.id, r.score] for r in scored[:15]],
        "eligible": len(scored),
        "explanations": [],
    }
    targets = [r.name for r in rng.sample(rackets, explain_ids)]
    for query in targets + [rng.choice(QUERIES)]:
        exp = explain(rackets, profile, query, top_n=top_n)
        result["explanations"].append(
            None
            if exp is None
            else {
                "query": query,
                "id": exp.racket.id,
                "score": exp.score,
                "rank": exp.rank,
                "in_top": exp.in_top,
                "verdict": exp.verdict,
                "gaps": [[label, detail, round(points, 9)] for label, detail, points in exp.gaps],
                "ideal_answers": exp.ideal_answers,
                "changes": exp.changes,
                "ideal_rank": exp.ideal_rank,
                "others": [r.id for r in exp.others],
            }
        )
    return result


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    parser.add_argument("--cases", type=int, default=400)
    parser.add_argument("--output", type=Path, default=OUTPUT)
    args = parser.parse_args()

    rng = random.Random(2026)
    rackets = load_catalog()
    brands = sorted({r.brand.lower() for r in rackets})
    answer_sets = edge_answers() + [random_answers(rng, brands) for _ in range(args.cases)]
    cases = []
    for i, answers in enumerate(answer_sets):
        top_n = 3 if i % 10 else rng.choice([1, 3, 5])
        cases.append(case(rackets, answers, top_n, rng, explain_ids=2 if i % 4 == 0 else 0))

    names = [r.name for r in rng.sample(rackets, 60)] + QUERIES + ["Pala Nox Mujer 2025 V2"]
    golden = {
        "catalog": {"generated_at": catalog_metadata().get("generated_at"), "count": len(rackets)},
        "tokens": [[name, tokens(name)] for name in names],
        "find": [[q, [r.id for r in find_rackets(rackets, q)[:6]]] for q in QUERIES],
        "cases": cases,
    }
    args.output.write_text(json.dumps(golden, ensure_ascii=False, indent=1) + "\n")
    explained = sum(len(c["explanations"]) for c in cases)
    print(f"Wrote {args.output}: {len(cases)} profiles, {explained} explanations", file=sys.stderr)
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
