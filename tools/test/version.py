# js/scenes.js must be what build_scenes.py makes from src/scenes/, and sw.js and js/app.js must carry the same VERSION.
import pathlib, re, subprocess, sys
ROOT = pathlib.Path(__file__).resolve().parents[2]
bad = []
js = ROOT / 'js' / 'scenes.js'; before = js.read_bytes()
out = subprocess.run([sys.executable, str(ROOT / 'tools' / 'build_scenes.py')], capture_output=True, text=True).stdout
if 'SKIPPED' in out: bad.append(out.strip())
if js.read_bytes() != before: js.write_bytes(before); bad.append('js/scenes.js is out of date: run python3 tools/build_scenes.py')
v = [re.search(r"VERSION = '([^']+)'", (ROOT / p).read_text()).group(1) for p in ('sw.js', 'js/app.js')]
if v[0] != v[1]: bad.append(f'VERSION differs: sw.js {v[0]}, js/app.js {v[1]}')
print('\n'.join(bad) or f'scenes bundled, version {v[0]}'); sys.exit(1 if bad else 0)
