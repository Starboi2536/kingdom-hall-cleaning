-- Made-up data for the backup self-test. It runs only on pull requests,
-- in a throwaway local database, and never touches the real one. It copies
-- the shape that matters: profiles point at auth.users and at halls.
create table public.halls (
  id   uuid primary key default gen_random_uuid(),
  name text not null
);

create table public.profiles (
  id        uuid primary key references auth.users (id) on delete cascade,
  hall_id   uuid references public.halls (id),
  full_name text not null,
  role      text not null
);

alter table public.halls enable row level security;
alter table public.profiles enable row level security;

create policy "Members read their hall" on public.halls
  for select to authenticated using (true);

with new_user as (
  insert into auth.users (id, instance_id, aud, role, email, encrypted_password, created_at, updated_at)
  values (gen_random_uuid(), '00000000-0000-0000-0000-000000000000', 'authenticated',
          'authenticated', 'self-test@example.com', 'not-a-real-password-hash', now(), now())
  returning id
), new_hall as (
  insert into public.halls (name) values ('Self-test Hall') returning id
)
insert into public.profiles (id, hall_id, full_name, role)
select new_user.id, new_hall.id, 'Self Test', 'ADMIN' from new_user, new_hall;
