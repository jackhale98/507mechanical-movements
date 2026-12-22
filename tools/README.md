# Tools

The site is static: the deploy workflow copies `index.html`, `app.css`, `sw.js`, the manifest, `js/`, `fonts/`, `icons/` and `plates/` to GitHub Pages as they are, once the checks below pass. These scripts build one generated file and test the animations.

## Scenes: one file per movement

Each animated movement is `src/scenes/NNN.js` (for example `src/scenes/036.js`). Shared helpers live in `src/scenes/kit.js` and reach the scenes through `window.SceneKit`.

```
python3 tools/build_scenes.py
```

This bundles `kit.js` and every `NNN.js` into `js/scenes.js`, the file the site loads. Never edit `js/scenes.js` by hand. A source file with a syntax error is left out and reported, so one broken file cannot stop every animation.

`tools/merge_group.py js/scenes-xyz.js` splits a file holding several scenes into per-movement source files.

## How a scene says what must be true

Each scene declares what must hold, and the checker measures it while the animation runs:

- `m.rel(label, a, b, k, tol, when)`: b changes k times as much as a. This covers direction and ratio.
- `m.touch(label, fn, tol)`: fn(m) stays within tol of zero. Use it for contact, a pin in its slot, or a belt that doesn't slip.
- `m.still(label, part)`: the part doesn't move.

## Tests

These need Python with Playwright (`pip install playwright`). They use `$CHROME` if it is set, then `/usr/bin/google-chrome`, then the Chromium that `python3 -m playwright install chromium` fetches.

| Command | What it does |
|---|---|
| `python3 tools/test/check.py all 24` | Runs every scene for 24 s. Fails on jams, jumps, separating joints, readouts that throw, and any declaration that doesn't hold. |
| `python3 tools/test/shoot.py 31,36 1,3.5 out.png` | Renders the listed scenes at those times into `out_0.png`, `out_1.png`. |
| `python3 tools/test/plates.py out.png 31 36` | Writes Brown's engravings for those numbers, for comparison. |
| `python3 tools/test/pages.py` | Opens every animated movement's page in a phone-sized browser and reports page errors. Its blank-canvas warnings can be false alarms on scenes that take a moment to build. |
| `python3 tools/test/s3check.py all` | Checks the 3D views (`js/view3d.js`): gears move together at the pitch point, teeth never pass through each other, followers stay on their surfaces, pins stay in their bearings. |
| `python3 tools/test/s3selftest.py` | Tests the 3D checker itself: each case must pass clean and fail when its part is disturbed. |
| `python3 tools/test/version.py` | Checks that `js/scenes.js` matches `src/scenes/`, and that `sw.js` and `js/app.js` carry the same `VERSION`. |
| `python3 tools/test/s3views.py ...` | Renders screenshot grids of the 3D views. |

The deploy workflow runs `version.py`, `check.py all` and `s3check.py all`, and publishes only if they pass.

Before deploying, run `build_scenes.py`, then `check.py all`, then `s3check.py all`. Then raise `VERSION` in both `sw.js` and `js/app.js` so phones pick up the new version.
