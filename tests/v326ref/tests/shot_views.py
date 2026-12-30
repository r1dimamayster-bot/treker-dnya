import sys, os, threading, http.server, functools
sys.stdout.reconfigure(encoding='utf-8')
sys.path.insert(0, os.environ['TEMP'] + '/td-browser-tools')
from playwright.sync_api import sync_playwright

handler = functools.partial(http.server.SimpleHTTPRequestHandler, directory=r'F:\1127\treker-dnya')
server = http.server.ThreadingHTTPServer(('127.0.0.1', 0), handler)
threading.Thread(target=server.serve_forever, daemon=True).start()
base = f'http://127.0.0.1:{server.server_port}/'

SEED = """() => {
  const data = freshData('sport');
  Object.assign(data.game, {tourDone:1, qdayDay:fmtD(today())});
  const ids = data.tasks.map(t => t.id);
  for (let i = 0; i < 40; i++) {
    const d = new Date(); d.setDate(d.getDate() - i);
    const k = fmtD(d);
    const day = {};
    ids.forEach((id, j) => { if ((i + j) % 3 !== 0) day[id] = {done:true}; });
    data.log[k] = day;
  }
  ACC.accounts.layout = {profile:{name:'Дмитро'}, data};
  enterAccount('layout', true);
}"""

SHOTS = r'F:\1127\treker-dnya\tests\shots'

with sync_playwright() as pw:
    b = pw.chromium.launch(channel='chrome')
    for w in (390, 1280):
        page = b.new_page(viewport={'width': w, 'height': 844}, reduced_motion='reduce')
        page.route('https://**/*', lambda route: route.abort())
        page.goto(base + 'app.html')
        page.locator('#accBackdrop:not([hidden])').wait_for()
        page.evaluate(SEED)
        page.wait_for_timeout(300)

        def close_modals():
            for _ in range(4):
                if page.locator('#modalBackdrop:not([hidden])').count():
                    page.evaluate("document.querySelector('#modal [data-action=close-modal]')?.click()")
                    page.keyboard.press('Escape')
                    page.wait_for_timeout(150)
                else:
                    break

        close_modals()
        for tab in ('stats', 'awards', 'cal', 'hero'):
            page.evaluate(f"S.ui.tab='{tab}'; render()")
            page.wait_for_timeout(350)
            close_modals()
            page.locator('#view').screenshot(path=fr'{SHOTS}\{tab}{w}.png')
            if tab == 'cal':
                hm = page.locator('.hm-svg').first
                if hm.count():
                    hm.scroll_into_view_if_needed()
                    page.wait_for_timeout(150)
                    hm.screenshot(path=fr'{SHOTS}\hm{w}.png')
        page.evaluate("openAccEdit()")
        page.wait_for_timeout(250)
        page.locator('#modal').screenshot(path=fr'{SHOTS}\accfull{w}.png')
        page.close()
    b.close()
    print('ok')
