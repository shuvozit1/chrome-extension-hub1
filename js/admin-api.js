/* Step 9 admin boundary: Supabase Auth + Postgres RLS.
 * Browser code uses only a publishable key. Authorization is enforced by database RLS.
 * No secret/service_role key belongs in this file or any other frontend asset.
 */
const AdminAPI = (() => {
  async function getSession() {
    if (!SupabaseBridge.configured) return { authenticated: false, authorized: false, configured: false };
    const client = SupabaseBridge.requireClient();
    const { data, error } = await client.auth.getUser();
    if (error || !data?.user) return { authenticated: false, authorized: false, configured: true };
    const role = await DataService.getCurrentAdminRole();
    const authorized = role === 'admin' || role === 'editor';
    return { authenticated: true, authorized, configured: true, user: data.user, role };
  }
  async function signIn(email, password) {
    const client = SupabaseBridge.requireClient();
    const { data, error } = await client.auth.signInWithPassword({ email, password });
    if (error) throw error;
    if (!data?.user) throw new Error('Authentication did not return a user.');
    const role = await DataService.getCurrentAdminRole();
    const authorized = role === 'admin' || role === 'editor';
    if (!authorized) { await client.auth.signOut(); throw new Error('This account is authenticated but is not an active Extension Hub admin or editor.'); }
    return { authenticated: true, authorized: true, configured: true, user: data.user, role };
  }
  async function logout() { if (SupabaseBridge.client) await SupabaseBridge.client.auth.signOut(); }
  async function listExtensions() { return DataService.listAllExtensions(); }
  async function listCategories() { return DataService.listCategories(); }
  async function getSettings() { return DataService.getSiteSettings(); }
  async function saveSettings(values) { return DataService.updateSiteSettings(values); }
  async function saveExtension(formData, currentSlug) { return DataService.saveExtension(formData, currentSlug); }
  async function deleteExtension(slug) { return DataService.deleteExtension(slug); }
  return Object.freeze({ getSession, signIn, logout, listExtensions, listCategories, getSettings, saveSettings, saveExtension, deleteExtension });
})();
