"""Write generated/fdc-foods.json: the foods of scripts/fdc/foods.tsv with their nutrients per 100 g.

Reads the CSV files of USDA FoodData Central, SR Legacy (April 2018), public domain (CC0).
Usage: python3 -I scripts/fdc/table.py <SR Legacy CSV directory>

Every row of foods.tsv must match one food by its exact description, or nothing is written.
A food of animal origin with no fiber row has none: SR Legacy leaves the row out. Another food with
no fiber row takes it from fiber.tsv, which names the table it comes from, and the row carries that
credit as fiberFrom.
A row gets one portion that is a piece (a medium apple, a slice, a fillet), the medium size first,
when food_portion.csv has one that PIECES names. Cups, spoons and weights are left out.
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
SOURCE = "USDA FoodData Central, SR Legacy (2018-04), CC0. A row with fiberFrom takes its fiber from the table it names."
NO_FIBER = {"dairy", "redMeat", "poultry", "fish", "egg", "processedMeat", "fat"}

# The first word of a portion's modifier, and what the app calls that piece.
PIECES = {
    "medium": "una unidad mediana", "large": "una unidad grande", "small": "una unidad chica",
    "fruit": "una unidad", "unit": "una unidad", "piece": "una pieza", "slice": "una feta o rodaja",
    "leaf": "una hoja", "head": "una cabeza", "fillet": "un filete", "steak": "un bife",
    "stalk": "un tallo", "spear": "un espárrago", "pepper": "una unidad", "breast": "una pechuga",
    "thigh": "un muslo", "drumstick": "una pata", "chop": "una costeleta", "clove": "un diente",
    "tortilla": "una tortilla", "croissant": "una medialuna", "muffin": "una unidad",
    "ear": "una mazorca", "leek": "un puerro", "beet": "una remolacha", "eggplant": "una berenjena",
    "artichoke": "un alcaucil", "mushroom": "un hongo", "bunch": "un atado", "link": "una unidad",
    "cookie": "una galletita", "cracker": "una galletita", "doughnut": "una unidad",
    "melon": "un melón", "wedge": "una tajada", "date": "un dátil", "bar": "una barra",
    "stick": "una barra", "pat": "un trozo", "tomato": "un tomate", "onion": "una cebolla",
    "potato": "una papa", "egg": "un huevo", "squash": "un zapallo", "sprig": "una ramita",
    "roll": "un pan", "bagel": "una unidad", "pita": "una unidad", "frank": "una salchicha", "avocado": "una palta",
}

# Pieces that are a part of the food, not the whole of it in some size.
PARTS = {
    "leaf", "slice", "stalk", "spear", "sprig", "clove", "wedge", "pat", "stick", "piece",
    "fillet", "steak", "breast", "thigh", "drumstick", "chop", "bar",
}


def piece(modifier):
    """
    The app's name for a portion's piece and how much it is preferred, or None for a cup, a spoon or
    a weight. A whole piece is preferred over a part of the food, and a medium one within each.
    """
    word = modifier.lower().replace(",", " ").replace("(", " ").split()
    if not word or {"box", "package", "container", "can"} & set(word):
        return None
    noun = word[0] if word[0] in PIECES else word[0].rstrip("s")
    medium = "medium" in word[:2]
    # "leaf, medium" is a leaf of the lettuce, not a medium lettuce: a part keeps its name.
    if noun in PARTS:
        return PIECES[noun], (0, medium)
    # "Potato medium (2-1/4" to 3-1/4" dia)" is a medium one, like "medium".
    if medium:
        return PIECES["medium"], (1, True)
    if word[0] == "extra" and len(word) > 1 and word[1] == "large":
        return "una unidad muy grande", (1, False)
    name = PIECES.get(noun)
    return None if name is None else (name, (1, False))


def portions(sr, ids):
    """Each food's piece: (name, grams of one), the most preferred one, then the first listed."""
    found = {}
    for r in csv.DictReader(open(sr / "food_portion.csv", newline="")):
        if r["fdc_id"] not in ids:
            continue
        named, amount = piece(r["modifier"]), float(r["amount"] or 0)
        if named is None or amount <= 0:
            continue
        name, rank = named
        grams = float(r["gram_weight"]) / amount
        old = found.get(r["fdc_id"])
        if old is None or rank > old[2]:
            found[r["fdc_id"]] = (name, round(grams), rank)
    return {k: (name, grams) for k, (name, grams, _) in found.items()}


def other_fiber():
    """fiber.tsv: each SR description with its fiber from another table and that table's credit."""
    found = {}
    for n, line in enumerate((HERE / "fiber.tsv").read_text().splitlines(), 1):
        if not line or line.startswith("#"):
            continue
        cols = line.split("\t")
        if len(cols) != 4:
            sys.exit(f"fiber.tsv:{n}: expected 4 columns, got {cols}")
        found[cols[0]] = (float(cols[1]), cols[2])
    return found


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
    pieces = portions(sr, ids)
    other = other_fiber()
    unused = set(other) - {r[1] for r in rows}
    for desc in sorted(unused):
        print(f"fiber.tsv: {desc!r} is not in foods.tsv", file=sys.stderr)
    if unused:
        sys.exit(1)
    seen, foods, gaps = set(), [], []
    for n, desc, name, state, group, veg, ultra in rows:
        fdc = by_desc[desc][0]
        if (name, state) in seen:
            sys.exit(f"foods.tsv:{n}: {name} {state} is there twice")
        seen.add((name, state))
        got = values.get(fdc, {})
        fiber_from = None
        if desc in other:
            if "fiber" in got:
                sys.exit(f"fiber.tsv: {desc!r} has fiber in SR Legacy, so its line goes")
            got["fiber"], fiber_from = other[desc]
        elif "fiber" not in got and group in NO_FIBER:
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
        if fiber_from:
            food["fiberFrom"] = fiber_from
        if fdc in pieces:
            food["piece"], food["pieceGrams"] = pieces[fdc]
        foods.append(food)
    for g in gaps:
        print(g, file=sys.stderr)
    if gaps:
        sys.exit(1)
    foods.sort(key=lambda f: (f["name"], f.get("state", "")))
    body = ",\n".join(json.dumps(f, ensure_ascii=False, separators=(",", ":")) for f in foods)
    OUT.write_text(f'{{"source":"{SOURCE}","foods":[\n{body}\n]}}\n')
    names = len({f["name"] for f in foods})
    print(f"{len(foods)} rows of {names} foods written to {OUT}")


if __name__ == "__main__":
    if len(sys.argv) != 2:
        sys.exit(__doc__)
    main(Path(sys.argv[1]))
