-- Role-based database rules (Row Level Security)
--
-- THE PROBLEM
-- Every rule only asked "is this row in your hall?" and never checked the
-- user's role. Signed-in users can talk to Supabase directly from the
-- browser (the public key is in the page), which skips the app's server
-- code and its role checks. So any Volunteer could:
--   * change their own role to SUPER_ADMIN, then manage and delete every hall
--   * delete other members, tasks, areas and supplies in their hall
--   * edit or delete task completions
-- And anyone, even without logging in, could list every hall.
--
-- THE FIX
-- * Reading: still "your own hall only".
-- * Changing tasks and areas: Admins and up. Supplies: Overseers and up.
--   (These match the role checks in the app's server code.)
-- * Members (profiles) and task completions: no changes from the browser
--   at all. The app changes them only through its server, which uses the
--   service role and does its own checks.
-- * Halls: you can only see your own.
-- * Not-logged-in visitors get no table access.

begin;

-- 1. Helper functions -------------------------------------------------------
-- SECURITY DEFINER lets them read profiles without running the profiles
-- rules again (which would loop forever). search_path = '' stops anyone
-- tricking them into reading a different "profiles" table; this fixes the
-- Supabase Security Advisor warning "Function Search Path Mutable".

create or replace function public.get_my_hall_id()
returns uuid
language sql
stable
security definer
set search_path = ''
as $$
  select hall_id from public.profiles where id = auth.uid() limit 1;
$$;

create or replace function public.get_my_role()
returns text
language sql
stable
security definer
set search_path = ''
as $$
  select role from public.profiles where id = auth.uid() limit 1;
$$;

-- Only signed-in users (and the server) need to call these
revoke execute on function public.get_my_hall_id() from public, anon;
revoke execute on function public.get_my_role()    from public, anon;
grant  execute on function public.get_my_hall_id() to authenticated, service_role;
grant  execute on function public.get_my_role()    to authenticated, service_role;

-- 2. Remove the old rules ---------------------------------------------------

drop policy if exists "halls: public read"                on public.halls;

drop policy if exists "profiles: select own hall"         on public.profiles;
drop policy if exists "profiles: insert own hall"         on public.profiles;
drop policy if exists "profiles: update own hall"         on public.profiles;
drop policy if exists "profiles: delete own hall"         on public.profiles;

drop policy if exists "areas: select own hall"            on public.areas;
drop policy if exists "areas: insert own hall"            on public.areas;
drop policy if exists "areas: update own hall"            on public.areas;
drop policy if exists "areas: delete own hall"            on public.areas;

drop policy if exists "tasks: select own hall"            on public.tasks;
drop policy if exists "tasks: insert own hall"            on public.tasks;
drop policy if exists "tasks: update own hall"            on public.tasks;
drop policy if exists "tasks: delete own hall"            on public.tasks;

drop policy if exists "supplies: select own hall"         on public.supplies;
drop policy if exists "supplies: insert own hall"         on public.supplies;
drop policy if exists "supplies: update own hall"         on public.supplies;
drop policy if exists "supplies: delete own hall"         on public.supplies;

drop policy if exists "task_completions: select own hall" on public.task_completions;
drop policy if exists "task_completions: insert own hall" on public.task_completions;
drop policy if exists "task_completions: update own hall" on public.task_completions;
drop policy if exists "task_completions: delete own hall" on public.task_completions;

-- 3. New rules ----------------------------------------------------------------
-- "(select public.get_my_hall_id())" in brackets lets Postgres work it out
-- once per query instead of once per row.

-- Halls: see your own hall only
create policy "halls: read own hall" on public.halls
  for select to authenticated
  using (id = (select public.get_my_hall_id()));

-- Members: see the members of your hall. No browser changes.
create policy "profiles: read own hall" on public.profiles
  for select to authenticated
  using (hall_id = (select public.get_my_hall_id()));

-- Areas: everyone in the hall reads; Admins and up change
create policy "areas: read own hall" on public.areas
  for select to authenticated
  using (hall_id = (select public.get_my_hall_id()));

create policy "areas: admins insert" on public.areas
  for insert to authenticated
  with check (hall_id = (select public.get_my_hall_id())
              and (select public.get_my_role()) in ('ADMIN', 'SUPER_ADMIN'));

create policy "areas: admins update" on public.areas
  for update to authenticated
  using      (hall_id = (select public.get_my_hall_id())
              and (select public.get_my_role()) in ('ADMIN', 'SUPER_ADMIN'))
  with check (hall_id = (select public.get_my_hall_id()));

create policy "areas: admins delete" on public.areas
  for delete to authenticated
  using (hall_id = (select public.get_my_hall_id())
         and (select public.get_my_role()) in ('ADMIN', 'SUPER_ADMIN'));

-- Tasks: everyone in the hall reads; Admins and up change
create policy "tasks: read own hall" on public.tasks
  for select to authenticated
  using (hall_id = (select public.get_my_hall_id()));

create policy "tasks: admins insert" on public.tasks
  for insert to authenticated
  with check (hall_id = (select public.get_my_hall_id())
              and (select public.get_my_role()) in ('ADMIN', 'SUPER_ADMIN'));

create policy "tasks: admins update" on public.tasks
  for update to authenticated
  using      (hall_id = (select public.get_my_hall_id())
              and (select public.get_my_role()) in ('ADMIN', 'SUPER_ADMIN'))
  with check (hall_id = (select public.get_my_hall_id()));

create policy "tasks: admins delete" on public.tasks
  for delete to authenticated
  using (hall_id = (select public.get_my_hall_id())
         and (select public.get_my_role()) in ('ADMIN', 'SUPER_ADMIN'));

-- Supplies: everyone in the hall reads (the dashboard shows low stock);
-- Overseers and up change
create policy "supplies: read own hall" on public.supplies
  for select to authenticated
  using (hall_id = (select public.get_my_hall_id()));

create policy "supplies: overseers insert" on public.supplies
  for insert to authenticated
  with check (hall_id = (select public.get_my_hall_id())
              and (select public.get_my_role()) in ('OVERSEER', 'ADMIN', 'SUPER_ADMIN'));

create policy "supplies: overseers update" on public.supplies
  for update to authenticated
  using      (hall_id = (select public.get_my_hall_id())
              and (select public.get_my_role()) in ('OVERSEER', 'ADMIN', 'SUPER_ADMIN'))
  with check (hall_id = (select public.get_my_hall_id()));

create policy "supplies: overseers delete" on public.supplies
  for delete to authenticated
  using (hall_id = (select public.get_my_hall_id())
         and (select public.get_my_role()) in ('OVERSEER', 'ADMIN', 'SUPER_ADMIN'));

-- Task completions: everyone in the hall reads. Ticking and unticking go
-- through the app's /api/complete route, which checks the task belongs to
-- your hall, so no browser changes.
create policy "task_completions: read own hall" on public.task_completions
  for select to authenticated
  using (hall_id = (select public.get_my_hall_id()));

-- 4. Table permissions ------------------------------------------------------
-- Visitors who aren't logged in never need these tables. This also fixes
-- the Security Advisor warning that every table is visible in the public
-- GraphQL schema. TRUNCATE ignores RLS, so nobody signed in gets it either.

revoke all on all tables in schema public from anon;
revoke truncate, references, trigger on all tables in schema public from authenticated;

commit;
