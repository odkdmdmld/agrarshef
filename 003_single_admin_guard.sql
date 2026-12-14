-- Migration 003: hard guarantee that only ONE auth user can ever exist.
-- If your Supabase role cannot create triggers on auth.users, run this file in the SQL Editor instead.
create or replace function public.enforce_single_admin() returns trigger
language plpgsql security definer set search_path = public, auth as $$
begin
  if exists (select 1 from auth.users) then
    raise exception 'Only one administrator account is allowed';
  end if;
  return new;
end $$;
drop trigger if exists enforce_single_admin on auth.users;
create trigger enforce_single_admin before insert on auth.users
  for each row execute function public.enforce_single_admin();
