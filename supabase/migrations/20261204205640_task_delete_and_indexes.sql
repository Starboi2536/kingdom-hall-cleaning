-- Let Admins delete tasks that have been completed, and add indexes
--
-- THE PROBLEM
-- task_completions.task_id points at tasks with no rule for what happens
-- when the task is deleted, so Postgres refuses. Deleting any task that has
-- ever been ticked fails, and the Settings page's delete button just spins.
--
-- None of the columns the app filters on (hall_id, area_id, task_id,
-- completed_at) have indexes. That's fine for 21 tasks, but every page
-- query scans whole tables as the data grows (Supabase Performance Advisor:
-- "Unindexed foreign keys").

begin;

-- Deleting a task also deletes its completion history
alter table public.task_completions
  drop constraint task_completions_task_id_fkey,
  add  constraint task_completions_task_id_fkey
       foreign key (task_id) references public.tasks (id) on delete cascade;

-- "This week's completions for my hall" (dashboard, areas page, /api/complete)
create index if not exists task_completions_hall_completed_idx
  on public.task_completions (hall_id, completed_at);
create index if not exists task_completions_task_id_idx
  on public.task_completions (task_id);

create index if not exists tasks_hall_id_idx    on public.tasks    (hall_id);
create index if not exists tasks_area_id_idx    on public.tasks    (area_id);
create index if not exists areas_hall_id_idx    on public.areas    (hall_id);
create index if not exists supplies_hall_id_idx on public.supplies (hall_id);
create index if not exists profiles_hall_id_idx on public.profiles (hall_id);

commit;
