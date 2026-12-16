"""Write generated/fdc-foods.json: the foods of scripts/fdc/foods.tsv with their nutrients per 100 g.

Reads the CSV files of USDA FoodData Central, SR Legacy (April 2018), public domain (CC0).
Usage: python3 -I scripts/fdc/table.py <SR Legacy CSV directory>

Every row of foods.tsv must match one food by its exact description, or nothing is written.
A food of animal origin with no fiber row has none: SR Legacy leaves the row out.
"""

import csv
import json
import sys
from pathlib import Path

HERE = Path(__file__).resolve().parent
OUT = HERE.parent.parent / "generated" / "fdc-foods.json"

NUTRIENTS = {"1008": "kcal", "1003": "protein", "1079": "fiber", "1093": "sodium"}
STATES = {"raw", "cooked", "dry", "-"}
GROUPS = {
    "veg", "starchy", "fruit", "legume", "wholeGrain", "refinedGrain", "dairy", "redMeat",
    "poultry", "fish", "egg", "processedMeat", "nuts", "fat", "sugar", "other",
}
VEGS = {"darkGreen", "redOrange", "otherVeg"}
NO_FIBER = {"dairy", "redMeat", "poultry", "fish", "egg", "processedMeat", "fat"}


def curated():
    rows = []
    for n, line in enumerate((HERE / "foods.tsv").read_text().splitlines(), 1):
        if not line or line.startswith("#"):
            continue
        cols = line.split("\t")
        if len(cols) not in (4, 5) or (len(cols) == 5 and cols[4] != "ultra"):
            sys.exit(f"foods.tsv:{n}: expected 4 columns and an optional 'ultra', got {cols}")
        desc, name, state, group = cols[:4]
        group, _, veg = group.partition(":")
        if state not in STATES or group not in GROUPS or (veg and (group != "veg" or veg not in VEGS)):
            sys.exit(f"foods.tsv:{n}: unknown state or group in {cols}")
        if group == "veg" and not veg:
            sys.exit(f"foods.tsv:{n}: a vegetable needs its subgroup")
        rows.append((n, desc, name, state, group, veg, len(cols) == 5))
    return rows


def main(sr):
    by_desc = {}
    for f in csv.DictReader(open(sr / "food.csv", newline="")):
        by_desc.setdefault(f["description"], []).append(f["fdc_id"])
    rows = curated()
    missing = [r for r in rows if len(by_desc.get(r[1], [])) != 1]
    for r in missing:
        print(f"foods.tsv:{r[0]}: no single food is described as {r[1]!r}", file=sys.stderr)
    if missing:
        sys.exit(1)
    ids = {by_desc[r[1]][0] for r in rows}
    values = {}
    for v in csv.DictReader(open(sr / "food_nutrient.csv", newline="")):
        key = NUTRIENTS.get(v["nutrient_id"])
        if key and v["fdc_id"] in ids:
            values.setdefault(v["fdc_id"], {})[key] = float(v["amount"])
    seen, foods, gaps = set(), [], []
    for n, desc, name, state, group, veg, ultra in rows:
        fdc = by_desc[desc][0]
        if (name, state) in seen:
            sys.exit(f"foods.tsv:{n}: {name} {state} is there twice")
        seen.add((name, state))
        got = values.get(fdc, {})
        if "fiber" not in got and group in NO_FIBER:
            got["fiber"] = 0.0
        lack = [k for k in NUTRIENTS.values() if k not in got]
        if lack:
            gaps.append(f"foods.tsv:{n}: {desc!r} has no {', '.join(lack)}")
            continue
        food = {"id": int(fdc), "name": name}
        if state != "-":
            food["state"] = state
        food["group"] = group
        if veg:
            food["veg"] = veg
        if ultra:
            food["ultra"] = True
        food |= {
            "kcal": round(got["kcal"]),
            "protein": round(got["protein"], 1),
            "fiber": round(got["fiber"], 1),
            "sodium": round(got["sodium"]),
        }
        foods.append(food)
    for g in gaps:
        print(g, file=sys.stderr)
    if gaps:
        sys.exit(1)
    foods.sort(key=lambda f: (f["name"], f.get("state", "")))
    body = ",\n".join(json.dumps(f, ensure_ascii=False, separators=(",", ":")) for f in foods)
    OUT.write_text(f'{{"source":"USDA FoodData Central, SR Legacy (2018-04), CC0","foods":[\n{body}\n]}}\n')
    names = len({f["name"] for f in foods})
    print(f"{len(foods)} rows of {names} foods written to {OUT}")


if __name__ == "__main__":
    if len(sys.argv) != 2:
        sys.exit(__doc__)
    main(Path(sys.argv[1]))
