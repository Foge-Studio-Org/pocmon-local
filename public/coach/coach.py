"""walt money coach — runs in the browser via Pyodide.

It reads the student's transactions plus a CSV of "case scenarios" (rules) and
returns the advice for every scenario that matches. Edit coach_rules.csv to
change, add or remove scenarios — no rebuild needed.

A rule row is: id, metric, op, value, title, message
  metric: one of the keys in `metrics` below (balance, savings_rate, food_share, ...)
  op:     gt | lt | ge | le | eq   (compares metric <op> value)
  value:  a number
When metric <op> value is true, the row's title + message become a tip.
"""

import csv
import io
import json
from datetime import date


def _category_share(txns, category, total_out):
    spent = sum(t["amount"] for t in txns if t["type"] == "out" and t["category"] == category)
    return (spent / total_out * 100.0) if total_out > 0 else 0.0


def _days_since(iso_dates):
    if not iso_dates:
        return 10 ** 6  # effectively "never"
    latest = max(iso_dates)
    y, m, d = (int(p) for p in latest.split("-"))
    return (date.today() - date(y, m, d)).days


def compute_metrics(txns):
    total_in = sum(t["amount"] for t in txns if t["type"] == "in")
    total_out = sum(t["amount"] for t in txns if t["type"] == "out")
    balance = total_in - total_out
    savings_rate = ((total_in - total_out) / total_in * 100.0) if total_in > 0 else 0.0
    income_dates = [t["date"] for t in txns if t["type"] == "in"]
    return {
        "balance": balance,
        "total_in": total_in,
        "total_out": total_out,
        "savings_rate": savings_rate,
        "food_share": _category_share(txns, "Food", total_out),
        "entertainment_share": _category_share(txns, "Entertainment", total_out),
        "travel_share": _category_share(txns, "Travel", total_out),
        "stationery_share": _category_share(txns, "Stationery", total_out),
        "days_since_income": _days_since(income_dates),
        "transaction_count": len(txns),
    }


_OPS = {
    "gt": lambda a, b: a > b,
    "lt": lambda a, b: a < b,
    "ge": lambda a, b: a >= b,
    "le": lambda a, b: a <= b,
    "eq": lambda a, b: a == b,
}


def analyze(transactions_json, rules_csv):
    txns = json.loads(transactions_json)
    metrics = compute_metrics(txns)

    tips = []
    reader = csv.DictReader(io.StringIO(rules_csv))
    for row in reader:
        metric = (row.get("metric") or "").strip()
        op = (row.get("op") or "").strip()
        if metric not in metrics or op not in _OPS:
            continue
        try:
            value = float((row.get("value") or "0").strip())
        except ValueError:
            continue
        if _OPS[op](metrics[metric], value):
            tips.append(
                {
                    "id": (row.get("id") or "").strip(),
                    "title": (row.get("title") or "").strip(),
                    "message": (row.get("message") or "").strip(),
                }
            )

    return json.dumps({"metrics": metrics, "tips": tips})
