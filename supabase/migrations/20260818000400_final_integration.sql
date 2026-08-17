-- Extension Hub final integration hardening.
-- Apply after migrations 20260818000100, 20260818000200 and 20260818000300.
-- Makes download deduplication a true rolling 10-minute window instead of a clock bucket.

create or replace function public.record_extension_download(
  p_extension_id uuid,
  p_dedupe_key text
)
returns jsonb
language plpgsql
security definer
set search_path = pg_catalog, public
as $$
declare
  last_seen timestamptz;
  current_count bigint := 0;
  should_count boolean := false;
begin
  if p_extension_id is null then
    raise exception 'extension id is required';
  end if;
  if p_dedupe_key is null or p_dedupe_key !~ '^[0-9a-f]{64}$' then
    raise exception 'invalid download dedupe key';
  end if;

  -- Keep the small analytics table bounded without storing a raw browser identifier.
  delete from public.extension_download_events
  where created_at < now() - interval '30 days';

  select created_at into last_seen
  from public.extension_download_events
  where extension_id = p_extension_id and dedupe_key = p_dedupe_key
  for update;

  if last_seen is null then
    insert into public.extension_download_events (extension_id, dedupe_key, created_at)
    values (p_extension_id, p_dedupe_key, now());
    should_count := true;
  elsif last_seen < now() - interval '10 minutes' then
    update public.extension_download_events
    set created_at = now()
    where extension_id = p_extension_id and dedupe_key = p_dedupe_key;
    should_count := true;
  end if;

  if should_count then
    update public.extensions
    set download_count = download_count + 1
    where id = p_extension_id
    returning download_count into current_count;
  else
    select download_count into current_count
    from public.extensions
    where id = p_extension_id;
  end if;

  if current_count is null then
    raise exception 'extension not found';
  end if;

  return jsonb_build_object(
    'downloadCount', current_count,
    'counted', should_count
  );
end;
$$;

revoke all on function public.record_extension_download(uuid, text) from public, anon, authenticated;
grant execute on function public.record_extension_download(uuid, text) to service_role;
