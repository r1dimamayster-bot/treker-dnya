# -*- coding: utf-8 -*-
# v331 part 2: тур, action wiring, snow include
import io

def rw(path):
    return io.open(path, encoding='utf-8').read()

def wr(path, s):
    io.open(path, 'w', encoding='utf-8', newline='\n').write(s)

# ==================== app.js ====================
s = rw('app.js')

# 1. action rank-how
old = "  else if (a === 'timeline') openTimeline();"
new = "  else if (a === 'timeline') openTimeline();\n  else if (a === 'rank-how') { if (typeof openRankHow === 'function') openRankHow(+el.dataset.r); }"
assert old in s, 'rankhow action'
s = s.replace(old, new, 1)
print('action ok')

# 2. тур: свайп-крок другим
old = """const TOUR = [
  ['\uff0b', '\u041f\u043e\u0447\u043d\u0438 \u0437 \u043e\u0434\u043d\u0456\u0454\u0457 \u0437\u0432\u0438\u0447\u043a\u0438',"""
# безпечніше — шукаємо за унікальним фрагментом
anchor = "const TOUR = [\n  ['\uff0b'"
if anchor not in s:
    # fallback: ascii-safe пошук початку масиву
    idx = s.index('const TOUR = [')
    line_end = s.index('\n', idx)
    insert_at = s.index('\n', line_end + 1) + 1
    swipe_step = "  ['\U0001F449', '\u0413\u043e\u0440\u0442\u0430\u0439 \u0443\u0431\u0456\u043a!', '\u0414\u0443\u0436\u0435 \u0432\u0430\u0436\u043b\u0438\u0432\u043e: \u0440\u043e\u0437\u0434\u0456\u043b\u0438 \u043f\u0435\u0440\u0435\u043c\u0438\u043a\u0430\u044e\u0442\u044c\u0441\u044f <b>\u0441\u0432\u0430\u0439\u043f\u043e\u043c \u0443\u043b\u0456\u0432\u043e-\u0432\u043f\u0440\u0430\u0432\u043e</b> \u043f\u043e \u0435\u043a\u0440\u0430\u043d\u0443 \u2014 \u0442\u0430\u043a \u043f\u0435\u0440\u0435\u0445\u043e\u0434\u0438\u0448 \u043c\u0456\u0436 \u0421\u044c\u043e\u0433\u043e\u0434\u043d\u0456, \u0413\u0435\u0440\u043e\u0454\u043c, \u0421\u0442\u0430\u0442\u0438\u0441\u0442\u0438\u043a\u043e\u0439 \u0439 \u041e\u0440\u0433\u0430\u043d\u0430\u0439\u0437\u0435\u0440\u043e\u043c, \u043d\u0435 \u0432\u0434\u0430\u044e\u0447\u0438\u0441\u044c \u0434\u043e \u043a\u043d\u043e\u043f\u043e\u043a \u0443\u043d\u0438\u0437\u0443.', '#mainNav'],\n"
    s = s[:insert_at] + swipe_step + s[insert_at:]
    print('tour swipe ok (insert)')
else:
    raise SystemExit('unexpected anchor present')

# 3. фінальний крок туру — про сніг: вставляємо перед кроком '⚙'
tour_anchor = "  ['\u2699', '\u041d\u0430\u043b\u0430\u0448\u0442\u0443\u0439 \u043f\u0456\u0434 \u0441\u0435\u0431\u0435'"
pos = s.index(tour_anchor)
snow_step = "  ['\u2744', '\u041c\u0430\u043b\u0435\u043d\u044c\u043a\u0438\u0439 \u0441\u0435\u043a\u0440\u0435\u0442', '\u041f\u043e\u043c\u0456\u0447\u0430\u0454\u0448 \u0441\u043d\u0456\u0433? \u0412\u0456\u043d \u043f\u0430\u0434\u0430\u0454, \u043f\u043e\u043a\u0438 \u0442\u0438 \u0432 \u043f\u0440\u043e\u0433\u0440\u0430\u043c\u0456, \u0456 \u043f\u043e\u0442\u0440\u043e\u0445\u0443 \u043d\u0430\u043a\u043e\u043f\u0438\u0447\u0443\u0454\u0442\u044c\u0441\u044f \u0443\u043d\u0438\u0437\u0443. \u042f\u043a\u0449\u043e \u043d\u0430\u0441\u0438\u043f\u043b\u0435 \u0437\u0430\u043d\u0430\u0434\u0442\u043e \u0431\u0430\u0433\u0430\u0442\u043e \u2014 <b>\u043f\u0440\u043e\u0441\u0442\u043e \u043f\u043e\u0442\u0440\u0443\u0441\u0438 \u0442\u0435\u043b\u0435\u0444\u043e\u043d</b>, \u0456 \u0441\u043d\u0456\u0433 \u0437\u0441\u0438\u043f\u0435\u0442\u044c\u0441\u044f.', '#mainNav'],\n"
s = s[:pos] + snow_step + s[pos:]
print('tour snow ok')

wr('app.js', s)
print('app.js ok')

# ==================== app.html — snow.js ====================
h = rw('app.html')
old = '<script src="game.js?v=330"></script>'
new = '<script src="game.js?v=330"></script>\n<script src="snow.js?v=330"></script>'
assert old in h, 'snow include'
h = h.replace(old, new, 1)
wr('app.html', h)
print('app.html ok')

# ==================== sw.js — кеш ====================
w = rw('sw.js')
old = "'game.js?v=330'"
new = "'game.js?v=330', 'snow.js?v=330'"
assert old in w, 'sw snow'
w = w.replace(old, new, 1)
wr('sw.js', w)
print('sw.js ok')
