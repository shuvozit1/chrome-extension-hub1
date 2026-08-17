import { createClient } from 'npm:@supabase/supabase-js@2.112.3'

const QUARANTINE_BUCKET = 'extension-quarantine'
const MEDIA_BUCKET = 'extension-media'
const PACKAGE_BUCKET = 'extension-packages'
const ALLOWED_ROLES = new Set(['icon', 'screenshot', 'package'])
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i
const SLUG_RE = /^[a-z0-9]+(?:-[a-z0-9]+)*$/

function jsonResponse(body: Record<string, unknown>, status = 200, origin = '*') {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store, max-age=0',
      'X-Content-Type-Options': 'nosniff',
      'Access-Control-Allow-Origin': origin,
      'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
      'Access-Control-Allow-Methods': 'POST, OPTIONS',
      'Vary': 'Origin',
    },
  })
}

function allowedOrigin(req: Request) {
  const origin = req.headers.get('origin') || ''
  const configured = (Deno.env.get('SITE_ORIGINS') || '')
    .split(',')
    .map((item) => item.trim())
    .filter(Boolean)
  if (!origin) return '*'
  if (!configured.length) {
    return /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/i.test(origin) ? origin : ''
  }
  return configured.includes(origin) ? origin : ''
}

function getPublishableKey() {
  const publishableKeysJson = Deno.env.get('SUPABASE_PUBLISHABLE_KEYS')
  if (publishableKeysJson) {
    try {
      const parsed = JSON.parse(publishableKeysJson) as Record<string, string>
      if (parsed.default) return parsed.default
      const first = Object.values(parsed).find(Boolean)
      if (first) return first
    } catch {
      // Fall back to the hosted legacy anon key below.
    }
  }
  return Deno.env.get('SUPABASE_ANON_KEY') || ''
}

function getServerSecretKey() {
  const secretKeysJson = Deno.env.get('SUPABASE_SECRET_KEYS')
  if (secretKeysJson) {
    try {
      const parsed = JSON.parse(secretKeysJson) as Record<string, string>
      if (parsed.default) return parsed.default
      const first = Object.values(parsed).find(Boolean)
      if (first) return first
    } catch {
      // Fall back to the hosted legacy service-role secret below.
    }
  }
  return Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') || ''
}

function sanitizeFilename(name: string) {
  const clean = String(name || 'file')
    .toLowerCase()
    .replace(/[^a-z0-9._-]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 180)
  return clean || 'file'
}

function safeOriginalName(name: string) {
  return String(name || 'file')
    .replace(/[\u0000-\u001f\u007f]/g, '')
    .replace(/[\\/]/g, '-')
    .trim()
    .slice(0, 255) || 'file'
}

function fileExtension(path: string) {
  const match = String(path || '').toLowerCase().match(/\.([a-z0-9]+)$/)
  return match?.[1] || ''
}

function maxSizeForRole(role: string) {
  if (role === 'icon') return 2 * 1024 * 1024
  if (role === 'screenshot') return 5 * 1024 * 1024
  return 50 * 1024 * 1024
}

function startsWith(bytes: Uint8Array, signature: number[]) {
  return signature.every((value, index) => bytes[index] === value)
}

function detectedType(bytes: Uint8Array) {
  if (startsWith(bytes, [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])) {
    return { kind: 'image', extension: 'png', mimeType: 'image/png' }
  }
  if (startsWith(bytes, [0xff, 0xd8, 0xff])) {
    return { kind: 'image', extension: 'jpeg', mimeType: 'image/jpeg' }
  }
  if (bytes.length >= 12
    && startsWith(bytes, [0x52, 0x49, 0x46, 0x46])
    && bytes[8] === 0x57 && bytes[9] === 0x45 && bytes[10] === 0x42 && bytes[11] === 0x50) {
    return { kind: 'image', extension: 'webp', mimeType: 'image/webp' }
  }
  if (bytes.length >= 8 && startsWith(bytes, [0x43, 0x72, 0x32, 0x34])) {
    const version = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength).getUint32(4, true)
    if (version === 2 || version === 3) {
      return { kind: 'package', extension: 'crx', mimeType: 'application/x-chrome-extension' }
    }
  }
  const zipSignatures = [
    [0x50, 0x4b, 0x03, 0x04],
    [0x50, 0x4b, 0x05, 0x06],
    [0x50, 0x4b, 0x07, 0x08],
  ]
  if (zipSignatures.some((signature) => startsWith(bytes, signature))) {
    return { kind: 'package', extension: 'zip', mimeType: 'application/zip' }
  }
  return { kind: 'unknown', extension: '', mimeType: '' }
}

function roleMatchesFile(role: string, detected: ReturnType<typeof detectedType>, extension: string) {
  if (role === 'icon' || role === 'screenshot') {
    if (detected.kind !== 'image') return false
    if (detected.extension === 'jpeg') return extension === 'jpg' || extension === 'jpeg'
    return extension === detected.extension
  }
  return role === 'package' && detected.kind === 'package' && extension === detected.extension
}

function destinationFor(role: string, slug: string, originalName: string) {
  const folder = role === 'screenshot' ? 'screenshots' : role === 'icon' ? 'icons' : 'packages'
  const bucket = role === 'package' ? PACKAGE_BUCKET : MEDIA_BUCKET
  const safeName = sanitizeFilename(originalName)
  return {
    bucket,
    path: `extensions/${slug}/${folder}/${crypto.randomUUID()}-${safeName}`,
  }
}

async function readPrefix(url: string, byteCount = 32) {
  const response = await fetch(url, { headers: { Range: `bytes=0-${byteCount - 1}` } })
  if (!response.ok && response.status !== 206) throw new Error(`Storage read failed (${response.status}).`)
  if (!response.body) throw new Error('Storage object body is unavailable.')

  const contentRange = response.headers.get('content-range') || ''
  const rangeMatch = contentRange.match(/\/(\d+)$/)
  const contentLength = Number(response.headers.get('content-length') || 0)
  const sizeBytes = rangeMatch ? Number(rangeMatch[1]) : contentLength
  const contentType = String(response.headers.get('content-type') || '').split(';', 1)[0].trim().toLowerCase()

  const reader = response.body.getReader()
  const output = new Uint8Array(byteCount)
  let offset = 0
  try {
    while (offset < byteCount) {
      const { done, value } = await reader.read()
      if (done || !value) break
      const slice = value.subarray(0, Math.min(value.length, byteCount - offset))
      output.set(slice, offset)
      offset += slice.length
    }
  } finally {
    try { await reader.cancel() } catch {}
  }
  return { bytes: output.subarray(0, offset), sizeBytes, contentType }
}

async function removeObject(admin: ReturnType<typeof createClient>, bucket: string, path: string) {
  const { error } = await admin.storage.from(bucket).remove([path])
  if (error) console.error(`Could not remove ${bucket}/${path}:`, error.message)
}

Deno.serve(async (req) => {
  const corsOrigin = allowedOrigin(req)
  if (req.method === 'OPTIONS') {
    if (!corsOrigin) return jsonResponse({ error: 'Origin not allowed.', code: 'ORIGIN_NOT_ALLOWED' }, 403, '*')
    return new Response(null, {
      status: 204,
      headers: {
        'Access-Control-Allow-Origin': corsOrigin,
        'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
        'Access-Control-Allow-Methods': 'POST, OPTIONS',
        'Access-Control-Max-Age': '86400',
        'Vary': 'Origin',
      },
    })
  }

  if (!corsOrigin) return jsonResponse({ error: 'Origin not allowed.', code: 'ORIGIN_NOT_ALLOWED' }, 403, '*')
  if (req.method !== 'POST') return jsonResponse({ error: 'Method not allowed.', code: 'METHOD_NOT_ALLOWED' }, 405, corsOrigin)

  const supabaseUrl = Deno.env.get('SUPABASE_URL') || ''
  const publishableKey = getPublishableKey()
  const secretKey = getServerSecretKey()
  const authorization = req.headers.get('authorization') || ''
  if (!supabaseUrl || !publishableKey || !secretKey) {
    return jsonResponse({ error: 'Upload validation service is not configured.', code: 'SERVICE_NOT_CONFIGURED' }, 503, corsOrigin)
  }
  if (!/^Bearer\s+\S+$/i.test(authorization)) {
    return jsonResponse({ error: 'Authentication required.', code: 'AUTH_REQUIRED' }, 401, corsOrigin)
  }

  try {
    const userClient = createClient(supabaseUrl, publishableKey, {
      global: { headers: { Authorization: authorization } },
      auth: { persistSession: false, autoRefreshToken: false },
    })
    const { data: userData, error: userError } = await userClient.auth.getUser()
    const user = userData?.user
    if (userError || !user) {
      return jsonResponse({ error: 'Invalid or expired admin session.', code: 'INVALID_SESSION' }, 401, corsOrigin)
    }

    const { data: role, error: roleError } = await userClient.rpc('current_admin_role')
    if (roleError || !['admin', 'editor'].includes(String(role || ''))) {
      return jsonResponse({ error: 'You are not authorized to manage extension uploads.', code: 'FORBIDDEN' }, 403, corsOrigin)
    }

    const body = await req.json().catch(() => ({})) as {
      quarantinePath?: unknown
      role?: unknown
      extensionId?: unknown
      originalName?: unknown
      sortOrder?: unknown
    }
    const quarantinePath = String(body.quarantinePath || '').trim()
    const fileRole = String(body.role || '').trim().toLowerCase()
    const extensionId = String(body.extensionId || '').trim()
    const originalName = safeOriginalName(String(body.originalName || 'file'))
    const sortOrder = Number(body.sortOrder ?? 0)

    const expectedPrefix = `${user.id}/`
    const quarantineExt = fileExtension(quarantinePath)
    if (!ALLOWED_ROLES.has(fileRole)
      || !UUID_RE.test(extensionId)
      || !quarantinePath.startsWith(expectedPrefix)
      || quarantinePath.slice(expectedPrefix.length).includes('/')
      || !/^[0-9a-f-]{36}-.+\.(png|jpg|jpeg|webp|zip|crx)$/i.test(quarantinePath.slice(expectedPrefix.length))
      || !Number.isInteger(sortOrder)
      || (fileRole === 'screenshot' ? sortOrder < 0 || sortOrder > 5 : sortOrder !== 0)) {
      return jsonResponse({ error: 'Invalid upload request.', code: 'INVALID_UPLOAD_REQUEST' }, 400, corsOrigin)
    }

    const admin = createClient(supabaseUrl, secretKey, {
      auth: { persistSession: false, autoRefreshToken: false },
    })

    const { data: extension, error: extensionError } = await admin
      .from('extensions')
      .select('id, slug')
      .eq('id', extensionId)
      .maybeSingle()
    if (extensionError) throw extensionError
    if (!extension || !SLUG_RE.test(String(extension.slug || ''))) {
      await removeObject(admin, QUARANTINE_BUCKET, quarantinePath)
      return jsonResponse({ error: 'Extension record was not found.', code: 'EXTENSION_NOT_FOUND' }, 404, corsOrigin)
    }

    const { data: signed, error: signedError } = await admin.storage.from(QUARANTINE_BUCKET).createSignedUrl(quarantinePath, 60)
    if (signedError || !signed?.signedUrl) {
      await removeObject(admin, QUARANTINE_BUCKET, quarantinePath)
      return jsonResponse({ error: 'Uploaded object is unavailable for validation.', code: 'INVALID_FILE_METADATA' }, 422, corsOrigin)
    }

    let inspected
    try {
      inspected = await readPrefix(signed.signedUrl)
    } catch {
      await removeObject(admin, QUARANTINE_BUCKET, quarantinePath)
      return jsonResponse({ error: 'Uploaded object could not be inspected.', code: 'INVALID_FILE_METADATA' }, 422, corsOrigin)
    }
    const sizeBytes = Number(inspected.sizeBytes || 0)
    if (!Number.isFinite(sizeBytes) || sizeBytes < 1) {
      await removeObject(admin, QUARANTINE_BUCKET, quarantinePath)
      return jsonResponse({ error: 'Uploaded file is empty or invalid.', code: 'INVALID_FILE_METADATA' }, 422, corsOrigin)
    }
    if (sizeBytes > maxSizeForRole(fileRole)) {
      await removeObject(admin, QUARANTINE_BUCKET, quarantinePath)
      return jsonResponse({ error: 'Uploaded file exceeds the allowed size.', code: 'FILE_TOO_LARGE' }, 413, corsOrigin)
    }

    const detected = detectedType(inspected.bytes)
    if (!roleMatchesFile(fileRole, detected, quarantineExt) || !roleMatchesFile(fileRole, detected, fileExtension(originalName))) {
      await removeObject(admin, QUARANTINE_BUCKET, quarantinePath)
      return jsonResponse({ error: 'File contents do not match the permitted file type.', code: 'FILE_SIGNATURE_MISMATCH' }, 422, corsOrigin)
    }

    const sourceContentType = inspected.contentType
    if ((fileRole === 'icon' || fileRole === 'screenshot') && sourceContentType && sourceContentType !== detected.mimeType) {
      await removeObject(admin, QUARANTINE_BUCKET, quarantinePath)
      return jsonResponse({ error: 'Image MIME metadata does not match its validated file type.', code: 'MIME_MISMATCH' }, 422, corsOrigin)
    }

    const destination = destinationFor(fileRole, String(extension.slug), originalName)
    const { error: moveError } = await admin.storage.from(QUARANTINE_BUCKET).move(
      quarantinePath,
      destination.path,
      { destinationBucket: destination.bucket },
    )
    if (moveError) throw moveError

    const { data: fileRow, error: insertError } = await admin
      .from('extension_files')
      .insert({
        extension_id: extensionId,
        file_role: fileRole,
        bucket: destination.bucket,
        path: destination.path,
        external_url: null,
        mime_type: detected.mimeType,
        size_bytes: sizeBytes,
        original_name: originalName,
        sort_order: sortOrder,
      })
      .select('id, extension_id, file_role, bucket, path, mime_type, size_bytes, original_name, sort_order')
      .single()

    if (insertError || !fileRow) {
      await removeObject(admin, destination.bucket, destination.path)
      throw insertError || new Error('Validated file metadata could not be stored.')
    }

    return jsonResponse({
      ok: true,
      file: {
        id: fileRow.id,
        extensionId: fileRow.extension_id,
        fileRole: fileRow.file_role,
        bucket: fileRow.bucket,
        path: fileRow.path,
        mimeType: fileRow.mime_type,
        sizeBytes: Number(fileRow.size_bytes || 0),
        originalName: fileRow.original_name,
        sortOrder: Number(fileRow.sort_order || 0),
      },
    }, 200, corsOrigin)
  } catch (error) {
    console.error('validate-upload error:', error)
    return jsonResponse({ error: 'Upload validation failed.', code: 'VALIDATION_FAILED' }, 500, corsOrigin || '*')
  }
})
