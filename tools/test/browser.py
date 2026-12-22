# Which Chrome the tests drive: $CHROME if set, else an installed Google Chrome, else the Chromium Playwright itself installs.
import os
def chrome():
    for p in (os.environ.get('CHROME'), '/usr/bin/google-chrome', '/opt/pw-browsers/chromium'):
        if p and os.path.exists(p): return p
    return None  # Playwright's own (python3 -m playwright install chromium)
