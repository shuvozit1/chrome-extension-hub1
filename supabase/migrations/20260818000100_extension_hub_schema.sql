-- Extension Hub Step 9: Supabase/Postgres schema + RLS
create extension if not exists pgcrypto;

create table if not exists public.categories (
  id uuid primary key default gen_random_uuid(),
  name text not null unique check (char_length(name) between 2 and 60),
  slug text not null unique check (slug ~ '^[a-z0-9]+(?:-[a-z0-9]+)*$'),
  description text not null default '',
  icon text not null default '•',
  sort_order integer not null default 100,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.developers (
  id uuid primary key default gen_random_uuid(),
  name text not null unique check (char_length(name) between 2 and 120),
  description text not null default '',
  website text,
  email text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.extensions (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9]+(?:-[a-z0-9]+)*$'),
  name text not null check (char_length(name) between 2 and 100),
  short_description text not null check (char_length(short_description) between 10 and 240),
  full_description text not null check (char_length(full_description) between 20 and 10000),
  version text not null check (version ~ '^(0|[1-9][0-9]*)\.(0|[1-9][0-9]*)\.(0|[1-9][0-9]*)(?:-[0-9A-Za-z.-]+)?(?:\+[0-9A-Za-z.-]+)?$'),
  category_id uuid not null constraint extensions_category_id_fkey references public.categories(id) on update cascade,
  developer_id uuid not null constraint extensions_developer_id_fkey references public.developers(id) on update cascade,
  rating numeric(2,1) not null default 0 check (rating >= 0 and rating <= 5),
  download_count bigint not null default 0 check (download_count >= 0),
  featured boolean not null default false,
  badge text,
  features text[] not null default '{}',
  keywords text[] not null default '{}',
  seo_title text check (seo_title is null or char_length(seo_title) <= 60),
  seo_description text check (seo_description is null or char_length(seo_description) <= 160),
  seo_keywords text[] not null default '{}',
  published boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists extensions_category_idx on public.extensions(category_id);
create index if not exists extensions_developer_idx on public.extensions(developer_id);
create index if not exists extensions_published_updated_idx on public.extensions(published, updated_at desc);

create table if not exists public.extension_files (
  id uuid primary key default gen_random_uuid(),
  extension_id uuid not null constraint extension_files_extension_id_fkey references public.extensions(id) on delete cascade,
  file_role text not null check (file_role in ('icon','screenshot','package')),
  bucket text,
  path text,
  external_url text,
  original_name text,
  mime_type text,
  size_bytes bigint not null default 0 check (size_bytes >= 0 and size_bytes <= 52428800),
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  check ((bucket is not null and path is not null) or external_url is not null)
);
create index if not exists extension_files_extension_role_idx on public.extension_files(extension_id, file_role, sort_order);

create table if not exists public.admin_profiles (
  user_id uuid primary key references auth.users(id) on delete cascade,
  display_name text,
  role text not null default 'admin' check (role in ('admin','editor')),
  active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.site_settings (
  id text primary key default 'site',
  site_name text not null default 'Extension Hub',
  support_email text,
  site_description text not null default 'Discover useful Chrome extensions through a clean, modern catalog.',
  updated_at timestamptz not null default now(),
  check (id = 'site')
);

create or replace function public.is_current_user_admin()
returns boolean
language sql
stable
security definer
set search_path = public, auth
as $$
  select exists (
    select 1 from public.admin_profiles
    where user_id = auth.uid() and active = true and role in ('admin','editor')
  );
$$;

revoke all on function public.is_current_user_admin() from public;
grant execute on function public.is_current_user_admin() to anon, authenticated;

alter table public.categories enable row level security;
alter table public.developers enable row level security;
alter table public.extensions enable row level security;
alter table public.extension_files enable row level security;
alter table public.admin_profiles enable row level security;
alter table public.site_settings enable row level security;

-- Least-privilege grants; RLS policies below still decide which rows are accessible.
grant select on public.categories, public.developers, public.extensions, public.extension_files, public.site_settings to anon, authenticated;
grant insert, update, delete on public.categories, public.developers, public.extensions, public.extension_files, public.site_settings to authenticated;
grant select on public.admin_profiles to authenticated;

-- Public catalog reads.
create policy "Public reads categories" on public.categories for select to anon, authenticated using (true);
create policy "Public reads developers" on public.developers for select to anon, authenticated using (true);
create policy "Public reads published extensions" on public.extensions for select to anon, authenticated using (published = true or public.is_current_user_admin());
create policy "Public reads media file metadata" on public.extension_files for select to anon, authenticated
using (
  (file_role <> 'package' and exists (select 1 from public.extensions e where e.id = extension_id and e.published = true))
  or public.is_current_user_admin()
);
create policy "Public reads site settings" on public.site_settings for select to anon, authenticated using (id = 'site');
create policy "Admins read own admin profile" on public.admin_profiles for select to authenticated using (user_id = auth.uid() and active = true);

-- Admin/editor mutations are enforced inside Postgres, not by frontend JavaScript.
create policy "Admins insert categories" on public.categories for insert to authenticated with check (public.is_current_user_admin());
create policy "Admins update categories" on public.categories for update to authenticated using (public.is_current_user_admin()) with check (public.is_current_user_admin());
create policy "Admins delete categories" on public.categories for delete to authenticated using (public.is_current_user_admin());
create policy "Admins insert developers" on public.developers for insert to authenticated with check (public.is_current_user_admin());
create policy "Admins update developers" on public.developers for update to authenticated using (public.is_current_user_admin()) with check (public.is_current_user_admin());
create policy "Admins delete developers" on public.developers for delete to authenticated using (public.is_current_user_admin());
create policy "Admins insert extensions" on public.extensions for insert to authenticated with check (public.is_current_user_admin());
create policy "Admins update extensions" on public.extensions for update to authenticated using (public.is_current_user_admin()) with check (public.is_current_user_admin());
create policy "Admins delete extensions" on public.extensions for delete to authenticated using (public.is_current_user_admin());
create policy "Admins insert extension files" on public.extension_files for insert to authenticated with check (public.is_current_user_admin());
create policy "Admins update extension files" on public.extension_files for update to authenticated using (public.is_current_user_admin()) with check (public.is_current_user_admin());
create policy "Admins delete extension files" on public.extension_files for delete to authenticated using (public.is_current_user_admin());
create policy "Admins update site settings" on public.site_settings for update to authenticated using (public.is_current_user_admin()) with check (public.is_current_user_admin());
create policy "Admins insert site settings" on public.site_settings for insert to authenticated with check (public.is_current_user_admin());

-- Storage object policies. Create the two buckets first as documented in docs/database-setup.md.
create policy "Admins read extension media objects" on storage.objects for select to authenticated
using (bucket_id = 'extension-media' and public.is_current_user_admin());
create policy "Admins upload extension media" on storage.objects for insert to authenticated
with check (bucket_id = 'extension-media' and public.is_current_user_admin());
create policy "Admins update extension media" on storage.objects for update to authenticated
using (bucket_id = 'extension-media' and public.is_current_user_admin()) with check (bucket_id = 'extension-media' and public.is_current_user_admin());
create policy "Admins delete extension media" on storage.objects for delete to authenticated
using (bucket_id = 'extension-media' and public.is_current_user_admin());
create policy "Admins read package objects" on storage.objects for select to authenticated
using (bucket_id = 'extension-packages' and public.is_current_user_admin());
create policy "Admins upload package objects" on storage.objects for insert to authenticated
with check (bucket_id = 'extension-packages' and public.is_current_user_admin());
create policy "Admins update package objects" on storage.objects for update to authenticated
using (bucket_id = 'extension-packages' and public.is_current_user_admin()) with check (bucket_id = 'extension-packages' and public.is_current_user_admin());
create policy "Admins delete package objects" on storage.objects for delete to authenticated
using (bucket_id = 'extension-packages' and public.is_current_user_admin());

insert into public.site_settings (id) values ('site') on conflict (id) do nothing;
