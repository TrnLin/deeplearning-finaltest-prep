"""Source checks independent of the generated answer keys. No third-party dependencies."""
from pathlib import Path
import csv
import json
import math
import zipfile

root = Path(__file__).resolve().parent

# Recompute each numeric exercise from its inputs, keyed by stable lesson ID.
expected = {
    "tensor": 32*784,
    "batch": math.ceil(101/16),
    "affine": -2+2,
    "descent": 1-.25*(-4),
    "momentum": .8*.5-.1*2,
    "chain": 2*(5-4)*3,
    "linear": .5+1-2,
    "torch": 2-.5,
    "dense": (16+1)*8,
    "activation": .8*(1-.8),
    "regress": 1e5*.32,
    "folds": 480*3/4,
    "regular": 3/(1-.25),
    "metrics": 100*8/(8+12),
    "heads": 2*.3+.5*.8,
    "subclass": 1,
    "callbacks": 100*8/(8+2),
    "kernel": 32*(9*3+1),
    "stride": (14-3)//2+1,
    "pool": 512+1,
    "field": 1+2+1+2*2,
    "catruns": 86.9-78.7,
    "vanish": .5**4,
    "bn": 2*64,
    "separable": 64*(9+64),
    "xception": math.ceil(11/2),
    "patches": (224//16)**2,
    "cam": max(0,.5*2-3),
    "camcalc": (2-1+1)/4,
    "decoder": len({'foreground','background','contour'}),
    "transpose": (4-1)*2+3,
    "mask": 600/(6+2+4),
    "letter": (800-400)/2/800,
    "yolo": 36*96,
    "boxloss": .5*.6**2,
    "iou": 3-1,
    "matching": 100/2,
    "window": (47+12)*6,
    "forecast": sum(abs(x-y) for x,y in zip([10,14,12],[9,12,15]))/3,
    "rnn": (14+8+1)*8,
    "gates": .8*2-.5*.4,
    "gru": .75*.8-.25*.4,
    "birnn": 16*2,
    "tfidf": len([5,1]),
    "sequence": 600*30000,
    "embedding": 30000*64,
    "shift": 101-1,
    "attention": (2+8)/2,
    "causal": sum(range(1,5)),
    "multihead": 8*12**2,
    "bert": 2**2,
    "gpt": 0,
    "lora": 2*512*8,
    "vae": 2+math.exp(0)*(-.5),
    "noise": math.sqrt(1-.6**2),
    "reverse": (1-.8*.5)/.6,
    "slerp": math.hypot(math.cos(math.pi/4),math.sin(math.pi/4)),
    "ensemble": .75*.9+.25*.3,
    "parallel": 4*32,
    "mesh": 1024/4,
    "fuse": math.ceil(100/8),
    "precision": .32/128,
    "quant": round(.36/.1)*.1,
}
lines = (root/"src/lessons.txt").read_text(encoding="utf8").splitlines()
numeric = {lines[i-2].split("|")[1]: float(line.split("|=")[1].split("|")[0])
           for i, line in enumerate(lines) if "|=" in line}
assert numeric.keys() == expected.keys()
for key, value in expected.items():
    assert math.isclose(value, numeric[key]), (key, value, numeric[key])

notes = json.loads((root/"src/reader.json").read_text(encoding="utf8"))
for chapter, cells in notes.items():
    for cell, entry in cells.items():
        assert len(entry) in (1,2) and entry[0].strip()
        if len(entry) == 2:
            compile(entry[1], f"chapter {chapter}, cell {cell}", "exec")

# Verify that the final checklist points to the implemented questions and reader ranges.
with (root/"lesson-audit.csv").open(encoding="utf-8-sig") as f:
    rows = list(csv.DictReader(f))
html = (root/"index.html").read_text(encoding="utf8")
chapters = json.JSONDecoder().raw_decode(html.split(", book=", 1)[1])[0]
lessons = {l["id"]: l for chapter in chapters for l in chapter["lessons"]}
for chapter in chapters:
    annotations = notes.get(str(chapter["n"]), {})
    assert chapter.get("notes", {}) == annotations
    ranges = [l["range"] for l in chapter["lessons"] if "range" in l]
    for cell in annotations:
        assert any(lo <= int(cell) <= hi for lo, hi in ranges), (chapter["n"], cell)
assert len(rows) == len(lessons) == 128
assert len({row["Guide location"] for row in rows}) == len(rows)
for row in rows:
    key = row["Guide location"].removeprefix("index.html#")
    lesson = lessons[key]
    chapter = chapters[lesson["n"]-1]
    assert row["Tutorial pages"] == lesson.get("pages", ""), key
    assert row["Worked example"] == lesson["follow"]["q"], key
    assert row["First book link"] == chapter["url"]+"#"+lesson["refs"][0], key
    assert row["Related notebook cells"] == "–".join(map(str, lesson.get("range", []))), key
    if row["Original category"] == "Source":
        start, stop = lesson["range"]
        assert any(start <= int(n) <= stop for n in chapter["notes"]), key

# The private archive is optional. When built, verify the exact pages and course files.
archive = root/"COSC3007-study.zip"
if archive.is_file():
    with zipfile.ZipFile(archive) as package:
        assert package.testzip() is None
        assert package.read("README.md") == (root/"README.md").read_bytes()
        for name in ["08","09","10","11","12","13","14","exam"]:
            path = f"references/{name}.pdf"
            assert package.read(path) == (root/path).read_bytes(), name
        for page in ["index.html","quiz.html"]:
            standalone = (root/page).read_bytes()
            assert package.read(page) == standalone.replace(
                b"const bundledPDFs=false;", b"const bundledPDFs=true;", 1
            ), f"Rebuild private ZIP after changing {page}"
print(f"{len(numeric)} numeric keys and {sum(map(len, notes.values()))} reader notes checked")
