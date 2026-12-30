/* ================= mobile.js — лише для нативної оболонки (Capacitor) =================
   НЕ підключається у вебверсії: sync-web.mjs додає script-тег тільки в mobile-бандл.
   Тут: кнопка «назад» Android, вхід Google через системний браузер + deep link. */
(() => {
  if (!window.Capacitor) return;   // страховка: у браузері файл не має нічого робити
  const CapApp = window.Capacitor.Plugins?.App;
  const CapBrowser = window.Capacitor.Plugins?.Browser;

  /* ---------- 1. кнопка «назад» Android ---------- */
  // порядок закриття: спочатку dialog-елементи, потім бекдропи, потім повернення на «Сьогодні»,
  // і лише якщо вже на головній — згорнути застосунок (не вбивати!)
  function handleBack() {
    const openDialog = document.querySelector('dialog[open]');
    if (openDialog) { openDialog.close(); return; }

    for (const id of ['alarmBackdrop', 'pvBackdrop', 'modalBackdrop', 'dlgBackdrop']) {
      const el = document.getElementById(id);
      if (el && !el.hidden) { el.hidden = true; return; }
    }
    const acc = document.getElementById('accBackdrop');
    if (acc && !acc.hidden) {
      // екран вибору акаунта: якщо жодного акаунта не обрано — закривати нікуди, мінімізуємо
      if (typeof ACC !== 'undefined' && ACC.current) { acc.hidden = true; return; }
      CapApp?.minimizeApp();
      return;
    }
    // не на головній вкладці — повернутись на «Сьогодні»
    if (typeof S !== 'undefined' && S.ui && S.ui.tab && S.ui.tab !== 'today') {
      S.ui.tab = 'today';
      S.ui.dayOffset = 0;
      if (typeof render === 'function') render();
      else if (typeof renderSections === 'function') renderSections();
      return;
    }
    CapApp?.minimizeApp();
  }
  if (CapApp) CapApp.addListener('backButton', handleBack);

  /* ---------- 2. вхід Google через deep link ---------- */
  const AUTH_SCHEME = 'ua.pp.treker';
  const AUTH_REDIRECT = AUTH_SCHEME + '://auth-callback';

  async function ensureSupa() {
    if (typeof supa !== 'undefined' && supa) return true;
    try {
      if (typeof loadSupaLib === 'function') await loadSupaLib();
      if (typeof cloudInit === 'function') cloudInit();
    } catch (e) {}
    return typeof supa !== 'undefined' && !!supa;
  }
  async function applyAuthUrl(url) {
    if (!url || !url.startsWith(AUTH_SCHEME + '://')) return false;
    try { CapBrowser && await CapBrowser.close(); } catch {}
    try {
      const u = new URL(url);
      // PKCE: ?code=...
      const code = u.searchParams.get('code');
      if (code) {
        if (!(await ensureSupa())) return false;
        const { error } = await supa.auth.exchangeCodeForSession(code);
        if (error) console.warn('[mobile-auth] code exchange:', error.message);
        return !error;
      }
      // implicit fallback: #access_token=...&refresh_token=...
      const params = new URLSearchParams((u.hash || '').replace(/^#/, ''));
      const at = params.get('access_token'), rt = params.get('refresh_token');
      if (at && rt) {
        if (!(await ensureSupa())) return false;
        const { error } = await supa.auth.setSession({ access_token: at, refresh_token: rt });
        if (error) console.warn('[mobile-auth] setSession:', error.message);
        return !error;
      }
    } catch (e) { console.warn('[mobile-auth] applyAuthUrl:', e); }
    return false;
  }
  if (CapApp) CapApp.addListener('appUrlOpen', ({ url }) => { applyAuthUrl(url); });

  // підміна браузерного входу на нативний сценарій (оригінал лишається для веба)
  const webSignIn = window.cloudSignIn;
  window.cloudSignIn = async function () {
    if (!navigator.onLine) return alert('Немає підключення до мережі. Для входу через Google потрібен інтернет.');
    if (typeof _saveTimer !== 'undefined' && _saveTimer) _saveNow();
    if (typeof localSaveFailed !== 'undefined' && localSaveFailed) return;
    if (!(await ensureSupa())) return alert('Не вдалося запустити модуль входу. Перевір з\'єднання й повтори спробу.');
    try {
      const { data, error } = await supa.auth.signInWithOAuth({
        provider: 'google',
        options: { redirectTo: AUTH_REDIRECT, skipBrowserRedirect: true }
      });
      if (error) { cloudReportError(error, 'не вдалось розпочати вхід'); return; }
      if (data && data.url) {
        if (CapBrowser) await CapBrowser.open({ url: data.url });
        else location.href = data.url;   // запасний варіант (не має статись)
      }
    } catch (e) { cloudReportError(e, 'не вдалось розпочати вхід'); }
  };

  /* ---------- 3. зовнішні посилання — тільки в системний браузер ----------
     інакше WebView навігує саме застосунок на monobank/play-store і користувач «губиться» */
  function openExternal(url) {
    if (CapBrowser) { CapBrowser.open({ url }); return true; }
    return false;
  }
  document.addEventListener('click', e => {
    const a = e.target.closest && e.target.closest('a[href^="http"]');
    if (!a) return;
    const href = a.getAttribute('href') || '';
    if (!/^https?:\/\//.test(href)) return;
    if (href.includes('treker.pp.ua') && !href.includes('play.google.com')) return;   // свої сторінки — всередині
    e.preventDefault();
    e.stopPropagation();
    openExternal(href);
  }, true);
  // window.open для зовнішніх адрес (банер оновлення) — теж у браузер
  const origOpen = window.open.bind(window);
  window.open = function (url, ...rest) {
    if (typeof url === 'string' && /^https?:\/\//.test(url) && !url.includes('treker.pp.ua')) {
      openExternal(url);
      return null;
    }
    return origOpen(url, ...rest);
  };

  /* ---------- 4. нативні сповіщення (працюють із закритим застосунком) ----------
     Стратегія: переплановуємо все при кожному згортанні/запуску — тому тексти завжди свіжі.
     · разові справи з часом — точний будильник
     · щоденна цитата — наперед на 7 днів (цитата детермінована датою!)
     · вечірнє нагадування — щодня о 20:00
     · серія під загрозою — щодня о 19:30, якщо серія ≥3 днів */
  const LN = window.Capacitor.Plugins?.LocalNotifications;
  const CHAN = 'treker-reminders';
  const nidHash = s => { let h = 7; for (const c of String(s)) h = (h * 31 + c.charCodeAt(0)) & 0x3fffffff; return 1000 + (h % 100000); };
  const fmtDlocal = d => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');

  async function lnEnsure() {
    if (!LN) return false;
    try {
      await LN.createChannel({ id: CHAN, name: 'Нагадування', description: 'Справи, серії та цитати Трекера дня', importance: 5, visibility: 1 });
      let p = await LN.checkPermissions();
      if (p.display !== 'granted') p = await LN.requestPermissions();
      return p.display === 'granted';
    } catch (e) { return false; }
  }

  async function syncNativeNotifs() {
    if (!LN || typeof ACC === 'undefined' || !ACC.current || typeof S === 'undefined') return;
    if (!(await lnEnsure())) return;
    try {
      const pend = await LN.getPending();
      if (pend.notifications.length) await LN.cancel({ notifications: pend.notifications.map(n => ({ id: n.id })) });

      const list = [], now = new Date();
      const hm = t => { const [h, m] = String(t).split(':'); return { hour: +h || 0, minute: +m || 0 }; };

      // 1. разові справи з часом — точні будильники на 7 днів уперед
      for (const t of (S.temp || [])) {
        if (t.done || t.fail || !t.time || t.time === '00:00') continue;
        const dt = new Date((t.date || fmtDlocal(now)) + 'T' + t.time + ':00');
        if (dt <= now) continue;
        if (dt - now > 7 * 86400000) continue;
        list.push({ id: nidHash(t.id), title: '⏰ ' + (t.text || 'Справа'), body: 'Настав час справи · ' + t.time,
          schedule: { at: dt }, channelId: CHAN });
      }

      // 2. вечірнє нагадування — щодня о 20:00
      list.push({ id: 10, title: '🌙 Підсумок дня', body: 'День добігає кінця — все виконане відмічено?',
        schedule: { every: 'day', on: { hour: 20, minute: 0 }, repeats: true }, channelId: CHAN });

      // 3. серія під загрозою — щодня о 19:30, якщо серія ≥3 (текст свіжий бо переплановується)
      try {
        const sd = typeof streakDays === 'function' ? streakDays() : 0;
        if (sd >= 3) list.push({ id: 11, title: '🔥 Серія ' + sd + ' днів під загрозою', body: 'Не дай їй згаснути — закрий день на 80%!',
          schedule: { every: 'day', on: { hour: 19, minute: 30 }, repeats: true }, channelId: CHAN });
      } catch (e) {}

      // 4. цитата дня — щоденне нагадування об обраній годині
      try {
        const qn = S.game && S.game.qNotif;
        if (qn && qn.on && qn.time) {
          const { hour, minute } = hm(qn.time);
          list.push({ id: 200, title: '✦ Цитата дня', body: 'Твоя цитата дня вже чекає — зазирни в Трекер',
            schedule: { every: 'day', on: { hour, minute }, repeats: true }, channelId: CHAN });
        }
      } catch (e) {}

      if (list.length) await LN.schedule({ notifications: list });
      console.log('[mobile] notifs synced:', list.length);
    } catch (e) { console.warn('[mobile] notif sync err', e); }
  }

  // перепланування: запуск (з затримкою, доки дані прочитаються), згортання, розгортання, кожні 20 хв
  let _syncT = null;
  const syncSoon = ms => { clearTimeout(_syncT); _syncT = setTimeout(syncNativeNotifs, ms || 1000); };
  if (LN) {
    if (CapApp) {
      CapApp.addListener('pause', () => syncSoon(300));
      CapApp.addListener('resume', () => syncSoon(2000));
    }
    syncSoon(15000);                     // перший запуск — чекаємо, доки застосунок завантажить акаунт
    setInterval(() => syncNativeNotifs(), 20 * 60000);
  }

  console.log('[mobile] capacitor glue ready');
})();
