# -*- coding: utf-8 -*-
"""Мінімальний CDP-скриншотер: скролить сторінку і робить знімки на заданих висотах."""
import socket, base64, os, sys, json, time, struct, subprocess, requests

CHROME = "/mnt/c/Program Files/Google/Chrome/Application/chrome.exe"
PORT = 9333
OUT = os.path.dirname(os.path.abspath(__file__))

def ws_connect(url):
    # ws://127.0.0.1:9333/devtools/page/XXX
    hostport, _, path = url[5:].partition('/')
    host, _, port = hostport.partition(':')
    s = socket.create_connection((host, int(port)), timeout=10)
    key = base64.b64encode(os.urandom(16)).decode()
    req = ('GET /' + path + ' HTTP/1.1\r\nHost: ' + hostport + '\r\nUpgrade: websocket\r\n'
           'Connection: Upgrade\r\nSec-WebSocket-Key: ' + key + '\r\nSec-WebSocket-Version: 13\r\n\r\n')
    s.sendall(req.encode())
    buf = b''
    while b'\r\n\r\n' not in buf:
        buf += s.recv(4096)
    return s

def ws_send(s, data):
    payload = data.encode()
    mask = os.urandom(4)
    n = len(payload)
    if n < 126:
        head = struct.pack('!BB', 0x81, 0x80 | n)
    elif n < 65536:
        head = struct.pack('!BBH', 0x81, 0x80 | 126, n)
    else:
        head = struct.pack('!BBQ', 0x81, 0x80 | 127, n)
    masked = bytes(b ^ mask[i % 4] for i, b in enumerate(payload))
    s.sendall(head + mask + masked)

def _recv_exact(s, n):
    buf = b''
    while len(buf) < n:
        chunk = s.recv(n - len(buf))
        if not chunk:
            raise ConnectionError('closed')
        buf += chunk
    return buf

def ws_recv(s):
    while True:
        h = _recv_exact(s, 2)
        op = h[0] & 0x0f
        ln = h[1] & 0x7f
        if ln == 126:
            ln = struct.unpack('!H', _recv_exact(s, 2))[0]
        elif ln == 127:
            ln = struct.unpack('!Q', _recv_exact(s, 8))[0]
        if h[1] & 0x80:
            _recv_exact(s, 4)
        data = _recv_exact(s, ln) if ln else b''
        if op == 1:
            return data.decode('utf-8', 'replace')
        if op == 9:  # ping -> pong
            continue
        if op == 8:
            raise ConnectionError('ws closed')

class CDP:
    def __init__(self, sock):
        self.s = sock
        self.mid = 0
    def call(self, method, params=None):
        self.mid += 1
        ws_send(self.s, json.dumps({'id': self.mid, 'method': method, 'params': params or {}}))
        while True:
            msg = json.loads(ws_recv(self.s))
            if msg.get('id') == self.mid:
                return msg.get('result', {})

def main():
    positions = [float(x) for x in sys.argv[1].split(',')] if len(sys.argv) > 1 else [0.15, 0.35, 0.6, 0.75, 0.9, 0.99]
    proc = subprocess.Popen([CHROME, '--headless=new', '--disable-gpu',
                             '--user-data-dir=C:\\Windows\\Temp\\cdp-prof',
                             '--remote-debugging-port=%d' % PORT,
                             '--window-size=1280,900', '--hide-scrollbars', 'about:blank'],
                            stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    try:
        target = None
        for _ in range(40):
            try:
                tabs = requests.get('http://127.0.0.1:%d/json/list' % PORT, timeout=2).json()
                target = next((t for t in tabs if t.get('type') == 'page'), None)
                if target:
                    break
            except Exception:
                pass
            time.sleep(0.4)
        if not target:
            print('no target')
            return
        cdp = CDP(ws_connect(target['webSocketDebuggerUrl']))
        cdp.call('Page.enable')
        cdp.call('Emulation.setDeviceMetricsOverride', {'width': 1280, 'height': 900, 'deviceScaleFactor': 1, 'mobile': False})
        cdp.call('Page.navigate', {'url': 'http://127.0.0.1:53314/'})
        time.sleep(3.5)
        # вимикаємо плавний скрол для точності
        cdp.call('Runtime.evaluate', {'expression': "document.documentElement.style.scrollBehavior='auto'"})
        for pos in positions:
            cdp.call('Runtime.evaluate', {'expression':
                'var m=document.documentElement.scrollHeight-innerHeight;scrollTo(0,m*%f);' % pos})
            time.sleep(1.6)  # даємо скрол-подіям і анімаціям спрацювати
            r = cdp.call('Page.captureScreenshot', {'format': 'png'})
            name = os.path.join(OUT, 'cdp%d.png' % int(pos * 100))
            with open(name, 'wb') as f:
                f.write(base64.b64decode(r['data']))
            print('saved', name)
    finally:
        proc.terminate()

if __name__ == '__main__':
    main()
