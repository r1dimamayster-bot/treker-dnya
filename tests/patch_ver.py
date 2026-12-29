import io

s = io.open('app.js', encoding='utf-8').read()
BT = chr(96)  # backtick
old = """    <div class="modal-actions">
      <button class="btn ghost" data-action="close-modal">Закрити</button>
    </div>
   </div>""" + BT + """;
  document.getElementById('modalBackdrop').hidden = false;
  document.getElementById('accEditPhotoFile').onchange = e => {"""
new = """    <div class="modal-actions">
      <button class="btn ghost" data-action="close-modal">Закрити</button>
    </div>
    <div class="acc-ver">Трекер дня · v${window.VER || ''}</div>
   </div>""" + BT + """;
  document.getElementById('modalBackdrop').hidden = false;
  document.getElementById('accEditPhotoFile').onchange = e => {"""
assert old in s, 'target block not found'
assert s.count(old) == 1, 'not unique'
s = s.replace(old, new)
io.open('app.js', 'w', encoding='utf-8').write(s)

c = io.open('styles.css', encoding='utf-8').read()
if '.acc-ver{' not in c:
    idx = c.index('.acc-group')
    c = c[:idx] + ".acc-ver{margin-top:10px;text-align:center;font-size:10.5px;color:var(--muted);opacity:.8}\n" + c[idx:]
    io.open('styles.css', 'w', encoding='utf-8').write(c)
print('ok')
