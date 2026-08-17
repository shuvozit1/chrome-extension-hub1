const adminGate = document.querySelector('#admin-auth-gate');
const adminSkipLink = document.querySelector('#admin-skip-link');
const adminApp = document.querySelector('#admin-app');
const adminGateTitle = document.querySelector('#auth-gate-title');
const adminGateMessage = document.querySelector('#auth-gate-message');
const adminGateStatus = document.querySelector('#admin-gate-status');
const adminGateActions = document.querySelector('#admin-gate-actions');
const adminPreviewButton = document.querySelector('#admin-preview-button');
const adminLoginForm = document.querySelector('#admin-login-form');
const adminLoginEmail = document.querySelector('#admin-login-email');
const adminLoginPassword = document.querySelector('#admin-login-password');
const adminPreviewBanner = document.querySelector('#admin-preview-banner');
const adminToast = document.querySelector('#admin-toast');
const adminNavButtons = document.querySelectorAll('[data-admin-nav]');
const adminSections = document.querySelectorAll('[data-admin-section]');
const adminTopbarTitle = document.querySelector('#admin-topbar-title');
const adminSidebar = document.querySelector('#admin-sidebar');
const adminSidebarBackdrop = document.querySelector('#admin-sidebar-backdrop');
const adminMenuButton = document.querySelector('#admin-menu-button');
const adminSidebarClose = document.querySelector('#admin-sidebar-close');
const adminSignout = document.querySelector('#admin-signout');
const adminSearch = document.querySelector('#admin-extension-search');
const extensionTableBody = document.querySelector('#admin-extension-table-body');
const mobileExtensionList = document.querySelector('#admin-mobile-extension-list');
const extensionCount = document.querySelector('#admin-extension-count');
const statGrid = document.querySelector('#admin-stat-grid');
const recentList = document.querySelector('#admin-recent-list');
const categoryGrid = document.querySelector('#admin-category-grid');
const categorySelect = document.querySelector('#admin-category-select');

const extensionForm = document.querySelector('#admin-add-extension-form');
const extensionIdInput = document.querySelector('#extension-id');
const extensionNameInput = document.querySelector('#extension-name');
const extensionSlugInput = document.querySelector('#extension-slug');
const extensionVersionInput = document.querySelector('#extension-version');
const extensionDescriptionInput = document.querySelector('#extension-description');
const extensionLongDescriptionInput = document.querySelector('#extension-long-description');
const extensionDeveloperNameInput = document.querySelector('#extension-developer-name');
const extensionDeveloperWebsiteInput = document.querySelector('#extension-developer-website');
const extensionIconInput = document.querySelector('#extension-icon');
const extensionScreenshotsInput = document.querySelector('#extension-screenshots');
const extensionPackageInput = document.querySelector('#extension-package');
const extensionFeaturesInput = document.querySelector('#extension-features');
const extensionSeoTitleInput = document.querySelector('#extension-seo-title');
const extensionSeoKeywordsInput = document.querySelector('#extension-seo-keywords');
const extensionSeoDescriptionInput = document.querySelector('#extension-seo-description');
const extensionIconPreview = document.querySelector('#extension-icon-preview');
const extensionScreenshotPreview = document.querySelector('#extension-screenshot-preview');
const extensionPackagePreview = document.querySelector('#extension-package-preview');
const extensionValidationSummary = document.querySelector('#extension-validation-summary');
const extensionValidationList = document.querySelector('#extension-validation-list');
const extensionValidateButton = document.querySelector('#extension-validate-button');
const extensionResetButton = document.querySelector('#extension-form-reset');
const extensionFormMode = document.querySelector('#extension-form-mode');
const extensionFormKicker = document.querySelector('#extension-form-kicker');
const extensionFormTitle = document.querySelector('#add-extension-title');
const extensionFormIntro = document.querySelector('#extension-form-intro');
const extensionSaveButton = document.querySelector('#extension-save-button');
const extensionSaveNote = document.querySelector('#extension-save-note');

let adminPreviewMode = false;
let adminSession = null;
let slugTouched = false;
let currentEditingExtension = null;
let adminCategories = [];
let adminCategoryOrder = [];
let siteSettings = null;
const semverPattern = /^(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)(?:-[0-9A-Za-z-]+(?:\.[0-9A-Za-z-]+)*)?(?:\+[0-9A-Za-z-]+(?:\.[0-9A-Za-z-]+)*)?$/;
const slugPattern = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const iconExtensions = new Set(['png', 'jpg', 'jpeg', 'webp']);
const screenshotExtensions = new Set(['png', 'jpg', 'jpeg', 'webp']);
const packageExtensions = new Set(['zip', 'crx']);
const iconMimeTypes = new Set(['image/png', 'image/jpeg', 'image/webp']);
const screenshotMimeTypes = new Set(['image/png', 'image/jpeg', 'image/webp']);
const packageMimeTypes = new Set(['application/zip', 'application/x-zip-compressed', 'application/x-chrome-extension', 'application/octet-stream']);

function escapeAdminHtml(value) {
  return String(value ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#039;');
}

function showToast(message) {
  if (!adminToast) return;
  adminToast.textContent = message;
  adminToast.hidden = false;
  window.clearTimeout(showToast.timeoutId);
  showToast.timeoutId = window.setTimeout(() => { adminToast.hidden = true; }, 3600);
}

function setBackendActionsEnabled(enabled) {
  document.querySelectorAll('[data-requires-backend]').forEach((element) => {
    element.disabled = !enabled;
    element.setAttribute('aria-disabled', String(!enabled));
    if (!enabled) element.title = 'Requires an authorized Supabase admin/editor session';
    else element.removeAttribute('title');
  });
}

function applyRolePermissions(session) {
  const isAdmin = session?.role === 'admin';
  document.querySelectorAll('[data-admin-only]').forEach((element) => {
    element.disabled = !isAdmin;
    element.setAttribute('aria-disabled', String(!isAdmin));
    if (!isAdmin) element.title = 'Only an active admin role can change site settings';
    else element.removeAttribute('title');
  });
}

function getCatalog() {
  return Array.isArray(extensionCatalog) ? extensionCatalog : [];
}

function renderStats() {
  if (!statGrid) return;
  const items = getCatalog();
  const categories = new Set(items.map((item) => item.category));
  const downloads = items.reduce((total, item) => total + Number(item.downloads || 0), 0);
  const rating = items.length ? items.reduce((total, item) => total + Number(item.rating || 0), 0) / items.length : 0;
  const stats = [
    { label: 'Extensions', value: items.length, note: 'Current catalog entries', icon: '⬡' },
    { label: 'Downloads', value: formatDownloads(downloads), note: 'Database catalog total', icon: '↓' },
    { label: 'Categories', value: categories.size, note: 'Active categories', icon: '▦' },
    { label: 'Average rating', value: rating.toFixed(1), note: 'Across all extensions', icon: '★' }
  ];

  statGrid.innerHTML = stats.map((stat) => `
    <article class="admin-stat-card">
      <span class="admin-stat-icon" aria-hidden="true">${stat.icon}</span>
      <div><span>${escapeAdminHtml(stat.label)}</span><strong>${escapeAdminHtml(stat.value)}</strong><small>${escapeAdminHtml(stat.note)}</small></div>
    </article>`).join('');
}

function renderRecent() {
  if (!recentList) return;
  const recent = [...getCatalog()].slice(0, 5);
  recentList.innerHTML = recent.map((extension) => `
    <div class="admin-recent-item">
      <img src="${escapeAdminHtml(extension.icon)}" alt="" width="44" height="44">
      <div><strong>${escapeAdminHtml(extension.name)}</strong><small>${escapeAdminHtml(extension.category)} · v${escapeAdminHtml(extension.version)}</small></div>
      <span>${escapeAdminHtml(extension.updated)}</span>
    </div>`).join('');
}

function getFilteredAdminExtensions(query = '') {
  const normalized = query.trim().toLocaleLowerCase();
  if (!normalized) return getCatalog();
  return getCatalog().filter((extension) => [
    extension.name, extension.category, extension.version, extension.developer?.name, extension.description
  ].some((value) => String(value || '').toLocaleLowerCase().includes(normalized)));
}

function actionButtons(extension) {
  const deleteDisabled = adminPreviewMode || !adminSession?.authorized
    ? ' disabled aria-disabled="true" title="Requires backend authorization"'
    : '';
  return `<div class="admin-row-actions">
    <button type="button" data-admin-edit="${escapeAdminHtml(extension.id)}">Edit</button>
    <button class="is-danger" type="button" data-admin-delete="${escapeAdminHtml(extension.id)}"${deleteDisabled}>Delete</button>
  </div>`;
}

function renderExtensionManagement(query = '') {
  const items = getFilteredAdminExtensions(query);
  if (extensionCount) extensionCount.textContent = `${items.length} ${items.length === 1 ? 'extension' : 'extensions'}`;

  if (extensionTableBody) {
    extensionTableBody.innerHTML = items.map((extension) => `
      <tr>
        <td><div class="admin-extension-cell"><img src="${escapeAdminHtml(extension.icon)}" alt="" width="40" height="40"><div><strong>${escapeAdminHtml(extension.name)}</strong><small>${escapeAdminHtml(extension.developer?.name)}</small></div></div></td>
        <td><span class="admin-table-category">${escapeAdminHtml(extension.category)}</span></td>
        <td>v${escapeAdminHtml(extension.version)}</td>
        <td>★ ${Number(extension.rating).toFixed(1)}</td>
        <td>${formatDownloads(extension.downloads)}</td>
        <td>${actionButtons(extension)}</td>
      </tr>`).join('');
  }

  if (mobileExtensionList) {
    mobileExtensionList.innerHTML = items.map((extension) => `
      <article class="admin-mobile-extension-card">
        <div class="admin-extension-cell"><img src="${escapeAdminHtml(extension.icon)}" alt="" width="44" height="44"><div><strong>${escapeAdminHtml(extension.name)}</strong><small>${escapeAdminHtml(extension.category)} · v${escapeAdminHtml(extension.version)}</small></div></div>
        <div class="admin-mobile-meta"><span>★ ${Number(extension.rating).toFixed(1)}</span><span>${formatDownloads(extension.downloads)} downloads</span></div>
        ${actionButtons(extension)}
      </article>`).join('');
  }
}

function renderCategories() {
  if (!categoryGrid) return;
  const items = getCatalog();
  categoryGrid.innerHTML = adminCategoryOrder.map((category) => {
    const count = items.filter((extension) => extension.category === category).length;
    return `<article class="admin-category-card">
      <div><span class="admin-category-symbol" aria-hidden="true">${escapeAdminHtml(adminCategories.find((item) => item.name === category)?.icon || category.slice(0, 1))}</span><div><strong>${escapeAdminHtml(category)}</strong><small>${count} ${count === 1 ? 'extension' : 'extensions'}</small></div></div>
      <span class="admin-category-readonly">Database category</span>
    </article>`;
  }).join('');

  if (categorySelect) {
    const selected = categorySelect.value;
    categorySelect.innerHTML = '<option value="">Choose a category</option>' + adminCategoryOrder.map((category) => `<option value="${escapeAdminHtml(category)}">${escapeAdminHtml(category)}</option>`).join('');
    if (adminCategoryOrder.includes(selected)) categorySelect.value = selected;
  }
}

function setSection(sectionName) {
  const target = document.querySelector(`[data-admin-section="${sectionName}"]`);
  if (!target) return;

  adminSections.forEach((section) => {
    const active = section === target;
    section.classList.toggle('is-active', active);
    section.hidden = !active;
  });
  adminNavButtons.forEach((button) => {
    const active = button.dataset.adminNav === sectionName;
    button.classList.toggle('is-active', active);
    if (active) button.setAttribute('aria-current', 'page');
    else button.removeAttribute('aria-current');
  });

  const activeButton = document.querySelector(`[data-admin-nav="${sectionName}"]`);
  if (adminTopbarTitle) adminTopbarTitle.textContent = activeButton?.textContent.trim() || 'Dashboard';
  closeSidebar();
}

function openSidebar() {
  adminSidebar?.classList.add('is-open');
  adminSidebarBackdrop?.classList.add('is-open');
  adminMenuButton?.setAttribute('aria-expanded', 'true');
}

function closeSidebar() {
  adminSidebar?.classList.remove('is-open');
  adminSidebarBackdrop?.classList.remove('is-open');
  adminMenuButton?.setAttribute('aria-expanded', 'false');
}

function renderAdmin() {
  renderStats();
  renderRecent();
  renderExtensionManagement(adminSearch?.value || '');
  renderCategories();
}

function unlockDashboard({ preview = false, session = null } = {}) {
  adminPreviewMode = preview;
  adminSession = session;
  if (adminGate) adminGate.hidden = true;
  if (adminSkipLink) adminSkipLink.href = '#admin-main-content';
  if (adminApp) adminApp.hidden = false;
  if (adminPreviewBanner) adminPreviewBanner.hidden = !preview;
  setBackendActionsEnabled(!preview && Boolean(session?.authenticated && session?.authorized));
  applyRolePermissions(preview ? null : session);
  renderAdmin();
}

function showLockedState(message) {
  if (adminSkipLink) adminSkipLink.href = '#admin-auth-gate';
  if (adminGateTitle) adminGateTitle.textContent = 'Secure admin authentication required';
  if (adminGateMessage) adminGateMessage.textContent = message;
  if (adminGateStatus) adminGateStatus.innerHTML = '<span class="status-dot is-waiting"></span><span>Supabase project configuration required</span>';
  if (adminLoginForm) adminLoginForm.hidden = true;
  if (adminGateActions) adminGateActions.hidden = false;
}

async function loadAdminData({ privileged = false } = {}) {
  if (!SupabaseBridge.configured) {
    extensionCatalog = [];
    adminCategories = [];
    adminCategoryOrder = [];
    siteSettings = null;
    renderAdmin();
    return;
  }
  const extensionPromise = privileged ? AdminAPI.listExtensions() : DataService.listPublishedExtensions();
  const [extensions, categories, settings] = await Promise.all([
    extensionPromise,
    AdminAPI.listCategories(),
    AdminAPI.getSettings().catch(() => null)
  ]);
  extensionCatalog = extensions;
  adminCategories = categories;
  adminCategoryOrder = categories.map((category) => category.name);
  siteSettings = settings;
  const settingsForm = document.querySelector('#admin-settings-form');
  if (settingsForm && settings) {
    settingsForm.elements.siteName.value = settings.site_name || '';
    settingsForm.elements.supportEmail.value = settings.support_email || '';
    settingsForm.elements.siteDescription.value = settings.site_description || '';
  }
  renderAdmin();
}

function showLoginState(message) {
  if (adminSkipLink) adminSkipLink.href = '#admin-auth-gate';
  if (adminGateTitle) adminGateTitle.textContent = 'Admin sign in';
  if (adminGateMessage) adminGateMessage.textContent = message;
  if (adminGateStatus) adminGateStatus.innerHTML = '<span class="status-dot is-waiting"></span><span>Supabase Auth will verify your account; Postgres RLS will verify admin access.</span>';
  if (adminLoginForm) adminLoginForm.hidden = false;
  if (adminGateActions) adminGateActions.hidden = false;
}

async function initializeAdminAuth() {
  if (!SupabaseBridge.configured) {
    showLockedState('Supabase is not configured yet. Run the included migration/seed, create an admin user, then add the project URL and publishable key to js/supabase-config.js.');
    return;
  }
  try {
    const session = await AdminAPI.getSession();
    if (session?.authenticated && session?.authorized) {
      await loadAdminData({ privileged: true });
      unlockDashboard({ preview: false, session });
      return;
    }
    if (session?.authenticated && !session?.authorized) {
      await AdminAPI.logout();
      showLoginState('That signed-in account is not listed as an active admin/editor. Use an authorized account.');
      return;
    }
    showLoginState('Sign in with a Supabase Auth account that has a matching active row in public.admin_profiles.');
  } catch (error) {
    showLoginState(error.message || 'Supabase authentication could not be verified.');
  }
}

function slugify(value) {
  return String(value || '')
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .replace(/-{2,}/g, '-')
    .slice(0, 80);
}

function getFileExtension(filename) {
  const match = String(filename || '').toLowerCase().match(/\.([a-z0-9]+)$/);
  return match ? match[1] : '';
}

function formatBytes(bytes) {
  const size = Number(bytes || 0);
  if (size < 1024) return `${size} B`;
  if (size < 1024 ** 2) return `${(size / 1024).toFixed(1)} KB`;
  return `${(size / 1024 ** 2).toFixed(1)} MB`;
}

function setFieldError(fieldName, message = '') {
  const wrapper = extensionForm?.querySelector(`[data-field="${fieldName}"]`);
  const error = extensionForm?.querySelector(`[data-error-for="${fieldName}"]`);
  wrapper?.classList.toggle('has-error', Boolean(message));
  if (error) error.textContent = message;
}

function clearFormErrors() {
  extensionForm?.querySelectorAll('.has-error').forEach((field) => field.classList.remove('has-error'));
  extensionForm?.querySelectorAll('[data-error-for]').forEach((error) => { error.textContent = ''; });
  if (extensionValidationSummary) extensionValidationSummary.hidden = true;
  if (extensionValidationList) extensionValidationList.replaceChildren();
}

function addValidationError(errors, fieldName, label, message) {
  errors.push({ fieldName, label, message });
  setFieldError(fieldName, message);
}

function validateHttpUrl(value) {
  try {
    const url = new URL(value);
    return url.protocol === 'https:' && !url.username && !url.password;
  } catch {
    return false;
  }
}

function validateImageFile(file, allowedExtensions, allowedMimeTypes, maxBytes) {
  if (!file) return '';
  const extension = getFileExtension(file.name);
  if (!allowedExtensions.has(extension)) return `Unsupported file extension .${extension || 'unknown'}.`;
  if (file.type && !allowedMimeTypes.has(file.type)) return `Unexpected browser MIME type: ${file.type}.`;
  if (file.size > maxBytes) return `File is too large (${formatBytes(file.size)}).`;
  return '';
}

function validateExtensionForm() {
  clearFormErrors();
  const errors = [];
  const isEditing = Boolean(extensionIdInput?.value);
  const name = extensionNameInput?.value.trim() || '';
  const slug = extensionSlugInput?.value.trim() || '';
  const version = extensionVersionInput?.value.trim() || '';
  const category = categorySelect?.value || '';
  const description = extensionDescriptionInput?.value.trim() || '';
  const longDescription = extensionLongDescriptionInput?.value.trim() || '';
  const developerName = extensionDeveloperNameInput?.value.trim() || '';
  const developerWebsite = extensionDeveloperWebsiteInput?.value.trim() || '';
  const features = (extensionFeaturesInput?.value || '').split(/\r?\n/).map((line) => line.trim()).filter(Boolean);
  const seoTitle = extensionSeoTitleInput?.value.trim() || '';
  const seoKeywords = extensionSeoKeywordsInput?.value.trim() || '';
  const seoDescription = extensionSeoDescriptionInput?.value.trim() || '';
  const iconFile = extensionIconInput?.files?.[0];
  const screenshots = [...(extensionScreenshotsInput?.files || [])];
  const packageFile = extensionPackageInput?.files?.[0];

  if (name.length < 2 || name.length > 80) addValidationError(errors, 'name', 'Extension name', 'Use 2–80 characters.');

  if (!slugPattern.test(slug) || slug.length < 2 || slug.length > 80) {
    addValidationError(errors, 'slug', 'Slug', 'Use lowercase letters/numbers with single hyphens only.');
  } else if (isEditing && slug !== extensionIdInput?.value) {
    addValidationError(errors, 'slug', 'Slug', 'Existing extension slugs are locked to protect stable public URLs and stored package paths.');
  } else {
    const duplicate = getCatalog().find((item) => item.id === slug && item.id !== extensionIdInput?.value);
    if (duplicate) addValidationError(errors, 'slug', 'Slug', 'This slug is already used by another extension.');
  }

  if (!semverPattern.test(version)) addValidationError(errors, 'version', 'Version', 'Use a semantic-style version such as 1.0.0 or 2.1.0-beta.1.');
  if (!adminCategoryOrder.includes(category)) addValidationError(errors, 'category', 'Category', 'Choose an approved category.');
  if (description.length < 20 || description.length > 160) addValidationError(errors, 'description', 'Short description', 'Use 20–160 characters.');
  if (longDescription.length < 80 || longDescription.length > 5000) addValidationError(errors, 'longDescription', 'Full description', 'Use 80–5000 characters.');
  if (developerName.length < 2 || developerName.length > 100) addValidationError(errors, 'developerName', 'Developer name', 'Use 2–100 characters.');
  if (!developerWebsite || !validateHttpUrl(developerWebsite)) addValidationError(errors, 'developerWebsite', 'Developer website', 'Enter a valid HTTPS URL without embedded credentials.');

  if (!isEditing && !iconFile) addValidationError(errors, 'icon', 'Extension icon', 'Choose an icon for a new extension.');
  if (iconFile) {
    const fileError = validateImageFile(iconFile, iconExtensions, iconMimeTypes, 2 * 1024 * 1024);
    if (fileError) addValidationError(errors, 'icon', 'Extension icon', fileError);
  }

  if (screenshots.length > 6) {
    addValidationError(errors, 'screenshots', 'Screenshots', 'Select no more than 6 screenshots.');
  } else {
    const invalidScreenshot = screenshots.find((file) => validateImageFile(file, screenshotExtensions, screenshotMimeTypes, 5 * 1024 * 1024));
    if (invalidScreenshot) {
      addValidationError(errors, 'screenshots', 'Screenshots', `${invalidScreenshot.name}: ${validateImageFile(invalidScreenshot, screenshotExtensions, screenshotMimeTypes, 5 * 1024 * 1024)}`);
    }
  }

  if (!isEditing && !packageFile) addValidationError(errors, 'packageFile', 'ZIP / CRX package', 'Choose a ZIP or CRX package for a new extension.');
  if (packageFile) {
    const packageExtension = getFileExtension(packageFile.name);
    if (!packageExtensions.has(packageExtension)) addValidationError(errors, 'packageFile', 'ZIP / CRX package', 'Only .zip or .crx packages are allowed.');
    else if (packageFile.type && !packageMimeTypes.has(packageFile.type)) addValidationError(errors, 'packageFile', 'ZIP / CRX package', `Unexpected browser MIME type: ${packageFile.type}.`);
    else if (packageFile.size > 50 * 1024 * 1024) addValidationError(errors, 'packageFile', 'ZIP / CRX package', `Package is too large (${formatBytes(packageFile.size)}). Maximum is 50 MB.`);
  }

  if (features.length < 1 || features.length > 12) {
    addValidationError(errors, 'features', 'Features', 'Enter between 1 and 12 features, one per line.');
  } else if (features.some((feature) => feature.length > 120)) {
    addValidationError(errors, 'features', 'Features', 'Each feature must be 120 characters or fewer.');
  }

  if (seoTitle.length > 60) addValidationError(errors, 'seoTitle', 'SEO title', 'SEO title must be 60 characters or fewer.');
  if (seoDescription.length > 160) addValidationError(errors, 'seoDescription', 'SEO description', 'SEO description must be 160 characters or fewer.');
  if (seoKeywords) {
    const keywords = seoKeywords.split(',').map((value) => value.trim()).filter(Boolean);
    if (keywords.length > 20 || keywords.some((keyword) => keyword.length > 50)) {
      addValidationError(errors, 'seoKeywords', 'SEO keywords', 'Use up to 20 relevant comma-separated keywords, each 50 characters or fewer.');
    }
  }

  if (errors.length && extensionValidationSummary && extensionValidationList) {
    extensionValidationList.innerHTML = errors.map((error) => `<li><strong>${escapeAdminHtml(error.label)}:</strong> ${escapeAdminHtml(error.message)}</li>`).join('');
    extensionValidationSummary.hidden = false;
  }

  return { valid: errors.length === 0, errors, isEditing };
}

function updateCharacterCounter(input, fieldName) {
  const counter = extensionForm?.querySelector(`[data-counter-for="${fieldName}"]`);
  if (counter) counter.textContent = String(input?.value.length || 0);
}

function readImageAsDataUrl(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(file);
  });
}

async function renderIconPreview() {
  if (!extensionIconPreview) return;
  const file = extensionIconInput?.files?.[0];
  if (!file) {
    if (currentEditingExtension?.icon) {
      extensionIconPreview.innerHTML = `<img src="${escapeAdminHtml(currentEditingExtension.icon)}" alt=""><div><strong>Existing icon</strong><small class="admin-existing-asset">${escapeAdminHtml(currentEditingExtension.icon)}</small></div>`;
      extensionIconPreview.hidden = false;
    } else {
      extensionIconPreview.hidden = true;
      extensionIconPreview.replaceChildren();
    }
    return;
  }
  try {
    const dataUrl = await readImageAsDataUrl(file);
    extensionIconPreview.innerHTML = `<img src="${dataUrl}" alt="Selected icon preview"><div><strong>${escapeAdminHtml(file.name)}</strong><small>${formatBytes(file.size)}</small></div>`;
    extensionIconPreview.hidden = false;
  } catch {
    extensionIconPreview.hidden = true;
  }
}

async function renderScreenshotPreviews() {
  if (!extensionScreenshotPreview) return;
  const files = [...(extensionScreenshotsInput?.files || [])].slice(0, 6);
  if (!files.length) {
    if (currentEditingExtension?.screenshots?.length) {
      extensionScreenshotPreview.innerHTML = currentEditingExtension.screenshots.slice(0, 6).map((src, index) => `<div class="admin-screenshot-thumb"><img src="${escapeAdminHtml(src)}" alt="Existing screenshot ${index + 1}"><small>Existing screenshot ${index + 1}</small></div>`).join('');
      extensionScreenshotPreview.hidden = false;
    } else {
      extensionScreenshotPreview.hidden = true;
      extensionScreenshotPreview.replaceChildren();
    }
    return;
  }
  const previews = await Promise.all(files.map(async (file) => ({ file, dataUrl: await readImageAsDataUrl(file) })));
  extensionScreenshotPreview.innerHTML = previews.map(({ file, dataUrl }) => `<div class="admin-screenshot-thumb"><img src="${dataUrl}" alt="Selected screenshot preview"><small>${escapeAdminHtml(file.name)}</small></div>`).join('');
  extensionScreenshotPreview.hidden = false;
}

function renderPackagePreview() {
  if (!extensionPackagePreview) return;
  const file = extensionPackageInput?.files?.[0];
  extensionPackagePreview.classList.remove('is-crx');
  if (!file) {
    if (currentEditingExtension) {
      extensionPackagePreview.innerHTML = '<div><strong>Existing package retained</strong><small>Choose a new ZIP/CRX only if you want to replace the stored package during update.</small></div>';
      extensionPackagePreview.hidden = false;
    } else {
      extensionPackagePreview.hidden = true;
      extensionPackagePreview.replaceChildren();
    }
    return;
  }
  if (getFileExtension(file.name) === 'crx') extensionPackagePreview.classList.add('is-crx');
  extensionPackagePreview.innerHTML = `<div><strong>${escapeAdminHtml(file.name)}</strong><small>${formatBytes(file.size)}${file.type ? ` · ${escapeAdminHtml(file.type)}` : ''}</small></div>`;
  extensionPackagePreview.hidden = false;
}

function setExtensionFormMode(extension = null) {
  currentEditingExtension = extension;
  const editing = Boolean(extension);
  if (extensionIdInput) extensionIdInput.value = extension?.id || '';
  if (extensionSlugInput) {
    extensionSlugInput.readOnly = editing;
    extensionSlugInput.setAttribute('aria-readonly', String(editing));
    extensionSlugInput.title = editing ? 'Slug is locked after creation for URL and storage integrity.' : '';
  }
  if (extensionFormMode) {
    extensionFormMode.textContent = editing ? 'Editing existing entry' : 'New draft';
    extensionFormMode.classList.toggle('is-editing', editing);
  }
  if (extensionFormKicker) extensionFormKicker.textContent = editing ? 'Edit Extension' : 'Add Extension';
  if (extensionFormTitle) extensionFormTitle.textContent = editing ? `Edit ${extension.name}` : 'Create a catalog entry';
  if (extensionFormIntro) extensionFormIntro.textContent = editing
    ? 'Update metadata or choose replacement files. Existing files remain unchanged when their upload fields are left empty.'
    : 'Add metadata and files for a Chrome extension. Client checks improve UX; the backend must repeat every validation before storing anything.';
  if (extensionSaveButton) extensionSaveButton.textContent = editing ? 'Save changes' : 'Save extension';
  if (extensionSaveNote) extensionSaveNote.textContent = editing
    ? 'Validate the edit draft here; final update requires backend authorization and server-side re-validation.'
    : 'Validate the draft here; final creation requires backend authorization and server-side re-validation.';
}

function resetExtensionForm() {
  if (!extensionForm) return;
  extensionForm.reset();
  slugTouched = false;
  setExtensionFormMode(null);
  clearFormErrors();
  if (categorySelect) categorySelect.value = '';
  [extensionDescriptionInput, extensionLongDescriptionInput, extensionSeoTitleInput, extensionSeoDescriptionInput].forEach((input) => {
    if (!input) return;
    const fieldName = input.name;
    updateCharacterCounter(input, fieldName);
  });
  renderIconPreview();
  renderScreenshotPreviews();
  renderPackagePreview();
}

function populateExtensionForm(extension) {
  if (!extensionForm || !extension) return;
  extensionForm.reset();
  clearFormErrors();
  setExtensionFormMode(extension);
  slugTouched = true;
  if (extensionNameInput) extensionNameInput.value = extension.name || '';
  if (extensionSlugInput) extensionSlugInput.value = extension.id || '';
  if (extensionVersionInput) extensionVersionInput.value = extension.version || '';
  if (categorySelect) categorySelect.value = extension.category || '';
  if (extensionDescriptionInput) extensionDescriptionInput.value = extension.description || '';
  if (extensionLongDescriptionInput) extensionLongDescriptionInput.value = Array.isArray(extension.longDescription) ? extension.longDescription.join('\n\n') : (extension.longDescription || '');
  if (extensionDeveloperNameInput) extensionDeveloperNameInput.value = extension.developer?.name || '';
  if (extensionDeveloperWebsiteInput) extensionDeveloperWebsiteInput.value = extension.developer?.website || '';
  if (extensionFeaturesInput) extensionFeaturesInput.value = Array.isArray(extension.features) ? extension.features.join('\n') : '';
  if (extensionSeoTitleInput) extensionSeoTitleInput.value = extension.seoTitle || `${extension.name || ''} Chrome Extension`.slice(0, 60);
  if (extensionSeoKeywordsInput) extensionSeoKeywordsInput.value = Array.isArray(extension.seoKeywords) && extension.seoKeywords.length ? extension.seoKeywords.join(', ') : (Array.isArray(extension.keywords) ? extension.keywords.join(', ') : '');
  if (extensionSeoDescriptionInput) extensionSeoDescriptionInput.value = extension.seoDescription || extension.description || '';
  [extensionDescriptionInput, extensionLongDescriptionInput, extensionSeoTitleInput, extensionSeoDescriptionInput].forEach((input) => updateCharacterCounter(input, input?.name));
  renderIconPreview();
  renderScreenshotPreviews();
  renderPackagePreview();
  setSection('add-extension');
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

function serializeExtensionDraft(form) {
  const formData = new FormData(form);
  const featureLines = String(formData.get('features') || '').split(/\r?\n/).map((line) => line.trim()).filter(Boolean);
  formData.delete('features');
  featureLines.forEach((feature) => formData.append('features[]', feature));
  return formData;
}

adminPreviewButton?.addEventListener('click', async () => {
  try { await loadAdminData({ privileged: false }); } catch (error) { showToast(error.message); }
  unlockDashboard({ preview: true });
});

adminLoginForm?.addEventListener('submit', async (event) => {
  event.preventDefault();
  try {
    if (adminGateStatus) adminGateStatus.innerHTML = '<span class="status-dot"></span><span>Signing in and checking admin policy…</span>';
    const session = await AdminAPI.signIn(adminLoginEmail?.value.trim(), adminLoginPassword?.value || '');
    await loadAdminData({ privileged: true });
    unlockDashboard({ preview: false, session });
    if (adminLoginPassword) adminLoginPassword.value = '';
  } catch (error) { showLoginState(error.message || 'Sign in failed.'); }
});
adminNavButtons.forEach((button) => button.addEventListener('click', () => {
  if (button.dataset.adminNav === 'add-extension') resetExtensionForm();
  setSection(button.dataset.adminNav);
}));
document.querySelectorAll('[data-go-section]').forEach((button) => button.addEventListener('click', () => {
  if (button.dataset.goSection === 'add-extension') resetExtensionForm();
  setSection(button.dataset.goSection);
}));
adminMenuButton?.addEventListener('click', openSidebar);
adminSidebarClose?.addEventListener('click', closeSidebar);
adminSidebarBackdrop?.addEventListener('click', closeSidebar);
adminSearch?.addEventListener('input', () => renderExtensionManagement(adminSearch.value));

adminSignout?.addEventListener('click', async () => {
  if (adminPreviewMode) {
    window.location.reload();
    return;
  }
  try {
    await AdminAPI.logout();
  } catch (error) {
    showToast(error.message);
  } finally {
    window.location.reload();
  }
});

extensionNameInput?.addEventListener('input', () => {
  if (!slugTouched && extensionSlugInput) extensionSlugInput.value = slugify(extensionNameInput.value);
  setFieldError('name');
  if (!slugTouched) setFieldError('slug');
});
extensionSlugInput?.addEventListener('input', () => { slugTouched = true; setFieldError('slug'); });
extensionForm?.querySelectorAll('input:not([type="file"]), textarea, select').forEach((input) => {
  input.addEventListener('input', () => {
    setFieldError(input.name);
    if (['description', 'longDescription', 'seoTitle', 'seoDescription'].includes(input.name)) updateCharacterCounter(input, input.name);
  });
  input.addEventListener('change', () => setFieldError(input.name));
});

extensionIconInput?.addEventListener('change', () => { setFieldError('icon'); renderIconPreview(); });
extensionScreenshotsInput?.addEventListener('change', () => { setFieldError('screenshots'); renderScreenshotPreviews(); });
extensionPackageInput?.addEventListener('change', () => { setFieldError('packageFile'); renderPackagePreview(); });
extensionResetButton?.addEventListener('click', resetExtensionForm);
extensionValidateButton?.addEventListener('click', () => {
  const result = validateExtensionForm();
  if (result.valid) showToast(result.isEditing ? 'Edit draft passed client-side checks.' : 'New extension draft passed client-side checks.');
  else {
    showToast(`Please fix ${result.errors.length} validation ${result.errors.length === 1 ? 'issue' : 'issues'}.`);
    extensionValidationSummary?.scrollIntoView({ behavior: 'smooth', block: 'center' });
  }
});

extensionForm?.addEventListener('submit', async (event) => {
  event.preventDefault();
  const validation = validateExtensionForm();
  if (!validation.valid) {
    showToast(`Please fix ${validation.errors.length} validation ${validation.errors.length === 1 ? 'issue' : 'issues'} before saving.`);
    extensionValidationSummary?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    return;
  }
  if (adminPreviewMode || !adminSession?.authorized) {
    showToast('Draft is valid, but saving is disabled until Supabase Auth and database RLS authorize an admin account.');
    return;
  }

  const formData = serializeExtensionDraft(extensionForm);
  const id = extensionIdInput?.value;
  try {
    const saved = await AdminAPI.saveExtension(formData, id || '');
    await loadAdminData({ privileged: true });
    showToast(id ? 'Extension updated successfully.' : 'Extension created successfully.');
    if (saved) populateExtensionForm(saved);
  } catch (error) {
    showToast(error.message || 'Supabase could not save this extension.');
  }
});

document.querySelector('#admin-settings-form')?.addEventListener('submit', async (event) => {
  event.preventDefault();
  if (adminPreviewMode || !adminSession?.authorized || adminSession?.role !== 'admin') { showToast('Settings changes require an active admin role.'); return; }
  const form = event.currentTarget;
  try {
    await AdminAPI.saveSettings({ siteName: form.elements.siteName.value, supportEmail: form.elements.supportEmail.value, siteDescription: form.elements.siteDescription.value });
    showToast('Site settings saved to Supabase.');
  } catch (error) { showToast(error.message || 'Settings could not be saved.'); }
});

document.addEventListener('click', (event) => {
  const editButton = event.target.closest('[data-admin-edit]');
  if (editButton) {
    const extension = getCatalog().find((item) => item.id === editButton.dataset.adminEdit);
    if (extension) populateExtensionForm(extension);
    return;
  }

  const deleteButton = event.target.closest('[data-admin-delete]');
  if (!deleteButton) return;
  if (adminPreviewMode || !adminSession?.authorized) {
    showToast('Delete requires backend authorization.');
    return;
  }
  const slug = deleteButton.dataset.adminDelete;
  if (!window.confirm(`Delete ${slug}? This removes its database row and stored files.`)) return;
  AdminAPI.deleteExtension(slug).then(async () => { await loadAdminData({ privileged: true }); showToast('Extension deleted.'); }).catch((error) => showToast(error.message || 'Delete failed.'));
});

window.addEventListener('resize', () => {
  if (window.innerWidth > 980) closeSidebar();
});

[extensionDescriptionInput, extensionLongDescriptionInput, extensionSeoTitleInput, extensionSeoDescriptionInput].forEach((input) => updateCharacterCounter(input, input?.name));
renderIconPreview();
renderScreenshotPreviews();
renderPackagePreview();
initializeAdminAuth();
