# Open every animated movement's page in a phone-sized browser and report page errors (regression test for the app itself)
import asyncio, subprocess, time, sys, json
from playwright.async_api import async_playwright
from browser import chrome
import os, pathlib
HERE = pathlib.Path(__file__).resolve().parent; ROOT = HERE.parents[1]  # the repo root (the site)
root=str(ROOT)
async def main():
    srv=subprocess.Popen(['python3','-m','http.server','8785','--bind','127.0.0.1'],cwd=root,stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL); time.sleep(.8)
    try:
      async with async_playwright() as p:
        b=await p.chromium.launch(executable_path=chrome())
        ctx=await b.new_context(viewport={'width':390,'height':844},is_mobile=True,has_touch=True)
        pg=await ctx.new_page(); errs=[]; cur=[0]
        pg.on('pageerror',lambda e: errs.append((cur[0],str(e)[:120])))
        await pg.goto('http://localhost:8785/#list'); await pg.wait_for_timeout(800)
        ids=await pg.evaluate('Object.keys(SCENES).map(Number)')
        for n in ids:
            cur[0]=n; await pg.evaluate(f"location.hash='#no-{n}'"); await pg.wait_for_timeout(350)
            blank=await pg.evaluate("(()=>{const c=document.getElementById('cv'); if(!c) return 'no canvas'; const g=c.getContext('2d'); const d=g.getImageData(0,0,c.width,c.height).data; let ink=0; for(let i=0;i<d.length;i+=40) if(d[i+3]>0) ink++; return ink<20?'blank':''})()")
            if blank: errs.append((n,blank))
        print('pages',len(ids),'problems',len(errs)); [print(e) for e in errs[:30]]
        await b.close()
    finally: srv.terminate()
asyncio.run(main())
