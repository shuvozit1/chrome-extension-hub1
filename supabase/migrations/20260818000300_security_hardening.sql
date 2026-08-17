-- Extension Hub Step 15: security hardening.
-- Apply after 20260818000100_extension_hub_schema.sql and 20260818000200_download_counter.sql.
-- This migration tightens authorization, metadata validation, storage paths,
-- public column exposure, and least-privilege database access.

create or replace function public.can_manage_extensions()
returns boolean
language sql
stable
security definer
set search_path = pg_catalog, public, auth
as $$
  select exists (
    select 1
    from public.admin_profiles
    where user_id = auth.uid()
      and active = true
      and role in ('admin', 'editor')
  );
$$;

create or replace function public.is_current_user_admin()
returns boolean
language sql
stable
security definer
set search_path = pg_catalog, public, auth
as $$
  select exists (
    select 1
    from public.admin_profiles
    where user_id = auth.uid()
      and active = true
      and role = 'admin'
  );
$$;

create or replace function public.current_admin_role()
returns text
language sql
stable
security definer
set search_path = pg_catalog, public, auth
as $$
  select role
  from public.admin_profiles
  where user_id = auth.uid() and active = true
  limit 1;
$$;

revoke all on function public.can_manage_extensions() from public, anon, authenticated;
revoke all on function public.is_current_user_admin() from public, anon, authenticated;
revoke all on function public.current_admin_role() from public, anon, authenticated;
grant execute on function public.can_manage_extensions() to authenticated;
grant execute on function public.is_current_user_admin() to authenticated;
grant execute on function public.current_admin_role() to authenticated;

-- Helper checks used by constraints below. These functions only validate plain text;
-- output encoding is still required in the browser when content is rendered.
create or replace function public.safe_plain_text(value text, min_length integer, max_length integer)
returns boolean
language sql
immutable
set search_path = pg_catalog
as $$
  select value is not null
    and char_length(btrim(value)) between min_length and max_length
    and regexp_replace(value, E'[\n\r\t]', '', 'g') !~ '[[:cntrl:]]'
    and value !~ '<[^>]*>';
$$;

create or replace function public.safe_text_array(values_in text[], max_items integer, max_item_length integer)
returns boolean
language sql
immutable
set search_path = pg_catalog
as $$
  select coalesce(cardinality(values_in), 0) <= max_items
    and not exists (
      select 1
      from unnest(coalesce(values_in, '{}'::text[])) as item
      where char_length(btrim(item)) = 0
         or char_length(item) > max_item_length
         or regexp_replace(item, E'[\n\r\t]', '', 'g') ~ '[[:cntrl:]]'
         or item ~ '<[^>]*>'
    );
$$;

revoke all on function public.safe_plain_text(text, integer, integer) from public, anon, authenticated;
revoke all on function public.safe_text_array(text[], integer, integer) from public, anon, authenticated;
grant execute on function public.safe_plain_text(text, integer, integer) to authenticated;
grant execute on function public.safe_text_array(text[], integer, integer) to authenticated;

-- Metadata constraints repeat important client-side rules in Postgres.
alter table public.categories
  drop constraint if exists categories_secure_name_chk,
  add constraint categories_secure_name_chk check (public.safe_plain_text(name, 2, 60));

alter table public.developers
  drop constraint if exists developers_secure_name_chk,
  drop constraint if exists developers_secure_description_chk,
  drop constraint if exists developers_https_website_chk,
  add constraint developers_secure_name_chk check (public.safe_plain_text(name, 2, 120)),
  add constraint developers_secure_description_chk check (description = '' or public.safe_plain_text(description, 1, 2000)),
  add constraint developers_https_website_chk check (
    website is null
    or (website ~* '^https://[^[:space:]]+$' and website !~* '^https://[^/]*@')
  );

alter table public.extensions
  drop constraint if exists extensions_secure_name_chk,
  drop constraint if exists extensions_secure_short_description_chk,
  drop constraint if exists extensions_secure_full_description_chk,
  drop constraint if exists extensions_features_chk,
  drop constraint if exists extensions_keywords_chk,
  drop constraint if exists extensions_seo_keywords_chk,
  add constraint extensions_secure_name_chk check (public.safe_plain_text(name, 2, 100)),
  add constraint extensions_secure_short_description_chk check (public.safe_plain_text(short_description, 10, 240)),
  add constraint extensions_secure_full_description_chk check (public.safe_plain_text(full_description, 20, 10000)),
  add constraint extensions_features_chk check (cardinality(features) between 1 and 12 and public.safe_text_array(features, 12, 120)),
  add constraint extensions_keywords_chk check (public.safe_text_array(keywords, 30, 60)),
  add constraint extensions_seo_keywords_chk check (public.safe_text_array(seo_keywords, 20, 50));

alter table public.site_settings
  drop constraint if exists site_settings_secure_name_chk,
  drop constraint if exists site_settings_secure_description_chk,
  add constraint site_settings_secure_name_chk check (public.safe_plain_text(site_name, 2, 100)),
  add constraint site_settings_secure_description_chk check (public.safe_plain_text(site_description, 10, 500));

-- Uploaded file rows must match their role, bucket, path, size and server-validated MIME type.
-- Existing demo assets that use local `assets/...` external URLs remain allowed for icon/screenshots only.
alter table public.extension_files
  drop constraint if exists extension_files_secure_location_chk,
  drop constraint if exists extension_files_secure_original_name_chk,
  drop constraint if exists extension_files_secure_sort_order_chk,
  add constraint extension_files_secure_original_name_chk check (
    original_name is null or (
      char_length(original_name) between 1 and 255
      and position('/' in original_name) = 0
      and position(chr(92) in original_name) = 0
      and original_name !~ E'[\r\n\t]'
      and regexp_replace(original_name, E'[\n\r\t]', '', 'g') !~ '[[:cntrl:]]'
    )
  ),
  add constraint extension_files_secure_sort_order_chk check (
    (file_role in ('icon', 'package') and sort_order = 0)
    or (file_role = 'screenshot' and sort_order between 0 and 5)
  ),
  add constraint extension_files_secure_location_chk check (
    (
      external_url is not null
      and bucket is null
      and path is null
      and file_role in ('icon', 'screenshot')
      and external_url ~ '^assets/'
    )
    or
    (
      external_url is null
      and bucket is not null
      and path is not null
      and (
        (
          file_role = 'icon'
          and bucket = 'extension-media'
          and lower(path) ~ '^extensions/[a-z0-9]+(-[a-z0-9]+)*/icons/[^/]+\.(png|jpg|jpeg|webp)$'
          and mime_type in ('image/png', 'image/jpeg', 'image/webp')
          and size_bytes between 1 and 2097152
        )
        or
        (
          file_role = 'screenshot'
          and bucket = 'extension-media'
          and lower(path) ~ '^extensions/[a-z0-9]+(-[a-z0-9]+)*/screenshots/[^/]+\.(png|jpg|jpeg|webp)$'
          and mime_type in ('image/png', 'image/jpeg', 'image/webp')
          and size_bytes between 1 and 5242880
        )
        or
        (
          file_role = 'package'
          and bucket = 'extension-packages'
          and lower(path) ~ '^extensions/[a-z0-9]+(-[a-z0-9]+)*/packages/[^/]+\.(zip|crx)$'
          and mime_type in ('application/zip', 'application/x-chrome-extension')
          and size_bytes between 1 and 52428800
        )
      )
    )
  );

-- Do not expose developer email addresses through the public Data API.
revoke select on table public.developers from anon, authenticated;
grant select (id, name, description, website, created_at, updated_at) on public.developers to anon, authenticated;

-- Rebuild table policies so public reads never depend on privileged helper functions.
drop policy if exists "Public reads published extensions" on public.extensions;
drop policy if exists "Public reads media file metadata" on public.extension_files;
drop policy if exists "Managers read all extensions" on public.extensions;
drop policy if exists "Public reads published media metadata" on public.extension_files;
drop policy if exists "Managers read all extension file metadata" on public.extension_files;
create policy "Public reads published extensions"
on public.extensions for select to anon, authenticated
using (published = true);
create policy "Managers read all extensions"
on public.extensions for select to authenticated
using (public.can_manage_extensions());
create policy "Public reads published media metadata"
on public.extension_files for select to anon, authenticated
using (
  file_role <> 'package'
  and exists (
    select 1 from public.extensions e
    where e.id = extension_id and e.published = true
  )
);
create policy "Managers read all extension file metadata"
on public.extension_files for select to authenticated
using (public.can_manage_extensions());

-- Replace mutation policies with explicit manager/admin boundaries.
do $$
declare
  table_name text;
  policy_name text;
begin
  foreach table_name in array array['categories','developers','extensions','extension_files'] loop
    for policy_name in
      select policyname from pg_policies where schemaname = 'public' and tablename = table_name and cmd in ('INSERT','UPDATE','DELETE','ALL')
    loop
      execute format('drop policy if exists %I on public.%I', policy_name, table_name);
    end loop;
  end loop;
end $$;

drop policy if exists "Admins update site settings" on public.site_settings;
drop policy if exists "Admins insert site settings" on public.site_settings;

create policy "Managers insert categories" on public.categories for insert to authenticated with check (public.can_manage_extensions());
create policy "Managers update categories" on public.categories for update to authenticated using (public.can_manage_extensions()) with check (public.can_manage_extensions());
create policy "Managers delete categories" on public.categories for delete to authenticated using (public.can_manage_extensions());
create policy "Managers insert developers" on public.developers for insert to authenticated with check (public.can_manage_extensions());
create policy "Managers update developers" on public.developers for update to authenticated using (public.can_manage_extensions()) with check (public.can_manage_extensions());
create policy "Managers delete developers" on public.developers for delete to authenticated using (public.can_manage_extensions());
create policy "Managers insert extensions" on public.extensions for insert to authenticated with check (public.can_manage_extensions());
create policy "Managers update extensions" on public.extensions for update to authenticated using (public.can_manage_extensions()) with check (public.can_manage_extensions());
create policy "Managers delete extensions" on public.extensions for delete to authenticated using (public.can_manage_extensions());
-- File metadata insertion/update is server-only after the validate-upload function has inspected bytes.
revoke insert, update on public.extension_files from authenticated;
create policy "Managers delete extension files" on public.extension_files for delete to authenticated using (public.can_manage_extensions());
create policy "Admins update site settings" on public.site_settings for update to authenticated using (public.is_current_user_admin()) with check (public.is_current_user_admin());
create policy "Admins insert site settings" on public.site_settings for insert to authenticated with check (public.is_current_user_admin());

-- Storage object policies: authenticated managers only, fixed bucket IDs, fixed path shapes,
-- and safe file extensions. Bucket-level MIME/size limits are configured separately.
-- Final media/package buckets do not accept browser uploads. Browser uploads go to a
-- private per-user quarantine bucket; the validate-upload Edge Function moves only
-- signature-validated files to their final bucket with a server-side secret.
drop policy if exists "Admins read extension media objects" on storage.objects;
drop policy if exists "Admins upload extension media" on storage.objects;
drop policy if exists "Admins update extension media" on storage.objects;
drop policy if exists "Admins delete extension media" on storage.objects;
drop policy if exists "Admins read package objects" on storage.objects;
drop policy if exists "Admins upload package objects" on storage.objects;
drop policy if exists "Admins update package objects" on storage.objects;
drop policy if exists "Admins delete package objects" on storage.objects;
drop policy if exists "Managers read extension media objects" on storage.objects;
drop policy if exists "Managers upload extension media" on storage.objects;
drop policy if exists "Managers update extension media" on storage.objects;
drop policy if exists "Managers delete extension media" on storage.objects;
drop policy if exists "Managers read package objects" on storage.objects;
drop policy if exists "Managers upload package objects" on storage.objects;
drop policy if exists "Managers update package objects" on storage.objects;
drop policy if exists "Managers delete package objects" on storage.objects;
drop policy if exists "Managers read quarantine objects" on storage.objects;
drop policy if exists "Managers upload quarantine objects" on storage.objects;
drop policy if exists "Managers delete quarantine objects" on storage.objects;

create policy "Managers read extension media objects" on storage.objects for select to authenticated
using (bucket_id = 'extension-media' and public.can_manage_extensions());
create policy "Managers delete extension media" on storage.objects for delete to authenticated
using (bucket_id = 'extension-media' and public.can_manage_extensions());

create policy "Managers read package objects" on storage.objects for select to authenticated
using (bucket_id = 'extension-packages' and public.can_manage_extensions());
create policy "Managers delete package objects" on storage.objects for delete to authenticated
using (bucket_id = 'extension-packages' and public.can_manage_extensions());

create policy "Managers read quarantine objects" on storage.objects for select to authenticated
using (
  bucket_id = 'extension-quarantine'
  and public.can_manage_extensions()
  and (storage.foldername(name))[1] = auth.uid()::text
);
create policy "Managers upload quarantine objects" on storage.objects for insert to authenticated
with check (
  bucket_id = 'extension-quarantine'
  and public.can_manage_extensions()
  and (storage.foldername(name))[1] = auth.uid()::text
  and lower(name) ~ '^[0-9a-f-]{36}/[^/]+\.(png|jpg|jpeg|webp|zip|crx)$'
);
create policy "Managers delete quarantine objects" on storage.objects for delete to authenticated
using (
  bucket_id = 'extension-quarantine'
  and public.can_manage_extensions()
  and (storage.foldername(name))[1] = auth.uid()::text
);

-- Additional defense-in-depth for plain-text fields and stable system-owned columns.
alter table public.categories
  drop constraint if exists categories_secure_description_chk,
  drop constraint if exists categories_secure_icon_chk,
  add constraint categories_secure_description_chk check (description = '' or public.safe_plain_text(description, 1, 500)),
  add constraint categories_secure_icon_chk check (public.safe_plain_text(icon, 1, 16));

alter table public.extensions
  drop constraint if exists extensions_secure_badge_chk,
  drop constraint if exists extensions_secure_seo_title_chk,
  drop constraint if exists extensions_secure_seo_description_chk,
  add constraint extensions_secure_badge_chk check (badge is null or public.safe_plain_text(badge, 1, 40)),
  add constraint extensions_secure_seo_title_chk check (seo_title is null or public.safe_plain_text(seo_title, 1, 60)),
  add constraint extensions_secure_seo_description_chk check (seo_description is null or public.safe_plain_text(seo_description, 1, 160));

alter table public.site_settings
  drop constraint if exists site_settings_support_email_chk,
  add constraint site_settings_support_email_chk check (
    support_email is null
    or support_email ~* '^[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,63}$'
  );

-- Slugs map directly to public URLs and package paths. They cannot be renamed in place.
create or replace function public.prevent_extension_slug_change()
returns trigger
language plpgsql
set search_path = pg_catalog, public
as $$
begin
  if new.slug is distinct from old.slug then
    raise exception 'extension slug is immutable';
  end if;
  return new;
end;
$$;
revoke all on function public.prevent_extension_slug_change() from public, anon, authenticated;
drop trigger if exists extensions_slug_immutable on public.extensions;
create trigger extensions_slug_immutable
before update of slug on public.extensions
for each row execute function public.prevent_extension_slug_change();

-- Managers may edit content fields, but system-owned rating/download counters and slugs
-- are not writable through the authenticated Data API. Download count remains server-RPC-only.
revoke insert, update on public.extensions from authenticated;
grant insert (
  slug, name, short_description, full_description, version, category_id, developer_id,
  featured, badge, features, keywords, seo_title, seo_description, seo_keywords,
  published, updated_at
) on public.extensions to authenticated;
grant update (
  name, short_description, full_description, version, category_id, developer_id,
  featured, badge, features, keywords, seo_title, seo_description, seo_keywords,
  published, updated_at
) on public.extensions to authenticated;


-- Narrow browser mutation grants to the exact columns used by the admin UI.
-- RLS still decides which authenticated rows may be changed.
revoke insert, update on public.categories from authenticated;
grant insert (name, slug, description, icon, sort_order, updated_at) on public.categories to authenticated;
grant update (name, slug, description, icon, sort_order, updated_at) on public.categories to authenticated;

revoke insert, update on public.developers from authenticated;
grant insert (name, description, website, updated_at) on public.developers to authenticated;
grant update (name, description, website, updated_at) on public.developers to authenticated;

revoke insert, update, delete on public.site_settings from authenticated;
grant insert (id, site_name, support_email, site_description, updated_at) on public.site_settings to authenticated;
grant update (site_name, support_email, site_description, updated_at) on public.site_settings to authenticated;
