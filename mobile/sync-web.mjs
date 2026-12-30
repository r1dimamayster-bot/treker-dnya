/* sync-web.mjs — копіює вебфайли Трекера з кореня репо в mobile/www
   і застосовує мобільні патчі (лише для нативної збірки, продакшн-сайт не чіпає). */
import { cpSync, copyFileSync, mkdirSync, readFileSync, rmSync, writeFileSync, existsSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const root = process.env.WEB_SRC || process.argv[2] || join(here, '..');
const www = join(here, 'www');

const FILES = [
  'app.html', 'index.html', 'styles.css', 'app.js', 'game.js', 'cloud.js', 'profile.js',
  'quotes.js', 'packs.js', 'updates.js', 'snow.js', 'sw.js', 'logo.svg', 'manifest.webmanifest',
  'privacy.html', 'terms.html', 'icon-180.png', 'icon-192.png', 'icon-512.png'
];
// mobile.js живе в папці mobile/ — канонічний файл нативної логіки
const MOBILE_GLUE = join(here, 'mobile.js');

rmSync(www, { recursive: true, force: true });
mkdirSync(www, { recursive: true });
for (const f of FILES) copyFileSync(join(root, f), join(www, f));
cpSync(join(root, 'vendor'), join(www, 'vendor'), { recursive: true });
if (existsSync(join(root, 'bg-presets'))) cpSync(join(root, 'bg-presets'), join(www, 'bg-presets'), { recursive: true });

/* --- мобільні патчі --- */

/* 1. Точка входу нативного застосунку — сам трекер (app.html), а не лендинг */
let entry = readFileSync(join(www, 'app.html'), 'utf8');

/* 2. Service worker у нативній оболонці не потрібен — файли й так локальні.
      Реєстрація під capacitor може заважати, тому вимикаємо. */
entry = entry.replace(
  "if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js')",
  "if (!window.Capacitor && 'serviceWorker' in navigator) navigator.serviceWorker.register('sw.js')"
);

/* 3. Маркер нативного застосунку: ховаємо кнопки, які не мають змісту в апці
      («На головний сайт», «Встановити застосунок») */
entry = entry.replace(
  '<div class="page">',
  `<script>if(window.Capacitor)document.body.classList.add('native-app')</script>\n<div class="page">`
);
entry = entry.replace('</body>', `<style>
.native-app [data-action="acc-exit-site"],
.native-app [data-action="install-app"],
.native-app #installBtn{display:none!important}
</style>
<script src="mobile.js"></script>
</body>`);
copyFileSync(MOBILE_GLUE, join(www, 'mobile.js'));

writeFileSync(join(www, 'index.html'), entry);

/* 4. Лендинг у нативному застосунку не потрібен, але лишаємо файл як app.html-копію
      на випадок прямих переходів location.href='app.html' */
writeFileSync(join(www, 'app.html'), entry);

console.log('sync-web: ok ->', www);
