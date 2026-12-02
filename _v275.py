# -*- coding: utf-8 -*-
import io
p = '/mnt/d/treker-dnya/app.js'
s = io.open(p, encoding='utf-8').read()

# БАГ: url("...") в інлайн-стилі — подвійні лапки обривали HTML-атрибут style,
# браузер відкидав весь background → сірий градієнт замість фото.
# data-url не потребує лапок у CSS взагалі.
old = ',url("\' + p.bg + \'"),linear-gradient(115deg,#46543f,#1d241c)'
new = ',url(\' + p.bg + \'),linear-gradient(115deg,#46543f,#1d241c)'
assert s.count(old) == 1, 'url quotes not found, count=' + str(s.count(old))
s = s.replace(old, new)
io.open(p, 'w', encoding='utf-8', newline='').write(s)
print('ok')
