# Виправляє зіпсовані bash-ем рядки в обробниках acc-theme / acc-rate-open.
from pathlib import Path

p = Path('app.js')
s = p.read_text(encoding='utf-8')

BS = chr(92)
n = BS + 'n'

# 1. tb.title втратив template literal
bad_title = 'tb.textContent = tm[0]; tb.title = ; }'
good_title = 'tb.textContent = tm[0]; tb.title = `Тема: ${tm[1]}`; }'
assert bad_title in s, 'title pattern missing'
s = s.replace(bad_title, good_title, 1)

# 2. mailto body: реальні нові рядки всередині JS-рядка → зібрати назад з \n
bad_body = "'&body=' + encodeURIComponent('Оцінка (1-5):\n\nЩо сподобалось:\n\nЩо покращити:\n');"
good_body = "'&body=' + encodeURIComponent('Оцінка (1-5):" + n + n + "Що сподобалось:" + n + n + "Що покращити:" + n + "');"
assert bad_body in s, 'body pattern missing'
s = s.replace(bad_body, good_body, 1)

p.write_text(s, encoding='utf-8')
print('fixed')
