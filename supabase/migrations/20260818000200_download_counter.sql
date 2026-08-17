-- Extension Hub Step 11: server-side, deduplicated download counting.
-- Apply after 20260818000100_extension_hub_schema.sql.

create table if not exists public.extension_download_events (
  id bigint generated always as identity primary key,
  extension_id uuid not null references public.extensions(id) on delete cascade,
  dedupe_key text not null check (dedupe_key ~ '^[0-9a-f]{64}$'),
  created_at timestamptz not null default now(),
  unique (extension_id, dedupe_key)
);

create index if not exists extension_download_events_created_idx
  on public.extension_download_events(created_at);

alter table public.extension_download_events enable row level security;
revoke all on public.extension_download_events from anon, authenticated;

-- Only the server-side service-role client used by the Edge Function may call this.
-- One dedupe key can increment a specific extension only once.
create or replace function public.record_extension_download(
  p_extension_id uuid,
  p_dedupe_key text
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  inserted_rows integer := 0;
  current_count bigint := 0;
begin
  if p_extension_id is null then
    raise exception 'extension id is required';
  end if;

  if p_dedupe_key is null or p_dedupe_key !~ '^[0-9a-f]{64}$' then
    raise exception 'invalid download dedupe key';
  end if;

  -- Old event rows are no longer needed once their short dedupe window has passed.
  delete from public.extension_download_events
  where extension_id = p_extension_id
    and created_at < now() - interval '24 hours';

  insert into public.extension_download_events (extension_id, dedupe_key)
  values (p_extension_id, p_dedupe_key)
  on conflict (extension_id, dedupe_key) do nothing;

  get diagnostics inserted_rows = row_count;

  if inserted_rows = 1 then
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
    'counted', inserted_rows = 1
  );
end;
$$;

revoke all on function public.record_extension_download(uuid, text) from public, anon, authenticated;
grant execute on function public.record_extension_download(uuid, text) to service_role;
