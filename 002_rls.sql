-- Migration 002: Row Level Security
alter table public.admin_users enable row level security;
alter table public.academic_records enable row level security;
alter table public.website_pages enable row level security;
alter table public.site_settings enable row level security;
alter table public.activity_logs enable row level security;

revoke all on public.admin_users, public.activity_logs from anon;

-- admin_users: an admin can only see their own row; nobody can write through the API
drop policy if exists admin_self_read on public.admin_users;
create policy admin_self_read on public.admin_users for select to authenticated using (user_id = auth.uid());

-- academic_records: public read, admin-only write
drop policy if exists rec_read on public.academic_records;
create policy rec_read on public.academic_records for select to anon, authenticated using (true);
drop policy if exists rec_insert on public.academic_records;
create policy rec_insert on public.academic_records for insert to authenticated with check (public.is_admin());
drop policy if exists rec_update on public.academic_records;
create policy rec_update on public.academic_records for update to authenticated using (public.is_admin()) with check (public.is_admin());
drop policy if exists rec_delete on public.academic_records;
create policy rec_delete on public.academic_records for delete to authenticated using (public.is_admin());

-- website_pages: public sees published only; admin sees/writes all
drop policy if exists pg_read on public.website_pages;
create policy pg_read on public.website_pages for select to anon, authenticated using (is_published or public.is_admin());
drop policy if exists pg_insert on public.website_pages;
create policy pg_insert on public.website_pages for insert to authenticated with check (public.is_admin());
drop policy if exists pg_update on public.website_pages;
create policy pg_update on public.website_pages for update to authenticated using (public.is_admin()) with check (public.is_admin());
drop policy if exists pg_delete on public.website_pages;
create policy pg_delete on public.website_pages for delete to authenticated using (public.is_admin());

-- site_settings: only NON-SENSITIVE display settings live here. Public read, admin write.
drop policy if exists set_read on public.site_settings;
create policy set_read on public.site_settings for select to anon, authenticated using (true);
drop policy if exists set_insert on public.site_settings;
create policy set_insert on public.site_settings for insert to authenticated with check (public.is_admin());
drop policy if exists set_update on public.site_settings;
create policy set_update on public.site_settings for update to authenticated using (public.is_admin()) with check (public.is_admin());
drop policy if exists set_delete on public.site_settings;
create policy set_delete on public.site_settings for delete to authenticated using (public.is_admin());

-- activity_logs: admin read only. No insert/update/delete policy => only the SECURITY DEFINER trigger writes.
drop policy if exists log_read on public.activity_logs;
create policy log_read on public.activity_logs for select to authenticated using (public.is_admin());
