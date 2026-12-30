import sys, os, threading, http.server, functools
sys.stdout.reconfigure(encoding="utf-8")
sys.path.insert(0, os.environ['TEMP'] + '/td-browser-tools')
from playwright.sync_api import sync_playwright

handler = functools.partial(http.server.SimpleHTTPRequestHandler, directory=r'F:\1127\treker-dnya')
server = http.server.ThreadingHTTPServer(('127.0.0.1', 0), handler)
threading.Thread(target=server.serve_forever, daemon=True).start()
base = f'http://127.0.0.1:{server.server_port}/'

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
    print(page.evaluate("""() => {
      const range = document.createRange();
      const out = [];
      for (const sel of ['#themeBtn', '.hero-title', '#heroSub']) {
        const el = document.querySelector(sel);
        const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
        while (walker.nextNode()) {
          range.selectNodeContents(walker.currentNode);
          for (const r of range.getClientRects())
            if (r.width > 1) out.push([sel, walker.currentNode.textContent.trim().slice(0, 20),
              Math.round(r.left * 10) / 10, Math.round(r.right * 10) / 10]);
        }
        out.push([sel + ' EL', '', Math.round(el.getBoundingClientRect().left), Math.round(el.getBoundingClientRect().right)]);
      }
      const hero = document.querySelector('.hero').getBoundingClientRect();
      out.push(['HERO', '', Math.round(hero.left), Math.round(hero.right)]);
      return JSON.stringify(out);
    }"""))
    b.close()
