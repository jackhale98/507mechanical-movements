# 507 Mechanical Movements, offline edition

A static web app: no build step, no server code. Put these files on any https host
(GitHub Pages, Netlify, Cloudflare Pages) and open the address on your phone. After the
first visit it works fully offline and can be added to the home screen as an app.

## Hosting on GitHub Pages
1. Create a repository and upload everything in this folder to its root.
2. Settings → Pages → Deploy from a branch → `main`, folder `/ (root)`.
3. Open `https://<you>.github.io/<repo>/` on your phone, then "Add to Home Screen".

To test locally: `python3 -m http.server` in this folder, then open http://localhost:8000.

## Updating
- `js/data.js`: all 507 entries (number, title, summary, family, motion tags, Brown's 1868 text where transcribed).
- `js/scenes.js`: the animations. Each is `S[number] = m => { ... }`, built with the helpers in `js/mech.js`
  (gears, racks, belts, pulleys, cranks, bars, sliders, pin-in-slot, scripted cams). Add one and it appears as animated.
- After changing any file, bump `VERSION` in `sw.js` so installed copies pick up the change.

## Credits and licences
- Henry T. Brown, *Five Hundred and Seven Mechanical Movements* (1868): public domain. The 1868 text shown is
  machine-read from a scan and may contain misreadings. Titles and summaries are new paraphrases.
- Planck.js (2D physics, a port of Box2D): MIT licence.
- Barlow, Barlow Condensed, Source Serif 4: SIL Open Font Licence 1.1.
- Nothing is copied from 507movements.com.
