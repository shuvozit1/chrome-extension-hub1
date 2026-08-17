const menuToggle = document.querySelector('.menu-toggle');
const headerActions = document.querySelector('.header-actions');
const currentYear = document.querySelector('#current-year');
const searchForms = document.querySelectorAll('[role="search"]');
const featuredGrid = document.querySelector('#featured-grid');
const latestGrid = document.querySelector('#latest-grid');
const searchResultsSection = document.querySelector('#search-results');
const searchResultsGrid = document.querySelector('#search-results-grid');
const searchResultsSummary = document.querySelector('#search-results-summary');
const searchEmptyState = document.querySelector('#search-empty-state');
const searchClearButton = document.querySelector('#search-clear-button');
const searchEmptyClear = document.querySelector('#search-empty-clear');
const categoryViewAll = document.querySelector('#category-view-all');
const categoryFilterList = document.querySelector('#category-filter-list');

let extensionCatalog = [];
let categoryCatalog = [];
let activeCategory = 'All';

function escapeHtml(value) {
  return String(value ?? '').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;').replaceAll("'",'&#039;');
}
function safeUrl(value, fallback = '#') {
  const raw = String(value || '').trim();
  if (/^https:\/\//i.test(raw) || /^mailto:/i.test(raw) || /^(?:\.\/|\.\.\/|assets\/)/.test(raw)) return raw;
  return fallback;
}
function formatDownloads(value) { return new Intl.NumberFormat('en-US').format(Number(value || 0)); }
function extensionPath(slug) {
  return window.SEOBridge?.extensionPath?.(slug) || `/extensions/${encodeURIComponent(slug)}/`;
}
function requestedExtensionSlug() {
  const pathSlug = window.SEOBridge?.extensionSlug?.();
  if (pathSlug) return pathSlug;
  const match = window.location.pathname.match(/\/extensions\/([^/]+)\/?$/i);
  if (match) return decodeURIComponent(match[1]);
  return new URLSearchParams(window.location.search).get('id') || '';
}
function absoluteSeoUrl(value) {
  if (window.SEOBridge?.absolute) return window.SEOBridge.absolute(value);
  try { return new URL(value, window.location.href).href; } catch { return String(value || ''); }
}
function schemaApplicationCategory(category) {
  const map = {
    'Productivity': 'BusinessApplication',
    'Developer Tools': 'DeveloperApplication',
    'Education': 'EducationalApplication',
    'Social Media': 'SocialNetworkingApplication',
    'Security': 'SecurityApplication',
    'Shopping': 'ShoppingApplication',
    'Entertainment': 'EntertainmentApplication',
    'Utilities': 'UtilitiesApplication'
  };
  return map[category] || 'BrowserApplication';
}
function setMetaAttribute(selector, attribute, value) {
  const node = document.querySelector(selector);
  if (node && value) node.setAttribute(attribute, value);
}
function markPageNoIndex(title = 'Extension unavailable — Extension Hub', description = 'This extension is unavailable or is no longer published.') {
  document.title = title;
  setMetaContent('meta[name="description"]', description);
  setMetaContent('meta[name="robots"]', 'noindex,follow');
  setMetaContent('meta[property="og:title"]', title);
  setMetaContent('meta[property="og:description"]', description);
  setMetaContent('meta[name="twitter:title"]', title);
  setMetaContent('meta[name="twitter:description"]', description);
}

function getStarMarkup(rating) {
  const rounded = Math.round(Number(rating || 0));
  return Array.from({ length: 5 }, (_, index) => `<span class="rating-star${index < rounded ? ' is-filled' : ''}" aria-hidden="true">★</span>`).join('');
}
function renderDataState(container, title, message, { retry = false } = {}) {
  if (!container) return;
  container.setAttribute('aria-busy', 'false');
  container.innerHTML = `<article class="data-state-card"><strong>${escapeHtml(title)}</strong><p>${escapeHtml(message)}</p>${retry ? '<button class="button button-secondary button-small catalog-retry-button" type="button" data-catalog-retry>Retry</button>' : ''}</article>`;
}
function createExtensionCard(extension) {
  const card = document.createElement('article');
  card.className = 'extension-card';
  card.dataset.extensionId = extension.id;
  card.dataset.category = extension.category;
  const icon = safeUrl(extension.icon, 'assets/icons/placeholder.svg');
  card.innerHTML = `
    <div class="extension-card-head">
      <img class="extension-card-icon" src="${escapeHtml(icon)}" alt="${escapeHtml(extension.name)} extension icon" width="64" height="64" loading="lazy" decoding="async" data-fallback-src="assets/icons/placeholder.svg">
      <div class="extension-card-title-group">
        ${extension.badge ? `<span class="extension-card-badge">${escapeHtml(extension.badge)}</span>` : ''}
        <h3>${escapeHtml(extension.name)}</h3><span class="extension-card-category">${escapeHtml(extension.category)}</span>
      </div>
    </div>
    <p class="extension-card-description">${escapeHtml(extension.description)}</p>
    <div class="extension-card-meta"><div class="extension-rating" aria-label="Rated ${Number(extension.rating).toFixed(1)} out of 5"><span class="rating-stars">${getStarMarkup(extension.rating)}</span><strong>${Number(extension.rating).toFixed(1)}</strong></div><div class="extension-card-stats"><span class="extension-download-count" data-download-count-id="${escapeHtml(extension.id)}" aria-label="${formatDownloads(extension.downloads)} downloads">↓ ${formatDownloads(extension.downloads)}</span><span class="extension-version">v${escapeHtml(extension.version)}</span></div></div>
    <div class="extension-card-actions"><a class="extension-details-link" href="${extensionPath(extension.id)}"><span aria-hidden="true">Details</span><span class="sr-only"> for ${escapeHtml(extension.name)}</span></a><button class="extension-install-button" type="button" data-install-id="${escapeHtml(extension.id)}" aria-label="Install ${escapeHtml(extension.name)}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3v11m0 0 4-4m-4 4-4-4M5 20h14"/></svg><span>Install</span></button></div>`;
  return card;
}
function renderExtensionCards(items, container) {
  if (!container) return;
  const fragment = document.createDocumentFragment();
  items.forEach((item) => fragment.appendChild(createExtensionCard(item)));
  container.replaceChildren(fragment);
  container.setAttribute('aria-busy', 'false');
}
function setMetaContent(selector, content) { document.querySelector(selector)?.setAttribute('content', content); }

function renderCategoryFilters() {
  if (!categoryFilterList) return;
  const icons = new Map(categoryCatalog.map((category) => [category.name, category.icon || '•']));
  const buttons = [{ name: 'All', label: 'All Extensions', icon: '✨' }, ...categoryCatalog.map((category) => ({ name: category.name, label: category.name, icon: category.icon || '•' }))];
  categoryFilterList.innerHTML = buttons.map((item) => {
    const count = item.name === 'All' ? extensionCatalog.length : extensionCatalog.filter((extension) => extension.category === item.name).length;
    const active = item.name === activeCategory;
    return `<button class="category-chip${active ? ' is-active' : ''}" type="button" data-category-filter="${escapeHtml(item.name)}" aria-pressed="${active}"><span class="category-icon">${escapeHtml(item.icon)}</span><span>${escapeHtml(item.label)}</span><small class="category-count">${count}</small></button>`;
  }).join('');
}

async function renderExtensionDetail() {
  const root = document.querySelector('#extension-detail-root');
  if (!root) return;
  if (!extensionCatalog.length) {
    markPageNoIndex('Extension data unavailable — Extension Hub', 'Published extension data could not be loaded.');
    root.innerHTML = '<div class="container"><div class="data-state-card"><strong>Extension unavailable</strong><p>No published extension data could be loaded from the database.</p></div></div>';
    return;
  }
  const requestedId = requestedExtensionSlug();
  const extension = requestedId ? extensionCatalog.find((item) => item.id === requestedId) : null;
  if (!extension) {
    markPageNoIndex();
    root.innerHTML = '<div class="container"><div class="data-state-card"><strong>Extension not found</strong><p>The requested extension does not exist or is no longer published. Return to the homepage to browse available extensions.</p><p><a class="button button-primary" href="/">Browse extensions</a></p></div></div>';
    return;
  }
  if (requestedId && extension.id === requestedId && /extension\.html$/i.test(window.location.pathname) && /^https?:$/.test(window.location.protocol) && !/^(localhost|127\.0\.0\.1)$/i.test(window.location.hostname)) {
    window.history.replaceState({}, '', extensionPath(extension.id));
  }
  const screenshots = extension.screenshots?.length ? extension.screenshots : [extension.icon].filter(Boolean);
  const pageTitle = extension.seoTitle || `${extension.name} Chrome Extension — Extension Hub`;
  const pageDescription = extension.seoDescription || extension.description;
  const canonicalUrl = window.SEOBridge?.setCanonical?.(extensionPath(extension.id)) || absoluteSeoUrl(extensionPath(extension.id));
  const preferredSocialImage = screenshots.find((src) => /\.(?:png|jpe?g|webp)(?:$|\?)/i.test(String(src || ''))) || '/assets/images/extension-hub-social.png';
  const socialImage = absoluteSeoUrl(safeUrl(preferredSocialImage, '/assets/images/extension-hub-social.png'));
  document.title = pageTitle;
  setMetaContent('meta[name="description"]', pageDescription);
  setMetaContent('meta[property="og:title"]', pageTitle);
  setMetaContent('meta[property="og:description"]', pageDescription);
  setMetaContent('meta[property="og:url"]', canonicalUrl);
  setMetaContent('meta[property="og:image"]', socialImage);
  setMetaContent('meta[property="og:image:alt"]', `${extension.name} Chrome extension preview`);
  setMetaContent('meta[name="twitter:title"]', pageTitle);
  setMetaContent('meta[name="twitter:description"]', pageDescription);
  setMetaContent('meta[name="twitter:image"]', socialImage);
  setMetaContent('meta[name="twitter:image:alt"]', `${extension.name} Chrome extension preview`);

  const setText = (selector, value) => { const node = document.querySelector(selector); if (node) node.textContent = value; };
  setText('#breadcrumb-name', extension.name); setText('#extension-title', extension.name); setText('#detail-category', extension.category); setText('#detail-short-description', extension.description);
  const detailIcon = document.querySelector('#detail-icon'); if (detailIcon) { detailIcon.src = safeUrl(extension.icon, 'assets/icons/placeholder.svg'); detailIcon.alt = `${extension.name} extension icon`; detailIcon.dataset.fallbackSrc = 'assets/icons/placeholder.svg'; }
  const rating = document.querySelector('#detail-rating'); if (rating) { rating.innerHTML = `<span class="rating-stars">${getStarMarkup(extension.rating)}</span><strong>${Number(extension.rating).toFixed(1)} / 5</strong>`; rating.setAttribute('aria-label', `Rated ${Number(extension.rating).toFixed(1)} out of 5`); }
  setText('#detail-downloads', formatDownloads(extension.downloads)); setText('#detail-version', `v${extension.version}`); setText('#detail-updated', extension.updated);
  const install = document.querySelector('#detail-install-button'); if (install) { install.dataset.installId = extension.id; install.setAttribute('aria-label', `Install or download ${extension.name}`); }
  const desc = document.querySelector('#detail-description'); if (desc) desc.innerHTML = extension.longDescription.map((p) => `<p>${escapeHtml(p)}</p>`).join('');
  const features = document.querySelector('#feature-list'); if (features) features.innerHTML = extension.features.map((f) => `<li><span aria-hidden="true">✓</span><span>${escapeHtml(f)}</span></li>`).join('');
  const gallery = document.querySelector('#screenshot-gallery'); if (gallery) gallery.innerHTML = screenshots.map((src, index) => `<button class="screenshot-item" type="button" data-screenshot="${escapeHtml(safeUrl(src, ''))}" aria-label="Open screenshot ${index + 1} for ${escapeHtml(extension.name)}"><img src="${escapeHtml(safeUrl(src, 'assets/icons/placeholder.svg'))}" alt="${escapeHtml(extension.name)} screenshot ${index + 1}" loading="${index ? 'lazy' : 'eager'}" decoding="async" ${index ? '' : 'fetchpriority="high"'} data-fallback-src="assets/icons/placeholder.svg"></button>`).join('');
  setText('#meta-version', extension.version); setText('#meta-updated', extension.updated); setText('#meta-category', extension.category); setText('#meta-rating', `${Number(extension.rating).toFixed(1)} / 5`); setText('#meta-downloads', formatDownloads(extension.downloads));
  setText('#developer-name', extension.developer.name); setText('#developer-description', extension.developer.description);
  const website = document.querySelector('#developer-website'); if (website) { website.href = safeUrl(extension.developer.website); website.hidden = !extension.developer.website; }
  const related = extensionCatalog.filter((item) => item.id !== extension.id && item.category === extension.category).slice(0, 3);
  const fallback = extensionCatalog.filter((item) => item.id !== extension.id && !related.includes(item)).slice(0, 3 - related.length);
  renderExtensionCards([...related, ...fallback], document.querySelector('#related-grid'));
  const schema = document.querySelector('#extension-schema');
  if (schema) {
    const modified = extension.updatedRaw ? new Date(extension.updatedRaw).toISOString().slice(0,10) : undefined;
    const app = {
      '@type': 'SoftwareApplication',
      '@id': `${canonicalUrl}#software`,
      name: extension.name,
      url: canonicalUrl,
      applicationCategory: schemaApplicationCategory(extension.category),
      operatingSystem: 'Google Chrome',
      description: pageDescription,
      softwareVersion: extension.version,
      dateModified: modified,
      image: socialImage,
      author: { '@type': 'Organization', name: extension.developer.name, url: extension.developer.website || undefined },
      offers: { '@type': 'Offer', price: 0, priceCurrency: 'USD', availability: 'https://schema.org/InStock', url: canonicalUrl }
    };
    const breadcrumb = {
      '@type': 'BreadcrumbList',
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: 'Home', item: absoluteSeoUrl('/') },
        { '@type': 'ListItem', position: 2, name: extension.name, item: canonicalUrl }
      ]
    };
    schema.textContent = JSON.stringify({ '@context': 'https://schema.org', '@graph': [app, breadcrumb] });
  }
}

if (currentYear) currentYear.textContent = new Date().getFullYear();
if (menuToggle && headerActions) {
  const closeMobileMenu = () => {
    headerActions.classList.remove('is-open');
    menuToggle.setAttribute('aria-expanded', 'false');
  };
  menuToggle.addEventListener('click', () => {
    const open = headerActions.classList.toggle('is-open');
    menuToggle.setAttribute('aria-expanded', String(open));
  });
  headerActions.querySelectorAll('a').forEach((link) => link.addEventListener('click', closeMobileMenu));
  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && headerActions.classList.contains('is-open')) {
      closeMobileMenu();
      menuToggle.focus();
    }
  });
  document.addEventListener('pointerdown', (event) => {
    if (window.innerWidth > 860 || !headerActions.classList.contains('is-open')) return;
    if (!headerActions.contains(event.target) && !menuToggle.contains(event.target)) closeMobileMenu();
  });
  window.addEventListener('resize', () => { if (window.innerWidth > 860) closeMobileMenu(); });
}
function normalizeSearchText(value) { return String(value||'').toLocaleLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').trim(); }
function getExtensionSearchText(extension) { return normalizeSearchText([extension.name,extension.description,extension.longDescription?.join(' '),extension.developer?.name,extension.category,extension.keywords?.join(' '),extension.features?.join(' ')].filter(Boolean).join(' ')); }
function searchExtensions(query) {
  const normalized=normalizeSearchText(query); if (!normalized) return extensionCatalog; const terms=normalized.split(/\s+/).filter(Boolean);
  return extensionCatalog.map((extension,index)=>{ const text=getExtensionSearchText(extension); if(!terms.every((term)=>text.includes(term))) return null; const name=normalizeSearchText(extension.name), desc=normalizeSearchText(extension.description), dev=normalizeSearchText(extension.developer?.name), keywords=normalizeSearchText(extension.keywords?.join(' ')); let score=0; if(name===normalized)score+=120;else if(name.startsWith(normalized))score+=90;else if(name.includes(normalized))score+=70;if(dev===normalized)score+=65;else if(dev.includes(normalized))score+=45;if(keywords.includes(normalized))score+=40;if(desc.includes(normalized))score+=35;score+=terms.reduce((t,term)=>t+(name.includes(term)?12:0),0);return{extension,score,index}; }).filter(Boolean).sort((a,b)=>b.score-a.score||a.index-b.index).map((x)=>x.extension);
}
function filterExtensions(query='',category=activeCategory){ const matches=searchExtensions(query); return !category||category==='All'?matches:matches.filter((x)=>x.category===category); }
function syncSearchInputs(query,activeInput=null){ searchForms.forEach((form)=>{const input=form.querySelector('input[type="search"]');if(input&&input!==activeInput&&input.value!==query)input.value=query;}); }
function updateCategoryButtons(category){ categoryFilterList?.querySelectorAll('[data-category-filter]').forEach((button)=>{const active=button.dataset.categoryFilter===category;button.classList.toggle('is-active',active);button.setAttribute('aria-pressed',String(active));}); }
function updateDiscoveryUrl(query,category){ if(!window.history?.replaceState||!searchResultsSection)return;const url=new URL(window.location.href);if(query)url.searchParams.set('q',query);else url.searchParams.delete('q');if(category&&category!=='All')url.searchParams.set('category',category);else url.searchParams.delete('category');window.history.replaceState({},'',`${url.pathname}${url.search}${query||category!=='All'?'#search-results':''}`); }
function renderDiscoveryResults(query='',category=activeCategory,options={}){
  if(!searchResultsSection||!searchResultsGrid)return;const clean=query.trim();activeCategory=category||'All';updateCategoryButtons(activeCategory);syncSearchInputs(clean,options.activeInput||null);const hasCategory=activeCategory!=='All',hasFilters=Boolean(clean)||hasCategory;
  if(!hasFilters){searchResultsSection.hidden=true;searchResultsGrid.replaceChildren();if(searchEmptyState)searchEmptyState.hidden=true;if(options.updateUrl!==false)updateDiscoveryUrl('','All');return;}
  const matches=filterExtensions(clean,activeCategory);searchResultsSection.hidden=false;const title=document.querySelector('#search-results-title');if(title)title.textContent=clean&&hasCategory?`${activeCategory} search results`:hasCategory?`${activeCategory} extensions`:'Extensions matching your search';
  if(searchResultsSummary){const label=matches.length===1?'extension':'extensions';searchResultsSummary.textContent=clean&&hasCategory?`${matches.length} ${label} found for “${clean}” in ${activeCategory}.`:hasCategory?`${matches.length} ${label} available in ${activeCategory}.`:`${matches.length} ${label} found for “${clean}”.`;}
  if(searchClearButton)searchClearButton.textContent=clean&&!hasCategory?'Clear search':'Clear filters';if(matches.length){renderExtensionCards(matches,searchResultsGrid);if(searchEmptyState)searchEmptyState.hidden=true;}else{searchResultsGrid.replaceChildren();if(searchEmptyState)searchEmptyState.hidden=false;}if(options.updateUrl!==false)updateDiscoveryUrl(clean,activeCategory);if(options.scroll)searchResultsSection.scrollIntoView({behavior:'smooth',block:'start'});
}
function clearAllFilters(){activeCategory='All';renderDiscoveryResults('','All',{updateUrl:true});document.querySelector('#hero-search-input, #site-search')?.focus();}
searchForms.forEach((form)=>{const input=form.querySelector('input[type="search"]');if(!input)return;input.addEventListener('input',()=>{if(searchResultsSection)renderDiscoveryResults(input.value,activeCategory,{activeInput:input,updateUrl:true});});form.addEventListener('submit',(event)=>{event.preventDefault();const query=input.value.trim();if(!searchResultsSection){const p=new URLSearchParams();if(query)p.set('q',query);if(activeCategory!=='All')p.set('category',activeCategory);window.location.href=`/${p.toString()?`?${p}`:''}#search-results`;return;}if(!query&&activeCategory==='All'){input.focus();return;}renderDiscoveryResults(query,activeCategory,{activeInput:input,updateUrl:true,scroll:true});});});
categoryFilterList?.addEventListener('click',(event)=>{const button=event.target.closest('[data-category-filter]');if(!button)return;const category=button.dataset.categoryFilter||'All';const query=document.querySelector('#hero-search-input')?.value||document.querySelector('#site-search')?.value||'';activeCategory=category;renderDiscoveryResults(query,category,{updateUrl:true,scroll:category!=='All'||Boolean(query)});});
categoryViewAll?.addEventListener('click',()=>{activeCategory='All';const query=document.querySelector('#hero-search-input')?.value||document.querySelector('#site-search')?.value||'';if(query.trim())renderDiscoveryResults(query,'All',{updateUrl:true,scroll:true});else{renderDiscoveryResults('','All',{updateUrl:true});document.querySelector('#featured')?.scrollIntoView({behavior:'smooth',block:'start'});}});
searchClearButton?.addEventListener('click',clearAllFilters);searchEmptyClear?.addEventListener('click',clearAllFilters);

// Step 10 — secure private-package download flow via Supabase Edge Function.
function ensureDownloadToast(){
  let toast=document.querySelector('#download-status-toast');
  if(toast)return toast;
  toast=document.createElement('div');
  toast.id='download-status-toast';
  toast.className='download-status-toast';
  toast.setAttribute('role','status');
  toast.setAttribute('aria-live','polite');
  toast.hidden=true;
  toast.innerHTML='<div class="download-status-icon" aria-hidden="true">↓</div><div><strong></strong><p></p></div><button type="button" aria-label="Dismiss download message">×</button>';
  toast.querySelector('button')?.addEventListener('click',()=>{toast.hidden=true;});
  document.body.appendChild(toast);
  return toast;
}
let downloadToastTimer=0;
function showDownloadStatus(title,message,type='info',duration=5200){
  const toast=ensureDownloadToast();
  toast.className=`download-status-toast is-${type}`;
  toast.setAttribute('role', type === 'error' ? 'alert' : 'status');
  toast.setAttribute('aria-live', type === 'error' ? 'assertive' : 'polite');
  toast.querySelector('strong').textContent=title;
  toast.querySelector('p').textContent=message;
  toast.querySelector('.download-status-icon').textContent=type==='success'?'✓':type==='error'?'!':'↓';
  toast.hidden=false;
  window.clearTimeout(downloadToastTimer);
  if(duration>0)downloadToastTimer=window.setTimeout(()=>{toast.hidden=true;},duration);
}
function downloadErrorMessage(error){
  const messages={
    PACKAGE_NOT_AVAILABLE:'This extension does not have a downloadable ZIP/CRX package yet.',
    EXTENSION_NOT_FOUND:'This extension is no longer available for download.',
    INVALID_PACKAGE_PATH:'The package metadata needs administrator attention.',
    INVALID_CLIENT_ID:'The browser download session could not be verified. Reload the page and try again.',
    UNSUPPORTED_PACKAGE_TYPE:'Only ZIP or CRX extension packages can be downloaded.',
    SIGNING_FAILED:'The package is temporarily unavailable. Please try again.',
    SERVICE_NOT_CONFIGURED:'The secure download service has not been deployed yet.',
    ORIGIN_NOT_ALLOWED:'Downloads are not enabled for this website origin.',
    DOWNLOAD_REQUEST_FAILED:'The secure download service could not be reached.',
    INVALID_DOWNLOAD_RESPONSE:'The download service returned an invalid response.',
    UNTRUSTED_DOWNLOAD_URL:'The download was blocked because the returned URL was not trusted.'
  };
  return messages[error?.code]||'The download could not be started. Please try again.';
}
function triggerSignedDownload(download){
  const anchor=document.createElement('a');
  anchor.href=download.signedUrl;
  anchor.download=download.filename||'';
  anchor.rel='noopener';
  anchor.hidden=true;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
}

function syncDownloadCount(slug,count){
  const numeric=Number(count);
  if(!Number.isFinite(numeric)||numeric<0)return;
  const extension=extensionCatalog.find((item)=>item.id===slug);
  if(extension)extension.downloads=numeric;
  document.querySelectorAll(`[data-download-count-id="${slug}"]`).forEach((node)=>{
    node.textContent=`↓ ${formatDownloads(numeric)}`;
    node.setAttribute('aria-label',`${formatDownloads(numeric)} downloads`);
  });
  const detailButton=document.querySelector('#detail-install-button');
  if(detailButton?.dataset.installId===slug){
    const detail=document.querySelector('#detail-downloads');
    const meta=document.querySelector('#meta-downloads');
    if(detail)detail.textContent=formatDownloads(numeric);
    if(meta)meta.textContent=formatDownloads(numeric);
  }
}

function formatFileSize(bytes){
  const value=Number(bytes||0);
  if(!Number.isFinite(value)||value<=0)return 'Package size unavailable';
  if(value<1024)return `${value} B`;
  const units=['KB','MB','GB'];
  let size=value/1024,index=0;
  while(size>=1024&&index<units.length-1){size/=1024;index+=1;}
  return `${size>=10?size.toFixed(0):size.toFixed(1)} ${units[index]}`;
}
function preDownloadConfig(){
  const config=window.AD_CONFIG?.preDownload||{};
  return {
    enabled:config.enabled!==false,
    mode:String(config.mode||'dialog').toLowerCase(),
    pagePath:String(config.pagePath||'download.html')
  };
}
function ensurePreDownloadDialog(){
  let dialog=document.querySelector('#pre-download-dialog');
  if(dialog)return dialog;
  dialog=document.createElement('dialog');
  dialog.id='pre-download-dialog';
  dialog.className='pre-download-dialog';
  dialog.setAttribute('aria-labelledby','pre-download-title');
  dialog.innerHTML=`<div class="pre-download-shell">
    <div class="pre-download-head">
      <div class="pre-download-title-group"><img class="pre-download-icon" id="pre-download-icon" src="assets/icons/placeholder.svg" alt=""><div><h2 id="pre-download-title">Confirm download</h2><p id="pre-download-description">Review the package before continuing.</p></div></div>
      <button class="pre-download-close" type="button" aria-label="Close download confirmation">×</button>
    </div>
    <div class="pre-download-meta"><div><span>Version</span><strong id="pre-download-version">—</strong></div><div><span>Developer</span><strong id="pre-download-developer">—</strong></div><div><span>Package</span><strong id="pre-download-package">ZIP/CRX</strong></div><div><span>Downloads</span><strong id="pre-download-downloads">—</strong></div></div>
    <p class="pre-download-notice">The file is delivered through a short-lived secure link from private storage. No advertisement interaction is required.</p>
    <div class="pre-download-actions"><button class="button button-secondary" type="button" data-pre-download-cancel>Cancel</button><button class="extension-install-button" type="button" data-pre-download-continue><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3v11m0 0 4-4m-4 4-4-4M5 20h14"/></svg><span>Continue to Download</span></button></div>
    <p class="pre-download-policy">Advertisement placements on the site are separate from this action.</p>
  </div>`;
  const close=()=>dialog.open&&dialog.close('cancel');
  dialog.querySelector('.pre-download-close')?.addEventListener('click',close);
  dialog.querySelector('[data-pre-download-cancel]')?.addEventListener('click',close);
  dialog.addEventListener('click',(event)=>{if(event.target===dialog)close();});
  dialog.querySelector('[data-pre-download-continue]')?.addEventListener('click',async()=>{
    const source=dialog._sourceButton;
    dialog.close('continue');
    if(source)await handleExtensionDownload(source);
  });
  document.body.appendChild(dialog);
  return dialog;
}
function showPreDownloadDialog(button,extension){
  if(typeof HTMLDialogElement==='undefined')return false;
  const dialog=ensurePreDownloadDialog();
  dialog._sourceButton=button;
  const icon=dialog.querySelector('#pre-download-icon');
  if(icon){icon.src=safeUrl(extension?.icon,'assets/icons/placeholder.svg');icon.alt=extension?`${extension.name} extension icon`:'';}
  const set=(selector,value)=>{const node=dialog.querySelector(selector);if(node)node.textContent=value;};
  set('#pre-download-title',extension?`Download ${extension.name}`:'Confirm download');
  set('#pre-download-description',extension?.description||'Review the package before continuing.');
  set('#pre-download-version',extension?.version?`v${extension.version}`:'—');
  set('#pre-download-developer',extension?.developer?.name||'—');
  const packageLabel=extension?.packageFile?.originalName||extension?.packageFile?.mimeType||'ZIP/CRX package';
  const packageSize=formatFileSize(extension?.packageFile?.size);
  set('#pre-download-package',`${packageLabel} · ${packageSize}`);
  set('#pre-download-downloads',formatDownloads(extension?.downloads||0));
  dialog.showModal();
  dialog.querySelector('[data-pre-download-continue]')?.focus();
  return true;
}
async function handleInstallIntent(button){
  if(button.dataset.skipInterstitial==='true')return handleExtensionDownload(button);
  const slug=String(button.dataset.installId||'').trim();
  if(!slug)return handleExtensionDownload(button);
  const extension=extensionCatalog.find((item)=>item.id===slug);
  const config=preDownloadConfig();
  if(!config.enabled||config.mode==='off')return handleExtensionDownload(button);
  if(config.mode==='page'&&!document.body.classList.contains('download-confirmation-page')){
    const target=new URL(config.pagePath,window.location.href);
    target.searchParams.set('id',slug);
    window.location.href=target.href;
    return;
  }
  if(config.mode==='dialog'&&showPreDownloadDialog(button,extension))return;
  return handleExtensionDownload(button);
}

async function handleExtensionDownload(button){
  if(button.dataset.downloadBusy==='true')return;
  const slug=String(button.dataset.installId||'').trim();
  const label=button.querySelector('span');
  const idleLabel=button.id==='detail-install-button'?'Install / Download':button.dataset.skipInterstitial==='true'?'Continue to Download':'Install';
  if(!slug){showDownloadStatus('Download unavailable','This extension is missing its download identifier.','error');return;}
  if(!SupabaseBridge.configured){showDownloadStatus('Database setup required','Configure Supabase before using secure downloads.','error');return;}
  button.dataset.downloadBusy='true';
  button.disabled=true;
  button.classList.add('is-downloading');
  if(label)label.textContent='Preparing…';
  try{
    const download=await DataService.requestExtensionDownload(slug);
    if(download.downloadCount!==null)syncDownloadCount(slug,download.downloadCount);
    triggerSignedDownload(download);
    if(label)label.textContent='Starting…';
    showDownloadStatus('Download starting',`${download.filename} is being delivered through a short-lived secure link.`,'success',4200);
  }catch(error){
    console.error('Extension download failed:',error);
    showDownloadStatus('Download unavailable',downloadErrorMessage(error),'error',6500);
    if(label)label.textContent='Try again';
  }finally{
    window.setTimeout(()=>{
      button.dataset.downloadBusy='false';
      button.disabled=false;
      button.classList.remove('is-downloading');
      if(label)label.textContent=idleLabel;
    },900);
  }
}
document.addEventListener('click',(event)=>{
  const button=event.target.closest('.extension-install-button');
  if(!button)return;
  if(button.matches('[data-pre-download-continue]'))return;
  event.preventDefault();
  handleInstallIntent(button);
});

function renderDownloadConfirmationState(title,message){
  const heading=document.querySelector('#download-confirmation-title');
  const description=document.querySelector('#download-confirmation-description');
  const button=document.querySelector('#download-confirmation-continue');
  if(heading)heading.textContent=title;
  if(description)description.textContent=message;
  if(button){button.disabled=true;button.dataset.installId='';}
}
function initializeDownloadConfirmationPage(){
  if(!document.body.classList.contains('download-confirmation-page'))return;
  if(!window.SupabaseBridge?.configured){
    renderDownloadConfirmationState('Download service not configured','Connect the Supabase project before secure downloads can be prepared.');
    return;
  }
  const slug=new URLSearchParams(window.location.search).get('id')||'';
  const extension=extensionCatalog.find((item)=>item.id===slug);
  if(!extension){
    renderDownloadConfirmationState('Extension unavailable','This extension could not be found or is no longer published.');
    return;
  }
  document.title=`Download ${extension.name} — Extension Hub`;
  const set=(selector,value)=>{const node=document.querySelector(selector);if(node)node.textContent=value;};
  const icon=document.querySelector('#download-confirmation-icon');
  if(icon){icon.src=safeUrl(extension.icon,'assets/icons/placeholder.svg');icon.alt=`${extension.name} extension icon`;}
  set('#download-confirmation-title',`Download ${extension.name}`);
  set('#download-confirmation-description',extension.description);
  set('#download-confirmation-version',`v${extension.version}`);
  set('#download-confirmation-developer',extension.developer?.name||'Unknown developer');
  const packageType=extension.packageFile?.originalName||extension.packageFile?.mimeType||'ZIP/CRX';
  set('#download-confirmation-package',`${packageType} · ${formatFileSize(extension.packageFile?.size)}`);
  set('#download-confirmation-downloads',formatDownloads(extension.downloads));
  const button=document.querySelector('#download-confirmation-continue');
  if(button){button.dataset.installId=extension.id;button.disabled=false;button.setAttribute('aria-label',`Continue to download ${extension.name}`);}
  const back=document.querySelector('#download-confirmation-back');
  if(back)back.href=extensionPath(extension.id);
}

const lightbox = document.querySelector('#gallery-lightbox');
const lightboxImage = document.querySelector('#lightbox-image');
if (lightbox && lightboxImage) {
  let lightboxTrigger = null;
  const closeLightbox = () => {
    if (typeof lightbox.close === 'function' && lightbox.open) lightbox.close();
    else lightbox.removeAttribute('open');
    document.body.classList.remove('lightbox-open');
  };

  document.addEventListener('click', (event) => {
    const shot = event.target.closest('[data-screenshot]');
    if (!shot) return;
    const source = String(shot.dataset.screenshot || '');
    if (!source) return;
    const image = shot.querySelector('img');
    lightboxTrigger = shot;
    lightboxImage.src = source;
    lightboxImage.alt = image?.alt || 'Extension screenshot';
    document.body.classList.add('lightbox-open');
    if (typeof lightbox.showModal === 'function') lightbox.showModal();
    else lightbox.setAttribute('open', '');
    lightbox.querySelector('.lightbox-close')?.focus();
  });

  lightbox.addEventListener('click', (event) => {
    if (event.target === lightbox || event.target.closest('.lightbox-close')) closeLightbox();
  });
  lightbox.addEventListener('cancel', (event) => {
    event.preventDefault();
    closeLightbox();
  });
  lightbox.addEventListener('close', () => {
    document.body.classList.remove('lightbox-open');
    if (lightboxTrigger instanceof HTMLElement) lightboxTrigger.focus();
    lightboxTrigger = null;
  });
}

let catalogLoading = false;
async function initializeDatabaseContent(){
  if (catalogLoading) return;
  catalogLoading = true;
  [featuredGrid, latestGrid].forEach((grid) => grid?.setAttribute('aria-busy', 'true'));
  if(!SupabaseBridge.configured){
    renderDataState(featuredGrid,'Database setup required','Add your Supabase project URL and publishable key in js/supabase-config.js, then run the included migration and seed SQL.');
    renderDataState(latestGrid,'No hard-coded catalog','Step 9 removed embedded extension data. The public catalog now loads only from Supabase.');
    if(categoryFilterList)categoryFilterList.innerHTML='<button class="category-chip is-active" type="button" disabled><span class="category-icon">⚙</span><span>Database not configured</span></button>';
    await renderExtensionDetail(); initializeDownloadConfirmationPage(); catalogLoading = false; return;
  }
  try{
    [extensionCatalog,categoryCatalog]=await Promise.all([DataService.listPublishedExtensions(),DataService.listCategories()]);
    renderCategoryFilters();
    renderExtensionCards(extensionCatalog.filter((x)=>x.featured),featuredGrid);
    renderExtensionCards(extensionCatalog.filter((x)=>!x.featured),latestGrid);
    await renderExtensionDetail();
    initializeDownloadConfirmationPage();
    if(searchResultsSection){const params=new URLSearchParams(window.location.search),query=params.get('q')||'',requested=params.get('category')||'All',valid=new Set(['All',...categoryCatalog.map((c)=>c.name)]);activeCategory=valid.has(requested)?requested:'All';if(query.trim()||activeCategory!=='All')renderDiscoveryResults(query,activeCategory,{updateUrl:false});else updateCategoryButtons('All');}
  }catch(error){
    console.error('Supabase catalog load failed:',error);
    extensionCatalog=[];
    categoryCatalog=[];
    renderDataState(featuredGrid,'Could not load extensions','The catalog is temporarily unavailable. Check your connection and try again.',{retry:true});
    renderDataState(latestGrid,'Catalog unavailable','We could not load the latest extensions right now.',{retry:true});
    await renderExtensionDetail();
    initializeDownloadConfirmationPage();
  } finally {
    catalogLoading = false;
    [featuredGrid, latestGrid].forEach((grid) => grid?.setAttribute('aria-busy', 'false'));
  }
}

document.addEventListener('click',(event)=>{
  const retryButton=event.target.closest('[data-catalog-retry]');
  if(!retryButton)return;
  initializeDatabaseContent();
});

document.addEventListener('error',(event)=>{
  const image=event.target;
  if(!(image instanceof HTMLImageElement))return;
  const fallback=image.dataset.fallbackSrc;
  if(!fallback||image.dataset.fallbackApplied==='true')return;
  image.dataset.fallbackApplied='true';
  image.src=fallback;
},true);

if (!document.body.classList.contains('admin-body')) initializeDatabaseContent();
