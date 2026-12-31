import io

src = io.open('app.js', encoding='utf8').read()

# 1. rename openModal -> openTaskForm
old_fn = 'function openModal(id) {'
assert src.count(old_fn) == 1
src = src.replace(old_fn, 'function openTaskForm(id) {')

# 2. extract wiring block into wireTaskForm
wire_start = "  const PRIO_N = ['низький', 'середній', 'важливий', 'дуже важливий', 'критичний'];"
wire_end = "  m.querySelector('#fName').focus();\n}"
i0 = src.index(wire_start)
i1 = src.index(wire_end, i0) + len(wire_end)
wire = src[i0:i1]
# wiring ends the function; replace with call + close
src = src[:i0] + '  wireTaskForm(m, t);\n}' + src[i1:]

# build wireTaskForm fn (strip trailing close brace, re-add)
body = wire[: -len('\n}')]
wire_fn = '\n/* спільна розв\'язка слухачів форми завдання — використовується і повною формою, і візардом */\nfunction wireTaskForm(m, t) {\n' + body + '\n}\n'

# insert wireTaskForm + wizard right after openTaskForm's closing brace
anchor = '  wireTaskForm(m, t);\n}'
pos = src.index(anchor) + len(anchor)

wizard = '''
/* -------- візард створення завдання (пошаровий) -------- */
function openModal(id) {
  if (id) return openTaskForm(id);   // редагування — повна форма
  openTaskWiz();
}

function openTaskWiz() {
  const m = document.getElementById('modal');
  m.classList.remove('wide', 'accwide');
  const EXAMPLES = ['Ранкова зарядка', 'Читання 20 сторінок', 'Підйом о 6:30', 'Англійська 15 хв',
                    'Прогулянка 5 км', 'Без солодкого', 'Тренування', 'Вода 2 літри'];
  m.innerHTML = `
    <h3 class="add-heading">${addIcon('task')}Нове завдання</h3>
    <div class="wiz-dots"><i class="on"></i><i></i><i></i><i></i></div>

    <div class="wiz-step" data-s="1">
      <div class="f-sec">Крок 1 · Що ти хочеш робити?</div>
      <div class="f-row"><label>Назва завдання</label>
        <input type="text" id="fName" placeholder="Наприклад: Читання книги" maxlength="120"></div>
      <div class="wiz-ex"><span class="muted">або обери ідею:</span>
        <div class="wiz-ex-chips">${EXAMPLES.map(x => `<button type="button" class="wiz-chip" data-x="${esc(x)}">${esc(x)}</button>`).join('')}</div>
      </div>
    </div>

    <div class="wiz-step" data-s="2" hidden>
      <div class="f-sec">Крок 2 · Категорія і час</div>
      <div class="f-row"><label>Категорія <span class="f-info" title="Група завдань. Категорії качаються окремо — виконання дає XP категорії і піднімає її рівень">i</span></label>
        <select id="fCat">${Object.entries(CATS).map(([k, c]) =>
          `<option value="${k}">${c.n}</option>`).join('')}
          <option value="__new" class="f-newcat">＋ Нова категорія…</option></select></div>
      <div class="f-row"><label>Час виконання <span class="f-opt">— необов'язково</span> <span class="f-info" title="Плановий час виконання — показується біля назви і нагадує в стрічці">i</span></label>
        <input type="time" id="fTime" class="t-in" value=""></div>
      <div class="f-row"><label class="f-check"><input type="checkbox" id="fHasM"> Рахувати кількість (сторінки, км, грн…) <span class="f-opt">— необов'язково</span></label>
        <div id="fMbox" class="f-mbox" style="display:none">
          <label class="f-sublabel">Чим вимірюємо</label>
          <div class="f-units">
            ${['хв', 'стор.', 'км', 'грн', 'рази', 'кг'].map(u =>
              `<button type="button" class="f-unit" data-u="${u}">${u}</button>`).join('')}
          </div>
          <input type="text" id="fUnit" class="f-unit-in" value="" placeholder="…або своя одиниця (напр. км греблі)">
        </div></div>
    </div>

    <div class="wiz-step" data-s="3" hidden>
      <div class="f-sec">Крок 3 · Скільки балів варте?</div>
      <div class="f-row"><label>Важкість: <span class="w-out" id="fWv">5</span> / 10 <span class="f-info" title="Наскільки велика це справа. Дрібна (полити квіти) — 1–3 · звичайна — 4–6 · велика (тренування) — 7–10. Більша вага = більше відсотків у підсумку дня">i</span></label>
        <div class="w-range-row"><input type="range" class="f-range" id="fW" min="1" max="10" step="1" value="5"></div>
      </div>
      <div class="f-row"><label>Пріоритет: <b id="fPv">3 — важливий</b> <span class="f-info" title="Наскільки терміново. Кожен рівень додає +10% до максимуму балів">i</span></label>
        <input type="range" class="f-range" id="fPrio" min="1" max="5" step="1" value="3">
      </div>
      <input type="hidden" id="fD0" value="5"><span id="fD0v" hidden>5</span>
    </div>

    <div class="wiz-step" data-s="4" hidden>
      <div class="f-sec">Крок 4 · Коли виконувати?</div>
      <div class="f-row"><label>Повтор</label>
        <select id="fRep">
          <option value="week" selected>дні тижня</option>
          <option value="day">щодня</option>
          <option value="month">дати місяця</option>
          <option value="once">один раз (дата)</option>
        </select></div>
      <div class="f-row" id="fWeekBox"><label>Дні виконання</label>
        <div class="day-chips">${DAYS.map((n, i) =>
          `<label class="day-chip"><input type="checkbox" class="fDay" value="${i}"><span>${n}</span></label>`).join('')}</div>
        <div class="f-presets">
          <button type="button" class="f-pre" data-days="0,1,2,3,4,5,6">Всі</button>
          <button type="button" class="f-pre" data-days="0,1,2,3,4">Будні</button>
          <button type="button" class="f-pre" data-days="5,6">Вихідні</button>
        </div></div>
      <div class="f-row" id="fMonthBox" style="display:none"><label>Числа місяця</label>
        <div class="day-chips mdays">${Array.from({ length: 31 }, (_, i) => i + 1).map(dn =>
          `<label class="day-chip"><input type="checkbox" class="fMDay" value="${dn}"><span>${dn}</span></label>`).join('')}</div>
      </div>
      <div class="f-row" id="fOnceBox" style="display:none"><label>Дата виконання</label>
        <input type="date" id="fDate" class="date-in" value="${fmtD(addDays(today(), S.ui.dayOffset || 0))}">
      </div>
      <div class="f-row" id="fFromBox"><label>Діє з дати</label>
        <input type="date" id="fFrom" class="date-in" value="${fmtD(today())}">
      </div>
    </div>

    <div class="modal-actions">
      <button class="btn ghost" data-action="close-modal">Скасувати</button>
      <button class="btn ghost" id="wizBack" hidden>← Назад</button>
      <button class="btn" id="wizNext">Далі →</button>
      <button class="btn lime" data-action="save-task" data-id="" id="wizSave" hidden>Зберегти ✓</button>
    </div>`;
  document.getElementById('modalBackdrop').hidden = false;

  let ws = 1;
  const showW = n => {
    ws = n;
    m.querySelectorAll('.wiz-step').forEach(s => s.hidden = +s.dataset.s !== n);
    m.querySelectorAll('.wiz-dots i').forEach((d, k) => d.classList.toggle('on', k < n));
    m.querySelector('#wizBack').hidden = n === 1;
    m.querySelector('#wizNext').hidden = n === 4;
    m.querySelector('#wizSave').hidden = n !== 4;
    if (n === 4) {   // показати правильні розкладні блоки
      const v = m.querySelector('#fRep').value;
      m.querySelector('#fWeekBox').style.display = v === 'week' ? '' : 'none';
      m.querySelector('#fMonthBox').style.display = v === 'month' ? '' : 'none';
      m.querySelector('#fOnceBox').style.display = v === 'once' ? '' : 'none';
      m.querySelector('#fFromBox').style.display = v === 'once' ? 'none' : '';
    }
  };
  m.querySelector('#wizNext').addEventListener('click', () => {
    if (ws === 1) {
      const nm = m.querySelector('#fName');
      if (!nm.value.trim()) { nm.focus(); nm.classList.add('shake'); setTimeout(() => nm.classList.remove('shake'), 500); return; }
    }
    if (ws < 4) showW(ws + 1);
  });
  m.querySelector('#wizBack').addEventListener('click', () => { if (ws > 1) showW(ws - 1); });
  m.querySelectorAll('.wiz-chip').forEach(b => b.addEventListener('click', () => {
    m.querySelector('#fName').value = b.dataset.x;
    showW(2);
  }));
  wireTaskForm(m, null);
  showW(1);
}
'''

src = src[:pos] + '\n' + wire_fn + wizard + src[pos:]
io.open('app.js', 'w', encoding='utf8').write(src)
print('patched')
