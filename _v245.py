# -*- coding: utf-8 -*-
import io

pa = '/mnt/d/treker-dnya/app.js'
s = io.open(pa, encoding='utf-8').read()

# 1) РЕГРЕСІЯ v242: тихий запис appTime не оновлював lastSaved → sync() кожні 2с бачив "зміни"
#    і робив повний re-render кожної хвилини — звідси блимання панелі. Тепер lastSaved синхронний.
old = """        S.appTime = (S.appTime || 0) + 60;
        ACC.accounts[ACC.current].data = packData();
        try { if (!hasPy()) localStorage.setItem(LS_KEY, JSON.stringify(ACC)); } catch {}"""
new = """        S.appTime = (S.appTime || 0) + 60;
        ACC.accounts[ACC.current].data = packData();
        try {
          if (!hasPy()) {
            const qj = JSON.stringify(ACC);
            localStorage.setItem(LS_KEY, qj);
            lastSaved = qj;   // інакше sync() щохвилини бачив фантомну зміну і робив зайвий re-render
          }
        } catch {}"""
assert s.count(old) == 1, 'quiet count %d' % s.count(old)
s = s.replace(old, new)

io.open(pa, 'w', encoding='utf-8', newline='').write(s)
print('app ok')

# 2) styles.css — сірий прямокутник на смузі: порожній span таймера з фоном
pc = '/mnt/d/treker-dnya/styles.css'
css = io.open(pc, encoding='utf-8').read()
css += '''
/* v245: порожній таймер у стрічці героя не малює сірий прямокутник */
.gs-timer:empty{display:none}
'''
io.open(pc, 'w', encoding='utf-8', newline='').write(css)
print('css ok')
