import sys, os, threading, http.server, functools
sys.path.insert(0, os.environ['TEMP'] + '/td-browser-tools')
from playwright.sync_api import sync_playwright

handler = functools.partial(http.server.SimpleHTTPRequestHandler, directory=r'F:\1127\treker-dnya')
server = http.server.ThreadingHTTPServer(('127.0.0.1', 0), handler)
threading.Thread(target=server.serve_forever, daemon=True).start()
base = f'http://127.0.0.1:{server.server_port}/'

with sync_playwright() as pw:
    b = pw.chromium.launch(channel='chrome')
    ctx = b.new_context(viewport={'width': 320, 'height': 844}, reduced_motion='reduce', has_touch=True)
    page = ctx.new_page()
    page.goto(base + 'app.html')
    page.locator('#accBackdrop:not([hidden])').wait_for()
    page.evaluate("""() => {
      const data = freshData('empty');
      Object.assign(data.game, {tourDone:1, qdayDay:fmtD(today()), theme:'dark'});
      ACC.accounts.layout = {profile:{name:'Tester'}, data};
      enterAccount('layout', true);
    }""")
    print('hero:', page.evaluate("""() => {
      const hero = document.querySelector('.hero');
      const hr = hero.getBoundingClientRect();
      const tb = document.getElementById('themeBtn').getBoundingClientRect();
      const ti = document.querySelector('.hero-title').getBoundingClientRect();
      const sub = document.getElementById('heroSub').getBoundingClientRect();
      const rgt = document.querySelector('.hero-rgt');
      return {win: innerWidth, hero: [hr.left, hr.right, hr.width], tb: [tb.left, tb.right],
        title: [ti.left, ti.right], sub: [sub.left, sub.right],
        rgt: rgt ? [rgt.getBoundingClientRect().left, rgt.getBoundingClientRect().right] : null,
        panelW: document.querySelector('.panel').clientWidth};
    }"""))
    print('cards:', page.evaluate("""() => [...document.querySelectorAll('#view .card')].map(c => {
      const h = c.querySelector('.card-head');
      return [c.className.slice(0,30), c.clientWidth, c.scrollWidth,
        h ? [h.clientWidth, h.scrollWidth, [...h.children].map(ch => ch.className.slice(0,18) + ':' + Math.round(ch.getBoundingClientRect().width)).join('|')] : null];
    }).filter(x => x[2] > x[1] + 2)"""))
    b.close()
