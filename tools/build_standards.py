#!/usr/bin/env python3
"""Build data/standards.json from the K–5 Common Core spreadsheet.

Kindergarten and 1st grade rows become playable levels. Later grades
are not included. A few sheet typos are normalized to the usual standard
codes; the original cell is kept as sheetCode.
"""

import json
import re
import zipfile
import xml.etree.ElementTree as ET
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
XLSX = ROOT / "data" / "math-standards-K5.xlsx"
OUT = ROOT / "data" / "standards.json"

NS = {"m": "http://schemas.openxmlformats.org/spreadsheetml/2006/main"}

DOMAIN_IDS = {
    "Counting & Cardinality": "CC",
    "Operations & Algebraic Thinking": "OA",
    "Operations and Algebraic Thinking": "OA",
    "Number & Operations in Base Ten": "NBT",
    "Number and Operations in Base Ten": "NBT",
    "Number & Operations—Fractions": "NF",
    "Numbers and Operations -- Fractions": "NF",
    "Numbers and Operations—Fractions": "NF",
    "Measurement & Data": "MD",
    "Geometry": "G",
}

# Playable activities for this version. Add a later grade by appending
# the same kind of entry to data/standards.json (grade greater than 1).
PLAY = {
    "K.CC.1": dict(engine="sequence", title="Count on", piece="Path lights", glyph="light", modes=["ones", "tens"], lo=1, hi=100),
    "K.CC.2": dict(engine="sequence", title="Start here", piece="Step stones", glyph="stone", modes=["from"], lo=1, hi=30),
    "K.CC.3": dict(engine="numeral", title="Which number?", piece="Number stones", glyph="stone", min=0, max=20),
    "K.CC.4": dict(engine="count", title="Count the rocks", piece="Counting rope", glyph="rope", min=1, max=10, arrangements=["line"]),
    "K.CC.4a": dict(engine="tapEach", title="Tap each one", piece="Marker flags", glyph="flag", min=3, max=8),
    "K.CC.4b": dict(engine="sameCount", title="Same how many", piece="Twin crates", glyph="crate", min=1, max=9),
    "K.CC.4c": dict(engine="oneMore", title="One more", piece="Extra brick", glyph="brick", min=1, max=9),
    "K.CC.5": dict(engine="howMany", title="How many?", piece="Rock bins", glyph="crate", min=1, max=20, scatterMax=10),
    "K.CC.6": dict(engine="compareGroups", title="More or less", piece="Balance shelf", glyph="shelf", min=1, max=10),
    "K.CC.7": dict(engine="compareNumbers", title="Which is bigger?", piece="Number posts", glyph="gate", digits=1, lo=1, hi=10, symbols=False),
    "K.OA.1": dict(engine="story", title="Put together", piece="Supply hatch", glyph="hatch", min=1, max=5, kinds=["add", "sub"]),
    "K.OA.2": dict(engine="story", title="Story math", piece="Story bench", glyph="bench", min=1, max=10, kinds=["add", "sub"]),
    "K.OA.3": dict(engine="decompose", title="Break apart", piece="Split tank", glyph="tank", min=3, max=10),
    "K.OA.4": dict(engine="makeTen", title="Make ten", piece="Ten-frame tank", glyph="tank", mode="fill"),
    "K.OA.5": dict(engine="equation", title="Facts within 5", piece="Snack locker", glyph="crate", mode="fluency", max=5, dots=True),
    "K.NBT.1": dict(engine="teen", title="Ten and some more", piece="Teen shelter", glyph="shelter", min=11, max=19),
    "K.MD.1": dict(engine="attribute", title="Length or weight", piece="Measure pegs", glyph="ruler"),
    "K.MD.2": dict(engine="length", title="Longer or shorter", piece="Long beam", glyph="beam", mode="compare2"),
    "K.MD.3": dict(engine="sort", title="Sort and count", piece="Sort bins", glyph="crate"),
    "K.G.1": dict(engine="position", title="Where is it?", piece="Marker posts", glyph="flag"),
    "K.G.2": dict(engine="shape", title="Name the shape", piece="Shape windows", glyph="window", mode="name"),
    "K.G.3": dict(engine="shape", title="Flat or solid", piece="Flat panels", glyph="panel", mode="flatSolid"),
    "K.G.4": dict(engine="shape", title="Sides and corners", piece="Corner braces", glyph="brace", mode="parts"),
    "K.G.5": dict(engine="shape", title="Build the shape", piece="Stick frame", glyph="frame", mode="build"),
    "K.G.6": dict(engine="shape", title="Join shapes", piece="Dome panel", glyph="panel", mode="compose"),
    "1.OA.1": dict(engine="story", title="Picture problems", piece="Workshop table", glyph="bench", min=1, max=20, kinds=["add", "sub", "compare"]),
    "1.OA.2": dict(engine="story", title="Three groups", piece="Triple crate", glyph="crate", min=1, max=9, kinds=["three"]),
    "1.OA.3": dict(engine="equation", title="Turn it around", piece="Swap hatch", glyph="hatch", mode="commutative"),
    "1.OA.4": dict(engine="equation", title="What makes it", piece="Missing brick", glyph="brick", mode="missing", style="unknownAddend", max=20),
    "1.OA.5": dict(engine="numberLine", title="Count on", piece="Count-on path", glyph="path", mode="jump", lo=1, hi=20),
    "1.OA.6": dict(engine="equation", title="Make a ten", piece="Ten bridge", glyph="bridge", mode="makeTen"),
    "1.OA.7": dict(engine="equation", title="True or false", piece="Equal-sign bell", glyph="bell", mode="trueFalse"),
    "1.OA.8": dict(engine="equation", title="Find the missing", piece="Mystery bin", glyph="crate", mode="missing", max=20),
    "1.NBT.1": dict(engine="sequence", title="Past 100", piece="Hundred steps", glyph="path", modes=["from"], lo=1, hi=120),
    "1.NBT.2": dict(engine="place", title="Tens and ones", piece="Ten-rods", glyph="rod", mode="blocks", digits=2),
    "1.NBT.2a": dict(engine="place", title="A bundle of ten", piece="Ten bundle", glyph="bundle", mode="bundle"),
    "1.NBT.2b": dict(engine="place", title="Teen numbers", piece="Teen racks", glyph="rack", mode="teens"),
    "1.NBT.2c": dict(engine="place", title="Groups of ten", piece="Ten stacks", glyph="rod", mode="tens"),
    "1.NBT.3": dict(engine="compareNumbers", title="Compare", piece="Compare gate", glyph="gate", digits=2, lo=10, hi=99, symbols=True),
    "1.NBT.4": dict(engine="place", title="Add the tens", piece="Add-on bay", glyph="bay", mode="add"),
    "1.NBT.5": dict(engine="place", title="Ten more", piece="Ten-step ladder", glyph="ladder", mode="tenMore", step=10),
    "1.NBT.6": dict(engine="place", title="Take away tens", piece="Empty racks", glyph="rack", mode="subTens"),
    "1.MD.1": dict(engine="length", title="Order by length", piece="Three beams", glyph="beam", mode="order3"),
    "1.MD.2": dict(engine="length", title="How many units?", piece="Unit tiles", glyph="tile", mode="units"),
    "1.MD.3": dict(engine="clock", title="What time?", piece="Habitat clock", glyph="clock", mode="half"),
    "1.MD.4": dict(engine="graph", title="Read the graph", piece="Data board", glyph="chart", mode="bar", cats=3),
    "1.G.1": dict(engine="shape", title="Real triangles", piece="Shape rule", glyph="frame", mode="define"),
    "1.G.2": dict(engine="shape", title="Make a new shape", piece="Composite wall", glyph="wall", mode="join"),
    "1.G.3": dict(engine="shape", title="Halves and fourths", piece="Shared window", glyph="window", mode="partition", shares=[2, 4]),
}


def col_letters(ref):
    return "".join(ch for ch in ref if ch.isalpha())


def load_rows(path):
    with zipfile.ZipFile(path) as z:
        ss = ET.fromstring(z.read("xl/sharedStrings.xml"))
        strings = []
        for si in ss.findall("m:si", NS):
            strings.append("".join((t.text or "") for t in si.findall(".//m:t", NS)))
        wb = ET.fromstring(z.read("xl/workbook.xml"))
        rels = ET.fromstring(z.read("xl/_rels/workbook.xml.rels"))
        rid_to_target = {rel.attrib["Id"]: rel.attrib["Target"] for rel in rels}
        sheets = []
        for s in wb.findall("m:sheets/m:sheet", NS):
            name = s.attrib.get("name")
            rid = s.attrib.get("{http://schemas.openxmlformats.org/officeDocument/2006/relationships}id")
            target = rid_to_target[rid]
            if not target.startswith("xl/"):
                target = "xl/" + target.lstrip("/")
            root = ET.fromstring(z.read(target))
            rows = []
            for row in root.findall("m:sheetData/m:row", NS):
                cells = {}
                for c in row.findall("m:c", NS):
                    ref = c.attrib.get("r", "")
                    t = c.attrib.get("t")
                    v = c.find("m:v", NS)
                    val = ""
                    if t == "s" and v is not None and v.text:
                        val = strings[int(v.text)]
                    elif v is not None and v.text:
                        val = v.text
                    cells[col_letters(ref)] = val.strip()
                rows.append(cells)
            sheets.append((name, rows))
    return sheets


def clean_statement(text):
    s = re.sub(r"\s+", " ", text).strip()
    replacements = {
        "18=1-+9": "18 = 10 + 9",
        "a and expanded": "and expanded",
        "addition a and subtraction": "addition and subtraction",
        ">m =": ">, =",
        "two-0dimensional": "two-dimensional",
        "Interpret the produce": "Interpret the product",
        "pat based": "part based",
        "an generate": "and generate",
        "does you answer": "does your answer",
    }
    for a, b in replacements.items():
        s = s.replace(a, b)
    return s


def canonical(raw, domain_id):
    sheet = re.sub(r"\s+", " ", raw).strip()
    compact = sheet.replace(" ", "").rstrip(".")
    compact = re.sub(r"^(\d)([A-Z])", r"\1.\2", compact)
    compact = compact.replace(".MB.", ".MD.")
    if domain_id == "NF" and compact.startswith("5.NBT."):
        compact = "5.NF." + compact[len("5.NBT.") :]
    return sheet, compact


def is_code(value):
    if not value:
        return False
    compact = value.replace(" ", "").rstrip(".")
    return bool(re.match(r"^(K\.[A-Z]+|[0-9](\.[A-Z]+|[A-Z]+))\.[0-9]", compact))


def parse_standards():
    grade_by_sheet = {
        "K12": {"A": 0, "C": 1, "E": 2},
        "345": {"A": 3, "C": 4, "E": 5},
    }
    statement_col = {"A": "B", "C": "D", "E": "F"}
    found = []
    for sheet_name, rows in load_rows(XLSX):
        domain_name = ""
        domain_id = ""
        for cells in rows:
            a = cells.get("A", "")
            if a in DOMAIN_IDS:
                domain_name = a
                domain_id = DOMAIN_IDS[a]
                continue
            if a in ("Kindergarten", "First Grade", "Second Grade", "Third Grade", "Fourth Grade", "Fifth Grade"):
                continue
            for col, grade in grade_by_sheet[sheet_name].items():
                raw = cells.get(col, "")
                if not is_code(raw):
                    continue
                statement = cells.get(statement_col[col], "")
                if not statement:
                    continue
                sheet_code, code = canonical(raw, domain_id)
                found.append(
                    {
                        "code": code,
                        "sheetCode": sheet_code if sheet_code.replace(" ", "") != code else code,
                        "grade": grade,
                        "domain": domain_label(domain_id),
                        "domainId": domain_id,
                        "statement": clean_statement(statement),
                    }
                )
    # De-dupe by code, preserving first sighting (sheet order).
    seen = set()
    ordered = []
    for row in found:
        if row["code"] in seen:
            continue
        seen.add(row["code"])
        ordered.append(row)
    domain_order = {"CC": 0, "OA": 1, "NBT": 2, "NF": 3, "MD": 4, "G": 5}
    # This version plays kindergarten, then 1st grade. Sheet columns also
    # hold later grades; those rows are left out.
    kept = [row for row in ordered if row["grade"] <= 1]
    return sorted(
        kept,
        key=lambda row: (row["grade"], domain_order[row["domainId"]], ordered.index(row)),
    )


def domain_label(domain_id):
    return {
        "CC": "Counting & Cardinality",
        "OA": "Operations & Algebraic Thinking",
        "NBT": "Number & Operations in Base Ten",
        "NF": "Number & Operations—Fractions",
        "MD": "Measurement & Data",
        "G": "Geometry",
    }[domain_id]


def main():
    rows = parse_standards()
    playable_codes = set(PLAY)
    found_codes = {r["code"] for r in rows}
    missing = sorted(playable_codes - found_codes)
    if missing:
        raise SystemExit("Playable codes missing from the sheet: " + ", ".join(missing))

    early = [r for r in rows if r["grade"] <= 1]
    early_codes = {r["code"] for r in early}
    extra = sorted(playable_codes - early_codes)
    uncovered = sorted(early_codes - playable_codes)
    if extra or uncovered:
        raise SystemExit(f"K–1 map mismatch. extra={extra} uncovered={uncovered}")

    levels = []
    for row in rows:
        play = PLAY.get(row["code"])
        level = {
            "order": 0,
            "code": row["code"],
            "sheetCode": row["sheetCode"],
            "grade": row["grade"],
            "gradeLabel": ["Kindergarten", "1st grade", "2nd grade", "3rd grade", "4th grade", "5th grade"][row["grade"]],
            "domain": row["domain"],
            "domainId": row["domainId"],
            "statement": row["statement"],
            "playable": play is not None,
            "rounds": 4 if play else 0,
        }
        if play:
            activity = dict(play)
            level["title"] = activity.pop("title")
            level["piece"] = activity.pop("piece")
            level["glyph"] = activity.pop("glyph")
            level["activity"] = activity
        else:
            level["title"] = row["code"]
            level["piece"] = None
            level["glyph"] = None
            level["activity"] = None
        levels.append(level)

    # Levels already in the file for a later grade stay put, so adding
    # 2nd–5th grade is new objects in standards.json, not a change to the app.
    if OUT.exists():
        previous = json.loads(OUT.read_text(encoding="utf-8")).get("levels", [])
        have = {level["code"] for level in levels}
        levels.extend(item for item in previous if item.get("grade", 0) > 1 and item.get("code") not in have)
    for index, level in enumerate(levels, start=1):
        level["order"] = index

    payload = {
        "source": "Common Core kindergarten and 1st grade standards from data/math-standards-K5.xlsx. Add later grades as more objects in levels; the app does not hard-code the grade list.",
        "premise": "Kepler and Comet build a habitat on Mars. Every piece is earned by solving math.",
        "roundsPerLevel": 4,
        "levelCount": len(levels),
        "playableCount": sum(1 for lv in levels if lv["playable"]),
        "levels": levels,
    }
    OUT.write_text(json.dumps(payload, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
    by_grade = {}
    for lv in levels:
        by_grade.setdefault(lv["gradeLabel"], {"n": 0, "play": 0, "domains": {}})
        by_grade[lv["gradeLabel"]]["n"] += 1
        by_grade[lv["gradeLabel"]]["play"] += int(lv["playable"])
        by_grade[lv["gradeLabel"]]["domains"].setdefault(lv["domain"], []).append(lv["code"])
    print(f"wrote {OUT} levels={len(levels)} playable={payload['playableCount']}")
    for label, info in by_grade.items():
        print(f"  {label}: {info['n']} ({info['play']} playable)")
        for domain, codes in info["domains"].items():
            print(f"    {domain}: {len(codes)} {codes[0]}–{codes[-1]}")


if __name__ == "__main__":
    main()
