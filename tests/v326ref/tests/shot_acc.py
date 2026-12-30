import sys, os, threading, http.server, functools
sys.stdout.reconfigure(encoding='utf-8')
sys.path.insert(0, os.environ['TEMP'] + '/td-browser-tools')
from playwright.sync_api import sync_playwright

handler = functools.partial(http.server.SimpleHTTPRequestHandler, directory=r'F:\1127\treker-dnya')
server = http.server.ThreadingHTTPServer(('127.0.0.1', 0), handler)
threading.Thread(target=server.serve_forever, daemon=True).start()
base = f'http://127.0.0.1:{server.server_port}/'

with sync_playwright() as pw:
    b = pw.chromium.launch(channel='chrome')
    for w, name in [(390, 'acc390'), (1280, 'acc1280')]:
        page = b.new_page(viewport={'width': w, 'height': 844}, reduced_motion='reduce')
        page.route('https://**/*', lambda route: route.abort())
        page.goto(base + 'app.html')
        page.locator('#accBackdrop:not([hidden])').wait_for()
        page.evaluate("""() => {
          const data = freshData('empty');
          Object.assign(data.game, {tourDone:1, qdayDay:fmtD(today())});
          ACC.accounts.layout = {profile:{name:'Дмитро'}, data};
          enterAccount('layout', true);
          openAccEdit();
        }""")
        page.wait_for_timeout(300)
        page.locator('#modal').screenshot(path=fr'F:\1127\treker-dnya\tests\shots\{name}.png')
        page.close()
    b.close()
    print('shots saved')
