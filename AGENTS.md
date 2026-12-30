# Treker-dnya — правила для агентів

## Бамп версії (ОБОВ'ЯЗКОВО всі місця разом!)
При кожному релізі синхронно оновлювати:
- `?v=N` у index.html і app.html
- `const VER = N;` у index.html і app.html — ЧИСЛО БЕЗ ЛАПОК (regex: `const VER = \d+`)
- `td-web-vN` у sw.js (regex: `td-web-v\d+`)
- `?v=N` у списку ASSETS у sw.js
- `{"v": N}` у version.json (для нативної апки — банер «доступне оновлення»)

Розсинхрон VER і td-web-v → нескінченна петля перезавантажень у всіх користувачів (hotfix 65df9c7).

## Деплой
Пуш у main на https://github.com/r1dimamayster-bot/treker-dnya.git — GitHub Pages деплоїть 1-2 хв.
Пушити через Windows PowerShell (з WSL немає мережі до github).

## Тести
Chrome headless через PowerShell-скрипти (.ps1 писати write-tool, не heredoc — bash їсть $).
Локальний сервер: python -m http.server 53315 на Windows-стороні (WSL-сервер Windows не бачить).

## Python-патчі з JS-рядками
При записі \n всередину JS-рядків через write-tool+python подвійне декодування: JSON \\n → python-файл \n → python інтерпретує як newline. Надійний спосіб: BS=chr(92); n=BS+"n" і конкатенація (див. інцидент hotfix v209 — зламаний синтаксис app.js потрапив на прод).

## Домен
Продакшн: https://treker.pp.ua (pp.ua через nic.ua, безкоштовний, продовження щороку руками в кабінеті).
GitHub Pages сам редіректить r1dimamayster-bot.github.io/treker-dnya/ → treker.pp.ua.
Всі посилання в коді динамічні (location.origin) — НЕ хардкодити домен.

## Центр оновлень (updates.js)
Записи додавати НА ПОЧАТОК масиву UPDATES у updates.js ТІЛЬКИ коли власник явно просить — нічого автоматично:
{ d:'дд.мм.рррр', i:'емодзі', t:'короткий заголовок', x:'опис 1-2 речення для користувача (не технічний!)' }

## ⚠️ КРИТИЧНО: styles.css частково згублений (виявлено v268)
Секції з коментарями intact, але ТІЛА ПРАВИЛ ПОРОЖНІ (імовірно скрипт дедуплікації v210 з'їв їх).
Приклади: секція «Мої завдання» (біля колишнього рядка 1082), медіа-блоки біля 1093, «привітання дня», «календар-дашборд» — пусті.
Саме тому «Мої завдання» на мобільному виглядає жахливо — CSS відсутній.
ПЕРША ЗАДАЧА НОВОЇ СЕСІЇ: звести git log -p -- styles.css, відновити/переписати згублені секції, або переписати заново:
- .tm-wrap/.tm-tasks/.tm-cats (завдання ліворуч категорії праворуч на десктопі, на мобільному — стовпчик, рядки на всю ширину)
- прибрати зайвий текст у рядках завдань менеджера (користувач просив)
Також з колишнього списку: відступ між «Ефективність категорій»/«Ефективність по завданнях»; Нагороди — менше тексту + перша нагорода за початок.

## Мобільна нативна оболонка (Capacitor) — важливі пастки
- window.X не бачить let-глобали! S, ACC, supa оголошені через let — window.S завжди undefined. У mobile.js використовувати typeof X !== 'undefined'. Інцидент v329: кнопка «назад» згортала апку, Google-вхід не обмінював код.
- adjustMarginsForEdgeToEdge='force' у capacitor.config.json — контент не залазить під системні панелі; разом з windowLightStatusBar (patch-android.mjs) годинник/батарея читабельні.
- Збірка APK: bash tests/build-apk.sh у WSL (Java 21, node з ~/tools/node). APK → mobile/dist/treker-dnya-debug.apk.
- Емулятор: tests/emu-step.ps1 install|launch|shot <name>|tap x y|back|swipe x1 y1 x2 y2 — скріни писати ТІЛЬКИ через shell screencap+pull (exec-out манглить бінарники через PowerShell-енкодинг). Координати tap/swipe у РЕАЛЬНИХ пікселях (скріншот 1080x2400 = реальні).
- НІКОЛИ не писати bash-heredoc із backticks у тілі — вони виконуються як команди навіть у quoted-heredoc у цьому середовищі. Тільки python-файли або python3-stdin без backticks.

## Діалог оцінки виконання — НЕ БАГ, а дизайн
Кнопка «✓ Виконано» disabled, доки користувач не торкнеться слайдера оцінки (tV). М'яка підказка «· за замовчуванням». Не «чинити» — так задумано, щоб оцінка була свідомою.

## Свайп-навігація
Порядок = візуальний порядок навпанелі: primaryTabs() + решта TABS. LOCK лише для input/textarea/select/dialog/.modal/.sheet/.rank-scroll — НЕ додавати великі контейнери (календар, кнопки), інакше свайп мертвий на більшості екрана.

## Аватарки/фото (v330)
- Всі фото від input[type=file] стискаються: аватарки через openAvatarCropper (256px jpeg), мрії/нотатки через imgCompressFile. НІКОЛИ не зберігати r.result сирий у сховище — квота localStorage.
- Кроппер: прев'ю має використовувати ОКРЕМИЙ objectURL (той що з imgFromFile — відкликаний одразу після decode).
- objectURL/img у WebView працюють, але великі PNG-шум декодуються секундами на емуляторі — не баг.
- CSP: connect-src має включати https://treker.pp.ua — інакше перевірка оновлень падає у нативній апці (WebView origin = https://localhost).
- Chrome/Edge headless на цій машині повертають порожній dump-dom (env-проблема) — не використовувати для тестів, тестувати на емуляторі.

## v331 уроки
- Python-патч: print("ok") НЕ означає що записано — якщо скрипт падає далі (SystemExit/assert), wr() не виконується і зміни втрачені мовчки. Перевіряти grep'ом після кожного патча.
- sync-web.mjs має ЯВНИЙ список файлів — новий js-модуль треба додавати туди, інакше в APK його нема.
- input[type=time] у Chromium: текст значення центрується/їде вправо — лікується .t-in::-webkit-date-and-time-value{text-align:left}.
- Емулятор після install -r вантажить апку 8-15с (splash) — робити sleep 8-10 перед shot.


## Headless-перевірка десктопу (v333)
- Chrome потребує --headless=new (старий --headless прибрано), інакше тихо нічого не робить.
- Профілі tests/dt-profN — одноразові: старий профіль кешує css. Сід: спочатку dump-dom test-seed.html, потім screenshot app.html (ДВА окремі виклики powershell, не в одному -Command).
- tests/crop.ps1 — кроп скриншотів через System.Drawing (pip/PIL у WSL немає).
- test-probe.html — iframe-зонд: читає getComputedStyle і пише в <pre id=out>, читаємо через dump-dom.

## Каскад CSS — пастки !important (v333 інцидент)
Блок «компактна Продуктивність дня» (~рядок 2899) має flex-direction:row !important — ПІЗНІШЕ правило з однаковою специфічністю перемагає. Не боротися !important-ами нарощуючи, а розділяти за медіа: десктоп ≥1121px — вертикально (вузька колонка 230px), мобільний — компактний рядок.
#mainNav: на десктопі grid 10 колонок і «Ще» ВИДНО завжди (у ньому профіль/тема/синх/відгук — не лише вкладки). Правило #mainNav .more{display:none} було залишком старого дизайну.

## Обхід блокування git.exe файрволом (simplewall/WFP)
Навіть при "вимкненому" simplewall драйвер WFP може лишатись активним: git.exe/curl.exe/python.exe не конектяться
("Bad access" за ~50мс), але powershell.exe дістає api.github.com.
Робочий пуш: tests/api-push-mobile.ps1 — REST API (блоби→дерево→коміт→ref) з точним відтворенням SHA локального коміту;
після пуша синхронізувати локально: git commit-tree (той самий tree/parent/message БЕЗ trailing newline — так нормалізує GitHub!)
+ git update-ref refs/heads/main і refs/remotes/origin/main.
КРИТИЧНО: ім'я репо r1dimamayster-bot (НЕ r1dimayster — стара помилка в api-push.ps1). ps1 з кирилицею — писати з UTF-8 BOM (utf-8-sig).
