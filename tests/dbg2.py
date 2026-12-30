import sys, os, threading, http.server, functools
sys.path.insert(0, os.environ['TEMP'] + '/td-browser-tools')
from playwright.sync_api import sync_playwright

handler = functools.partial(http.server.SimpleHTTPRequestHandler, directory=r'F:\1127\treker-dnya')
server = http.server.ThreadingHTTPServer(('127.0.0.1', 0), handler)
threading.Thread(target=server.serve_forever, daemon=True).start()
base = f'http://127.0.0.1:{server.server_port}/'

with sync_playwright() as pw:
    b = pw.chromium.launch(channel='chrome')
    page = b.new_page(viewport={'width': 320, 'height': 844}, reduced_motion='reduce')
    page.goto(base + 'app.html')
    page.locator('#accBackdrop:not([hidden])').wait_for()
    page.evaluate("""() => {
      const data = freshData('empty');
      Object.assign(data.game, {tourDone:1, qdayDay:fmtD(today())});
      ACC.accounts.layout = {profile:{name:'Tester'}, data};
      enterAccount('layout', true);
      S.ui.tab = 'cal'; render();
    }""")
    print('gs:', page.evaluate("""() => {
      const h = document.getElementById('gsHost');
      const ava = h.querySelector('.gs-ava');
      return {cls: h.className, vis: getComputedStyle(h).visibility,
        avaVis: ava ? getComputedStyle(ava).visibility : 'none',
        hRect: h.getBoundingClientRect().height, offW: ava ? ava.offsetWidth : 0};
    }"""))
    print('hero:', page.evaluate("""() => {
      S.ui.tab='today'; render();
      const hero = document.querySelector('.hero');
      const hr = hero.getBoundingClientRect();
      const t = document.getElementById('themeBtn').getBoundingClientRect();
      const ti = document.querySelector('.hero-title').getBoundingClientRect();
      return {hero: [hr.left, hr.right, hr.width], themeBtn: [t.left, t.right], title: [ti.left, ti.right],
        heroScroll: hero.scrollWidth, heroClient: hero.clientWidth, winW: innerWidth};
    }"""))
    print('today cards:', page.evaluate("""() => {
      return [...document.querySelectorAll('#view .card')].map(c => [
        c.className, c.clientWidth, c.scrollWidth,
        c.querySelector('.card-head') ? [c.querySelector('.card-head').clientWidth, c.querySelector('.card-head').scrollWidth] : null
      ]).filter(x => x[2] > x[1] + 2);
    }"""))
    b.close()
