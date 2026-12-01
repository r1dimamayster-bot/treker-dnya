# -*- coding: utf-8 -*-
import io

pa = '/mnt/d/treker-dnya/app.js'
s = io.open(pa, encoding='utf-8').read()

# appTime щохвилини викликав save() → updatedAt бампався → телефон ЗАТИРАВ хмару своїми старими даними.
# тепер фоновий облік часу пишеться тихо: без мітки оновлення і без пушу в хмару
old = "setInterval(() => { if (!document.hidden) { S.appTime = (S.appTime || 0) + 60; save(); } }, 60000);"
new = """setInterval(() => {
      // тихий запис часу в апці: БЕЗ бампа updatedAt і БЕЗ пушу в хмару —
      // інакше фонові записи перекривали б свіжі дані з інших пристроїв
      if (!document.hidden && ACC.current && ACC.accounts[ACC.current]) {
        S.appTime = (S.appTime || 0) + 60;
        ACC.accounts[ACC.current].data = packData();
        try { if (!hasPy()) localStorage.setItem(LS_KEY, JSON.stringify(ACC)); } catch {}
      }
    }, 60000);"""
assert s.count(old) == 1, 'apptime count %d' % s.count(old)
s = s.replace(old, new)

io.open(pa, 'w', encoding='utf-8', newline='').write(s)
print('app ok')
