# Merge an agent's group file (app/js/scenes-*.js) into one-file-per-movement sources: src/scenes/NNN.js.
# Each S[n] block becomes its own file, carrying only the group's top-level helpers it uses (followed transitively).
import re, sys, os
path = sys.argv[1]
lines = open(path).read().split('\n')
start = next(i for i, l in enumerate(lines) if "'use strict'" in l) + 1
end = max(i for i, l in enumerate(lines) if l.startswith('})();'))
body = lines[start:end]
def braces(l):
    l = re.sub(r"'(?:\\.|[^'\\])*'|\"(?:\\.|[^\"\\])*\"|`(?:\\.|[^`\\])*`", "''", l); l = re.sub(r"//.*$", "", l)
    return l.count('{') - l.count('}') + l.count('(') - l.count(')') + l.count('[') - l.count(']')
items, i, pend = [], 0, []   # items: ('scene', n, text) | ('def', names, text)
while i < len(body):
    l = body[i]
    if not l.strip(): i += 1; continue
    if l.startswith('  //') or l.startswith('  /*'):
        blk = [l]
        if l.startswith('  /*') and '*/' not in l:
            while '*/' not in body[i]: i += 1; blk.append(body[i])
        pend += blk if blk[0] is not l or len(blk) > 1 else [l]; i += 1; continue
    blk = [l]; bal = braces(l); i += 1
    while bal > 0 or not blk[-1].rstrip().endswith((';', '}')):
        if i >= len(body): break
        blk.append(body[i]); bal += braces(body[i]); i += 1
    text = '\n'.join(pend + blk); pend = []
    m = re.match(r'^  S\[(\d+)\] = ', l)
    if m: items.append(('scene', int(m.group(1)), text)); continue
    names = re.findall(r'^  (?:const|let|function)\s+(?:\{([^}]*)\}|(\w+))', l)
    nm = []
    for a, b in names: nm += [x.split(':')[-1].strip() for x in a.split(',')] if a else [b]
    if l.startswith('  const K = '): nm = ['K', 'S']
    for extra in re.findall(r',\s*(\w+)\s*=', l if not l.startswith('  const {') else ''): nm.append(extra)
    items.append(('def', [x for x in nm if x], text))
defs = [it for it in items if it[0] == 'def']
def need(text, seen):
    out = []
    for d in defs:
        if d in seen: continue
        if any(re.search(r'(?<![\w.$])' + re.escape(n) + r'\b', text) for n in d[1]): seen.append(d); out.append(d)
    for d in list(out): out += need(d[2], seen)
    return out
done = []
for it in items:
    if it[0] != 'scene': continue
    n, text = it[1], it[2]
    seen = []; deps = need(text, seen)
    deps = [d for d in defs if d in deps]  # keep original order
    hdr = f"/* No. {n}. Merged from {os.path.basename(path)}. Shared helpers come from src/scenes/kit.js through window.SceneKit. */\n(function () {{\n  'use strict';\n"
    if not any('K' in d[1] for d in deps): hdr += "  const K = window.SceneKit, S = K.S;\n"
    open(f'src/scenes/{n:03d}.js', 'w').write(hdr + '\n'.join(d[2] for d in deps) + ('\n' if deps else '') + text + '\n})();\n')
    done.append(n)
print('merged', done)
