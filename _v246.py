# -*- coding: utf-8 -*-
import io

pg = '/mnt/d/treker-dnya/game.js'
g = io.open(pg, encoding='utf-8').read()

# ПІДСТУП: хук render() викликався В СЕРЕДИНІ game.js, але gameStrip→computeGame використовує
# const-змінні (_revGet, _gameCache...) оголошені В КІНЦІ файла — TDZ ReferenceError,
# який мовчки ковтався try/catch. Хук падав щоразу — смуги не було до навігації.
# Тепер відкладений виклик (після повного виконання скрипта) + самозцілення.
old = """/* app.js вантажиться РАНІШЕ game.js — перший рендер іде без смуги героя; доганяємо перший рендер */
if (typeof render === 'function') { try { render(); } catch (e) {} }"""
new = """/* app.js вантажиться РАНІШЕ game.js — перший рендер іде без смуги героя.
   Викликати render() тут синхронно НЕМОЖЛИВО: gameStrip використовує const-кеші,
   оголошені нижче у файлі (TDZ) — тому відкладаємо до завершення виконання скрипта.
   Плюс самозцілення: якщо через 800мс смуги досі нема — рендеримо ще раз. */
if (typeof render === 'function') {
  setTimeout(() => { try { render(); } catch (e) {} }, 0);
  setTimeout(() => { try { if (!document.querySelector('.gstrip')) render(); } catch (e) {} }, 800);
}"""
assert g.count(old) == 1, 'hook count %d' % g.count(old)
g = g.replace(old, new)
io.open(pg, 'w', encoding='utf-8', newline='').write(g)
print('game ok')
