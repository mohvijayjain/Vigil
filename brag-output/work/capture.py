"""Capture frames of the video page. Usage:
  capture.py stills 1.5 3.0 ...     -> work/stills/t_<t>.png
  capture.py frames                 -> work/frames/f_00000.png ... (660 frames)
"""
import functools, http.server, os, sys, threading
from playwright.sync_api import sync_playwright

HERE = os.path.dirname(os.path.abspath(__file__))
DIST = os.path.join(HERE, 'video', 'dist')
FPS, DURATION = 30, 22

handler = functools.partial(http.server.SimpleHTTPRequestHandler, directory=DIST)
handler.log_message = lambda *a, **k: None
srv = http.server.ThreadingHTTPServer(('127.0.0.1', 0), handler)
threading.Thread(target=srv.serve_forever, daemon=True).start()
url = f'http://127.0.0.1:{srv.server_address[1]}/index.html'

mode = sys.argv[1]
with sync_playwright() as pw:
    browser = pw.chromium.launch(channel='msedge')
    page = browser.new_page(viewport={'width': 1920, 'height': 1080})
    page.goto(url)
    page.wait_for_function('window.ready !== undefined')
    page.evaluate('window.ready')
    page.evaluate('document.fonts.ready')
    if mode == 'stills':
        os.makedirs(os.path.join(HERE, 'stills'), exist_ok=True)
        for s in sys.argv[2:]:
            page.evaluate(f'window.render({float(s)})')
            page.screenshot(path=os.path.join(HERE, 'stills', f't_{float(s):05.2f}.png'))
    else:
        out = os.path.join(HERE, 'frames'); os.makedirs(out, exist_ok=True)
        for i in range(FPS * DURATION):
            page.evaluate(f'window.render({i / FPS})')
            page.screenshot(path=os.path.join(out, f'f_{i:05d}.png'))
    browser.close()
srv.shutdown()
