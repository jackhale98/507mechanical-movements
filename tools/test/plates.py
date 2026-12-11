# usage: plates.py out.png n1 n2 ...   -> sheet of Brown's figures from the page images
import sys, json, subprocess
from PIL import Image, ImageDraw
import os, pathlib
HERE = pathlib.Path(__file__).resolve().parent; ROOT = HERE.parents[1]  # the repo root (the site)
d = json.loads(subprocess.check_output(['node', '-e', "global.window={};require('" + str(ROOT/'js'/'data.js') + "');console.log(JSON.stringify(window.MOVEMENTS.map(m=>[m.n,m.p||0,m.q||null])))"]))
info = {n: (p, q) for n, p, q in d}
out = sys.argv[1]; ns = [int(x) for x in sys.argv[2:]]
cell = 300; cols = 4; rows = (len(ns) + cols - 1) // cols
sheet = Image.new('L', (cols * cell, rows * (cell + 16)), 255); dr = ImageDraw.Draw(sheet)
for i, n in enumerate(ns):
    p, q = info[n]
    if not p: continue
    im = Image.open(f'{ROOT}/plates/p{p:03d}.webp')
    im = im.crop((q[0], q[1], q[0] + q[2], q[1] + q[3])) if q else im
    im.thumbnail((cell - 6, cell - 6))
    x, y = (i % cols) * cell, (i // cols) * (cell + 16)
    sheet.paste(im, (x + 3, y + 3)); dr.text((x + 4, y + cell + 2), str(n), fill=0)
sheet.save(out)
