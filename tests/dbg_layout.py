import sys, os, threading, http.server, functools
sys.path.insert(0, os.environ['TEMP'] + '/td-browser-tools')
from playwright.sync_api import sync_playwright
from pathlib import Path

os.chdir(r'F:\1127\treker-dnya')
handler = functools.partial(http.server.SimpleHTTPRequestHandler, directory=r'F:\1127\treker-dnya')
server = http.server.ThreadingHTTPServer(('127.0.0.1', 0), handler)
threading.Thread(target=server.serve_forever, daemon=True).start()
base = f'http://127.0.0.1:{server.server_port}/'

dbg = """root => {
  const out = [];
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  const range = document.createRange();
  while (walker.nextNode()) {
    const node = walker.currentNode, el = node.parentElement;
    if (!node.textContent.trim() || !el.offsetWidth) continue;
    if (!el.matches('.g-sub,.qt-txt') && !el.closest('.qt-row')) continue;
    range.selectNodeContents(node);
    const rects = [...range.getClientRects()];
    if (!rects.length) continue;
    const chain = [];
    for (let b = el; b && chain.length < 6; b = b.parentElement) {
      const cs = getComputedStyle(b), r = b.getBoundingClientRect();
      chain.push([b.className.toString().split(' ')[0] || b.localName, cs.overflowX + '/' + cs.overflowY,
        Math.round(r.left), Math.round(r.right), Math.round(r.top), Math.round(r.bottom)]);
    }
    out.push({text: node.textContent.trim().slice(0, 30), rect: [Math.round(rects[0].left), Math.round(rects[0].right), Math.round(rects[0].top), Math.round(rects[0].bottom)], chain});
    if (out.length > 4) break;
  }
  return out;
}"""

with sync_playwright() as pw:
    b = pw.chromium.launch(channel='chrome')
    # landing at 320
    page = b.new_page(viewport={'width': 320, 'height': 844}, reduced_motion='reduce')
    page.goto(base)
    page.evaluate("document.querySelector('.vitrine').scrollIntoView()")
    page.wait_for_timeout(400)
    for item in page.locator('.vitrine').evaluate(dbg):
        print('LAND', item)
    page.close()
    # app quotes at 1024
    page = b.new_page(viewport={'width': 1024, 'height': 844}, reduced_motion='reduce')
    page.goto(base + 'app.html')
    page.locator('#accBackdrop:not([hidden])').wait_for()
    page.evaluate("""() => {
      const data = freshData('empty');
      Object.assign(data.game, {tourDone:1, qdayDay:fmtD(today())});
      ACC.accounts.layout = {profile:{name:'Tester'}, data};
      enterAccount('layout', true);
      S.ui.tab = 'quotes'; render();
    }""")
    for item in page.locator('.panel').evaluate(dbg):
        print('QT', item)
    print('gsHost', page.evaluate("""() => { const h = document.getElementById('gsHost');
      return [h.className, getComputedStyle(h).visibility, h.offsetHeight]; }"""))
    b.close()
