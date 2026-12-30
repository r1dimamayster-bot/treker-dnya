# Статичні порожні стани замість абсолютних вуалей у герої.
from pathlib import Path

p = Path('game.js')
s = p.read_text(encoding='utf-8')

old_veil = '''  const emptyVeil = (ico, what) => `<div class="empty-veil">
    <div class="ev-ico">${ico}</div><b>${hasAnyDays ? 'За 14 днів — тиша' : '🌱 Перший день!'}</b>
    <span>${what}</span></div>`;'''
new_veil = '''  const emptyVeil = (ico, what) => `<div class="empty-static">
    <div class="ev-ico">${ico}</div><b>${hasAnyDays ? 'За 14 днів — тиша' : '🌱 Перший день!'}</b>
    <span>${what}</span></div>`;'''
assert old_veil in s, 'veil'
s = s.replace(old_veil, new_veil)

# spark: без даних — тільки порожній стан, без порожнього графіка
old_spark = '''    ${sparkHasData ? '' : emptyVeil('📈', 'Це графік твоєї продуктивності: кожен стовпчик — % одного дня. Виконай сьогоднішні завдання — і завтра тут зʼявиться перший результат.')}
    ${xpSpark(g)}
    <div class="g-spark-foot"><span></span><details class="g-lg-pop"><summary title="пояснення графіка">i</summary>
      <div class="g-lg-drop">висота стовпчика = % дня · середнє <b>${g.avgPct}%</b><br>
      <i style="background:#a9c83a"></i>≥80 зелений &nbsp;<i style="background:#d5b24e"></i>55+ жовтий &nbsp;<i style="background:#e8963c"></i>35+ оранжевий &nbsp;<i style="background:#c05746"></i>&lt;35 червоний &nbsp;<i></i>без завдань</div></details></div>
  </div>`;'''
new_spark = '''    ${sparkHasData ? xpSpark(g) + `<div class="g-spark-foot"><span></span><details class="g-lg-pop"><summary title="пояснення графіка">i</summary>
      <div class="g-lg-drop">висота стовпчика = % дня · середнє <b>${g.avgPct}%</b><br>
      <i style="background:#a9c83a"></i>≥80 зелений &nbsp;<i style="background:#d5b24e"></i>55+ жовтий &nbsp;<i style="background:#e8963c"></i>35+ оранжевий &nbsp;<i style="background:#c05746"></i>&lt;35 червоний &nbsp;<i></i>без завдань</div></details></div>`
      : emptyVeil('📈', 'Кожен стовпчик — % одного дня. Виконай сьогоднішні завдання — і тут зʼявиться перший результат.')}
  </div>`;'''
assert old_spark in s, 'spark'
s = s.replace(old_spark, new_spark)

p.write_text(s, encoding='utf-8')
print('part 1 done')
