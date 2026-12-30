# -*- coding: utf-8 -*-
# прибираємо «бали» зі звань — прохання користувача
import io

g = io.open('game.js', encoding='utf-8').read()

# 1. таблиця звань — без «балів»: лише інсигнія + назва (+ позначка «ти тут»)
old = '''    const rows = FULL_RANKS.map((n, i) => {
      return `<tr class="gd-rank-row${rankInfo().idx === i ? ' cur' : ''}" data-action="rank-how" data-r="${i}"><td><svg width="24" height="33" viewBox="0 0 70 96"><rect x="4" y="4" width="62" height="88" rx="8" fill="#232b1e" stroke="${rankColor(i)}" stroke-width="2"/>${rankInsignia(i)}</svg></td>
        <td><b>${n}</b></td><td class="muted">${i === 0 ? 'є одразу' : `треба ${i} балів`}</td><td style="text-align:right;color:var(--muted)">›</td></tr>`;
    }).join('');'''
new = '''    const rows = FULL_RANKS.map((n, i) => {
      return `<tr class="gd-rank-row${rankInfo().idx === i ? ' cur' : ''}" data-action="rank-how" data-r="${i}"><td><svg width="24" height="33" viewBox="0 0 70 96"><rect x="4" y="4" width="62" height="88" rx="8" fill="#232b1e" stroke="${rankColor(i)}" stroke-width="2"/>${rankInsignia(i)}</svg></td>
        <td><b>${n}</b></td><td class="muted">${rankInfo().idx === i ? '← ти тут' : ''}</td><td style="text-align:right;color:var(--muted)">›</td></tr>`;
    }).join('');'''
assert old in g, 'ranks rows'
g = g.replace(old, new, 1)

# 2. модалка — жодних балів, лише прості слова
old = '''    const left = i - rk.idx;
    how = `<p><b>Треба ще ${left} ${left === 1 ? 'бал' : left < 5 ? 'бали' : 'балів'}</b> (у тебе ${rk.idx} з ${i}).</p>
      <p>Бали дають так: <b>виконуй завдання щодня.</b> Наприкінці місяця дивимося, як пройшов місяць:</p>
      <ul style="margin:8px 0;padding-left:20px;line-height:1.7">
        <li>виконано хоча б половину всіх завдань — <b>+1 бал</b></li>
        <li>місяць дуже добрий — <b>+2 бали</b></li>
        <li>місяць просто супер — <b>+3 бали</b></li>
      </ul>
      <p>Тобто найпростіше правило: <b>не пропускай дні</b> — і звання прийде саме. Твій темп вирішує, як швидко.</p>`;'''
new = '''    how = `<p>Зараз ти — <b>${esc(FULL_RANKS[rk.idx])}</b>, а попереду ще ${i - rk.idx} ${i - rk.idx === 1 ? 'звання' : 'звань'} до цього.</p>
      <p>Як його отримати? Нічого особливого робити не треба — <b>просто виконуй свої завдання щодня</b> і не пропускай дні.</p>
      <p>Кожен добрий місяць піднімає тебе вище. Хороший місяць — ще вище. Твій темп вирішує, як швидко ти сюди дійдеш. 🚀</p>`;'''
assert old in g, 'rankhow text'
g = g.replace(old, new, 1)
io.open('game.js', 'w', encoding='utf-8', newline='\n').write(g)
print('ranks simplified')
