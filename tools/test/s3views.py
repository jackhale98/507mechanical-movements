# Screenshots of 3D views: python3 s3views.py ids angs cams out.png [W H]
#   ids "26,31"  angs "0,0.4,1.3"  cams "0.75,1.05;-0.9,1.35;2.4,0.6,2.5,12,3,0" (th,ph[,zoom[,cx,cy,cz]] separated by ;)
import asyncio, subprocess, time, sys, json, socket
from playwright.async_api import async_playwright
from browser import chrome
import os, pathlib
HERE = pathlib.Path(__file__).resolve().parent; ROOT = HERE.parents[1]  # the repo root (the site)
def free_port():
    with socket.socket() as so: so.bind(('127.0.0.1', 0)); return so.getsockname()[1]
PORT = free_port()
async def main():
    ids = [int(x) for x in sys.argv[1].split(',')]; angs = [float(x) for x in sys.argv[2].split(',')]
    cams = [[float(v) for v in c.split(',')] for c in sys.argv[3].split(';')]; out = sys.argv[4]
    W, H = (int(sys.argv[5]), int(sys.argv[6])) if len(sys.argv) > 6 else (300, 240)
    srv = subprocess.Popen(['python3', '-m', 'http.server', str(PORT), '--bind', '127.0.0.1'], cwd=str(ROOT), stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL); time.sleep(.8)
    try:
        async with async_playwright() as p:
            b = await p.chromium.launch(executable_path=chrome(), args=['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--disable-background-networking', '--disable-sync', '--no-first-run', '--disable-component-update'])
            pg = await b.new_page(viewport={'width': 2400, 'height': 2400}); errs = []
            pg.on('pageerror', lambda e: errs.append(str(e)))
            await pg.goto(f'http://localhost:{PORT}/tools/test/s3views.html'); await pg.wait_for_function('window.ready')
            w, h = await pg.evaluate(f'views({json.dumps(ids)}, {json.dumps(angs)}, {json.dumps(cams)}, {W}, {H})')
            await pg.locator('#out').screenshot(path=out)
            if errs: print(errs[:5])
            await b.close()
    finally: srv.terminate()
asyncio.run(main())
