# -*- coding: utf-8 -*-
import io
p = '/mnt/d/treker-dnya/app.js'
s = io.open(p, encoding='utf-8').read()
VS = chr(0xFE0E)  # variation selector: текстова монохромна форма замість кольорової емодзі

old = 'data-action="pause" title="відпустка / хвороба — день не рахується">⏸<'
new = 'data-action="pause" title="відпустка / хвороба — день не рахується">⏸' + VS + '<'
assert s.count(old) == 1, 'pause btn not found'
s = s.replace(old, new)

old = 'data-action="hide-done" title="${hideDone ? \'показати виконані\' : \'сховати виконані\'}">👁<'
new = 'data-action="hide-done" title="${hideDone ? \'показати виконані\' : \'сховати виконані\'}">👁' + VS + '<'
assert s.count(old) == 1, 'eye btn not found'
s = s.replace(old, new)

io.open(p, 'w', encoding='utf-8', newline='').write(s)
print('ok')
