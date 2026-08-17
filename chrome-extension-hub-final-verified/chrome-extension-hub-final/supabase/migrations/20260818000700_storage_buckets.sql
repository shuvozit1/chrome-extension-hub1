-- Production Storage bucket provisioning.
-- Keeps remote bucket visibility, file-size limits, and MIME allowlists in versioned SQL.
-- File-content signatures are still verified by validate-upload before finalization.

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values
  (
    'extension-media',
    'extension-media',
    true,
    5242880,
    array['image/png','image/jpeg','image/webp']::text[]
  ),
  (
    'extension-quarantine',
    'extension-quarantine',
    false,
    52428800,
    array['image/png','image/jpeg','image/webp','application/zip','application/x-zip-compressed','application/x-chrome-extension','application/octet-stream']::text[]
  ),
  (
    'extension-packages',
    'extension-packages',
    false,
    52428800,
    array['application/zip','application/x-zip-compressed','application/x-chrome-extension','application/octet-stream']::text[]
  )
on conflict (id) do update set
  name = excluded.name,
  public = excluded.public,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;
