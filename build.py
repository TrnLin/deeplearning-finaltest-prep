"""Build both standalone pages offline with Python 3.10+."""
from pathlib import Path
import builtins
import io
import json
import keyword
import tokenize

ROOT = Path(__file__).resolve().parent
def read(name):
    return (ROOT / "src" / name).read_text(encoding='utf8')

def encode(data):
    return json.dumps(data, ensure_ascii=False, separators=(',', ':')).replace('<', r'\u003c')

def syntax_spans(source):
    """Color ranges in the original notebook text, without running the code."""
    starts = [0]
    for line in source.split('\n'):
        starts.append(starts[-1] + len(line) + 1)
    tokens = list(tokenize.generate_tokens(io.StringIO(source).readline))
    spans = []
    depth = 0
    for i, tok in enumerate(tokens):
        row, column = tok.start
        value = tok.string
        if tok.line.startswith(('!', '%')):
            # IPython shell commands and magics are not Python expressions.
            if column == 0:
                start = starts[row-1]
                spans.append((start, start + len(tok.line.split()[0]), 'magic'))
            continue
        if tok.type == tokenize.OP:
            depth += (value == '(') - (value == ')')
            continue
        if tok.type == tokenize.COMMENT:
            kind = 'comment'
        elif tok.type == tokenize.STRING or tokenize.tok_name[tok.type].startswith('FSTRING'):
            kind = 'string'
        elif tok.type == tokenize.NUMBER or value in ('True', 'False', 'None'):
            kind = 'literal'
        elif tok.type == tokenize.NAME:
            before = tokens[i-1].string if i else ''
            after = tokens[i+1].string
            if keyword.iskeyword(value) or value in ('self', 'cls'):
                kind = 'keyword'
            elif depth and after == '=':
                kind = 'argument'
            elif before == 'class' or (value[0].isupper() and after == '('):
                kind = 'class'
            elif before in ('def', '@') or after == '(' or (before != '.' and value in vars(builtins)):
                kind = 'function'
            elif before == '.':
                kind = 'property'
            else:
                continue
        else:
            continue
        spans.append((starts[row-1] + column, starts[tok.end[0]-1] + tok.end[1], kind))
    return spans

tutorial = {
    8: "1–4 5 6–7 4–7 8–13 14–17 18–23 24 13–24",
    9: "2 2–3 2 3–4 4–5 5–8 -",
    10: "2–11 12–14 15–17 18–23 18–22",
    11: "1–2 2–4 5–6 6 7–10 11–20",
    12: "2–3 3–6 7–14 15–16 17–20 19–20 21–22",
    13: "2 3–8 9–13 14–18 19–22 23–24 25–30",
    14: "2–7 8–11 12–18 14–18 19–23 24–26 27–29 16–29",
}
# Notebook cell numbers include markdown and start at 1, as in the offline reader.
related = {
    2:'7-40 42-50 58-79 - - 104-110 104-105 107-108 90-113',
    3:'2-4 12-33 35-45 51-80 85-119 124-132 135-144',
    4:'8-31 19-22 36-67 72-80 82-92',
    5:'11-15 11-15 - 29-38 45-56',
    7:'9-28 29-42 45-51 54-67 72-85 88-107',
    8:'7-10 7-8 15-16 7-16 20-39 41-45 48-62 57-65 37-65',
    9:'8-10 8-10 8-10 14-14 14-14 14-19 -',
    10:'7-15 17-27 29-32 34-50 42-49',
    11:'10-13 10-15 17-22 17-17 19-22 25-42',
    12:'23-25 11-21 23-30 32-34 32-36 35-36 38-42',
    13:'8-13 15-18 20-27 29-34 27-34 31-34 37-42',
    14:'8-27 29-40 42-62 49-62 64-74 77-79 81-90 54-90',
    15:'8-23 26-41 45-47 45-56 45-47 60-71',
    16:'8-24 26-41 44-67 52-60 71-74 77-79 83-85',
    17:'10-17 10-17 20-24 26-29 29-36 38-46',
    18:'9-18 15-18 - - - - 41-45'
}
sources = json.loads(read('sources.json'))
book = sources['chapters']
parts = [chunk.strip() for chunk in read('lessons.txt').strip().split('\n#')]
assert len(book) == len(parts) == 20
ids = set()
for n, (c, data) in enumerate(zip(book, parts), 1):
    head, *lines = data.splitlines()
    c['short'], c['goal'] = head.lstrip('#').split('|')
    c['n'] = n
    c['lessons'] = []
    sections = {int(i):slug for i,slug in c.pop('sections').items()}
    covered = set()
    assert len(lines) % 3 == 0
    for j in range(0,len(lines),3):
        end, key, title, question, answer = lines[j].split('|')
        assert key not in ids
        ids.add(key)
        end=int(end)
        refs=[slug for i,slug in sections.items() if i<=end and i not in covered]
        covered.update(i for i in sections if i<=end)
        steps=[s.split('~') for s in lines[j+1].split('|')]
        assert len(steps)==3 and all(len(step)==2 for step in steps)
        item=lines[j+2].split('|')
        assert len(item)==5 or len(item)==3 and item[1][0] in '=>', key
        lesson=dict(id=key, title=title, q=question, a=answer, steps=steps, check=item,
                    refs=refs or [sections[end]], j=j//3, n=n)
        if n in related:
            pair = related[n].split()[j//3]
            if pair != '-':
                start,stop=map(int,pair.split('-'))
                assert any(start<=k<=stop for k,_,_ in c['cells'])
                lesson['range']=[start,stop]
        if n in tutorial:
            lesson['pages']=tutorial[n].split()[j//3].strip('-')
        c['lessons'].append(lesson)
    assert covered == set(sections), (n,sections.keys()-covered)
    for cell in c.get('cells', []):
        cell.append(syntax_spans(cell[2]))
print(len(ids), "lessons,", sum(len(set(ref for l in c["lessons"] for ref in l["refs"])) for c in book),
      "source headings,",sum(len(c.get("cells",[])) for c in book),"notebook cells")
for quiz in [False,True]:
    mode = "quiz" if quiz else "guide"
    title = "Practice room" if quiz else "Visual guide"
    path = "quiz.html" if quiz else "index.html"
    if quiz:
        for c in book:
            c.pop("cells",None)
    code = f"const quiz={encode(quiz)}, book={encode(book)}, licenseText={encode(sources['license'])};\n"
    code += read("shared.js")+"\n"+("" if quiz else read('labs.js'))+"\n"+read(mode+".js")
    html=f"""<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>{title} · Deep learning</title>
<style>{read('style.css')}</style></head>
<body><header id="bar"></header><main id="app"></main>
<dialog id="modal"></dialog><noscript>Enable JavaScript for the interactive lessons and practice exercises.</noscript>
<script>{code}</script></body></html>"""
    (ROOT/path).write_text(html,encoding='utf8')

