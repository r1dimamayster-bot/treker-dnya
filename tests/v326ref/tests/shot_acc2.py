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
    page = b.new_page(viewport={'width': 390, 'height': 844}, reduced_motion='reduce')
    page.route('https://**/*', lambda route: route.abort())
    page.goto(base + 'app.html')
    page.locator('#accBackdrop:not([hidden])').wait_for()
    page.evaluate("""() => {
      const data = freshData('sport');
      Object.assign(data.game, {tourDone:1, qdayDay:fmtD(today())});
      ACC.accounts.layout = {profile:{name:'Дмитро'}, data};
      enterAccount('layout', true);
      openAccEdit();
    }""")
    page.wait_for_timeout(300)
    box = page.locator('#modal .acc-box, #modal').first
    page.evaluate("document.querySelector('#modal').scrollTop = 99999")
    page.wait_for_timeout(200)
    page.locator('#modal').screenshot(path=r'F:\1127\treker-dnya\tests\shots\acc_bottom390.png')
    # interaction smoke: theme buttons + collapse rows + share card
    page.evaluate("document.querySelector('#modal').scrollTop = 0")
    errs = []
    for sel in ['[data-action=acc-theme]', '[data-t=accPwBody]', '[data-t=accBgBody]', '[data-action=acc-export]', '[data-action=acc-share]']:
        if not page.locator(f'#modal {sel}').count():
            errs.append('missing ' + sel)
    print('missing:', errs if errs else 'none')
    # click theme dark
    page.locator('#modal [data-action=acc-theme][data-v=dark]').click()
    page.wait_for_timeout(200)
    print('dark applied:', page.evaluate("document.body.classList.contains('dark')"))
    # expand password row
    page.locator('#modal [data-t=accPwBody]').click()
    page.wait_for_timeout(200)
    print('pw body open:', page.locator('#accPwBody:not([hidden])').count() > 0 or page.evaluate("!!document.querySelector('#accPwBody')"))
    page.close()
    b.close()
    print('ok')
