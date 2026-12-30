import sys, os
sys.stdout.reconfigure(encoding='utf-8')
sys.path.insert(0, os.environ['TEMP'] + '/td-browser-tools')
from playwright.sync_api import sync_playwright

errors = []
with sync_playwright() as pw:
    b = pw.chromium.launch(channel='chrome')
    page = b.new_page(viewport={'width': 390, 'height': 844})
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.on('console', lambda m: errors.append(m.text) if m.type == 'error' else None)
    page.goto('https://treker.pp.ua/app.html', wait_until='networkidle')
    page.wait_for_timeout(2500)
    print('acc backdrop (login screen):', page.locator('#accBackdrop:not([hidden])').count() > 0)
    print('sw controlled:', page.evaluate('!!navigator.serviceWorker && !!navigator.serviceWorker.controller'))
    ver = page.evaluate('window.VER')
    print('VER in page:', ver)
    print('errors:', errors if errors else 'none')
    b.close()
