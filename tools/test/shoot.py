import sys, asyncio
from playwright.async_api import async_playwright
from browser import chrome
import os, pathlib
HERE = pathlib.Path(__file__).resolve().parent; ROOT = HERE.parents[1]  # the repo root (the site)
async def main():
    ids=sys.argv[1].split(','); times=[float(x) for x in sys.argv[2].split(',')]; out=sys.argv[3]
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path=chrome(),args=['--allow-file-access-from-files'])
        pg=await b.new_page(viewport={'width':1240,'height':800},device_scale_factor=1)
        logs=[]; pg.on('console',lambda m: logs.append(m.text) if m.type=='error' else None); pg.on('pageerror',lambda e: logs.append(str(e)))
        await pg.goto('file://'+str(HERE)+'/sheet.html')
        for i,t in enumerate(times):
            await pg.evaluate(f'runSheet({ids!r},{t})')
            await pg.screenshot(path=out.replace('.png',f'_{i}.png'),full_page=True)
        print('errs',await pg.evaluate('errs'),logs[:8])
        await b.close()
asyncio.run(main())
