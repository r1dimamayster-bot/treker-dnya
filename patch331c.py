# -*- coding: utf-8 -*-
# v331 part 3: прості тексти в модалці звання
import io

s = io.open('app.js', encoding='utf-8').read()

old = "<div class=\"rk-statline\">усього за кар'єру: <b>${totMe} міс.-екв</b>${bestS ? ` · найсильніший рік: <b>${bestS.y}</b>` : ''}</div>"
new = "<div class=\"rk-statline\">балів за всю кар'єру: <b>${totMe}</b>${bestS ? ` · найкращий рік: <b>${bestS.y}</b>` : ''}</div>"
assert old in s, 'statline'
s = s.replace(old, new, 1)

old = '<div class="muted" style="font-size:10.5px;margin-top:6px">місяць ≥50% → +1 · ≥130% → +2 · ≥150% → +3 міс.-екв · серії дають ще +1 · кожен рік — з нуля</div>'
new = '<div class="muted" style="font-size:10.5px;margin-top:6px">бали дають за місяці: половина завдань — +1, дуже добрий — +2, супер — +3 · 1 січня все починається з нуля</div>'
assert old in s, 'statfooter'
s = s.replace(old, new, 1)

old = '<div class="rk-big-prog">${rk.ladderNeed ? `до «${rankOf(rk.ladderNext)}» цього місяця треба ≥${rk.ladderNeed}%` : \'вершина драбини цього року взята 🏆\'}</div>'
new = '<div class="rk-big-prog">${rk.ladderNeed ? `щоб стати «${rankOf(rk.ladderNext)}», цього місяця виконуй хоча б ${rk.ladderNeed}% завдань щодня` : \'ти на вершині цього року 🏆\'}</div>'
assert old in s, 'bigprog'
s = s.replace(old, new, 1)

io.open('app.js', 'w', encoding='utf-8', newline='\n').write(s)
print('rank texts ok')
