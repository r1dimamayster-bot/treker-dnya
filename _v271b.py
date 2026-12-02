# -*- coding: utf-8 -*-
import io
p = '/mnt/d/treker-dnya/app.js'
s = io.open(p, encoding='utf-8').read()

# хелпер: інлайн-стиль фону з фото користувача (cover + фокусна точка + затемнення за повзунком видимості)
anchor = 'function openTasksMgr() {'
assert s.count(anchor) == 1
helper = '''/* фон профілю/шер-картки з фото користувача: cover + фокусна точка + затемнення як у панелі */
function accBgStyle(p) {
  if (!p.bg) return '';
  const vis = Math.max(0, Math.min(100, p.bgOp == null ? 45 : p.bgOp)) / 100;
  const a = Math.max(0.25, 1 - vis);
  const a2 = Math.min(0.95, a + 0.33);
  const bx = Math.max(0, Math.min(100, p.bgX == null ? 50 : p.bgX));
  const by = Math.max(0, Math.min(100, p.bgY == null ? 50 : p.bgY));
  return 'background-image:linear-gradient(180deg,rgba(16,22,15,' + a.toFixed(2) + '),rgba(16,22,15,' + a2.toFixed(2) + ')),url("' + p.bg + '"),linear-gradient(115deg,#46543f,#1d241c);' +
    'background-size:auto,cover,auto;background-position:0 0,' + bx + '% ' + by + '%,0 0;background-repeat:no-repeat;';
}

function openTasksMgr() {'''
s = s.replace(anchor, helper)

# 1) acc-hero — фото замість зеленого
old = '    <div class="acc-hero">\n      <span class="acc-ph">'
new = '    <div class="acc-hero" style="${accBgStyle(p)}">\n      <span class="acc-ph">'
assert s.count(old) == 1, 'acc-hero not found'
s = s.replace(old, new)

# 2) шер-картка — фото замість зеленого
old = '      <div class="shc">\n        <div class="shc-glow"></div>'
new = '      <div class="shc" style="${accBgStyle(p)}">\n        <div class="shc-glow"></div>'
assert s.count(old) == 1, 'shc not found'
s = s.replace(old, new)

io.open(p, 'w', encoding='utf-8', newline='').write(s)
print('ok')
