# Treker-dnya — правила для агентів

## Бамп версії (ОБОВ'ЯЗКОВО всі місця разом!)
При кожному релізі синхронно оновлювати:
- `?v=N` у index.html і app.html
- `const VER = N;` у index.html і app.html — ЧИСЛО БЕЗ ЛАПОК (regex: `const VER = \d+`)
- `td-web-vN` у sw.js (regex: `td-web-v\d+`)
- `?v=N` у списку ASSETS у sw.js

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
