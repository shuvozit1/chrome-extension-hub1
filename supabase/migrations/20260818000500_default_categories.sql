-- Production-safe default category taxonomy.
-- Demo extensions/developers remain in supabase/seed.sql and are optional for dev/staging only.

insert into public.categories (name, slug, icon, sort_order) values
  ('Productivity', 'productivity', '⚡', 10),
  ('Developer Tools', 'developer-tools', '⌘', 20),
  ('Education', 'education', '🎓', 30),
  ('Social Media', 'social-media', '💬', 40),
  ('Security', 'security', '🛡', 50),
  ('Shopping', 'shopping', '🛍', 60),
  ('Entertainment', 'entertainment', '🎬', 70),
  ('Utilities', 'utilities', '🧰', 80)
on conflict (name) do update set
  slug = excluded.slug,
  icon = excluded.icon,
  sort_order = excluded.sort_order,
  updated_at = now();
