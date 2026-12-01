# -*- coding: utf-8 -*-
import io

# 1) app.html — клас web виставляється МИТТЄВО (до рендера), щоб кнопки вікна не блимали
ph = '/mnt/d/treker-dnya/app.html'
h = io.open(ph, encoding='utf-8').read()
old = '<div class="wctl">'
new = '<script>if(location.protocol.startsWith("http"))document.body.classList.add("web")</script>\n<div class="wctl">'
assert h.count(old) == 1, 'wctl count %d' % h.count(old)
h = h.replace(old, new)
io.open(ph, 'w', encoding='utf-8', newline='').write(h)
print('html ok')

# 2) styles.css — wctl ховається повністю у вебі; мобільні рядки: лише назва + відсоток
pc = '/mnt/d/treker-dnya/styles.css'
css = io.open(pc, encoding='utf-8').read()
css += '''
/* ---------- v233: веб — кнопки вікна повністю приховані ---------- */
body.web .wctl{display:none}
/* мобільні рядки завдань: категорія і пуста колонка значень приховані — відсоток праворуч */
@media(max-width:760px){
  .grid-today .task-table td:nth-child(4){display:none}
  .grid-today .task-table td:nth-child(6){display:none}
  .grid-today .task-table{width:100%}
  .grid-today .task-table td.task-name{width:100%}
  .grid-today .task-table td:nth-child(5){white-space:nowrap;text-align:right;padding-right:4px}
  .grid-today .w-badge{font-size:12px}
}
'''
io.open(pc, 'w', encoding='utf-8', newline='').write(css)
print('css ok')
