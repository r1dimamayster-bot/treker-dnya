# -*- coding: utf-8 -*-
import io

pa = '/mnt/d/treker-dnya/app.js'
s = io.open(pa, encoding='utf-8').read()

# 1) функція підбадьорення перед toggleTask
anchor = 'function toggleTask(dateStr, id) {'
cheer = '''/* ---------- підбадьорюючі повідомлення ---------- */
const CHEER_EARLY = [
  ['💪', 'Гарний початок', 'кожен крок рахується — ти вже далі, ніж учора'],
  ['🌱', 'Молодець!', 'маленькі кроки дають великі зміни — звичка формується саме зараз'],
  ['⭐', 'Так тримати', 'це крок до більшого — перші дні найважчі, і ти справляєшся'],
  ['🔥', 'Крок за кроком', 'кожне ✓ — інвестиція в себе, а не просто галочка'],
  ['🧭', 'Правильний шлях', 'система маленьких перемог сильніша за мотивацію'],
  ['💚', 'Пишаємось', 'ти будуєш звичку, а звичка потім будує тебе'],
];
const CHEER_FULL = [
  'усе виконано! Тепер — відпочинь: відновлення така ж частина прогресу, як і праця. Не перенапружуйся — завтра новий день',
  'ідеальний день! Але пам’ятай: спринти виграють на коротких дистанціях, а ти у марафоні. Відпочинь без докорів сумління',
  'день закритий на повну! Найкраще що можна зробити зараз — розслабитись. Завтрашня енергія народжується сьогоднішнім відпочинком',
];
let _cheeredFull = {};
function cheerOnDone(ds) {
  if (typeof gToast !== 'function') return;
  const todays = S.tasks.filter(t => taskOn(t, ds) && !t.until);
  const left = todays.filter(t => !(entry(ds, t.id) || {}).done).length;
  if (!left && todays.length) {
    if (_cheeredFull[ds]) return;
    _cheeredFull[ds] = 1;
    gToast('🏆', 'День закритий повністю!', CHEER_FULL[(Math.random() * CHEER_FULL.length) | 0]);
    return;
  }
  // перші 7 днів користування — випадкові підбадьорення (не на кожне, щоб не набридало)
  const dayN = Math.round((today() - new Date(gameStart() + 'T12:00:00')) / 86400000);
  if (dayN <= 6 && Math.random() < 0.4) {
    const m = CHEER_EARLY[(Math.random() * CHEER_EARLY.length) | 0];
    gToast(m[0], m[1], m[2]);
  }
}

'''
assert s.count(anchor) == 1, 'anchor count %d' % s.count(anchor)
s = s.replace(anchor, cheer + anchor, 1)

# 2) виклик після виконання завдання (тільки сьогодні, тільки коли відмічаємо виконаним)
old = '''  e.done = !e.done;
  if (e.done) e.fail = false;
  e.ts = e.done ? Date.now() : null;
  save(); render();
}
/* серія послідовних'''
new = '''  e.done = !e.done;
  if (e.done) e.fail = false;
  e.ts = e.done ? Date.now() : null;
  save(); render();
  if (e.done && dateStr === fmtD(today())) cheerOnDone(dateStr);
}
/* серія послідовних'''
assert s.count(old) == 1, 'toggle count %d' % s.count(old)
s = s.replace(old, new)

io.open(pa, 'w', encoding='utf-8', newline='').write(s)
print('app ok')
