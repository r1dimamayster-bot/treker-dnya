# -*- coding: utf-8 -*-
import io

# ---- app.js: прибрати секцію складності з форми (лишаємо приховане поле — логіка збереження недоторкана),
#      перейменувати Вага → Важкість, перенумерувати кількість
p = '/mnt/d/treker-dnya/app.js'
s = io.open(p, encoding='utf-8').read()

old = """        <div class="f-sec">3 · Складність</div>
        <div class="f-row"><label>Типова складність: <span class="w-out" id="fD0v">${t?.diff0 || 5}</span> / 10 <span class="f-info" title="Наскільки важко дається особисто тобі. На бали не впливає — потрібна для чесної статистики графіків. Підставляється в оцінку виконання, де її завжди можна змінити">i</span></label>
          <div class="w-range-row"><input type="range" class="f-range" id="fD0" min="1" max="10" step="1" value="${t?.diff0 || 5}"></div>
        </div>
        <div class="f-sec">4 · Кількість <span class="f-opt">— необов'язково</span></div>"""
new = """        <input type="hidden" id="fD0" value="${t?.diff0 || 5}"><span id="fD0v" hidden>${t?.diff0 || 5}</span>
        <div class="f-sec">3 · Кількість <span class="f-opt">— необов'язково</span></div>"""
assert s.count(old) == 1, 'diff section not found'
s = s.replace(old, new)

old = '<label>Вага завдання: <span class="w-out" id="fWv">'
new = '<label>Важкість: <span class="w-out" id="fWv">'
assert s.count(old) == 1, 'weight label not found'
s = s.replace(old, new)

io.open(p, 'w', encoding='utf-8', newline='').write(s)

# ---- styles.css: мобільна модалка — повна ширина в межах падінгу, симетрія гарантована
p = '/mnt/d/treker-dnya/styles.css'
s = io.open(p, encoding='utf-8').read()
old = '  .modal{border-radius:20px;padding:16px;max-height:92vh}'
new = '''  .modal{border-radius:20px;padding:16px;max-height:92vh;width:100%!important;max-width:100%;margin:0}
  .modal-backdrop{padding:10px}'''
assert s.count(old) == 1, 'mobile modal css not found'
s = s.replace(old, new)
io.open(p, 'w', encoding='utf-8', newline='').write(s)
print('ok')
