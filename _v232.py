# -*- coding: utf-8 -*-
import io

# 1) app.js — на мобільному клік по назві відкриває шторку дій, на десктопі — примітку як раніше
pa = '/mnt/d/treker-dnya/app.js'
s = io.open(pa, encoding='utf-8').read()

old_disp = "else if (a === 'note-open') openTaskNote(el.dataset.date, el.dataset.id);"
new_disp = """else if (a === 'note-open') {
    const mob = matchMedia('(max-width:760px)').matches;
    if (mob && !el.closest('.tsheet')) openTaskSheet(el.dataset.date, el.dataset.id);
    else { closeTaskSheet(); openTaskNote(el.dataset.date, el.dataset.id); }
  }"""
assert s.count(old_disp) == 1, 'disp count %d' % s.count(old_disp)
s = s.replace(old_disp, new_disp)

# функції шторки — вставляємо перед openTaskNote
anchor = 'function openTaskNote('
assert anchor in s, 'no anchor'
sheet_js = '''/* ---------- мобільна шторка дій по завданню ---------- */
function closeTaskSheet() {
  const x = document.querySelector('.tsheet-bd');
  if (x) x.remove();
}
function openTaskSheet(ds, id) {
  closeTaskSheet();
  const t = S.tasks.find(x => x.id === id); if (!t) return;
  const e = entry(ds, id);
  const done = !!e?.done, fail = !!e?.fail;
  const bd = document.createElement('div');
  bd.className = 'tsheet-bd';
  bd.innerHTML = `<div class="tsheet">
    <div class="tsheet-name">${esc(t.name)}</div>
    <div class="tsheet-btns">
      <button class="tsheet-btn ok${done ? ' on' : ''}" data-action="toggle" data-date="${ds}" data-id="${id}">✓<span>Виконано</span></button>
      <button class="tsheet-btn no${fail ? ' on' : ''}" data-action="fail" data-date="${ds}" data-id="${id}">✕<span>Не виконано</span></button>
      <button class="tsheet-btn" data-action="timer-start" data-id="${id}">⏱<span>Таймер</span></button>
      <button class="tsheet-btn" data-action="note-open" data-date="${ds}" data-id="${id}">🗒<span>Примітки</span></button>
    </div>
    <button class="tsheet-close">Скасувати</button>
  </div>`;
  document.body.appendChild(bd);
  bd.addEventListener('click', ev => {
    if (ev.target === bd || ev.target.closest('.tsheet-close')) { closeTaskSheet(); return; }
    const act = ev.target.closest('[data-action]');
    if (act && act.dataset.action !== 'note-open') setTimeout(closeTaskSheet, 140);
  });
}

'''
s = s.replace(anchor, sheet_js + anchor, 1)
io.open(pa, 'w', encoding='utf-8', newline='').write(s)
print('app ok')

# 2) styles.css — ховаємо кнопки-стовпчик на мобільному, стилі шторки
pc = '/mnt/d/treker-dnya/styles.css'
css = io.open(pc, encoding='utf-8').read()
css += '''
/* ---------- v232: мобільна шторка дій завдання ---------- */
@media(max-width:760px){
  .grid-today .task-table td:has(> .cell-btns){display:none}
  .grid-today .task-table .grip-td{display:none}
  .grid-today .task-table .nm-click{display:block;padding:7px 2px;font-size:13.5px;line-height:1.35}
  .grid-today .task-table td{padding-top:5px;padding-bottom:5px}
}
.tsheet-bd{position:fixed;inset:0;background:rgba(0,0,0,.45);z-index:900;display:flex;align-items:flex-end;justify-content:center;animation:tsheetFade .15s}
@keyframes tsheetFade{from{opacity:0}}
.tsheet{background:var(--card-bg,#fdfcf8);width:100%;max-width:480px;border-radius:20px 20px 0 0;padding:18px 16px calc(18px + env(safe-area-inset-bottom,0px));box-shadow:0 -10px 34px rgba(0,0,0,.3);animation:tsheetUp .2s ease-out}
@keyframes tsheetUp{from{transform:translateY(40px)}}
.tsheet-name{font-weight:700;font-size:15.5px;margin-bottom:14px;text-align:center;line-height:1.3}
.tsheet-btns{display:grid;grid-template-columns:1fr 1fr;gap:10px}
.tsheet-btn{display:flex;flex-direction:column;align-items:center;gap:5px;padding:15px 8px;border-radius:15px;border:1.5px solid rgba(0,0,0,.14);background:transparent;font-size:23px;font-family:inherit;cursor:pointer;color:inherit}
.tsheet-btn span{font-size:12px;font-weight:600}
.tsheet-btn.ok{border-color:#8fbf4f;color:#5d8a2c}
.tsheet-btn.no{border-color:#d98f80;color:#b0564a}
.tsheet-btn.on{background:rgba(0,0,0,.06);box-shadow:inset 0 1px 4px rgba(0,0,0,.12)}
.tsheet-close{width:100%;margin-top:10px;padding:13px;border:none;background:rgba(0,0,0,.08);border-radius:13px;font-weight:600;font-size:14px;font-family:inherit;cursor:pointer;color:inherit}
body.dark .tsheet{background:#26261f}
body.dark .tsheet-btn{border-color:rgba(255,255,255,.18)}
body.dark .tsheet-close{background:rgba(255,255,255,.1)}
'''
io.open(pc, 'w', encoding='utf-8', newline='').write(css)
print('css ok')
