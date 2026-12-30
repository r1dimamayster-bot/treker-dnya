/* ================= хмарні акаунти: Supabase Auth (Google) + синхронізація =================
   Налаштування — див. SETUP-AUTH.md. Якщо ключі не заповнені — модуль тихо вимкнений
   і застосунок працює у повністю локальному режимі (localStorage). */

const SUPA_URL = 'https://fppjzvlisozfooglzigb.supabase.co';
const SUPA_KEY = 'sb_publishable_AaY60KROUrWzpcq6ucSnCw_FcxHKOpN';

let supa = null, supaUser = null, _cloudPushTimer = null, _supaLoading = null, _cloudDown = false, _cloudDirty = false;

const cloudOn = () => !!supaUser;
const cloudIsDown = () => _cloudDown;

/* єдина точка стану хмари: технічні деталі — в консоль,
   користувачу — зрозуміло і без паніки (дані лишаються локально) */
function cloudReportError(err, op) {
  _cloudDown = true;
  console.warn('[cloud] ' + op + ':', err && (err.message || err.error_description || err.error) || err);
  if (typeof syncBadge === 'function') syncBadge('error');
  const now = Date.now();
  if (now - (cloudReportError._toastAt || 0) < 10 * 60 * 1000) return;
  cloudReportError._toastAt = now;
  const show = n => {
    if (typeof gToast === 'function')
      gToast('☁️', 'Хмара недоступна', 'Прогрес безпечно лишається на цьому пристрої. Синхронізація продовжиться автоматично.');
    else if (n < 20) setTimeout(() => show(n + 1), 500);   // cloud.js вантажиться раніше за game.js
  };
  setTimeout(() => show(0), 300);
}
function cloudReportOk() { _cloudDown = false; }

/* Локальна UMD-збірка з @supabase/supabase-js; версію оновлювати разом зі sw.js. */
function loadSupaLib() {
  if (typeof window.supabase?.createClient === 'function') return Promise.resolve(true);
  if (_supaLoading) return _supaLoading;
  _supaLoading = new Promise(res => {
    const s = document.createElement('script');
    s.src = 'vendor/supabase-2.121.0.js';
    s.onload = s.onerror = () => {
      _supaLoading = null;
      res(typeof window.supabase?.createClient === 'function');
    };
    document.head.appendChild(s);
  });
  return _supaLoading;
}

function cloudInit() {
  if (supa) return true;   // клієнт уже створений — не плодимо дублікати з дабл-слухачами
  if (SUPA_URL.includes('YOUR-')) return false;
  if (!window.supabase) { loadSupaLib().then(ok => { if (ok) cloudInit(); }); return false; }
  try {
    supa = window.supabase.createClient(SUPA_URL, SUPA_KEY, {
      auth: { persistSession: true, autoRefreshToken: true }
    });
    if (typeof render !== 'function') return true;
    cloudWatchStart();
    supa.auth.onAuthStateChange((ev, session) => {
      const previous = supaUser?.id;
      supaUser = session?.user || null;
      if (previous !== supaUser?.id && appReady) setTimeout(() => {
        syncConflict = false;
        if (supaUser) cloudPull();
        else syncBadge('saved');
        if (!document.getElementById('accBackdrop').hidden && !document.querySelector('#accBox input')) showAccPicker();
      }, 0);
    });
    return true;
  } catch (err) {
    supa = null;
    console.warn('[cloud] init:', err.name);
    return false;
  }
}

/* ---------------- вхід / вихід ---------------- */
async function cloudSignIn() {
  if (typeof _saveTimer !== 'undefined' && _saveTimer) _saveNow();
  if (typeof localSaveFailed !== 'undefined' && localSaveFailed) return;
  if (localStorage.getItem(LS_KEY) && !confirm('Google синхронізує всі локальні профілі цього браузера, включно з нотатками та фото. Продовжити зі своїм Google-акаунтом?')) return;
  if (!navigator.onLine) return alert('Браузер у режимі офлайн. Для входу через Google потрібне підключення до мережі.');
  if (!supa && !await loadSupaLib()) return alert('Не вдалося завантажити модуль входу. Онови сторінку й повтори спробу. Не очищай дані сайту.');
  if (!supa && !cloudInit()) return alert('Не вдалося запустити модуль входу. Перевір, чи браузер дозволяє зберігати дані сайту.');
  try {
    const { error } = await supa.auth.signInWithOAuth({
      provider: 'google',
      options: { redirectTo: new URL('app.html', location.href).href }
    });
    if (error) cloudReportError(error, 'не вдалось розпочати вхід');
  } catch (e) { cloudReportError(e, 'не вдалось розпочати вхід'); }
}
async function cloudSignOut() {
  if (!supa) return false;
  if (_saveTimer) _saveNow();
  await cloudPushNow();
  if (localSaveFailed) return false;
  if ((_cloudDirty || syncConflict || _cloudDown) &&
      !confirm('Частина змін може залишитися лише в браузері. Вийти без завершення синхронізації?')) return false;
  const {error} = await supa.auth.signOut({scope:'local'});
  if (error) { cloudReportError(error, 'вихід'); return false; }
  supaUser = null;
  return true;
}
async function cloudSession() {
  if (!supa) return;
  try {
    const { data } = await supa.auth.getSession();
    supaUser = (data && data.session && data.session.user) || null;
  } catch { supaUser = null; }
}

// Keep the last acknowledged revision across offline restarts. Never resolve
// concurrent edits by comparing clocks on different devices.
const syncKey = 'td.sync.v1';
let syncJob = null, syncAgain = false, syncConflict = false, watchInstalled = false, syncDeferred = false;
function cloudState() {
  if (syncConflict) return 'conflict';
  if (_cloudDown) return 'error';
  if (_cloudPushTimer || syncJob || _cloudDirty || syncDeferred) return 'syncing';
  return cloudOn() ? 'synced' : 'saved';
}

function cloudPush() {
  if (!cloudOn()) return;
  _cloudDirty = true;
  syncBadge(cloudState());
  if (!_cloudPushTimer) _cloudPushTimer = setTimeout(cloudPushNow, 1800);
}

function cloudPushNow() {
  clearTimeout(_cloudPushTimer);
  _cloudPushTimer = null;
  return cloudPull();
}

function cloudPull(choice) {
  if (!supaUser || !supa || _saveTimer || localSaveFailed) return;
  if (syncJob) {
    if (choice) return syncJob.then(() => cloudPull(choice));
    syncAgain = true;
    return syncJob;
  }
  syncJob = reconcile(supaUser.id, choice).catch(err => cloudReportError(err, 'sync')).finally(() => {
    syncJob = null;
    syncBadge(_saveTimer ? 'saving' : cloudState());
    if (syncAgain) { syncAgain = false; cloudPull(); }
  });
  return syncJob;
}

async function reconcile(user, choice) {
  const base = JSON.parse(localStorage.getItem(syncKey) || 'null');
  const raw = localStorage.getItem(LS_KEY);
  const local = raw && JSON.parse(raw);
  const stamp = local?.updatedAt || 0;
  if (choice && (choice.user !== user || choice.raw !== raw)) choice = null;
  if ((base && base.user !== user) || (local && !checkStore(local))) {
    throw Error('Не той Google-профіль або невідомий формат локальних даних');
  }
  const unchanged = () => user === supaUser?.id && !_saveTimer && !localSaveFailed &&
    raw === localStorage.getItem(LS_KEY);
  const table = () => supa.from('user_data');
  const get = cols => table().select(cols).eq('user_id', user).maybeSingle();
  const {data: row, error} = await get('updated_at');
  if (error) throw error;
  if (!unchanged()) return;
  const version = row?.updated_at || null;
  const acknowledge = (version, stamp) => {
    localStorage.setItem(syncKey, JSON.stringify({user, version, stamp}));
    syncConflict = false;
    syncDeferred = false;
    _cloudDirty = false;
    cloudReportOk();
  };
  const dirty = local && (base ? stamp !== base.stamp : Object.keys(local.accounts).length > 0);
  if (base && version === base.version && !dirty && (local || !version)) {
    syncDeferred = false;
    cloudReportOk();
    _cloudDirty = false;
    return;
  }
  if (!version && !dirty && !base?.version) return acknowledge(null, 0);
  if (version && (!local || version !== base?.version)) {
    const { data, error } = await get('data,updated_at');
    if (error) throw error;
    if (!unchanged()) return;
    if (data?.updated_at !== version || !checkStore(data.data)) throw Error('Неповна відповідь хмари');
    const remote = data.data;
    // Equal timestamps alone do not imply equal progress on separate devices.
    if (!base && dirty && stamp === remote.updatedAt &&
        JSON.stringify(local.accounts) === JSON.stringify(remote.accounts)) return acknowledge(version, stamp);
    if (dirty && choice?.version !== version) {
      syncConflict = {user, version, raw, remote};
      return;
    }
    if (choice?.source !== 'local') {
      if (document.activeElement?.matches('input,textarea,select,[contenteditable=true]') ||
          document.querySelector('#modalBackdrop:not([hidden]), #accBackdrop:not([hidden]) input')) {
        syncDeferred = true;
        return;
      }
      const current = local?.current;
      if (current && remote.accounts[current]) remote.current = current;
      const json = JSON.stringify(remote);
      localStorage.setItem(LS_KEY, json);
      acknowledge(version, remote.updatedAt || 0);
      if (appReady) _applyRaw(json);
      return;
    }
  }
  if (!local || (!version && base?.version)) throw Error('Хмарний запис недоступний');
  const updated_at = new Date(Math.max(Date.now(), version ? Date.parse(version) + 1 : 0)).toISOString();
  const payload = {data: local, updated_at};
  const write = version
    ? table().update(payload).eq('user_id', user).eq('updated_at', version)
    : table().insert({...payload, user_id: user});
  const result = await write.select('updated_at').maybeSingle();
  if (result.error) throw result.error;
  if (!result.data || user !== supaUser?.id) throw Error('Версія змінилася під час запису');
  acknowledge(result.data.updated_at, stamp);
  if (!unchanged()) cloudPush();
}

function cloudWatchStart() {
  if (watchInstalled) return;
  watchInstalled = true;
  const tick = () => { if (!document.hidden) cloudPull(); };
  setInterval(tick, 45000);
  document.addEventListener('visibilitychange', tick);
  window.addEventListener('online', tick);
}

/* відстеження помилок: window.onerror / unhandledrejection → таблиця app_errors.
   INSERT-only через RLS — прочитати може лише власник у Dashboard.
   Дедуплікація: той самий збій не частіше разу на 10 хв, загалом — раз на хвилину. */
(function () {
  if (SUPA_URL.includes('YOUR-')) return;
  const seen = {};
  let last = 0;
  function reportErr(msg, src, line, col, err) {
    try {
      if (src && /^chrome-extension:|^moz-extension:|^safari-web-extension:/.test(src)) return;
      const now = Date.now();
      if (now - last < 60000) return;
      const key = String(msg) + '|' + String(src);
      if (seen[key] && now - seen[key] < 10 * 60 * 1000) return;
      last = now; seen[key] = now;
      if (Object.keys(seen).length > 50) for (const k in seen) if (now - seen[k] > 3600000) delete seen[k];
      fetch(SUPA_URL + '/rest/v1/app_errors', {
        method: 'POST',
        headers: { apikey: SUPA_KEY, Authorization: 'Bearer ' + SUPA_KEY, 'Content-Type': 'application/json', Prefer: 'return=minimal' },
        body: JSON.stringify({
          ver: (typeof VER !== 'undefined' ? VER : null),
          message: String(msg).startsWith('unhandledrejection') ? 'unhandledrejection' : 'runtime error',
          source: new URL(src || location.href, location.href).pathname.slice(0, 300),
          lineno: line || null, colno: col || null,
          url: location.pathname.slice(0, 500)
        })
      }).catch(() => {});
    } catch (_) {}
  }
  window.addEventListener('error', e => reportErr(e.message, e.filename, e.lineno, e.colno, e.error));
  window.addEventListener('unhandledrejection', e => reportErr('unhandledrejection: ' + ((e.reason && (e.reason.message || e.reason)) || e.reason)));
})();
