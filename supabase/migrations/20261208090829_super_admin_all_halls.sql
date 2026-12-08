-- Super Admin can see and change every hall ("View Hall As")
--
-- THE PROBLEM
-- The rules in 20261204205630_role_based_rls.sql let everyone, the Super
-- Admin included, see only their own hall. The Super Admin page's
-- "View Hall As" buttons tell the app to show another hall, but the
-- database would hand back nothing, so every page would come up empty.
--
-- THE FIX
-- Each rule now also lets a SUPER_ADMIN through, for any hall. Nothing
-- changes for anyone else. Nobody can make themselves a Super Admin:
-- members' roles (the profiles table) can't be changed from the browser
-- at all, only by the app's server.
--
-- The rule names still say "own hall"; ALTER POLICY changes what a rule
-- checks and keeps its name.

begin;

-- Halls and members: read only (changes go through the app's server)
alter policy "halls: read own hall" on public.halls
  using (id = (select public.get_my_hall_id())
         or (select public.get_my_role()) = 'SUPER_ADMIN');

alter policy "profiles: read own hall" on public.profiles
  using (hall_id = (select public.get_my_hall_id())
         or (select public.get_my_role()) = 'SUPER_ADMIN');

-- Areas: everyone in the hall reads; Admins change their own hall;
-- the Super Admin reads and changes any hall
alter policy "areas: read own hall" on public.areas
  using (hall_id = (select public.get_my_hall_id())
         or (select public.get_my_role()) = 'SUPER_ADMIN');

alter policy "areas: admins insert" on public.areas
  with check ((select public.get_my_role()) = 'SUPER_ADMIN'
              or (hall_id = (select public.get_my_hall_id())
                  and (select public.get_my_role()) = 'ADMIN'));

alter policy "areas: admins update" on public.areas
  using      ((select public.get_my_role()) = 'SUPER_ADMIN'
              or (hall_id = (select public.get_my_hall_id())
                  and (select public.get_my_role()) = 'ADMIN'))
  with check ((select public.get_my_role()) = 'SUPER_ADMIN'
              or hall_id = (select public.get_my_hall_id()));

alter policy "areas: admins delete" on public.areas
  using ((select public.get_my_role()) = 'SUPER_ADMIN'
         or (hall_id = (select public.get_my_hall_id())
             and (select public.get_my_role()) = 'ADMIN'));

-- Tasks: same as areas
alter policy "tasks: read own hall" on public.tasks
  using (hall_id = (select public.get_my_hall_id())
         or (select public.get_my_role()) = 'SUPER_ADMIN');

alter policy "tasks: admins insert" on public.tasks
  with check ((select public.get_my_role()) = 'SUPER_ADMIN'
              or (hall_id = (select public.get_my_hall_id())
                  and (select public.get_my_role()) = 'ADMIN'));

alter policy "tasks: admins update" on public.tasks
  using      ((select public.get_my_role()) = 'SUPER_ADMIN'
              or (hall_id = (select public.get_my_hall_id())
                  and (select public.get_my_role()) = 'ADMIN'))
  with check ((select public.get_my_role()) = 'SUPER_ADMIN'
              or hall_id = (select public.get_my_hall_id()));

alter policy "tasks: admins delete" on public.tasks
  using ((select public.get_my_role()) = 'SUPER_ADMIN'
         or (hall_id = (select public.get_my_hall_id())
             and (select public.get_my_role()) = 'ADMIN'));

-- Supplies: everyone in the hall reads; Overseers and Admins change their
-- own hall; the Super Admin reads and changes any hall
alter policy "supplies: read own hall" on public.supplies
  using (hall_id = (select public.get_my_hall_id())
         or (select public.get_my_role()) = 'SUPER_ADMIN');

alter policy "supplies: overseers insert" on public.supplies
  with check ((select public.get_my_role()) = 'SUPER_ADMIN'
              or (hall_id = (select public.get_my_hall_id())
                  and (select public.get_my_role()) in ('OVERSEER', 'ADMIN')));

alter policy "supplies: overseers update" on public.supplies
  using      ((select public.get_my_role()) = 'SUPER_ADMIN'
              or (hall_id = (select public.get_my_hall_id())
                  and (select public.get_my_role()) in ('OVERSEER', 'ADMIN')))
  with check ((select public.get_my_role()) = 'SUPER_ADMIN'
              or hall_id = (select public.get_my_hall_id()));

alter policy "supplies: overseers delete" on public.supplies
  using ((select public.get_my_role()) = 'SUPER_ADMIN'
         or (hall_id = (select public.get_my_hall_id())
             and (select public.get_my_role()) in ('OVERSEER', 'ADMIN')));

-- Task completions: read only (ticking goes through the app's server)
alter policy "task_completions: read own hall" on public.task_completions
  using (hall_id = (select public.get_my_hall_id())
         or (select public.get_my_role()) = 'SUPER_ADMIN');

commit;
