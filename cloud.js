/* ================= хмарні акаунти: Supabase Auth (Google) + синхронізація =================
   Налаштування — див. SETUP-AUTH.md. Якщо ключі не заповнені — модуль тихо вимкнений
   і застосунок працює у повністю локальному режимі (localStorage). */

const SUPA_URL = 'https://fppjzvlisozfooglzigb.supabase.co';
const SUPA_KEY = 'sb_publishable_AaY60KROUrWzpcq6ucSnCw_FcxHKOpN';

let supa = null, supaUser = null, _cloudPushTimer = null, _supaLoading = null;

const cloudOn = () => !!supaUser;

/* бібліотека тягнеться лише коли ключі реально налаштовані —
   інакше CDN-скрипт блокував би парсинг сторінки на кожному завантаженні */
function loadSupaLib() {
  if (window.supabase) return Promise.resolve(true);
  if (_supaLoading) return _supaLoading;
  _supaLoading = new Promise(res => {
    const s = document.createElement('script');
    s.src = 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/dist/umd/supabase.min.js';
    s.onload = () => res(true);
    s.onerror = () => res(false);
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
    supa.auth.onAuthStateChange(async (ev, session) => {
      const u = session && session.user;
      if (u && !supaUser) { supaUser = u; await cloudPull(); cloudWatchStart(); if (typeof render === 'function') render(); }
      if (!u && supaUser) { supaUser = null; if (typeof render === 'function') render(); }
    });
    return true;
  } catch { return false; }
}

/* ---------------- вхід / вихід ---------------- */
async function cloudSignIn() {
  if (!supa) return;
  await supa.auth.signInWithOAuth({
    provider: 'google',
    options: { redirectTo: location.origin + location.pathname }
  });
}
async function cloudSignOut() {
  if (!supa) return;
  await supa.auth.signOut();
  supaUser = null;
}
async function cloudSession() {
  if (!supa) return;
  try {
    const { data } = await supa.auth.getSession();
    supaUser = (data && data.session && data.session.user) || null;
  } catch { supaUser = null; }
}

/* ---------------- дані: pull при вході/фокусі, push після кожного save ---------------- */
async function cloudPull() {
  if (!supaUser) return;
  try {
    const { data, error } = await supa
      .from('user_data').select('data,updated_at').eq('user_id', supaUser.id).maybeSingle();
    if (error) { console.warn('[cloud] помилка читання:', error.message || error); return; }
    const localRaw = localStorage.getItem(LS_KEY);
    let local = null; try { local = localRaw && JSON.parse(localRaw); } catch {}
    const localEmpty = !local || !local.accounts || !Object.keys(local.accounts).length;
    const cloud = data && data.data;
    if (!cloud) {
      // хмарного рядка ще нема — перший вхід: заливаємо локальний прогрес у хмару
      if (!localEmpty) cloudPushNow();
      return;
    }
    const cTS = cloud.updatedAt || 0;
    if (data) try { cloudTick._ua = data.updated_at; } catch {}   // baseline для тіку — інакше перший опит з'їдав би реальну зміну
    const lTS = (local && local.updatedAt) || 0;
    if (localEmpty || cTS > lTS) {
      // хмара новіша (або локально пусто — новий пристрій) — приймаємо хмарні дані,
      // але не втрачаємо локальні акаунти, яких у хмарному знімку немає
      if (!localEmpty && local.accounts && cloud.accounts) {
        let merged = false;
        for (const id in local.accounts) {
          if (!cloud.accounts[id]) { cloud.accounts[id] = local.accounts[id]; merged = true; }
        }
        if (merged) cloud.updatedAt = Date.now();
      }
      const keepCur = !localEmpty && local.current && cloud.accounts && cloud.accounts[local.current] ? local.current : null;
      const json = JSON.stringify(cloud);
      localStorage.setItem(LS_KEY, json);
      try { lastSaved = json; } catch {}
      if (typeof ACC !== 'undefined' && cloud.accounts) {
        ACC = cloud;
        if (keepCur) ACC.current = keepCur;   // не пересаджуємо людину в чужий акаунт після синку
        if (ACC.current && ACC.accounts[ACC.current]) {
          applyData(ACC.accounts[ACC.current].data);
          if (typeof bumpDataRev === 'function') bumpDataRev();
          if (typeof render === 'function') render();
        }
      }
    } else if (lTS > cTS) {
      // локальні дані новіші — заливаємо їх у хмару. АЛЕ спершу забираємо звідти
      // акаунти, яких локально немає: свіжий локальний стан (новий пристрій,
      // щойно створений акаунт) інакше знищив би реальний хмарний бекап
      if (local && local.accounts && cloud.accounts) {
        let merged = false;
        for (const id in cloud.accounts) {
          if (!local.accounts[id]) { local.accounts[id] = cloud.accounts[id]; merged = true; }
        }
        if (merged) {
          const json = JSON.stringify(local);
          localStorage.setItem(LS_KEY, json);
          try { lastSaved = json; } catch {}
          if (typeof ACC !== 'undefined') {
            ACC = local;
            if (ACC.current && ACC.accounts[ACC.current]) {
              applyData(ACC.accounts[ACC.current].data);
              if (typeof bumpDataRev === 'function') bumpDataRev();
              if (typeof render === 'function') render();
            }
          }
        }
      }
      cloudPushNow();
    }
    // cTS === lTS — синхронізовано, нічого не робимо
  } catch (e) { console.warn('[cloud] pull не вдався:', e); }
}

function cloudPush() {
  if (!supaUser) return;
  if (typeof syncBadge === 'function') syncBadge('syncing');
  if (_cloudPushTimer) return;   // таймер уже йде — НЕ перезапускаємо, інакше серія змін ніколи не пушиться
  _cloudPushTimer = setTimeout(cloudPushNow, 2000);   // батчимо серії змін
}

/* періодичне опитування хмари: другий пристрій бачить зміни без перезавантаження.
   Дешевий запит лише updated_at; повний pull — тільки коли зміна справді чужа. */
let _cloudTickIv = null;
async function cloudTick() {
  if (!supaUser || !supa) return;
  if (document.hidden || _saveTimer) return;   // незаписані локальні зміни виграють — pull перечекає
  try {
    const { data } = await supa.from('user_data').select('updated_at').eq('user_id', supaUser.id).maybeSingle();
    const ua = data && data.updated_at;
    if (!ua) return;
    if (cloudTick._ua == null) { cloudTick._ua = ua; return; }      // перший опит — запам'ятати стан
    if (ua === cloudTick._ua) return;                               // нічого не змінилось
    cloudTick._ua = ua;
    if (ua !== cloudPushNow._ua) {                                  // зміна з іншого пристрою — підтягуємо
      await cloudPull();
      if (typeof render === 'function') render();                   // без цього екран лишався старим
    }
  } catch {}
}
function cloudWatchStart() {
  if (_cloudTickIv) return;
  cloudTick._ua = null;
  _cloudTickIv = setInterval(cloudTick, 45000);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) cloudTick(); });
}

/* негайний пуш найсвіжішого локального стану — викликається таймером і при закритті вкладки */
async function cloudPushNow() {
  clearTimeout(_cloudPushTimer); _cloudPushTimer = null;
  if (!supaUser || !supa) return;
  const json = localStorage.getItem(LS_KEY);
  if (!json) return;
  try {
    const ua = new Date().toISOString();
    const { error } = await supa.from('user_data').upsert(
      { user_id: supaUser.id, data: JSON.parse(json), updated_at: ua },
      { onConflict: 'user_id' });
    if (!error) cloudPushNow._ua = ua;   // свій пуш — tick його не вважатиме чужою зміною
    if (error) {
      console.warn('[cloud] помилка запису:', error.message || error);
      if (typeof syncBadge === 'function') syncBadge('error');
    } else if (typeof syncBadge === 'function') syncBadge('synced');
  } catch (e) {
    console.warn('[cloud] push не вдався:', e);
    if (typeof syncBadge === 'function') syncBadge('error');
  }
}
