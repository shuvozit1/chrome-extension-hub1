# Admin authentication & authorization — Step 15

The admin panel uses Supabase Auth for identity and Postgres Row Level Security (RLS) for authorization. Frontend JavaScript is never treated as the authorization boundary.

## Flow
1. The user signs in with Supabase Auth.
2. `current_admin_role()` checks the current `auth.uid()` against an active `public.admin_profiles` row.
3. Only `admin` or `editor` unlocks management UI/data.
4. Every database mutation is independently checked by Postgres RLS and column privileges.
5. Site settings require the `admin` role specifically.
6. Uploads additionally require a valid authenticated token at the `validate-upload` Edge Function and a per-user quarantine Storage path.

A user who edits JavaScript, calls the Data API manually, or skips the UI still cannot gain permissions that RLS/SQL grants do not allow.

## Role boundaries
- `admin`: catalog/extensions + settings.
- `editor`: catalog/extensions only.
- unauthenticated/inactive users: public catalog reads only.

## Browser credentials
The browser contains only the Supabase project URL and publishable key. Session persistence uses the project's custom session storage adapter. No service-role/secret key belongs in frontend code.

## Admin route note
`admin.html` is a static sign-in shell and is not itself a secret resource. On static hosting someone can request that HTML file, but privileged records/actions remain unavailable without Auth + RLS authorization. If the HTML route itself must be hidden before delivery, add host/edge access control during deployment (for example platform middleware/identity gating) in addition to the application controls.
