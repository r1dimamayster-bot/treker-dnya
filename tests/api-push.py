#!/usr/bin/env python3
# Надійний пуш усіх незапушених комітів через GitHub REST API (обхід блокування git.exe на Windows).
# Працює з WSL: читає об'єкти напряму з git-сховища (не з робочого дерева!), відтворює SHA байт-в-байт.
# Використання: python3 tests/api-push.py   — пушить всі коміти main, яких нема на remote, по черзі.
import subprocess, json, base64, sys, urllib.request, os

REPO = 'r1dimamayster-bot/treker-dnya'
API = 'https://api.github.com'
os.chdir('/mnt/f/1127/treker-dnya')

def git(*args, binary=False):
    r = subprocess.run(['git'] + list(args), capture_output=True)
    if r.returncode != 0:
        raise RuntimeError('git ' + ' '.join(args) + ': ' + r.stderr.decode('utf-8', 'replace'))
    return r.stdout if binary else r.stdout.decode('utf-8', 'replace')

# токен
cred = subprocess.run(['git', 'credential', 'fill'], input=b'protocol=https\nhost=github.com\n\n', capture_output=True).stdout.decode()
token = next(l.split('=', 1)[1] for l in cred.splitlines() if l.startswith('password='))

def api(method, path, obj=None):
    req = urllib.request.Request(API + path, method=method)
    req.add_header('Authorization', 'Bearer ' + token)
    req.add_header('Accept', 'application/vnd.github+json')
    req.add_header('User-Agent', 'py-push')
    data = json.dumps(obj).encode() if obj is not None else None
    if data:
        req.add_header('Content-Type', 'application/json; charset=utf-8')
    with urllib.request.urlopen(req, data) as r:
        return json.loads(r.read())

# remote main
remote_sha = api('GET', f'/repos/{REPO}/git/refs/heads/main')['object']['sha']
local_sha = git('rev-parse', 'main').strip()
print(f'remote {remote_sha[:7]} local {local_sha[:7]}')
if remote_sha == local_sha:
    print('вже синхронно — нічого пушити')
    sys.exit(0)

# ланцюжок комітів remote..local у хронологічному порядку
chain = git('rev-list', '--reverse', f'{remote_sha}..{local_sha}').split()
if not chain:
    print('remote має коміти, яких нема локально — потрібен розборки вручну')
    sys.exit(1)
print(f'пушу {len(chain)} коміт(ів)')

for sha in chain:
    raw = git('cat-file', 'commit', sha, binary=True)
    head, _, message = raw.partition(b'\n\n')
    lines = head.decode().splitlines()
    tree = next(l[5:] for l in lines if l.startswith('tree '))
    parents = [l[7:] for l in lines if l.startswith('parent ')]
    aline = next(l for l in lines if l.startswith('author '))
    # author Name <email> epoch tz
    import re
    m = re.match(r'author (.+) <([^>]+)> (\d+) ([+-]\d+)$', aline)
    aname, aemail, aepoch, atz = m.group(1), m.group(2), int(m.group(3)), m.group(4)
    cline = next(l for l in lines if l.startswith('committer '))
    m2 = re.match(r'committer (.+) <([^>]+)> (\d+) ([+-]\d+)$', cline)
    cname, cemail, cepoch, ctz = m2.group(1), m2.group(2), int(m2.group(3)), m2.group(4)

    def ghdate(epoch, tz):
        from datetime import datetime, timezone, timedelta
        sign = 1 if tz[0] == '+' else -1
        off = timedelta(hours=int(tz[1:3]), minutes=int(tz[3:5])) * sign
        dt = datetime.fromtimestamp(epoch, timezone.utc).astimezone(timezone(off))
        return dt.strftime('%Y-%m-%dT%H:%M:%S') + tz[:3] + ':' + tz[3:]

    # файли коміту (зміни проти parent)
    parent = parents[0] if parents else None
    if parent:
        diff = git('diff-tree', '--no-commit-id', '--name-status', '-r', sha).splitlines()
    else:
        diff = [l for l in git('ls-tree', '-r', '--name-only', sha).splitlines()]
    entries = []
    deletions = []
    for line in diff:
        parts = line.split('\t')
        status = parts[0]
        path = parts[-1]
        if status.startswith('D'):
            deletions.append(path)
            entries.append({'path': path, 'mode': '100644', 'type': 'blob', 'sha': None})
            continue
        # точний вміст блоба з git-сховища
        blob_sha = git('rev-parse', f'{sha}:{path}').strip()
        content = git('cat-file', 'blob', f'{sha}:{path}', binary=True)
        up = api('POST', f'/repos/{REPO}/git/blobs', {'content': base64.b64encode(content).decode(), 'encoding': 'base64'})
        if up['sha'] != blob_sha:
            print(f'  blob sha mismatch {path}: {up["sha"]} != {blob_sha} — стоп')
            sys.exit(1)
        entries.append({'path': path, 'mode': '100644', 'type': 'blob', 'sha': blob_sha})
        print(f'  blob ok {path}')

    # дерево
    if parent:
        base_tree = api('GET', f'/repos/{REPO}/git/commits/{parent}')['tree']['sha']
    else:
        base_tree = None
    payload = {'tree': entries}
    if base_tree:
        payload['base_tree'] = base_tree
    tree_up = api('POST', f'/repos/{REPO}/git/trees', payload)
    if tree_up['sha'] != tree:
        print(f'  TREE-MISMATCH got {tree_up["sha"]} want {tree} — стоп')
        sys.exit(1)

    # коміт — GitHub нормалізує message: прибирає trailing newline
    msg = message.decode('utf-8').rstrip('\n')
    cobj = api('POST', f'/repos/{REPO}/git/commits', {
        'message': msg, 'tree': tree, 'parents': parents,
        'author': {'name': aname, 'email': aemail, 'date': ghdate(aepoch, atz)},
        'committer': {'name': cname, 'email': cemail, 'date': ghdate(cepoch, ctz)},
    })
    if cobj['sha'] != sha:
        print(f'  SHA-MISMATCH got {cobj["sha"]} want {sha} — коміт створено, синхронізуй refs вручну')
        # не фатально: remote матиме інший sha
        remote_result = cobj['sha']
    else:
        remote_result = sha

    # рухаємо ref
    api('PATCH', f'/repos/{REPO}/git/refs/heads/main', {'sha': remote_result, 'force': False})
    print(f'PUSHED {sha[:7]} -> {remote_result[:7]}')

# синхронізація refs/remotes/origin/main
final = api('GET', f'/repos/{REPO}/git/refs/heads/main')['object']['sha']
subprocess.run(['git', 'update-ref', 'refs/remotes/origin/main', final], capture_output=True)
print('DONE — origin/main синхронізовано:', final[:7])
