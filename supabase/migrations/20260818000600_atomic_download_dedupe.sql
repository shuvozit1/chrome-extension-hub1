-- Final concurrency hardening for rolling download deduplication.
-- Apply after 20260818000400_final_integration.sql.
-- The INSERT ... ON CONFLICT ... DO UPDATE statement takes the unique-key lock
-- atomically, so two simultaneous download requests from the same browser cannot
-- both increment the counter inside the 10-minute window.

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
  affected_rows integer := 0;
  current_count bigint := 0;
  should_count boolean := false;
begin
  if p_extension_id is null then
    raise exception 'extension id is required';
  end if;
  if p_dedupe_key is null or p_dedupe_key !~ '^[0-9a-f]{64}$' then
    raise exception 'invalid download dedupe key';
  end if;

  -- Keep analytics storage bounded. This cleanup is independent of the current
  -- extension/client key and does not affect the rolling 10-minute window.
  delete from public.extension_download_events
  where created_at < now() - interval '30 days';

  insert into public.extension_download_events (extension_id, dedupe_key, created_at)
  values (p_extension_id, p_dedupe_key, now())
  on conflict (extension_id, dedupe_key) do update
    set created_at = excluded.created_at
    where public.extension_download_events.created_at < excluded.created_at - interval '10 minutes';

  get diagnostics affected_rows = row_count;
  should_count := affected_rows = 1;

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
