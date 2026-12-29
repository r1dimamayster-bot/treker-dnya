/* patch-android.mjs — патчить згенерований android-проєкт після cap sync:
   deep link ua.pp.treker:// для повернення з Google-входу */
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const manifestPath = join(here, 'android', 'app', 'src', 'main', 'AndroidManifest.xml');
if (!existsSync(manifestPath)) {
  console.log('patch-android: немає android-проєкту, пропускаю');
  process.exit(0);
}

let xml = readFileSync(manifestPath, 'utf8');
if (xml.includes('ua.pp.treker')) {
  console.log('patch-android: deep link уже є');
  process.exit(0);
}

const intentFilter = `
            <intent-filter android:autoVerify="false">
                <action android:name="android.intent.action.VIEW" />
                <category android:name="android.intent.category.DEFAULT" />
                <category android:name="android.intent.category.BROWSABLE" />
                <data android:scheme="ua.pp.treker" />
            </intent-filter>`;

// вставляємо перед закриттям першої (і єдиної) activity
const idx = xml.indexOf('</activity>');
if (idx === -1) throw new Error('patch-android: </activity> не знайдено');
xml = xml.slice(0, idx) + intentFilter + '\n        ' + xml.slice(idx);
writeFileSync(manifestPath, xml);
console.log('patch-android: deep link ua.pp.treker:// додано');
