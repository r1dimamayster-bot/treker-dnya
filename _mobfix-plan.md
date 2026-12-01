# Мобільна адаптація index.html — знахідки та план (v220 WIP)

## Інструменти (вже готові в репо)
- `_mobcdp.py` — CDP-скріншоти/діагностика з емуляцією 390px mobile (chrome --remote-debugging-port=9333)
- `_cdprun.ps1` — обгортка: `-mode diag|shot|eval`
- `_slice.py` — ріже скрін на шматки _s1.png...
- Локальний сервер: python http.server 53315 на Windows (вже запущений)
- ВАЖЛИВО: headless --window-size мінімум 500px — тільки CDP дає справжні 390px!
- bash heredoc їсть backticks і $ — писати файли write-tool!

## КЛЮЧОВА ПРИЧИНА БАГІВ (знайдено!)
`.hero{padding:76px 0 60px}` ПЕРЕБИВАЄ `.wrap{padding:0 22px}` — header має обидва класи (class="wrap hero"),
горизонтальний паддінг = 0 → текст і демо-картка впритик до країв екрана на мобільному.
Аналогічно `.nav-in{padding:14px 0}` — div class="wrap nav-in" — nav без горизонтального паддінгу.
Виміряно CDP: hero 0..390 padL=0px при vw=390.

## Знайдені проблеми (зі скрінів _s1-s2 + diag)
1. [КРИТ] hero: текст і демо-картка без бокових відступів — flush до країв
2. [КРИТ] nav: nav-in без горизонтального паддінгу
3. mock-hint "👆 спробуй клікнути" вилізаеть за правий край (docW=409 при vw=390)
4. fx-vin елементи w=402/434 — переповнення в pinned-секціях (можливо навмисне full-bleed)
5. rp-node в rp-track — false positive (всередині overflow-x:auto скролу)
6. Скріни pinned-секцій (fxscroll 540vh, climb 300vh) у статичному захопленні = порожнеча — артефакт,
   реальну поведінку треба перевіряти CDP-скролом, НЕ статичним скріном

## План виправлень
- .hero: padding 76px 22px 60px (не перебивати горизонталь)
- .nav-in: padding 14px 22px
- Пошукати ІНШІ класи що комбінуються з .wrap і перебивають padding (grep padding rules)
- mock-hint: приховати/перепозиціонувати на мобільному
- Перевірити слайси s7-s11 (vitrine, philo, rankpath, auth, share, footer)
- Після правок: повторний shot + перевірка, бамп v220, commit+push

## Стан: v220 запушено — hero/nav/mock-polish виправлено. ЗАЛИШИЛОСЬ: перевірка scroll-секцій на реальному скролі, nav-links на мобільному, auth/share/footer секції
