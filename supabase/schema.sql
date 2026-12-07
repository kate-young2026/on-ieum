-- 온-이음 · PC ↔ 휴대폰 동기화 표 (Supabase SQL Editor에 붙여 넣고 Run)
-- 방마다 한 줄: 누구(user_id)의 어떤 방(key) 기록(value)인지. 로그인한 본인만 읽고 쓴다(RLS).
create table if not exists public.onieum_rooms (
  user_id    uuid        not null default auth.uid() references auth.users (id) on delete cascade,
  key        text        not null check (key ~ '^onieum-[a-z-]+$'),
  value      text        not null check (length(value) < 2000000),
  device     text,
  updated_at timestamptz not null default now(),
  primary key (user_id, key)
);

alter table public.onieum_rooms enable row level security;

-- (기존 한글 이름 정책이 있으면 지운다)
drop policy if exists "본인 기록 읽기" on public.onieum_rooms;
drop policy if exists "본인 기록 쓰기" on public.onieum_rooms;
drop policy if exists "본인 기록 고치기" on public.onieum_rooms;
drop policy if exists "본인 기록 지우기" on public.onieum_rooms;
drop policy if exists "onieum own select" on public.onieum_rooms;
drop policy if exists "onieum own insert" on public.onieum_rooms;
drop policy if exists "onieum own update" on public.onieum_rooms;
drop policy if exists "onieum own delete" on public.onieum_rooms;
create policy "onieum own select" on public.onieum_rooms for select to authenticated using ((select auth.uid()) = user_id);
create policy "onieum own insert" on public.onieum_rooms for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "onieum own update" on public.onieum_rooms for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "onieum own delete" on public.onieum_rooms for delete to authenticated using ((select auth.uid()) = user_id);

-- 고칠 때마다 시각을 서버가 찍는다(기기 시계가 달라도 순서가 맞게)
create or replace function public.onieum_touch() returns trigger language plpgsql set search_path = '' as $$
begin new.updated_at := now(); return new; end $$;
drop trigger if exists onieum_touch on public.onieum_rooms;
create trigger onieum_touch before insert or update on public.onieum_rooms for each row execute function public.onieum_touch();

-- 다른 기기에서 바뀐 기록을 바로 받기(Realtime)
do $$ begin
  alter publication supabase_realtime add table public.onieum_rooms;
exception when duplicate_object then null; end $$;
