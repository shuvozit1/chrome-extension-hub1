# Step 12 — Advertising and pre-download UX

## Safe defaults

- Real ad-network code is **not** bundled. `js/ad-system.js` renders neutral placeholders until a provider adapter is installed.
- Ads are labeled **Advertisement** and visually separated from navigation and download controls.
- No ad click, view, hover, timer, or interaction is required before a download.
- The pre-download confirmation is enabled as a compact dialog by default and is ad-free.
- A separate confirmation page (`download.html`) is available by changing `AD_CONFIG.preDownload.mode` to `page`.
- The separate confirmation page is also ad-free by default. This avoids turning a navigation/behavioral screen into ad inventory.

## Configuration

Edit `js/ad-config.js`:

```js
window.AD_CONFIG = {
  enabled: true,
  provider: 'placeholder',
  placements: {
    homeMidContent: true,
    detailAfterContent: true
  },
  preDownload: {
    enabled: true,
    mode: 'dialog', // 'dialog', 'page', or 'off'
    pagePath: 'download.html',
    showAdsInsideConfirmation: false
  }
};
```

For a direct download without confirmation, set `mode: 'off'` or `enabled: false`.

## Connecting an ad network

Create a provider-specific file that exposes:

```js
window.AdNetworkAdapter = {
  render(element, placementName) {
    // Use the network's official embed/tag API here.
    // Never inject private credentials into browser code.
  }
};
```

Load that adapter after the provider's official script and before `js/ad-system.js`.

## Policy checklist before enabling live ads

1. Review the chosen ad network's current publisher and placement policies.
2. Keep ads distinct from Install, Download, Continue, navigation and close controls.
3. Never style an ad so it resembles a download button or extension card action.
4. Never force, reward, imply, or require ad clicks to continue.
5. Avoid full-screen or intrusive interstitials; use the compact confirmation or direct flow.
6. Keep meaningful publisher content on monetized pages.
7. Add the real provider to your privacy policy and implement required consent/cookie controls.
8. Add `ads.txt` if your provider requires or supports it.
9. Test keyboard navigation, mobile layouts and accidental-click spacing.
10. Re-check policies before launch because network requirements change.

## Google-specific conservative guidance

If you use Google-served ads, keep them on content-rich pages such as the homepage or extension detail page. Do not place them adjacent to download/navigation controls or on a dead-end screen that users cannot exit without interacting with an ad. The included pre-download confirmation therefore has no Google ad placement by default.
