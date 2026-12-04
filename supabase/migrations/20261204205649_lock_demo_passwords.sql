-- Stop anyone changing the shared demo accounts' passwords
--
-- THE PROBLEM
-- The app's Settings page already blocks demo accounts from changing their
-- password (lib/demo.ts). But a signed-in user can call Supabase Auth
-- directly from the browser and change their own password, skipping the
-- app. One visitor could lock everyone else out of the demo.
--
-- THE FIX
-- A database trigger refuses any password change for the demo emails, no
-- matter where the request comes from. To change a demo password yourself
-- later, drop this trigger first, change it, then put the trigger back.
--
-- Kept separate from the RLS migration so that if Supabase ever refuses
-- triggers on auth.users, the security fix still applies.

begin;

create or replace function public.block_demo_password_change()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if old.email in ('adminex@gmail.com', 'member@gmail.com', 'member2@gmail.com')
     and new.encrypted_password is distinct from old.encrypted_password then
    raise exception 'Demo account passwords cannot be changed';
  end if;
  return new;
end;
$$;

revoke execute on function public.block_demo_password_change() from public, anon, authenticated;

drop trigger if exists block_demo_password_change on auth.users;
create trigger block_demo_password_change
  before update on auth.users
  for each row execute function public.block_demo_password_change();

commit;
