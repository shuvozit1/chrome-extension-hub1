// Step 9: Browser-safe Supabase configuration.
// Fill these from Supabase Dashboard > Connect / Settings > API Keys.
// Use ONLY a publishable key (sb_publishable_...) or legacy anon key here.
// NEVER place a secret key or service_role key in browser code.
window.EXTENSION_HUB_CONFIG = Object.freeze({
  supabaseUrl: 'https://YOUR_PROJECT_REF.supabase.co',
  supabasePublishableKey: 'sb_publishable_REPLACE_ME'
});
