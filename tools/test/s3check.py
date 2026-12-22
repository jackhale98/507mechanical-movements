# Numerical check of the 3D views: python3 s3check.py [ids|all] [steps] [label-regex]
# Steps each scene's `ang` over its cycle and evaluates the checks it declares (see s3check.js). Exit code 1 on any failure.
import asyncio, subprocess, time, sys, json, socket
from playwright.async_api import async_playwright
from browser import chrome
import os, pathlib
HERE = pathlib.Path(__file__).resolve().parent; ROOT = HERE.parents[1]  # the repo root (the site)
def free_port():
    with socket.socket() as so: so.bind(('127.0.0.1', 0)); return so.getsockname()[1]
PORT = free_port()
async def main():
    srv = subprocess.Popen(['python3', '-m', 'http.server', str(PORT), '--bind', '127.0.0.1'], cwd=str(ROOT), stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL); time.sleep(.8)
    bad = 0
    try:
        async with async_playwright() as p:
            b = await p.chromium.launch(executable_path=chrome(), args=['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--disable-background-networking', '--disable-sync', '--no-first-run', '--disable-component-update'])
            pg = await b.new_page(); errs = []
            pg.on('pageerror', lambda e: errs.append(str(e))); pg.on('console', lambda m: errs.append(m.text) if m.type == 'error' and '404' not in m.text else None)
            await pg.goto(f'http://localhost:{PORT}/tools/test/s3check.html'); await pg.wait_for_function('window.ready', timeout=60000)
            arg = sys.argv[1] if len(sys.argv) > 1 else 'all'
            ids = await pg.evaluate('S3CHECK.ids') if arg == 'all' else [int(x) for x in arg.split(',')]
            opts = {}
            if len(sys.argv) > 2 and sys.argv[2] != '-': opts['steps'] = int(sys.argv[2])
            if len(sys.argv) > 3: opts['only'] = sys.argv[3]
            for n in ids:
                t0 = time.time()
                try: res = await pg.evaluate(f'S3CHECK.run({n}, {json.dumps(opts)})')
                except Exception as e: print(n, 'ERROR', str(e)[:300]); bad += 1; continue
                nb = sum(not r['pass'] for r in res); bad += nb
                print(f'No. {n}: {len(res) - nb}/{len(res)} pass ({time.time() - t0:.1f} s)')
                for r in res:
                    flag = 'ok  ' if r['pass'] else 'FAIL'
                    extra = '' if r['frames'] else ' (never applied)'
                    print(f"  {flag} {r['kind']:7s} {r['label']}: worst {r['worst']:.4g} (tol {r['tol']}) at ang {r['at']} {r['info']}{extra}")
            if errs: print('page errors', errs[:5])
            await b.close()
    finally: srv.terminate()
    print('FAILED checks:', bad); sys.exit(1 if bad else 0)
asyncio.run(main())
