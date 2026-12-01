# -*- coding: utf-8 -*-
"""Мобільний скріншот/діагностика через CDP з емуляцією пристрою."""
import json, subprocess, sys, time, base64, urllib.request

import websocket  # websocket-client

CHROME = r"C:\Program Files\Google\Chrome\Application\chrome.exe"
PORT = 9333

def ensure_chrome():
    try:
        urllib.request.urlopen('http://localhost:%d/json/version' % PORT, timeout=2)
        return
    except Exception:
        pass
    subprocess.Popen([CHROME, '--headless=new', '--disable-gpu',
                      '--remote-debugging-port=%d' % PORT, '--remote-allow-origins=*', 'about:blank'],
                     stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    for _ in range(30):
        time.sleep(0.4)
        try:
            urllib.request.urlopen('http://localhost:%d/json/version' % PORT, timeout=1)
            return
        except Exception:
            pass
    raise SystemExit('chrome not up')

def open_tab(url, width=390, height=844, mobile=True):
    req = urllib.request.Request('http://localhost:%d/json/new?%s' % (PORT, urllib.parse.quote(url, safe='')), method='PUT')
    tab = json.load(urllib.request.urlopen(req))
    ws = websocket.create_connection(tab['webSocketDebuggerUrl'], timeout=30)
    mid = [0]
    def send(method, params=None):
        mid[0] += 1
        ws.send(json.dumps({'id': mid[0], 'method': method, 'params': params or {}}))
        while True:
            msg = json.loads(ws.recv())
            if msg.get('id') == mid[0]:
                return msg.get('result', {})
    send('Emulation.setDeviceMetricsOverride', {
        'width': width, 'height': height, 'deviceScaleFactor': 2, 'mobile': mobile})
    send('Emulation.setTouchEmulationEnabled', {'enabled': mobile})
    send('Page.enable')
    send('Page.navigate', {'url': url})
    return ws, send

def main():
    mode = sys.argv[1] if len(sys.argv) > 1 else 'shot'
    url = sys.argv[2] if len(sys.argv) > 2 else 'http://localhost:53315/index.html'
    out = sys.argv[3] if len(sys.argv) > 3 else r'D:\treker-dnya\_mob.png'
    ensure_chrome()
    ws, send = open_tab(url)
    time.sleep(3.5)
    if mode == 'shot':
        # повна висота сторінки
        r = send('Runtime.evaluate', {'expression': 'document.documentElement.scrollHeight', 'returnByValue': True})
        full_h = r.get('result', {}).get('value', 2000)
        send('Emulation.setDeviceMetricsOverride', {
            'width': 390, 'height': min(full_h, 12000), 'deviceScaleFactor': 2, 'mobile': True})
        time.sleep(1.2)
        shot = send('Page.captureScreenshot', {'format': 'png'})
        open(out, 'wb').write(base64.b64decode(shot['data']))
        print('shot saved', out, 'h=', full_h)
    elif mode == 'diag':
        js = '''(() => {
          const vw = document.documentElement.clientWidth, bad = [];
          document.querySelectorAll('body *').forEach(el => {
            const r = el.getBoundingClientRect();
            if (r.right > vw + 2 && r.width > 2) {
              const pr = el.parentElement ? el.parentElement.getBoundingClientRect() : { right: 0 };
              if (pr.right <= vw + 2) {
                const cn = (typeof el.className === 'string' ? el.className : '').split(' ').join('.');
                bad.push(el.tagName + '.' + cn + ' w=' + Math.round(r.width));
              }
            }
          });
          return 'vw=' + vw + ' docW=' + document.documentElement.scrollWidth + ' n=' + bad.length + ' :: ' + bad.slice(0, 20).join(' | ');
        })()'''
        r = send('Runtime.evaluate', {'expression': js, 'returnByValue': True})
        print(r.get('result', {}).get('value', 'no result'))
    elif mode == 'eval':
        r = send('Runtime.evaluate', {'expression': sys.stdin.read(), 'returnByValue': True})
        print(json.dumps(r.get('result', {}).get('value'), ensure_ascii=False))
    ws.close()

main()
