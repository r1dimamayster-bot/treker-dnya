import sys, os, threading, http.server, functools
sys.stdout.reconfigure(encoding='utf-8')
sys.path.insert(0, os.environ['TEMP'] + '/td-browser-tools')
from playwright.sync_api import sync_playwright

handler = functools.partial(http.server.SimpleHTTPRequestHandler, directory=r'F:\1127\treker-dnya')
server = http.server.ThreadingHTTPServer(('127.0.0.1', 0), handler)
threading.Thread(target=server.serve_forever, daemon=True).start()
base = f'http://127.0.0.1:{server.server_port}/'
os.makedirs(r'F:\1127\treker-dnya\tests\shots', exist_ok=True)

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
    page.wait_for_timeout(300)
    page.screenshot(path=r'F:\1127\treker-dnya\tests\shots\today320.png')
    print('sizes:', page.evaluate("""() => ({
      heroW: document.querySelector('.hero').clientWidth,
      rankW: document.querySelector('.rank-panel').clientWidth,
      rowW: document.querySelector('.top-row').clientWidth,
      panelW: document.querySelector('.panel').clientWidth,
      mainW: document.querySelector('main').clientWidth,
      bodyW: document.body.clientWidth,
      navW: document.getElementById('mainNav').clientWidth,
      gsW: document.getElementById('gsHost').clientWidth
    })"""))
    b.close()
