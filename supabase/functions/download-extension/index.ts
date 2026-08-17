import { createClient } from 'npm:@supabase/supabase-js@2.112.3'

const PACKAGE_BUCKET = 'extension-packages'
const SIGNED_URL_TTL_SECONDS = 60
const SLUG_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/
const CLIENT_ID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i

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

function getServerSecretKey() {
  const secretKeysJson = Deno.env.get('SUPABASE_SECRET_KEYS')
  if (secretKeysJson) {
    try {
      const parsed = JSON.parse(secretKeysJson) as Record<string, string>
      if (parsed.default) return parsed.default
      const first = Object.values(parsed).find(Boolean)
      if (first) return first
    } catch {
      // Fall through to the legacy hosted secret below.
    }
  }
  return Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') || ''
}

function safeDownloadName(originalName: string | null, slug: string, version: string) {
  const fallback = `${slug}-${version || 'latest'}.zip`
  const candidate = String(originalName || fallback)
    .replace(/[\\/\r\n\t\0]/g, '-')
    .replace(/[^A-Za-z0-9._ -]/g, '-')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^[-.]+|[-.]+$/g, '')
  return candidate || fallback
}

function hasSupportedPackageExtension(name: string) {
  return /\.(zip|crx)$/i.test(name)
}


async function buildDownloadDedupeKey(extensionId: string, clientId: string) {
  // Stable hash: Postgres applies the rolling 10-minute window. Keeping the time
  // out of the hash avoids boundary double-counts (for example 09:59 vs 10:01).
  const raw = `${extensionId}:${clientId}`
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(raw))
  return Array.from(new Uint8Array(digest), (value) => value.toString(16).padStart(2, '0')).join('')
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

  try {
    const payload = await req.json().catch(() => ({})) as { slug?: unknown, clientId?: unknown }
    const slug = String(payload.slug || '').trim().toLowerCase()
    const clientId = String(payload.clientId || '').trim().toLowerCase()
    if (!SLUG_PATTERN.test(slug) || slug.length > 120) {
      return jsonResponse({ error: 'Invalid extension identifier.', code: 'INVALID_SLUG' }, 400, corsOrigin)
    }
    if (!CLIENT_ID_PATTERN.test(clientId)) {
      return jsonResponse({ error: 'Invalid download client identifier.', code: 'INVALID_CLIENT_ID' }, 400, corsOrigin)
    }

    const supabaseUrl = Deno.env.get('SUPABASE_URL') || ''
    const secretKey = getServerSecretKey()
    if (!supabaseUrl || !secretKey) {
      console.error('Missing Supabase server environment configuration.')
      return jsonResponse({ error: 'Download service is not configured.', code: 'SERVICE_NOT_CONFIGURED' }, 503, corsOrigin)
    }

    // This privileged client exists only inside the Edge Function. The secret is never sent to the browser.
    const admin = createClient(supabaseUrl, secretKey, {
      auth: { persistSession: false, autoRefreshToken: false },
    })

    const { data: extension, error: extensionError } = await admin
      .from('extensions')
      .select(`
        id, slug, name, version, published,
        files:extension_files(id, file_role, bucket, path, original_name, mime_type, size_bytes, sort_order)
      `)
      .eq('slug', slug)
      .eq('published', true)
      .maybeSingle()

    if (extensionError) {
      console.error('Extension lookup failed:', extensionError.message)
      return jsonResponse({ error: 'The download could not be prepared.', code: 'LOOKUP_FAILED' }, 500, corsOrigin)
    }
    if (!extension) {
      return jsonResponse({ error: 'This extension is unavailable.', code: 'EXTENSION_NOT_FOUND' }, 404, corsOrigin)
    }

    const files = Array.isArray(extension.files) ? extension.files : []
    const packageFile = files.find((file: any) => file?.file_role === 'package')
    if (!packageFile?.path || packageFile.bucket !== PACKAGE_BUCKET) {
      return jsonResponse({ error: 'No downloadable package is available for this extension yet.', code: 'PACKAGE_NOT_AVAILABLE' }, 404, corsOrigin)
    }

    const requiredPrefix = `extensions/${slug}/packages/`
    if (!String(packageFile.path).startsWith(requiredPrefix)) {
      console.error('Rejected package path outside expected extension folder:', packageFile.path)
      return jsonResponse({ error: 'The stored package metadata is invalid.', code: 'INVALID_PACKAGE_PATH' }, 409, corsOrigin)
    }

    const downloadName = safeDownloadName(packageFile.original_name, slug, extension.version)
    if (!hasSupportedPackageExtension(downloadName) || !/\.(zip|crx)$/i.test(String(packageFile.path))) {
      return jsonResponse({ error: 'The stored package type is not supported.', code: 'UNSUPPORTED_PACKAGE_TYPE' }, 409, corsOrigin)
    }

    const { data: signed, error: signedError } = await admin.storage
      .from(PACKAGE_BUCKET)
      .createSignedUrl(packageFile.path, SIGNED_URL_TTL_SECONDS, { download: downloadName })

    if (signedError || !signed?.signedUrl) {
      console.error('Signed URL creation failed:', signedError?.message || 'No signed URL returned')
      return jsonResponse({ error: 'The package is temporarily unavailable.', code: 'SIGNING_FAILED' }, 503, corsOrigin)
    }

    let downloadCount: number | null = null
    let counted = false
    try {
      const dedupeKey = await buildDownloadDedupeKey(extension.id, clientId)
      const { data: counterResult, error: counterError } = await admin.rpc('record_extension_download', {
        p_extension_id: extension.id,
        p_dedupe_key: dedupeKey,
      })
      if (counterError) throw counterError
      const result = counterResult as { downloadCount?: unknown, counted?: unknown } | null
      const parsedCount = Number(result?.downloadCount)
      if (Number.isFinite(parsedCount)) downloadCount = parsedCount
      counted = result?.counted === true
    } catch (counterError) {
      // Do not block a valid package download only because analytics/counter storage failed.
      console.error('Download counter update failed:', counterError)
    }

    return jsonResponse({
      signedUrl: signed.signedUrl,
      filename: downloadName,
      expiresIn: SIGNED_URL_TTL_SECONDS,
      downloadCount,
      counted,
      extension: { slug: extension.slug, name: extension.name, version: extension.version },
    }, 200, corsOrigin)
  } catch (error) {
    console.error('Unexpected download-extension error:', error)
    return jsonResponse({ error: 'Unexpected download service error.', code: 'UNEXPECTED_ERROR' }, 500, corsOrigin || '*')
  }
})
