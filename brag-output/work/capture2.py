"""Capture frames of the video page. Usage:
  capture.py stills 1.5 3.0 ...     -> work/stills/t_<t>.png
  capture.py frames                 -> work/frames/f_00000.png ... (660 frames)
"""
import functools, http.server, os, sys, threading
from playwright.sync_api import sync_playwright

HERE = os.path.dirname(os.path.abspath(__file__))
DIST = os.path.join(HERE, 'video2', 'dist')
FPS, DURATION = 30, 84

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
    page.evaluate('window.ready.then(()=>1)')
    page.evaluate('document.fonts.ready')
    if mode == 'stills':
        os.makedirs(os.path.join(HERE, 'stills2'), exist_ok=True)
        for s in sys.argv[2:]:
            page.evaluate(f'(async()=>{{window.render({float(s)}); await Promise.all([...document.images].map(i=>i.decode().catch(()=>0)))}})()')
            page.screenshot(path=os.path.join(HERE, 'stills2', f't_{float(s):05.2f}.png'))
    else:
        out = os.path.join(HERE, 'frames2'); os.makedirs(out, exist_ok=True)
        start = int(sys.argv[2]) if len(sys.argv) > 2 else 0
        end = int(sys.argv[3]) if len(sys.argv) > 3 else FPS * DURATION
        for i in range(start, end):
            page.evaluate(f'(async()=>{{window.render({i / FPS}); await Promise.all([...document.images].map(i=>i.decode().catch(()=>0)))}})()')
            page.screenshot(path=os.path.join(out, f'f_{i:05d}.png'))
    browser.close()
srv.shutdown()
