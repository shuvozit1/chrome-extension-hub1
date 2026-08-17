(() => {
  const config = window.SEO_CONFIG || {};
  const configured = String(config.siteUrl || '').trim().replace(/\/+$/, '');
  const runtimeOrigin = /^https?:$/.test(window.location.protocol) ? window.location.origin : '';
  const siteBase = configured || runtimeOrigin;

  const extensionSlug = () => {
    const match = window.location.pathname.match(/\/extensions\/([^/]+)\/?$/i);
    if (match) return decodeURIComponent(match[1]);
    return new URLSearchParams(window.location.search).get('id') || '';
  };

  const canonicalPath = () => {
    const page = document.documentElement.dataset.seoPage || '';
    if (page === 'home') return '/';
    if (page === 'privacy') return '/privacy/';
    if (page === 'extension') {
      const slug = extensionSlug();
      return slug ? `/extensions/${encodeURIComponent(slug)}/` : '/extensions/';
    }
    return window.location.pathname || '/';
  };

  const absolute = (value) => {
    const raw = String(value || '').trim();
    if (!raw) return '';
    try {
      if (/^https?:\/\//i.test(raw)) return raw;
      if (!siteBase) return raw;
      return new URL(raw, `${siteBase}/`).href;
    } catch { return raw; }
  };

  const canonical = absolute(canonicalPath());
  const canonicalNode = document.querySelector('link[rel="canonical"]');
  if (canonicalNode && canonical) canonicalNode.href = canonical;
  const ogUrl = document.querySelector('meta[property="og:url"]');
  if (ogUrl && canonical) ogUrl.content = canonical;
  const image = document.querySelector('meta[property="og:image"]');
  if (image) image.content = absolute(image.getAttribute('content') || config.defaultImage || '');
  const twitterImage = document.querySelector('meta[name="twitter:image"]');
  if (twitterImage) twitterImage.content = absolute(twitterImage.getAttribute('content') || config.defaultImage || '');

  const absolutizeJsonLd = () => {
    document.querySelectorAll('script[type="application/ld+json"][data-seo-absolutize]').forEach((node) => {
      try {
        const walk = (value) => {
          if (Array.isArray(value)) return value.map(walk);
          if (value && typeof value === 'object') return Object.fromEntries(Object.entries(value).map(([key, item]) => [key, walk(item)]));
          if (typeof value === 'string' && value.startsWith('/')) return absolute(value);
          return value;
        };
        node.textContent = JSON.stringify(walk(JSON.parse(node.textContent)));
      } catch (error) { console.warn('Could not normalize JSON-LD URLs:', error); }
    });
  };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', absolutizeJsonLd, { once: true });
  else absolutizeJsonLd();

  window.SEOBridge = Object.freeze({
    siteBase,
    absolute,
    extensionSlug,
    extensionPath: (slug) => {
      const localPreview = window.location.protocol === 'file:' || /^(localhost|127\.0\.0\.1)$/i.test(window.location.hostname);
      return localPreview ? `extension.html?id=${encodeURIComponent(slug)}` : `/extensions/${encodeURIComponent(slug)}/`;
    },
    canonicalForExtension: (slug) => absolute(`/extensions/${encodeURIComponent(slug)}/`),
    setCanonical: (url) => {
      const value = absolute(url);
      if (canonicalNode && value) canonicalNode.href = value;
      if (ogUrl && value) ogUrl.content = value;
      return value;
    }
  });
})();
