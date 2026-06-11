-- ============================================================
-- CaspiFish — Storage buckets и политики
-- Выполнить в Supabase SQL Editor (после supabase_schema.sql)
-- ============================================================

-- Bucket для фото лицензий (публичное чтение — нужен инспектору и AI)
insert into storage.buckets (id, name, public)
values ('licenses', 'licenses', true)
on conflict (id) do nothing;

-- Bucket для фото улова (понадобится в следующих фичах)
insert into storage.buckets (id, name, public)
values ('catches', 'catches', true)
on conflict (id) do nothing;

-- Загрузка — только авторизованным
drop policy if exists "licenses_upload" on storage.objects;
create policy "licenses_upload" on storage.objects
  for insert to authenticated
  with check (bucket_id = 'licenses');

drop policy if exists "catches_upload" on storage.objects;
create policy "catches_upload" on storage.objects
  for insert to authenticated
  with check (bucket_id = 'catches');

-- Чтение — всем (buckets публичные, но политика нужна для list/download через API)
drop policy if exists "licenses_read" on storage.objects;
create policy "licenses_read" on storage.objects
  for select using (bucket_id = 'licenses');

drop policy if exists "catches_read" on storage.objects;
create policy "catches_read" on storage.objects
  for select using (bucket_id = 'catches');

-- Перезапись своих файлов
drop policy if exists "licenses_update_own" on storage.objects;
create policy "licenses_update_own" on storage.objects
  for update to authenticated
  using (bucket_id = 'licenses' and owner = auth.uid());
