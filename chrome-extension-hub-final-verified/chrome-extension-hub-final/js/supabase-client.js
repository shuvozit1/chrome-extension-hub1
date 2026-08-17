const SupabaseBridge = (() => {
  const config = window.EXTENSION_HUB_CONFIG || {};
  const url = String(config.supabaseUrl || '').trim();
  const key = String(config.supabasePublishableKey || '').trim();
  const configured = /^https:\/\/[a-z0-9-]+\.supabase\.co$/i.test(url)
    && key
    && !url.includes('YOUR_PROJECT_REF')
    && !key.includes('REPLACE_ME');

  const sessionStorageAdapter = {
    getItem(keyName) { try { return window.sessionStorage.getItem(keyName); } catch { return null; } },
    setItem(keyName, value) { try { window.sessionStorage.setItem(keyName, value); } catch {} },
    removeItem(keyName) { try { window.sessionStorage.removeItem(keyName); } catch {} }
  };

  let client = null;
  if (configured && window.supabase?.createClient) {
    client = window.supabase.createClient(url, key, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true,
        storage: sessionStorageAdapter
      }
    });
  }

  function requireClient() {
    if (!client) throw new Error('Supabase is not configured. Update js/supabase-config.js first.');
    return client;
  }

  return Object.freeze({ client, configured, requireClient, config: Object.freeze({ url, keyPresent: Boolean(key) }) });
})();
