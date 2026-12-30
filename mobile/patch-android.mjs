/* patch-android.mjs — патчить згенерований android-проєкт після cap sync:
   1) deep link ua.pp.treker:// для повернення з Google-входу
   2) темні іконки статус-бара на світлому тлі (adjustMarginsForEdgeToEdge=force
      тримає контент нижче системних панелей, тож тло під статус-баром світле) */
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const manifestPath = join(here, 'android', 'app', 'src', 'main', 'AndroidManifest.xml');
if (!existsSync(manifestPath)) {
  console.log('patch-android: немає android-проєкту, пропускаю');
  process.exit(0);
}

/* ---- 1. deep link ---- */
let xml = readFileSync(manifestPath, 'utf8');
if (xml.includes('ua.pp.treker')) {
  console.log('patch-android: deep link уже є');
} else {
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
}

/* ---- 2. світлі системні панелі = темні іконки ---- */
const stylesPath = join(here, 'android', 'app', 'src', 'main', 'res', 'values', 'styles.xml');
if (existsSync(stylesPath)) {
  let st = readFileSync(stylesPath, 'utf8');
  if (st.includes('windowLightStatusBar')) {
    console.log('patch-android: windowLightStatusBar уже є');
  } else {
    const item = '\n        <item name="android:windowLightStatusBar">true</item>';
    let n = 0;
    st = st.replace(/(<style name="AppTheme\.NoActionBar"[^>]*>)/, (m) => { n++; return m + item; });
    st = st.replace(/(<style name="AppTheme\.NoActionBarLaunch"[^>]*>)/, (m) => { n++; return m + item; });
    if (n) {
      writeFileSync(stylesPath, st);
      console.log('patch-android: windowLightStatusBar додано');
    } else console.log('patch-android: !! не знайдено стилів NoActionBar — статус-бар не пропатчено');
  }
}

/* ---- 3. точні сповіщення (без цього Android може затримувати нагадування) ---- */
xml = readFileSync(manifestPath, 'utf8');
if (xml.includes('SCHEDULE_EXACT_ALARM')) {
  console.log('patch-android: SCHEDULE_EXACT_ALARM уже є');
} else {
  xml = xml.replace('<uses-permission', '<uses-permission android:name="android.permission.SCHEDULE_EXACT_ALARM" />\n    <uses-permission');
  writeFileSync(manifestPath, xml);
  console.log('patch-android: SCHEDULE_EXACT_ALARM додано');
}
