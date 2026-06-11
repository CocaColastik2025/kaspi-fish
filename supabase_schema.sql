-- ============================================================
-- CaspiFish / KaspiFish — схема БД (Supabase / PostgreSQL)
-- Выполнить целиком в Supabase SQL Editor
-- ============================================================

-- ---------- Расширения ----------
create extension if not exists "pgcrypto";

-- ============================================================
-- 1. PROFILES — общий профиль для всех ролей (1:1 с auth.users)
-- ============================================================
create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  role text not null default 'buyer' check (role in ('fisherman', 'inspector', 'buyer')),
  full_name text,
  phone text,
  avatar_url text,
  telegram_chat_id text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- ============================================================
-- 2. SELLERS — продавцы (рыбаки) с лицензией и квотой
-- ============================================================
create table if not exists public.sellers (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid not null references public.profiles (id) on delete cascade,
  company_name text,
  region text default 'Мангистауская область',
  whatsapp_phone text,
  -- Лицензия
  license_number text,
  license_image_url text,
  license_status text not null default 'pending'
    check (license_status in ('pending', 'ai_approved', 'approved', 'rejected')),
  ai_check_result jsonb, -- ответ Claude Vision: {valid, license_number, full_name, expires_at, issues[]}
  verified_by uuid references public.profiles (id), -- инспектор, давший финальное одобрение
  verified_at timestamptz,
  -- Квота
  quota_total_kg numeric not null default 1000,
  quota_used_kg numeric not null default 0,
  -- Эко-рейтинг (1.0 - 5.0)
  eco_rating numeric not null default 5.0 check (eco_rating between 1.0 and 5.0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (profile_id)
);

-- ============================================================
-- 3. FISHING_ZONES — зоны Каспия с ML-вероятностью улова
-- ============================================================
create table if not exists public.fishing_zones (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  description text,
  center_lat double precision not null,
  center_lng double precision not null,
  radius_km numeric not null default 15,
  catch_probability numeric not null default 0.5 check (catch_probability between 0 and 1),
  top_species text[] not null default '{}',
  water_temp_c numeric,
  season_factor numeric not null default 1.0, -- сезонный множитель для ML-карты
  updated_at timestamptz not null default now()
);

-- ============================================================
-- 4. CATCHES — партии улова
-- ============================================================
create table if not exists public.catches (
  id uuid primary key default gen_random_uuid(),
  seller_id uuid not null references public.sellers (id) on delete cascade,
  zone_id uuid references public.fishing_zones (id),
  species text not null,
  weight_kg numeric not null check (weight_kg > 0),
  price_per_kg numeric not null check (price_per_kg >= 0),
  catch_date date not null default current_date,
  description text,
  photo_url text,
  latitude double precision,
  longitude double precision,
  status text not null default 'available'
    check (status in ('available', 'reserved', 'sold')),
  qr_code text, -- payload для QR-трейсабилити (url /trace/{id})
  source_input text default 'manual' check (source_input in ('manual', 'voice', 'whatsapp')),
  created_at timestamptz not null default now()
);

-- ============================================================
-- 5. BUYER_PREFERENCES — умный фильтр покупателя
-- ============================================================
create table if not exists public.buyer_preferences (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid not null references public.profiles (id) on delete cascade,
  species text[] not null default '{}',
  max_price_per_kg numeric,
  min_weight_kg numeric,
  regions text[] not null default '{}',
  notify_telegram boolean not null default false,
  notify_whatsapp boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (profile_id)
);

-- ============================================================
-- 6. ORDERS — заказы покупателей
-- ============================================================
create table if not exists public.orders (
  id uuid primary key default gen_random_uuid(),
  catch_id uuid not null references public.catches (id) on delete cascade,
  buyer_id uuid not null references public.profiles (id) on delete cascade,
  seller_id uuid not null references public.sellers (id) on delete cascade,
  quantity_kg numeric not null check (quantity_kg > 0),
  total_price numeric not null check (total_price >= 0),
  status text not null default 'pending'
    check (status in ('pending', 'confirmed', 'completed', 'cancelled')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- ============================================================
-- 7. ESTABLISHMENTS — карта заведений (рестораны, рынки, магазины)
-- ============================================================
create table if not exists public.establishments (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  type text not null default 'restaurant'
    check (type in ('restaurant', 'cafe', 'shop', 'market')),
  description text,
  address text,
  phone text,
  latitude double precision not null,
  longitude double precision not null,
  works_with_platform boolean not null default true,
  rating numeric default 4.5 check (rating between 1 and 5),
  created_at timestamptz not null default now()
);

-- ============================================================
-- 8. NOTIFICATIONS — уведомления (включая алерты инспектору)
-- ============================================================
create table if not exists public.notifications (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid references public.profiles (id) on delete cascade, -- null = всем инспекторам
  type text not null default 'info'
    check (type in ('info', 'new_catch', 'order', 'quota_alert', 'license')),
  title text not null,
  body text,
  payload jsonb,
  is_read boolean not null default false,
  created_at timestamptz not null default now()
);

-- ============================================================
-- ТРИГГЕРЫ
-- ============================================================

-- updated_at для всех таблиц, где он есть
create or replace function public.set_updated_at()
returns trigger language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists trg_profiles_updated on public.profiles;
create trigger trg_profiles_updated before update on public.profiles
  for each row execute function public.set_updated_at();

drop trigger if exists trg_sellers_updated on public.sellers;
create trigger trg_sellers_updated before update on public.sellers
  for each row execute function public.set_updated_at();

drop trigger if exists trg_buyer_prefs_updated on public.buyer_preferences;
create trigger trg_buyer_prefs_updated before update on public.buyer_preferences
  for each row execute function public.set_updated_at();

drop trigger if exists trg_orders_updated on public.orders;
create trigger trg_orders_updated before update on public.orders
  for each row execute function public.set_updated_at();

-- Авто-создание профиля при регистрации (роль берём из user_metadata)
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer set search_path = public
as $$
begin
  insert into public.profiles (id, role, full_name, phone)
  values (
    new.id,
    coalesce(new.raw_user_meta_data ->> 'role', 'buyer'),
    coalesce(new.raw_user_meta_data ->> 'full_name', ''),
    coalesce(new.raw_user_meta_data ->> 'phone', new.phone)
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- Контроль квоты: при добавлении улова увеличиваем quota_used_kg,
-- при превышении квоты создаём алерт инспектору
create or replace function public.handle_catch_quota()
returns trigger
language plpgsql
security definer set search_path = public
as $$
declare
  v_seller public.sellers%rowtype;
begin
  update public.sellers
     set quota_used_kg = quota_used_kg + new.weight_kg
   where id = new.seller_id
   returning * into v_seller;

  if v_seller.quota_used_kg > v_seller.quota_total_kg then
    insert into public.notifications (profile_id, type, title, body, payload)
    values (
      null, -- broadcast всем инспекторам
      'quota_alert',
      'Превышение квоты!',
      format('Продавец %s превысил квоту: %s из %s кг',
             coalesce(v_seller.company_name, v_seller.id::text),
             v_seller.quota_used_kg, v_seller.quota_total_kg),
      jsonb_build_object(
        'seller_id', v_seller.id,
        'catch_id', new.id,
        'quota_total_kg', v_seller.quota_total_kg,
        'quota_used_kg', v_seller.quota_used_kg
      )
    );
  end if;

  return new;
end;
$$;

drop trigger if exists trg_catch_quota on public.catches;
create trigger trg_catch_quota
  after insert on public.catches
  for each row execute function public.handle_catch_quota();

-- ============================================================
-- RLS
-- ============================================================
alter table public.profiles enable row level security;
alter table public.sellers enable row level security;
alter table public.fishing_zones enable row level security;
alter table public.catches enable row level security;
alter table public.buyer_preferences enable row level security;
alter table public.orders enable row level security;
alter table public.establishments enable row level security;
alter table public.notifications enable row level security;

-- Хелпер: текущий пользователь — инспектор?
create or replace function public.is_inspector()
returns boolean language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from public.profiles
    where id = auth.uid() and role = 'inspector'
  );
$$;

-- PROFILES: читать могут все авторизованные, править — только своё
drop policy if exists "profiles_select" on public.profiles;
create policy "profiles_select" on public.profiles
  for select to authenticated using (true);

drop policy if exists "profiles_update_own" on public.profiles;
create policy "profiles_update_own" on public.profiles
  for update to authenticated using (auth.uid() = id);

drop policy if exists "profiles_insert_own" on public.profiles;
create policy "profiles_insert_own" on public.profiles
  for insert to authenticated with check (auth.uid() = id);

-- SELLERS: витрина публичная; создать/править — владелец; инспектор может править (одобрение)
drop policy if exists "sellers_select" on public.sellers;
create policy "sellers_select" on public.sellers
  for select using (true);

drop policy if exists "sellers_insert_own" on public.sellers;
create policy "sellers_insert_own" on public.sellers
  for insert to authenticated with check (auth.uid() = profile_id);

drop policy if exists "sellers_update_own_or_inspector" on public.sellers;
create policy "sellers_update_own_or_inspector" on public.sellers
  for update to authenticated
  using (auth.uid() = profile_id or public.is_inspector());

-- FISHING_ZONES: публичное чтение (ML-карта на лендинге)
drop policy if exists "zones_select" on public.fishing_zones;
create policy "zones_select" on public.fishing_zones
  for select using (true);

-- CATCHES: публичное чтение (витрина + QR-трейсабилити без логина);
-- вставка/правка — владелец-продавец
drop policy if exists "catches_select" on public.catches;
create policy "catches_select" on public.catches
  for select using (true);

drop policy if exists "catches_insert_own" on public.catches;
create policy "catches_insert_own" on public.catches
  for insert to authenticated
  with check (
    exists (
      select 1 from public.sellers s
      where s.id = seller_id and s.profile_id = auth.uid()
    )
  );

drop policy if exists "catches_update_own" on public.catches;
create policy "catches_update_own" on public.catches
  for update to authenticated
  using (
    exists (
      select 1 from public.sellers s
      where s.id = seller_id and s.profile_id = auth.uid()
    )
  );

-- BUYER_PREFERENCES: только своё
drop policy if exists "prefs_all_own" on public.buyer_preferences;
create policy "prefs_all_own" on public.buyer_preferences
  for all to authenticated
  using (auth.uid() = profile_id)
  with check (auth.uid() = profile_id);

-- ORDERS: видят покупатель и продавец, создаёт покупатель,
-- обновляют обе стороны (статусы)
drop policy if exists "orders_select_parties" on public.orders;
create policy "orders_select_parties" on public.orders
  for select to authenticated
  using (
    auth.uid() = buyer_id
    or exists (
      select 1 from public.sellers s
      where s.id = seller_id and s.profile_id = auth.uid()
    )
    or public.is_inspector()
  );

drop policy if exists "orders_insert_buyer" on public.orders;
create policy "orders_insert_buyer" on public.orders
  for insert to authenticated with check (auth.uid() = buyer_id);

drop policy if exists "orders_update_parties" on public.orders;
create policy "orders_update_parties" on public.orders
  for update to authenticated
  using (
    auth.uid() = buyer_id
    or exists (
      select 1 from public.sellers s
      where s.id = seller_id and s.profile_id = auth.uid()
    )
  );

-- ESTABLISHMENTS: публичное чтение (карта заведений)
drop policy if exists "establishments_select" on public.establishments;
create policy "establishments_select" on public.establishments
  for select using (true);

-- NOTIFICATIONS: свои + broadcast-алерты (profile_id is null) для инспекторов
drop policy if exists "notifications_select" on public.notifications;
create policy "notifications_select" on public.notifications
  for select to authenticated
  using (
    auth.uid() = profile_id
    or (profile_id is null and public.is_inspector())
  );

drop policy if exists "notifications_update_own" on public.notifications;
create policy "notifications_update_own" on public.notifications
  for update to authenticated
  using (auth.uid() = profile_id or (profile_id is null and public.is_inspector()));

-- ============================================================
-- СИНТЕТИЧЕСКИЕ ДАННЫЕ
-- ============================================================

-- Зоны лова у казахстанского побережья Каспия (ML-карта вероятности улова)
insert into public.fishing_zones (name, description, center_lat, center_lng, radius_km, catch_probability, top_species, water_temp_c, season_factor) values
  ('Бухта Баутино',        'Защищённая бухта, стабильный лов круглый год',          44.5500, 50.2500, 12, 0.86, array['судак','сазан','кефаль'],     14.5, 1.10),
  ('Залив Александра',     'Глубоководный участок к западу от Форт-Шевченко',       44.5200, 50.1800, 18, 0.74, array['кефаль','килька'],            13.8, 1.00),
  ('Прибрежье Актау',      'Городская акватория, умеренный лов',                    43.6500, 51.1200, 15, 0.58, array['вобла','кефаль'],             15.2, 0.95),
  ('Мыс Песчаный',         'Песчаные отмели, нерестовые миграции весной',           43.1100, 51.2400, 14, 0.69, array['вобла','лещ','сазан'],        15.8, 1.20),
  ('Бухта Курык',          'Район порта Курык, богатые кормовые поля',              42.9100, 51.2800, 10, 0.77, array['судак','сазан'],              16.0, 1.05),
  ('Кендерли',             'Южные тёплые воды, высокая активность кефали',          42.6500, 52.1500, 20, 0.81, array['кефаль','килька'],            17.1, 1.15),
  ('Устье Жайыка (Урала)', 'Дельта реки, высокая продуктивность — контроль усилен', 46.9500, 51.6500, 25, 0.92, array['лещ','сазан','судак','вобла'],12.9, 1.30),
  ('Тюб-Караган',          'Северный мыс полуострова, сезонные косяки',             44.6300, 50.3400, 16, 0.65, array['килька','кефаль'],            13.5, 0.90)
on conflict do nothing;

-- Заведения Актау и окрестностей (карта для покупателей)
insert into public.establishments (name, type, description, address, phone, latitude, longitude, rating) values
  ('Ресторан «Каспий»',        'restaurant', 'Свежая рыба с доставкой от рыбаков платформы',  'Актау, 4 мкр',            '+7 700 111 22 33', 43.6510, 51.1575, 4.8),
  ('Рыбный рынок «Жемчужина»', 'market',     'Главный рыбный рынок города',                   'Актау, 28 мкр',           '+7 700 222 33 44', 43.6230, 51.1850, 4.5),
  ('Кафе «Балықшы»',           'cafe',       'Домашняя кухня, уха из свежего судака',         'Актау, 9 мкр',            '+7 700 333 44 55', 43.6450, 51.1690, 4.6),
  ('Магазин «Море продуктов»', 'shop',       'Охлаждённая и копчёная рыба Каспия',            'Актау, 12 мкр',           '+7 700 444 55 66', 43.6580, 51.1480, 4.3),
  ('Ресторан «Маяк»',          'restaurant', 'Панорамный вид на Каспий, авторская кухня',     'Актау, набережная',       '+7 700 555 66 77', 43.6390, 51.1510, 4.9),
  ('Рыбная лавка Баутино',     'shop',       'Прямо с лодки: улов дня от местных рыбаков',    'с. Баутино, ул. Морская', '+7 700 666 77 88', 44.5530, 50.2480, 4.7)
on conflict do nothing;

-- ============================================================
-- ГОТОВО. Далее в Supabase:
--   1) Storage: создать buckets "licenses" и "catches" (public)
--   2) Authentication → Providers: включить Email (+ Phone при наличии)
-- ============================================================
