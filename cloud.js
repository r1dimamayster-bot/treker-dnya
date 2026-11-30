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
  if (SUPA_URL.includes('YOUR-')) return false;
  if (!window.supabase) { loadSupaLib().then(ok => { if (ok) cloudInit(); }); return false; }
  try {
    supa = window.supabase.createClient(SUPA_URL, SUPA_KEY, {
      auth: { persistSession: true, autoRefreshToken: true }
    });
    supa.auth.onAuthStateChange(async (ev, session) => {
      const u = session && session.user;
      if (u && !supaUser) { supaUser = u; await cloudPull(); if (typeof render === 'function') render(); }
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
      .from('user_data').select('data').eq('user_id', supaUser.id).maybeSingle();
    if (error) throw error;
    if (data && data.data) {
      // хмара — джерело правди: кладемо в локальний кеш, далі працює звичайний flow
      localStorage.setItem(LS_KEY, JSON.stringify(data.data));
      const acc = data.data;
      if (ACC && acc.accounts) {
        ACC = acc;
        if (ACC.current && ACC.accounts[ACC.current]) {
          applyData(ACC.accounts[ACC.current].data);
          if (typeof bumpDataRev === 'function') bumpDataRev();
          if (typeof render === 'function') render();
        }
      }
    } else {
      // перший вхід: переносимо локальний прогрес у хмару
      cloudPush(localStorage.getItem(LS_KEY));
    }
  } catch {}
}

function cloudPush(json) {
  if (!supaUser || !json) return;
  clearTimeout(_cloudPushTimer);
  _cloudPushTimer = setTimeout(async () => {
    try {
      await supa.from('user_data').upsert(
        { user_id: supaUser.id, data: JSON.parse(json), updated_at: new Date().toISOString() },
        { onConflict: 'user_id' });
    } catch {}
  }, 2000);   // батчимо серії змін
}
