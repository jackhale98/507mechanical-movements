# Mutation test of the 3D checker: every case must pass clean and fail when its part is disturbed.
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
            b = await p.chromium.launch(executable_path=chrome(), args=['--disable-background-networking', '--no-first-run', '--disable-component-update'])
            pg = await b.new_page(); errs = []; pg.on('pageerror', lambda e: errs.append(str(e)))
            await pg.goto(f'http://localhost:{PORT}/tools/test/s3check.html'); await pg.wait_for_function('window.ready', timeout=60000)
            await pg.add_script_tag(url=f'http://localhost:{PORT}/tools/test/s3selftest.js', type='module'); await pg.wait_for_function('window.SELFTEST', timeout=60000)
            tol = await pg.evaluate('S3CHECK.TOL')
            res = await pg.evaluate('SELFTEST.runAll().map(r => ({...r}))')
            kinds = await pg.evaluate('SELFTEST.cases.map(([n, a, l]) => { const B = S3CHECK.build(n, document.body); const c = B.checks.find(c => c.label === l); return c.tol ?? S3CHECK.TOL[c.kind]; })')
            for r, t in zip(res, kinds):
                good = r['clean'] <= t + 1e-12 and r['broken'] > t
                bad += not good
                print(f"{'ok  ' if good else 'FAIL'} No. {r['n']} {r['label']}: clean {r['clean']:.4g}, broken {r['broken']:.4g} (tol {t})")
            if errs: print(errs[:5])
            await b.close()
    finally: srv.terminate()
    print('self-test failures:', bad); sys.exit(1 if bad else 0)
asyncio.run(main())
