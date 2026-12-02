# -*- coding: utf-8 -*-
import io
p = '/mnt/d/treker-dnya/updates.js'
s = io.open(p, encoding='utf-8').read()
old = '        <div class="upd-ico">${u.i}</div>\n        <div style="flex:1;min-width:0"><h4>${u.t}</h4>'
new = '        <div style="flex:1;min-width:0"><h4>${u.i} ${u.t}</h4>'
assert s.count(old) == 1, 'ico row not found'
s = s.replace(old, new)
s = s.replace('.upd-item{display:flex;gap:15px;', '.upd-item{display:flex;')
io.open(p, 'w', encoding='utf-8', newline='').write(s)
print('ok')
