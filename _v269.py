# -*- coding: utf-8 -*-
import io

# ---- app.js: коротші підписи в рядках менеджера + «Змінити» → компактна іконка ✎
p = '/mnt/d/treker-dnya/app.js'
s = io.open(p, encoding='utf-8').read()

old = '<div class="t-sub">${daysLabel(t)} · вага ${t.w}/10'
new = '<div class="t-sub">${daysLabel(t)} · ${t.w}/10'
assert s.count(old) == 1, 'sub weight not found'
s = s.replace(old, new)

old = "? ` · метрика: ${esc(t.metric.unit)}${t.metric.conv?.type === 'fuel' ? ' (км → л → грн)' : t.metric.conv?.type === 'coef' ? ' (× коеф.)' : ''}`"
new = "? ` · ${esc(t.metric.unit)}${t.metric.conv?.type === 'fuel' ? ' → грн' : t.metric.conv?.type === 'coef' ? ' ×коеф' : ''}`"
assert s.count(old) == 1, 'metric label not found'
s = s.replace(old, new)

old = '<button class="btn ghost sm" data-action="edit" data-id="${t.id}">Змінити</button>'
new = '<button class="btn ghost sm" data-action="edit" data-id="${t.id}" title="змінити">✎</button>'
assert s.count(old) == 1, 'edit btn not found'
s = s.replace(old, new)
io.open(p, 'w', encoding='utf-8', newline='').write(s)

# ---- styles.css: мобільний рядок завдання — назва на всю ширину, дії другим рядком
p = '/mnt/d/treker-dnya/styles.css'
s = io.open(p, encoding='utf-8').read()
old = """@media(max-width:760px){
  .tm-wrap{flex-direction:column;overflow:auto;min-height:0}
  .tm-cats{flex:none;width:auto;border-left:none;border-top:1px solid var(--line);padding:12px 0 0}
  .cat-row{grid-template-columns:110px 1fr 48px}
  .cat-row .cat-w{display:none}
}"""
new = """@media(max-width:760px){
  .tm-wrap{flex-direction:column;overflow:auto;min-height:0}
  .tm-cats{flex:none;width:auto;border-left:none;border-top:1px solid var(--line);padding:12px 0 0}
  .cat-row{grid-template-columns:110px 1fr 48px}
  .cat-row .cat-w{display:none}
  /* рядок завдання: назва+мета на всю ширину першим рядком, стрілки/категорія/кнопки — другим */
  .tm-tasks .manage-row{flex-wrap:wrap;gap:6px 8px;padding:12px 2px}
  .tm-tasks .manage-row .grip{display:none}                 /* на тачі drag не працює — лишаються стрілки */
  .tm-tasks .manage-row .grow{flex:1 1 100%;order:-1}
  .tm-tasks .manage-row .task-name{font-size:15px;line-height:1.3}
  .tm-tasks .manage-row .t-sub{font-size:11px}
  .tm-tasks .manage-row .mv{display:inline-flex;flex-direction:row;gap:3px}
  .tm-tasks .manage-row .mv-btn{width:32px;height:32px;font-size:12px;display:inline-flex;align-items:center;justify-content:center}
  .tm-tasks .manage-row .btn.sm{min-width:38px;height:38px;display:inline-flex;align-items:center;justify-content:center}
  .tm-tasks .manage-row .cat-chip{margin-left:auto}
}"""
assert s.count(old) == 1, 'tm mobile block not found'
s = s.replace(old, new)
io.open(p, 'w', encoding='utf-8', newline='').write(s)
print('ok')
