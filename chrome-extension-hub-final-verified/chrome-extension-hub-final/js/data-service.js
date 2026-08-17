const DataService = (() => {
  const MEDIA_BUCKET = 'extension-media';
  const PACKAGE_BUCKET = 'extension-packages';
  const QUARANTINE_BUCKET = 'extension-quarantine';

  function client() { return SupabaseBridge.requireClient(); }

  function formatDate(value) {
    if (!value) return '—';
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return String(value);
    return new Intl.DateTimeFormat('en-US', { year: 'numeric', month: 'long', day: 'numeric' }).format(date);
  }

  function publicFileUrl(file) {
    if (!file) return '';
    if (file.external_url) return file.external_url;
    if (file.bucket === MEDIA_BUCKET && file.path) {
      return client().storage.from(MEDIA_BUCKET).getPublicUrl(file.path).data.publicUrl || '';
    }
    return '';
  }

  function mapExtension(row) {
    const files = Array.isArray(row.files) ? row.files : [];
    const iconFile = files.find((file) => file.file_role === 'icon');
    const screenshots = files
      .filter((file) => file.file_role === 'screenshot')
      .sort((a, b) => Number(a.sort_order || 0) - Number(b.sort_order || 0))
      .map(publicFileUrl)
      .filter(Boolean);
    const packageFile = files.find((file) => file.file_role === 'package');
    const descriptionParts = String(row.full_description || '')
      .split(/\n\s*\n/)
      .map((part) => part.trim())
      .filter(Boolean);

    return {
      id: row.slug,
      dbId: row.id,
      name: row.name,
      description: row.short_description || '',
      longDescription: descriptionParts.length ? descriptionParts : [row.short_description || ''],
      keywords: Array.isArray(row.keywords) ? row.keywords : [],
      features: Array.isArray(row.features) ? row.features : [],
      rating: Number(row.rating || 0),
      version: row.version || '0.0.0',
      updated: formatDate(row.updated_at),
      updatedRaw: row.updated_at,
      downloads: Number(row.download_count || 0),
      category: row.category?.name || 'Uncategorized',
      categorySlug: row.category?.slug || '',
      icon: publicFileUrl(iconFile) || 'assets/icons/placeholder.svg',
      screenshots,
      developer: {
        id: row.developer?.id || '',
        name: row.developer?.name || 'Unknown developer',
        description: row.developer?.description || '',
        website: row.developer?.website || ''
      },
      featured: Boolean(row.featured),
      badge: row.badge || '',
      published: row.published !== false,
      seoTitle: row.seo_title || '',
      seoDescription: row.seo_description || '',
      seoKeywords: Array.isArray(row.seo_keywords) ? row.seo_keywords : [],
      packageFile: packageFile ? {
        id: packageFile.id,
        bucket: packageFile.bucket,
        path: packageFile.path,
        mimeType: packageFile.mime_type,
        size: Number(packageFile.size_bytes || 0),
        originalName: packageFile.original_name
      } : null
    };
  }

  const extensionSelect = `
    id, slug, name, short_description, full_description, version, rating,
    download_count, updated_at, featured, badge, features, keywords,
    seo_title, seo_description, seo_keywords, published,
    category:categories(id, name, slug),
    developer:developers(id, name, description, website),
    files:extension_files(id, file_role, bucket, path, external_url, mime_type, size_bytes, original_name, sort_order)
  `;

  async function listPublishedExtensions() {
    const { data, error } = await client()
      .from('extensions')
      .select(extensionSelect)
      .eq('published', true)
      .order('featured', { ascending: false })
      .order('updated_at', { ascending: false });
    if (error) throw error;
    return (data || []).map(mapExtension);
  }

  async function listAllExtensions() {
    const { data, error } = await client()
      .from('extensions')
      .select(extensionSelect)
      .order('updated_at', { ascending: false });
    if (error) throw error;
    return (data || []).map(mapExtension);
  }

  async function getExtensionBySlug(slug, { includeUnpublished = false } = {}) {
    let query = client().from('extensions').select(extensionSelect).eq('slug', slug);
    if (!includeUnpublished) query = query.eq('published', true);
    const { data, error } = await query.maybeSingle();
    if (error) throw error;
    return data ? mapExtension(data) : null;
  }

  async function listCategories() {
    const { data, error } = await client()
      .from('categories')
      .select('id, name, slug, description, icon, sort_order')
      .order('sort_order', { ascending: true })
      .order('name', { ascending: true });
    if (error) throw error;
    return data || [];
  }

  async function getSiteSettings() {
    const { data, error } = await client().from('site_settings').select('site_name, support_email, site_description').eq('id', 'site').maybeSingle();
    if (error) throw error;
    return data || null;
  }

  async function updateSiteSettings(values) {
    const payload = {
      id: 'site',
      site_name: sanitizePlainText(values.siteName),
      support_email: sanitizePlainText(values.supportEmail) || null,
      site_description: sanitizePlainText(values.siteDescription),
      updated_at: new Date().toISOString()
    };
    const { data, error } = await client().from('site_settings').upsert(payload, { onConflict: 'id' }).select().single();
    if (error) throw error;
    return data;
  }

  async function getCurrentAdminRole() {
    const { data, error } = await client().rpc('current_admin_role');
    if (error) throw error;
    const role = String(data || '');
    return ['admin', 'editor'].includes(role) ? role : '';
  }

  async function isCurrentUserAdmin() {
    const { data, error } = await client().rpc('is_current_user_admin');
    if (error) throw error;
    return data === true;
  }

  function sanitizePlainText(value) {
    return String(value ?? '')
      .replace(/\r\n?/g, '\n')
      .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '')
      .trim();
  }

  function normalizeHttpsUrl(value) {
    const raw = sanitizePlainText(value);
    if (!raw) return null;
    let parsed;
    try { parsed = new URL(raw); } catch { throw new Error('Developer website must be a valid HTTPS URL.'); }
    if (parsed.protocol !== 'https:' || parsed.username || parsed.password) {
      throw new Error('Developer website must use HTTPS and may not contain embedded credentials.');
    }
    return parsed.toString();
  }

  function sanitizeFilename(name) {
    const clean = String(name || 'file').toLowerCase().replace(/[^a-z0-9._-]+/g, '-').replace(/^-+|-+$/g, '');
    return clean || 'file';
  }

  function splitCsv(value) {
    return String(value || '').split(',').map((item) => sanitizePlainText(item)).filter(Boolean);
  }

  function formDataValues(formData) {
    return {
      name: sanitizePlainText(formData.get('name')),
      slug: sanitizePlainText(formData.get('slug')).toLowerCase(),
      shortDescription: sanitizePlainText(formData.get('description')),
      fullDescription: sanitizePlainText(formData.get('longDescription')),
      version: sanitizePlainText(formData.get('version')),
      categoryName: sanitizePlainText(formData.get('category')),
      developerName: sanitizePlainText(formData.get('developerName')),
      developerWebsite: normalizeHttpsUrl(formData.get('developerWebsite')),
      features: formData.getAll('features[]').map((item) => sanitizePlainText(item)).filter(Boolean),
      seoTitle: sanitizePlainText(formData.get('seoTitle')) || null,
      seoDescription: sanitizePlainText(formData.get('seoDescription')) || null,
      seoKeywords: splitCsv(formData.get('seoKeywords'))
    };
  }

  function fileExtension(name) {
    const match = String(name || '').toLowerCase().match(/\.([a-z0-9]+)$/);
    return match ? match[1] : '';
  }

  function uploadContentType(file, role) {
    if (file.type) return file.type;
    const ext = fileExtension(file.name);
    if (role === 'icon' || role === 'screenshot') {
      if (ext === 'png') return 'image/png';
      if (ext === 'jpg' || ext === 'jpeg') return 'image/jpeg';
      if (ext === 'webp') return 'image/webp';
    }
    if (role === 'package' && ext === 'zip') return 'application/zip';
    if (role === 'package' && ext === 'crx') return 'application/octet-stream';
    return 'application/octet-stream';
  }

  async function readLocalPrefix(file, count = 16) {
    return new Uint8Array(await file.slice(0, count).arrayBuffer());
  }

  function bytesStartWith(bytes, signature) {
    return signature.every((value, index) => bytes[index] === value);
  }

  async function validateLocalFileSignature(file, role) {
    const bytes = await readLocalPrefix(file, 16);
    const ext = fileExtension(file.name);
    const png = bytesStartWith(bytes, [0x89,0x50,0x4e,0x47,0x0d,0x0a,0x1a,0x0a]);
    const jpeg = bytesStartWith(bytes, [0xff,0xd8,0xff]);
    const webp = bytes.length >= 12 && bytesStartWith(bytes, [0x52,0x49,0x46,0x46]) && bytes[8] === 0x57 && bytes[9] === 0x45 && bytes[10] === 0x42 && bytes[11] === 0x50;
    const zip = [[0x50,0x4b,0x03,0x04],[0x50,0x4b,0x05,0x06],[0x50,0x4b,0x07,0x08]].some((sig) => bytesStartWith(bytes, sig));
    let crx = false;
    if (bytes.length >= 8 && bytesStartWith(bytes, [0x43,0x72,0x32,0x34])) {
      const version = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength).getUint32(4, true);
      crx = version === 2 || version === 3;
    }
    if ((role === 'icon' || role === 'screenshot') && !((ext === 'png' && png) || ((ext === 'jpg' || ext === 'jpeg') && jpeg) || (ext === 'webp' && webp))) {
      throw new Error('Image file contents do not match the selected PNG/JPG/WEBP extension.');
    }
    if (role === 'package' && !((ext === 'zip' && zip) || (ext === 'crx' && crx))) {
      throw new Error('Package contents do not match a valid ZIP/CRX file signature.');
    }
  }

  function safeOriginalName(name) {
    return sanitizePlainText(name).replace(/[\\/]/g, '-').slice(0, 255) || 'file';
  }

  async function uploadFile(file, bucket, path, role) {
    await validateLocalFileSignature(file, role);
    const { error } = await client().storage.from(bucket).upload(path, file, {
      cacheControl: '3600',
      upsert: false,
      contentType: uploadContentType(file, role)
    });
    if (error) throw error;
    return { bucket, path };
  }

  async function finalizeQuarantinedUpload({ quarantinePath, role, extensionId, originalName, sortOrder }) {
    const { data, error } = await client().functions.invoke('validate-upload', {
      body: { quarantinePath, role, extensionId, originalName, sortOrder }
    });
    if (error) {
      let details = null;
      try { if (error.context && typeof error.context.json === 'function') details = await error.context.json(); } catch {}
      throw new Error(details?.error || error.message || 'Server-side upload validation failed.');
    }
    const file = data?.file;
    if (!data?.ok || !file?.id || !file?.bucket || !file?.path || !file?.mimeType || !Number.isFinite(Number(file.sizeBytes))) {
      throw new Error('Upload validator returned an invalid response.');
    }
    return {
      id: String(file.id),
      extension_id: String(file.extensionId || extensionId),
      file_role: String(file.fileRole || role),
      bucket: String(file.bucket),
      path: String(file.path),
      external_url: null,
      mime_type: String(file.mimeType),
      size_bytes: Number(file.sizeBytes),
      original_name: String(file.originalName || originalName),
      sort_order: Number(file.sortOrder ?? sortOrder)
    };
  }

  async function removeStoredFiles(files) {
    const byBucket = new Map();
    (files || []).filter((file) => file.bucket && file.path).forEach((file) => {
      if (!byBucket.has(file.bucket)) byBucket.set(file.bucket, []);
      byBucket.get(file.bucket).push(file.path);
    });
    for (const [bucket, paths] of byBucket.entries()) {
      const { error } = await client().storage.from(bucket).remove(paths);
      if (error) throw error;
    }
  }

  async function replaceRoleFiles(extensionDbId, role, newFiles) {
    if (!newFiles.length) return;
    const { data: oldRows, error: oldError } = await client().from('extension_files').select('*').eq('extension_id', extensionDbId).eq('file_role', role);
    if (oldError) throw oldError;

    const { data: userData, error: userError } = await client().auth.getUser();
    const userId = userData?.user?.id || '';
    if (userError || !/^[0-9a-f-]{36}$/i.test(userId)) throw new Error('An authorized admin/editor session is required for uploads.');

    const finalized = [];
    const pendingQuarantine = new Set();
    try {
      for (let index = 0; index < newFiles.length; index += 1) {
        const file = newFiles[index];
        const quarantinePath = `${userId}/${crypto.randomUUID()}-${sanitizeFilename(file.name)}`;
        await uploadFile(file, QUARANTINE_BUCKET, quarantinePath, role);
        pendingQuarantine.add(quarantinePath);

        const verified = await finalizeQuarantinedUpload({
          quarantinePath,
          role,
          extensionId: extensionDbId,
          originalName: safeOriginalName(file.name),
          sortOrder: role === 'screenshot' ? index : 0
        });
        pendingQuarantine.delete(quarantinePath);
        finalized.push(verified);
      }

      if ((oldRows || []).length) {
        // Remove old metadata before deleting old objects. If the metadata delete fails,
        // the catch block can safely roll back the newly finalized files without leaving
        // public metadata pointing at objects that have already been removed.
        const oldIds = oldRows.map((row) => row.id);
        const { error: deleteError } = await client().from('extension_files').delete().in('id', oldIds);
        if (deleteError) throw deleteError;
        try {
          await removeStoredFiles(oldRows || []);
        } catch (cleanupError) {
          // The listing now points only at the new validated files. A failed cleanup can
          // leave an orphaned old object, but cannot break the live extension listing.
          console.warn('Old extension files require storage cleanup:', cleanupError);
        }
      }
    } catch (error) {
      if (pendingQuarantine.size) {
        try { await client().storage.from(QUARANTINE_BUCKET).remove([...pendingQuarantine]); } catch {}
      }
      if (finalized.length) {
        try { await removeStoredFiles(finalized); } catch {}
        const finalizedIds = finalized.map((row) => row.id).filter(Boolean);
        if (finalizedIds.length) {
          try { await client().from('extension_files').delete().in('id', finalizedIds); } catch {}
        }
      }
      throw error;
    }
  }

  async function saveExtension(formData, currentSlug = '') {
    const values = formDataValues(formData);
    if (currentSlug && values.slug !== currentSlug) {
      throw new Error('Extension slugs are immutable after creation. Create a new listing if the public URL must change.');
    }
    const { data: category, error: categoryError } = await client().from('categories').select('id').eq('name', values.categoryName).single();
    if (categoryError) throw new Error(`Category lookup failed: ${categoryError.message}`);

    const { data: developer, error: developerError } = await client().from('developers')
      .upsert({ name: values.developerName, website: values.developerWebsite }, { onConflict: 'name' })
      .select('id').single();
    if (developerError) throw new Error(`Developer save failed: ${developerError.message}`);

    const payload = {
      name: values.name,
      short_description: values.shortDescription,
      full_description: values.fullDescription,
      version: values.version,
      category_id: category.id,
      developer_id: developer.id,
      features: values.features,
      keywords: values.seoKeywords,
      seo_title: values.seoTitle,
      seo_description: values.seoDescription,
      seo_keywords: values.seoKeywords,
      updated_at: new Date().toISOString()
    };

    let saved;
    if (currentSlug) {
      const { data, error } = await client().from('extensions').update(payload).eq('slug', currentSlug).select('id, slug').single();
      if (error) throw error;
      saved = data;
    } else {
      // New listings remain unpublished until their required validated files are finalized.
      // This prevents a short-lived public catalog entry with a missing icon/package.
      const { data, error } = await client().from('extensions').insert({ ...payload, slug: values.slug, published: false }).select('id, slug').single();
      if (error) throw error;
      saved = data;
    }

    const icon = formData.get('icon');
    const packageFile = formData.get('packageFile');
    const screenshots = formData.getAll('screenshots').filter((file) => file instanceof File && file.size > 0);
    try {
      if (icon instanceof File && icon.size > 0) await replaceRoleFiles(saved.id, 'icon', [icon]);
      if (screenshots.length) await replaceRoleFiles(saved.id, 'screenshot', screenshots);
      if (packageFile instanceof File && packageFile.size > 0) await replaceRoleFiles(saved.id, 'package', [packageFile]);
      if (!currentSlug) {
        const { error: publishError } = await client().from('extensions')
          .update({ published: true, updated_at: new Date().toISOString() })
          .eq('id', saved.id);
        if (publishError) throw publishError;
      }
    } catch (error) {
      if (!currentSlug) {
        try { await deleteExtension(saved.slug); }
        catch { try { await client().from('extensions').delete().eq('id', saved.id); } catch {} }
      }
      throw error;
    }
    return getExtensionBySlug(saved.slug, { includeUnpublished: true });
  }

  async function deleteExtension(slug) {
    const { data: extension, error: extError } = await client().from('extensions').select('id').eq('slug', slug).single();
    if (extError) throw extError;
    const { data: files, error: filesError } = await client().from('extension_files').select('*').eq('extension_id', extension.id);
    if (filesError) throw filesError;

    // Delete the database record first so a storage cleanup failure cannot leave a live catalog row with missing files.
    const { error: deleteError } = await client().from('extensions').delete().eq('id', extension.id);
    if (deleteError) throw deleteError;

    try {
      await removeStoredFiles(files || []);
    } catch (cleanupError) {
      console.warn('Extension row deleted, but some storage objects require cleanup:', cleanupError);
    }
  }

  const DOWNLOAD_CLIENT_STORAGE_KEY = 'extension-hub-download-client-id';
  let inMemoryDownloadClientId = '';

  function createUuid() {
    if (globalThis.crypto?.randomUUID) return globalThis.crypto.randomUUID();
    const bytes = new Uint8Array(16);
    globalThis.crypto?.getRandomValues?.(bytes);
    bytes[6] = (bytes[6] & 0x0f) | 0x40;
    bytes[8] = (bytes[8] & 0x3f) | 0x80;
    const hex = Array.from(bytes, (value) => value.toString(16).padStart(2, '0')).join('');
    return `${hex.slice(0,8)}-${hex.slice(8,12)}-${hex.slice(12,16)}-${hex.slice(16,20)}-${hex.slice(20)}`;
  }

  function getDownloadClientId() {
    if (inMemoryDownloadClientId) return inMemoryDownloadClientId;
    try {
      const stored = localStorage.getItem(DOWNLOAD_CLIENT_STORAGE_KEY);
      if (/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(stored || '')) {
        inMemoryDownloadClientId = stored;
        return stored;
      }
      const fresh = createUuid();
      localStorage.setItem(DOWNLOAD_CLIENT_STORAGE_KEY, fresh);
      inMemoryDownloadClientId = fresh;
      return fresh;
    } catch {
      inMemoryDownloadClientId = createUuid();
      return inMemoryDownloadClientId;
    }
  }

  async function requestExtensionDownload(slug) {
    const cleanSlug = String(slug || '').trim().toLowerCase();
    if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(cleanSlug)) {
      const error = new Error('Invalid extension identifier.');
      error.code = 'INVALID_SLUG';
      throw error;
    }

    const { data, error } = await client().functions.invoke('download-extension', {
      body: { slug: cleanSlug, clientId: getDownloadClientId() }
    });

    if (error) {
      let details = null;
      try {
        if (error.context && typeof error.context.json === 'function') details = await error.context.json();
      } catch {}
      const wrapped = new Error(details?.error || error.message || 'The download could not be prepared.');
      wrapped.code = details?.code || 'DOWNLOAD_REQUEST_FAILED';
      wrapped.status = error.context?.status || 0;
      throw wrapped;
    }

    if (!data?.signedUrl) {
      const wrapped = new Error('The download service returned an invalid response.');
      wrapped.code = 'INVALID_DOWNLOAD_RESPONSE';
      throw wrapped;
    }

    const signedUrl = new URL(data.signedUrl);
    const projectUrl = new URL(SupabaseBridge.config.url);
    if (signedUrl.protocol !== 'https:' || signedUrl.origin !== projectUrl.origin) {
      const wrapped = new Error('The download service returned an untrusted URL.');
      wrapped.code = 'UNTRUSTED_DOWNLOAD_URL';
      throw wrapped;
    }

    return {
      signedUrl: signedUrl.toString(),
      filename: String(data.filename || `${cleanSlug}.zip`),
      expiresIn: Number(data.expiresIn || 60),
      extension: data.extension || null,
      downloadCount: Number.isFinite(Number(data.downloadCount)) ? Number(data.downloadCount) : null,
      counted: data.counted === true
    };
  }

  return Object.freeze({
    listPublishedExtensions, listAllExtensions, getExtensionBySlug, listCategories,
    getSiteSettings, updateSiteSettings, getCurrentAdminRole, isCurrentUserAdmin, saveExtension, deleteExtension, requestExtensionDownload,
    MEDIA_BUCKET, PACKAGE_BUCKET, QUARANTINE_BUCKET
  });
})();
