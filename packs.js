/* ================= стартові набори завдань — спільний модуль =================
   Використовується і лендінгом (index.html), і програмою (app.js).
   Константи PACK_* внутрішні — щоб не конфліктувати з ALL/WEEKDAYS у app.js.
   ВАЖЛИВО: вміст наборів редагується лише тут — обидві сторінки беруть звідси. */

const PACK_ALL = [0, 1, 2, 3, 4, 5, 6];
const PACK_WD = [0, 1, 2, 3, 4];

const TASK_PACKS = [
  { id: 'morning', n: '🌅 Ранкова рутина', tasks: [
    ['Підйом до 7:00', 'morning', 6, PACK_ALL], ['Заправлене ліжко', 'morning', 3, PACK_ALL],
    ['Ранкова зарядка', 'sport', 5, PACK_ALL], ['1,5 л води', 'food', 4, PACK_ALL],
    ['Ранковий душ', 'morning', 3, PACK_ALL], ['Сніданок', 'food', 2, PACK_ALL]] },
  { id: 'sport', n: '💪 Спорт і здоровʼя', tasks: [
    ['Тренування (Пн, Ср, Пт)', 'sport', 8, [0, 2, 4]], ['Прогулянка 5 км', 'sport', 6, PACK_ALL, { unit: 'км' }],
    ['2 л води', 'food', 4, PACK_ALL], ['Без солодкого', 'discipline', 5, PACK_ALL],
    ['Вечірня розминка', 'sport', 4, PACK_ALL], ['Сон до 23:00', 'rest', 6, PACK_ALL]] },
  { id: 'study', n: '📚 Навчання і робота', tasks: [
    ['30 хв навчання', 'work', 7, PACK_ALL], ['Читання 20 сторінок', 'rest', 5, PACK_ALL, { unit: 'стор.' }],
    ['План дня вранці', 'work', 4, PACK_WD], ['Фокус-сесія (помодоро)', 'work', 6, PACK_ALL],
    ['Соцмережі ≤ 30 хв', 'discipline', 5, PACK_ALL], ['Підсумок дня', 'summary', 4, PACK_ALL]] },
  { id: 'discipline', n: '⚔️ Дисципліна', tasks: [
    ['Ранок без телефону', 'discipline', 5, PACK_ALL], ['Соцмережі ≤ 30 хв', 'discipline', 6, PACK_ALL],
    ['Без імпульсивних покупок', 'discipline', 5, PACK_ALL], ['Відбій до 23:00', 'discipline', 6, PACK_ALL],
    ['Прибирання (Сб)', 'other', 4, [5]], ['Підбиття тижня (Нд)', 'summary', 5, [6]]] },
  { id: 'empty', n: '➕ Пустий старт', tasks: [] },
];

function packTasks(packId) {
  const p = TASK_PACKS.find(x => x.id === packId);
  const uid = () => Math.random().toString(36).slice(2, 10);
  const mk = (name, cat, w, days, metric) => ({ id: uid(), name, cat, w, days, metric: metric || null });
  return (p ? p.tasks : []).map(a => mk(...a));
}
const freshData = (packId) => ({ tasks: packTasks(packId), log: {}, temp: [], notes: [], dreams: [], game: {}, appTime: 0 });

/* картковий вибір набору — малює картки з іконками й кількістю завдань.
   Повертає функцію-геттер обраного id. */
function renderPackGrid(el, initial) {
  if (!el) return () => 'empty';
  let sel = initial || 'morning';
  function paint() {
    el.innerHTML = TASK_PACKS.map(p => {
      const parts = p.n.split(' ');
      const icon = parts[0], label = parts.slice(1).join(' ');
      return `<button type="button" class="pack-card${p.id === sel ? ' on' : ''}" data-pack="${p.id}">
        <span class="pk-ico">${icon}</span>
        <b>${label}</b>
        <span class="pk-cnt">${p.tasks.length ? p.tasks.length + ' завдань' : 'чистий аркуш'}</span>
      </button>`;
    }).join('');
  }
  paint();
  el.onclick = e => {
    const b = e.target.closest('[data-pack]');
    if (!b) return;
    sel = b.dataset.pack;
    paint();
  };
  return () => sel;
}
