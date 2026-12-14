-- College of Agriculture and Forestry – University of Mosul Digital Archive
-- Migration 001: schema
create extension if not exists pgcrypto;
create extension if not exists pg_trgm;

do $$ begin
  create type public.record_category as enum ('research','thesis','dissertation');
exception when duplicate_object then null; end $$;

create or replace function public.set_updated_at() returns trigger language plpgsql as $$
begin new.updated_at := now(); return new; end $$;

-- Single administrator registry (singleton column guarantees at most ONE row)
create table if not exists public.admin_users (
  user_id uuid primary key references auth.users(id) on delete cascade,
  singleton boolean not null default true unique check (singleton),
  created_at timestamptz not null default now()
);

create or replace function public.is_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.admin_users where user_id = auth.uid())
$$;
revoke all on function public.is_admin() from public;
grant execute on function public.is_admin() to anon, authenticated;

create table if not exists public.academic_records (
  id uuid primary key default gen_random_uuid(),
  category public.record_category not null,
  title text not null,
  student_name text not null,
  supervisor_name text not null,
  academic_year text not null,
  publication_date date not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint title_len check (char_length(btrim(title)) between 3 and 1000),
  constraint student_len check (char_length(btrim(student_name)) between 2 and 200),
  constraint supervisor_len check (char_length(btrim(supervisor_name)) between 2 and 200),
  constraint year_format check (
    academic_year ~ '^[0-9]{4}-[0-9]{4}$'
    and split_part(academic_year,'-',2)::int = split_part(academic_year,'-',1)::int + 1
  )
);
create unique index if not exists academic_records_no_dupes
  on public.academic_records (category, lower(btrim(title)), lower(btrim(student_name)), academic_year);
create index if not exists ar_category_idx on public.academic_records (category);
create index if not exists ar_year_idx on public.academic_records (academic_year);
create index if not exists ar_pubdate_idx on public.academic_records (publication_date desc);
create index if not exists ar_created_idx on public.academic_records (created_at desc);
create index if not exists ar_title_trgm on public.academic_records using gin (title gin_trgm_ops);
create index if not exists ar_student_trgm on public.academic_records using gin (student_name gin_trgm_ops);
create index if not exists ar_supervisor_trgm on public.academic_records using gin (supervisor_name gin_trgm_ops);
drop trigger if exists ar_updated on public.academic_records;
create trigger ar_updated before update on public.academic_records for each row execute function public.set_updated_at();

create table if not exists public.website_pages (
  id uuid primary key default gen_random_uuid(),
  title text not null check (char_length(btrim(title)) between 1 and 200),
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$' and char_length(slug) <= 80),
  content text not null default '' check (char_length(content) <= 100000),
  is_published boolean not null default false,
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists wp_pub_idx on public.website_pages (is_published, sort_order);
drop trigger if exists wp_updated on public.website_pages;
create trigger wp_updated before update on public.website_pages for each row execute function public.set_updated_at();

create table if not exists public.site_settings (
  id bigint generated always as identity primary key,
  setting_key text not null unique check (char_length(setting_key) <= 80),
  setting_value text not null default '' check (char_length(setting_value) <= 5000),
  updated_at timestamptz not null default now()
);
drop trigger if exists ss_updated on public.site_settings;
create trigger ss_updated before update on public.site_settings for each row execute function public.set_updated_at();

create table if not exists public.activity_logs (
  id bigint generated always as identity primary key,
  action text not null,
  record_id uuid,
  description text,
  created_at timestamptz not null default now(),
  administrator_id uuid default auth.uid()
);
create index if not exists al_created_idx on public.activity_logs (created_at desc);

-- Activity log is written ONLY by this server-side trigger (never by the browser)
create or replace function public.log_activity() returns trigger
language plpgsql security definer set search_path = public as $$
declare rid uuid; ttl text;
begin
  if tg_op = 'DELETE' then rid := old.id; ttl := to_jsonb(old)->>'title';
  else rid := new.id; ttl := to_jsonb(new)->>'title'; end if;
  insert into public.activity_logs(action, record_id, description)
  values (tg_table_name || '.' || lower(tg_op), rid, left(coalesce(ttl,''), 500));
  return null;
end $$;
drop trigger if exists ar_log on public.academic_records;
create trigger ar_log after insert or update or delete on public.academic_records for each row execute function public.log_activity();
drop trigger if exists wp_log on public.website_pages;
create trigger wp_log after insert or update or delete on public.website_pages for each row execute function public.log_activity();

-- Read-only helper functions for the public site
create or replace function public.archive_stats() returns jsonb language sql stable as $$
  select jsonb_build_object(
    'total', (select count(*) from public.academic_records),
    'by_category', coalesce((select jsonb_object_agg(category, c) from (select category, count(*) c from public.academic_records group by 1) x), '{}'::jsonb),
    'by_year', coalesce((select jsonb_object_agg(academic_year, c) from (select academic_year, count(*) c from public.academic_records group by 1) y), '{}'::jsonb)
  )
$$;
create or replace function public.distinct_years() returns setof text language sql stable as $$
  select distinct academic_year from public.academic_records order by 1 desc
$$;
grant execute on function public.archive_stats(), public.distinct_years() to anon, authenticated;

-- Real configuration defaults (editable by the administrator)
insert into public.site_settings (setting_key, setting_value) values
 ('site_name_ar','أرشيف كلية الزراعة والغابات – جامعة الموصل'),
 ('site_name_en','College of Agriculture and Forestry – University of Mosul Digital Archive'),
 ('intro_ar','أرشيف رقمي للبحوث والرسائل والأطروحات الأكاديمية الصادرة عن كلية الزراعة والغابات في جامعة الموصل.'),
 ('intro_en','A digital archive of research papers, theses and dissertations produced at the College of Agriculture and Forestry, University of Mosul.'),
 ('contact_email','')
on conflict (setting_key) do nothing;
