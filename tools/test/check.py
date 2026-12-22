import sys, asyncio, json
from playwright.async_api import async_playwright
from browser import chrome
import os, pathlib
HERE = pathlib.Path(__file__).resolve().parent; ROOT = HERE.parents[1]  # the repo root (the site)
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path=chrome(),args=['--allow-file-access-from-files'])
        pg=await b.new_page(); errs=[]
        pg.on('pageerror',lambda e: errs.append(str(e)))
        await pg.goto('file://'+str(HERE)+'/check.html')
        ids = sys.argv[1].split(',') if len(sys.argv)>1 and sys.argv[1]!='all' else await pg.evaluate('Object.keys(SCENES)')
        secs = float(sys.argv[2]) if len(sys.argv)>2 else 24
        bad=0; none=[]
        for i in ids:
            try: r=await pg.evaluate(f'check({json.dumps(str(i))},{secs})')
            except Exception as e: print(i,'ERROR',str(e)[:200]); bad+=1; continue
            if r['fails']: bad+=1; print(i, 'FAIL', '; '.join(r['fails']))
            elif r['expects']==0: none.append(i)
            if r.get('notes'): print(i,'note','; '.join(r['notes']))
        print('failing',bad,'of',len(ids),'| no declared expectations:',','.join(map(str,none)))
        if errs: print('page errors',errs[:5])
        await b.close()
        sys.exit(1 if bad or errs else 0)
asyncio.run(main())
