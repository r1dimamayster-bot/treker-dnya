# -*- coding: utf-8 -*-
import io
p = '/mnt/d/treker-dnya/app.js'
s = io.open(p, encoding='utf-8').read()

# кнопка примусового оновлення в керуванні акаунтом — поруч з експортом
old = '''    <div style="display:flex;gap:10px;justify-content:flex-end;margin-top:14px">
      <button class="btn ghost" data-action="export">Експорт даних</button>'''
if s.count(old) != 1:
    # шукаємо кнопку закриття модалки акаунта — додаємо оновлення перед нею
    old = '''    <div class="modal-actions" style="grid-column:1/-1">
      <button class="btn ghost" data-action="close-modal">Закрити</button>'''
    new = '''    <div class="modal-actions" style="grid-column:1/-1">
      <button class="btn ghost" data-action="app-update" title="перевірити і встановити свіжу версію зараз">🔄 Оновити апку</button>
      <button class="btn ghost" data-action="close-modal">Закрити</button>'''
    assert s.count(old) == 1, 'acc actions not found'
    s = s.replace(old, new)
else:
    pass

# обробник: чистить кеші, знімає service worker, перезавантажує
old = "  else if (a === 'acc-switch') openAccEdit();"
new = """  else if (a === 'acc-switch') openAccEdit();
  else if (a === 'app-update') {
    (async () => {
      try {
        const keys = await caches.keys();
        await Promise.all(keys.map(k => caches.delete(k)));
        const regs = navigator.serviceWorker ? await navigator.serviceWorker.getRegistrations() : [];
        await Promise.all(regs.map(r => r.unregister()));
      } catch (e) {}
      location.reload(true);
    })();
  }"""
assert s.count(old) == 1, 'acc-switch action not found'
s = s.replace(old, new)

io.open(p, 'w', encoding='utf-8', newline='').write(s)
print('ok')
