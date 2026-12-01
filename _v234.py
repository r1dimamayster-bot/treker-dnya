# -*- coding: utf-8 -*-
import io

pa = '/mnt/d/treker-dnya/app.js'
s = io.open(pa, encoding='utf-8').read()

# 1) клік по назві більше не відкриває примітку — тепер це "меню завдання" (шторка на мобільному)
old = '''<td class="task-name"><span class="nm-click" data-action="note-open" data-date="${ds}" data-id="${t.id}"
        title="відкрити примітку">'''
new = '''<td class="task-name"><span class="nm-click" data-action="task-menu" data-date="${ds}" data-id="${t.id}">'''
assert s.count(old) == 1, 'nm count %d' % s.count(old)
s = s.replace(old, new)

# 2) dispatch: task-menu відкриває шторку тільки на мобільному (на ПК кнопки є в рядку)
old_d = '''else if (a === 'note-open') {
    const mob = matchMedia('(max-width:760px)').matches;
    if (mob && !el.closest('.tsheet')) openTaskSheet(el.dataset.date, el.dataset.id);
    else { closeTaskSheet(); openTaskNote(el.dataset.date, el.dataset.id); }
  }'''
new_d = '''else if (a === 'note-open') openTaskNote(el.dataset.date, el.dataset.id);
  else if (a === 'task-menu') {
    if (matchMedia('(max-width:760px)').matches) openTaskSheet(el.dataset.date, el.dataset.id);
  }'''
assert s.count(old_d) == 1, 'disp count %d' % s.count(old_d)
s = s.replace(old_d, new_d)

# 3) зі шторки прибираємо кнопку приміток — лишається 3 дії
old_b = '''      <button class="tsheet-btn" data-action="timer-start" data-id="${id}">⏱<span>Таймер</span></button>
      <button class="tsheet-btn" data-action="note-open" data-date="${ds}" data-id="${id}">🗒<span>Примітки</span></button>'''
new_b = '''      <button class="tsheet-btn wide" data-action="timer-start" data-id="${id}">⏱<span>Таймер</span></button>'''
assert s.count(old_b) == 1, 'btn count %d' % s.count(old_b)
s = s.replace(old_b, new_b)

io.open(pa, 'w', encoding='utf-8', newline='').write(s)
print('app ok')

# 4) css: широка кнопка таймера на всю ширину сітки
pc = '/mnt/d/treker-dnya/styles.css'
css = io.open(pc, encoding='utf-8').read()
css += '''
/* v234: таймер у шторці на всю ширину */
.tsheet-btn.wide{grid-column:1/-1;flex-direction:row;justify-content:center;gap:10px;font-size:19px;padding:13px 8px}
'''
io.open(pc, 'w', encoding='utf-8', newline='').write(css)
print('css ok')
