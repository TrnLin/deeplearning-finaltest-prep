"""Build both standalone pages offline with Python 3.10+."""
from pathlib import Path
import argparse
import builtins
import zipfile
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
    12: "2–3 3–11 7–14 15–16 17–20 19–20 21–22",
    13: "2 3–8 9–13 14–18 19–22 23–24 25–30",
    14: "2–7 8–11 12–18 14–18 19–23 24–26 27–29 16–29",
}
# Notebook cell numbers include markdown and start at 1, as in the offline reader.
related = {
    2:'7-40 42-50 58-79 - - 104-110 104-105 107-108 90-113',
    3:'2-4 12-33 35-45 51-80 85-119 124-132 135-144',
    4:'8-31 19-22 36-67 72-80 77-92',
    5:'11-15 11-15 - 29-38 45-56',
    7:'9-28 29-42 45-51 54-67 72-85 88-107',
    8:'7-10 7-8 15-16 7-16 20-39 41-45 48-62 57-65 37-65',
    9:'8-10 8-10 8-10 18-18 18-18 18-19 -',
    10:'7-15 17-27 29-32 34-50 42-49',
    11:'10-13 10-15 17-22 17-17 19-22 25-41',
    12:'23-25 11-23 23-30 32-34 32-36 35-36 38-42',
    13:'8-13 15-18 20-27 29-34 27-34 39-39 37-41',
    14:'8-27 29-40 42-62 49-62 64-74 77-79 81-90 54-90',
    15:'8-23 26-41 45-47 45-56 45-47 60-71',
    16:'8-24 26-41 44-67 52-60 71-75 77-79 83-85',
    17:'10-17 10-17 20-24 26-29 29-36 38-46',
    18:'9-18 15-18 - - - - 41-45'
}
# Cross-links for lessons which revisit an earlier section, or span several topics.
focus = dict(linear=[16], activation=[8], catruns=[16,17,20,21,22],
             camcalc=[11,12,13,14,15], gru=[16], gates=[12,13],
             textruns=[12,13,15,17,19], multihead=[12,13,14],
             instruct=[13], lora=[14], rag=[20], ensemble=[9])
context = {
    'momentum': 'SGD baseline only. Compare these updates with the velocity recurrence in the lesson.',
    'matching': 'Display and score filtering only. Use tutorial pp. 19–20 for one-to-one evaluation.',
    'tfidf': 'Multi-hot baseline. The TF-IDF calculation extends the discussion on tutorial p. 14.',
    'rlhf': 'Chatbot inference and a false-premise test. Preference training is covered in the book.',
    'rag': 'Image prompting example. The retrieval pipeline is in the RAG book section.',
    'ensemble': 'These cells select candidates. See the model ensembling section for prediction blending.'
}
operations = {
    'bn': 'BatchNormalization(', 'separable': 'SeparableConv2D(', 'gru': 'layers.GRU(',
    'letter': 'ImageConverter.from_preset(', 'yolo': 'class_array[', 'window': 'targets=temperature[delay:', 'cbow': 'cbow_embedding',
    'shift': 'activation="softmax"', 'tune': 'conv_base.trainable', 'linear': 'GradientTape('
}
followups = {}
for line in read('followups.txt').splitlines():
    if line:
        key, q, a = line.split('|')
        assert key not in followups and q.endswith('?') and a, key
        followups[key] = dict(q=q, a=a)
reader = json.loads(read('reader.json'))
page_counts = {8:24, 9:8, 10:23, 11:20, 12:22, 13:30, 14:29}
notebook_sizes = {2:113,3:144,4:93,5:56,7:107,8:65,9:20,10:51,11:41,
                  12:42,13:42,14:90,15:72,16:86,17:46,18:45}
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
    for mapping in (related, tutorial):
        if n in mapping:
            assert len(mapping[n].split()) == len(lines)//3, (n, 'incorrect number of ranges')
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
        refs=list(dict.fromkeys([sections[k] for k in focus.get(key, [])] + (refs or [sections[end]])))
        steps=[s.split('~') for s in lines[j+1].split('|')]
        assert len(steps)==3 and all(len(step)==2 for step in steps)
        item=lines[j+2].split('|')
        assert len(item)==5 or len(item)==3 and item[1][0] in '=>', key
        lesson=dict(id=key, title=title, q=question, a=answer, steps=steps, check=item,
                    refs=refs, follow=followups[key], j=j//3, n=n)
        if n in related:
            pair = related[n].split()[j//3]
            if pair != '-':
                start,stop=map(int,pair.split('-'))
                assert 1 <= start <= stop <= notebook_sizes[n], key
                code = '\n'.join(s for k,_,s in c['cells'] if start <= k <= stop)
                assert code and operations.get(key, '') in code, key
                if key in context:
                    lesson['context'] = context[key]
                lesson['range']=[start,stop]
        if n in tutorial:
            lesson['pages']=tutorial[n].split()[j//3].strip('-')
            if lesson['pages']:
                pages = list(map(int,lesson['pages'].split('–')))
                assert 1 <= pages[0] <= pages[-1] <= page_counts[n], key
        c['lessons'].append(lesson)
    assert covered == set(sections), (n,sections.keys()-covered)
    notes = reader.pop(str(n), {})
    assert set(notes) <= {str(cell[0]) for cell in c.get('cells', [])}, n
    if notes:
        c['notes'] = notes
    for cell in c.get('cells', []):
        cell.append(syntax_spans(cell[2]))
assert not reader and ids == followups.keys()
assert (set(focus) | set(context) | set(operations)) <= ids
assert all('range' in lesson for c in book for lesson in c['lessons']
           if lesson['id'] in context or lesson['id'] in operations)
print(len(ids), "lessons,", sum(len(set(ref for l in c["lessons"] for ref in l["refs"])) for c in book),
      "source headings,",sum(len(c.get("cells",[])) for c in book),"notebook cells")
parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument('--zip', action='store_true', help='Also package the private offline edition with all eight PDFs')
args = parser.parse_args()
private_pages = {}
for quiz in [False,True]:
    mode = "quiz" if quiz else "guide"
    title = "Practice room" if quiz else "Visual guide"
    path = "quiz.html" if quiz else "index.html"
    if quiz:
        for c in book:
            c.pop("cells",None)
            c.pop("notes",None)
    code = f"const quiz={encode(quiz)}, book={encode(book)}, licenseText={encode(sources['license'])};\n"
    code += read("shared.js")+"\n"+("" if quiz else read('labs.js'))+"\n"+read(mode+".js")
    html=f"""<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>{title} · Deep learning</title>
<style>{read('style.css')}</style></head>
<body><header id="bar"></header><main id="app"></main>
<dialog id="modal"></dialog><noscript>Enable JavaScript for the interactive lessons and practice exercises.</noscript>
<script>const bundledPDFs=false;\n{code}</script></body></html>"""
    (ROOT/path).write_text(html,encoding='utf8')
    if args.zip:
        private_pages[path] = html.replace('const bundledPDFs=false;', 'const bundledPDFs=true;', 1)

if args.zip:
    pdfs = [ROOT/'references'/f'{n:02}.pdf' for n in page_counts]
    pdfs.append(ROOT/'references'/'exam.pdf')
    for pdf in pdfs:
        data = pdf.read_bytes() if pdf.is_file() else b''
        if not data.startswith(b'%PDF-') or b'%%EOF' not in data[-1024:]:
            parser.error(f'Missing or invalid course PDF: {pdf}')
    with zipfile.ZipFile(ROOT/'COSC3007-study.zip', 'w', zipfile.ZIP_DEFLATED) as bundle:
        for path, html in private_pages.items():
            bundle.writestr(path, html)
        for path in [ROOT/'README.md', *pdfs]:
            bundle.write(path, path.relative_to(ROOT))
