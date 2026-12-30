# Налаштування Google-входу (Supabase)

Займе ~20 хвилин. Кроки 1–2 робить директор (потрібен його Google/Supabase акаунт).

## Крок 1. Проєкт Supabase (5 хв)

1. `supabase.com` → Sign in (можна через GitHub/Google) → **New project**
2. Organization → назва `treker-dnya`, регіон **Frankfurt (eu-central)** — ближче до України
3. Database password — згенерувати і зберегти (знадобиться лише для адмінки)
4. Коли проєкт розгорнеться: **Project Settings → Data API**:
   - `Project URL` → `https://xxxx.supabase.co` → вставити в `cloud.js` замість `SUPA_URL`
   - `anon public` key → вставити замість `SUPA_KEY`
   - (anon key безпечний для публікації — доступ ріже RLS-політика нижче)

## Крок 2. Таблиця даних (2 хв)

У Supabase: **SQL Editor → New query**, виконати:

```sql
create table user_data (
  user_id uuid primary key references auth.users(id) on delete cascade,
  data jsonb not null,
  updated_at timestamptz not null default now()
);
alter table user_data enable row level security;
create policy "own data" on user_data for all
  using (auth.uid() = user_id) with check (auth.uid() = user_id);
```

Це дає: кожен користувач читає/пише **лише свій** рядок. Навіть з відкритим anon key чужі дані недоступні.

## Крок 3. Google OAuth (10 хв)

1. `console.cloud.google.com` → New project (або існуючий)
2. **APIs & Services → OAuth consent screen**:
   - User type: **External** → Create
   - App name: `Трекер дня`, support email — твій
   - Scopes: лишити `email, profile` (за замовчуванням)
   - Publishing status можна лишити **Testing** — для друзів достатньо
     (додаєш їхні пошти в Test users; коли захочеш для всіх — Publish)
3. **Credentials → Create Credentials → OAuth client ID**:
   - Type: **Web application**
   - Authorized redirect URIs: `https://<PROJECT-REF>.supabase.co/auth/v1/callback`
     (точне значення показує Supabase: Authentication → Sign In / Providers → Google → Callback URL)
4. Скопіюй **Client ID** і **Client Secret**
5. У Supabase: **Authentication → Providers → Google**:
   - Enable → встав Client ID + Client Secret → Save

## Крок 4. URL сайту

**Authentication → URL Configuration**:
- Site URL: `https://treker.pp.ua`
- Redirect URLs: `https://treker.pp.ua/**`
- для локальної перевірки можна додати: `http://localhost:53315/**`

## Перевірка

1. Відкрити сайт → екран вибору акаунта → кнопка «🔵 Увійти через Google»
2. Перенаправить на google.com → вибір акаунту → назад на сайт → ☁ твоя пошта
3. Прогрес автоматично заливається у хмару; на другому пристрої входиш тим же Google → ті ж дані

## Важливо

- **Без заповнених ключів у `cloud.js`** сайт працює повністю локально — хмарна кнопка просто не з'явиться
- З появою акаунтів ми починаємо обробляти email користувачів → на Етапі 2 знадобиться коротка Privacy Policy
- Google OAuth у режимі Testing показує попередження «незахищений застосунок» — це нормально для бети; зникає після Publish (+ верифікація, якщо >100 користувачів)
- Supabase Free автоматично призупиняє проєкт після ~7 днів дуже малої активності бази. За тиждень до цього власнику приходить лист-попередження; відкриття проєкту в Dashboard або кілька реальних запитів на день зазвичай достатньо. Повна гарантія без пауз — лише платний план.
- Якщо проєкт уже призупинений: Dashboard → проєкт → **Resume project**. Дані й налаштування зберігаються; окремий `.backup.gz` потрібен лише як страховка.
