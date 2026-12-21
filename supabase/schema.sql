-- 公司記帳簿：Supabase 資料庫設定
-- 在 Supabase 的 SQL Editor 貼上整段，按 Run 一次即可。重複執行也不會出錯。

-- 1. 帳目、文件、設定都存在這個表，每行只屬於一個登入用戶
create table if not exists public.records (
  user_id    uuid not null default auth.uid() references auth.users(id) on delete cascade,
  coll       text not null,             -- entries（帳目）/ docs（公司文件）/ meta（設定）
  id         text not null,
  data       jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now(),
  primary key (user_id, coll, id)
);

alter table public.records enable row level security;

drop policy if exists "records: owner only" on public.records;
create policy "records: owner only" on public.records
  for all to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

revoke all on public.records from anon;
grant select, insert, update, delete on public.records to authenticated;

-- 2. 單據相片和公司文件的私人儲存空間（不公開）
insert into storage.buckets (id, name, public, file_size_limit)
values ('files', 'files', false, 52428800)
on conflict (id) do update set public = false;

drop policy if exists "files: owner read"   on storage.objects;
drop policy if exists "files: owner insert" on storage.objects;
drop policy if exists "files: owner update" on storage.objects;
drop policy if exists "files: owner delete" on storage.objects;

create policy "files: owner read" on storage.objects for select to authenticated
  using (bucket_id = 'files' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "files: owner insert" on storage.objects for insert to authenticated
  with check (bucket_id = 'files' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "files: owner update" on storage.objects for update to authenticated
  using (bucket_id = 'files' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "files: owner delete" on storage.objects for delete to authenticated
  using (bucket_id = 'files' and (storage.foldername(name))[1] = (select auth.uid())::text);
