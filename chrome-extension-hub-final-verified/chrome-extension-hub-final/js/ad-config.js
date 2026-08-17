// Step 12 — advertising configuration.
// Safe default: no real network code is loaded. Replace the placeholder adapter
// only after reviewing the chosen advertising network's current policies.
window.AD_CONFIG = Object.freeze({
  enabled: true,
  provider: 'placeholder',
  placements: Object.freeze({
    homeMidContent: true,
    detailAfterContent: true
  }),
  preDownload: Object.freeze({
    enabled: true,
    mode: 'dialog', // 'dialog', 'page', or 'off'
    pagePath: 'download.html',
    showAdsInsideConfirmation: false
  })
});
