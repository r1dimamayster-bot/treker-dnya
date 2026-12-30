import sys, os, threading, http.server, functools
sys.path.insert(0, os.environ['TEMP'] + '/td-browser-tools')
from playwright.sync_api import sync_playwright
from pathlib import Path

handler = functools.partial(http.server.SimpleHTTPRequestHandler, directory=r'F:\1127\treker-dnya')
server = http.server.ThreadingHTTPServer(('127.0.0.1', 0), handler)
threading.Thread(target=server.serve_forever, daemon=True).start()
base = f'http://127.0.0.1:{server.server_port}/'

dbg = """root => {
  const out = [];
  for (const sel of ['#themeBtn', '.hero-title', '#heroSub']) {
    const el = document.querySelector(sel);
    if (!el) continue;
    const r = el.getBoundingClientRect();
    const hero = document.querySelector('.hero').getBoundingClientRect();
    out.push([sel, Math.round(r.left), Math.round(r.right), 'hero', Math.round(hero.left), Math.round(hero.right),
      'clip', getComputedStyle(document.querySelector('.hero')).overflowX]);
  }
  const cw = [];
  for (const c of document.querySelectorAll('#view .card'))
    if (c.scrollWidth > c.clientWidth + 2) cw.push([c.className.slice(0, 40), c.clientWidth, c.scrollWidth,
      c.querySelector('.card-head') ? c.querySelector('.card-head').scrollWidth + '/' + c.querySelector('.card-head').clientWidth : '-']);
  return { elems: out, cards: cw, win: innerWidth, panelW: document.querySelector('.panel').clientWidth,
    heroW: document.querySelector('.hero').clientWidth };
}"""

with sync_playwright() as pw:
    b = pw.chromium.launch(channel='chrome')
    page = b.new_page(reduced_motion='reduce')
    page.route('https://**/*', lambda route: route.abort())
    page.goto(base + 'app.html')
    page.locator('#accBackdrop:not([hidden])').wait_for()
    page.evaluate("""() => {
      const data = freshData('empty');
      Object.assign(data.game, {tourDone:1, qdayDay:fmtD(today()), theme:'dark'});
      ACC.accounts.layout = {profile:{name:'Tester'}, data};
      enterAccount('layout', true);
    }""")
    page.set_viewport_size({'width': 320, 'height': 844})
    page.evaluate("S.ui.tab='today'; render()")
    print(page.locator('.panel').evaluate(dbg))
    b.close()
