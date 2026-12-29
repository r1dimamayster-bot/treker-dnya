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
- **window.X не бачить let-глобали!** S, ACC, supa оголошені через let —  завжди undefined. У mobile.js використовувати . Інцидент v329: кнопка «назад» згортала апку, Google-вхід не обмінював код.
- **adjustMarginsForEdgeToEdge:'force'** у capacitor.config.json — контент не залазить під системні панелі; разом з windowLightStatusBar (patch-android.mjs) годинник/батарея читабельні.
- Збірка APK: == 1/5 sync web assets ==
sync-web: ok -> /root/treker-mobile/www
== 2/5 cap sync ==
✔ update android in 55.06ms
[info] Sync finished in 0.099s
patch-android: deep link уже є
patch-android: windowLightStatusBar уже є
== 3/5 icons+splash ==
== 4/5 gradle assembleDebug (перший раз качає ~400МБ) ==
> Task :capacitor-cordova-android-plugins:prepareLintJarForPublish UP-TO-DATE
> Task :capacitor-cordova-android-plugins:mergeDebugJavaResource
> Task :capacitor-cordova-android-plugins:syncDebugLibJars
> Task :capacitor-cordova-android-plugins:bundleDebugAar
> Task :capacitor-cordova-android-plugins:assembleDebug

BUILD SUCCESSFUL in 17s
139 actionable tasks: 21 executed, 118 up-to-date
== 5/5 copy out ==
total 6436
drwxrwxrwx 1 root root     512 Dec 29 16:08 .
drwxrwxrwx 1 root root     512 Dec 29 17:24 ..
-rwxrwxrwx 1 root root 6587949 Dec 29 20:32 treker-dnya-debug.apk
== APK ГОТОВИЙ: F:\1127\treker-dnya\mobile\dist\treker-dnya-debug.apk == у WSL (Java 21, node з ~/tools/node). APK → mobile/dist/treker-dnya-debug.apk.
- Емулятор:  — скріни писати ТІЛЬКИ через shell screencap+pull (exec-out мангли бінарники через PowerShell-енкодинг). Координати tap/swipe у РЕАЛЬНИХ пікселях (скріншот 1080x2400 = реальні).

## Діалог оцінки виконання — НЕ БАГ, а дизайн
Кнопка «✓ Виконано» disabled, доки користувач не торкнеться слайдера оцінки (tV). М'яка підказка «· за замовчуванням». Не «чинити» — так задумано, щоб оцінка була свідомою.

## Свайп-навігація
Порядок = візуальний порядок навпанелі: primaryTabs() + решта TABS. LOCK лише для input/textarea/select/dialog/.modal/.sheet/.rank-scroll — НЕ додавати великі контейнери (календар, кнопки), інакше свайп мертвий на більшості екрана.
