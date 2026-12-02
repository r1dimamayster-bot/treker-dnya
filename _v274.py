# -*- coding: utf-8 -*-
import io
p = '/mnt/d/treker-dnya/app.js'
s = io.open(p, encoding='utf-8').read()

# 1) рівне затемнення замість наростаючого градієнта — у високій картці ніс градієнта (88% темряви)
#    гасив фото майже повністю; тепер видимість як у верхній частині панелі
old = """  return 'background-image:linear-gradient(180deg,rgba(16,22,15,' + a.toFixed(2) + '),rgba(16,22,15,' + a2.toFixed(2) + ')),url("' + p.bg + '"),linear-gradient(115deg,#46543f,#1d241c);' +
    'background-size:auto,cover,auto;background-position:0 0,' + bx + '% ' + by + '%,0 0;background-repeat:no-repeat;';"""
new = """  return 'background-image:linear-gradient(rgba(16,22,15,' + a.toFixed(2) + '),rgba(16,22,15,' + a.toFixed(2) + ')),url("' + p.bg + '"),linear-gradient(115deg,#46543f,#1d241c);' +
    'background-size:auto,cover,auto;background-position:0 0,' + bx + '% ' + by + '%,0 0;background-repeat:no-repeat;';"""
assert s.count(old) == 1, 'bg style not found'
s = s.replace(old, new)

# 2) зелене світіння — тільки коли немає свого фото
old = '      <div class="shc" style="${accBgStyle(p)}">\n        <div class="shc-glow"></div>'
new = '      <div class="shc" style="${accBgStyle(p)}">\n        ${p.bg ? \'\' : \'<div class="shc-glow"></div>\'}'
assert s.count(old) == 1, 'glow not found'
s = s.replace(old, new)

# 3) лаймове кільце аватара нейтралізується при своєму фоні — біла напівпрозора обводка
old = '<div class="shc-ph">${p.photo ? `<img src="${p.photo}">` : \'🧍\'}</div>'
new = '<div class="shc-ph"${p.bg ? \' style="border-color:rgba(255,255,255,.55)"\' : \'\'}>${p.photo ? `<img src="${p.photo}">` : \'🧍\'}</div>'
assert s.count(old) == 1, 'shc-ph not found'
s = s.replace(old, new)

io.open(p, 'w', encoding='utf-8', newline='').write(s)
print('ok')
