(function () {
  const config = window.AD_CONFIG || { enabled: false };

  function prepareSlot(slot) {
    slot.replaceChildren();
    const label = document.createElement('div');
    label.className = 'ad-placement-label';
    label.textContent = 'Advertisement';
    const mount = document.createElement('div');
    mount.className = 'ad-network-mount';
    mount.dataset.adMount = slot.dataset.adPlacement || 'placement';
    slot.append(label, mount);
    return mount;
  }

  function renderPlaceholder(mount, placement) {
    mount.classList.add('ad-placement-surface');
    const title = document.createElement('strong');
    title.textContent = 'Ad space reserved';
    const name = document.createElement('span');
    name.textContent = placement.replaceAll('-', ' ');
    mount.append(title, name);
  }

  function renderSlot(slot) {
    if (!config.enabled) {
      slot.hidden = true;
      return;
    }
    const placementKey = slot.dataset.adKey;
    if (placementKey && config.placements && config.placements[placementKey] === false) {
      slot.hidden = true;
      return;
    }

    const placement = slot.dataset.adPlacement || 'placement';
    const mount = prepareSlot(slot);

    // Integrators can define window.AdNetworkAdapter.render(mount, placement)
    // in a provider-specific script. The core project never embeds secret keys.
    if (window.AdNetworkAdapter && typeof window.AdNetworkAdapter.render === 'function') {
      window.AdNetworkAdapter.render(mount, placement);
      return;
    }
    renderPlaceholder(mount, placement);
  }

  function initializeAds() {
    document.querySelectorAll('[data-ad-placement]').forEach(renderSlot);
  }

  window.AdSystem = Object.freeze({ initializeAds });
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initializeAds, { once: true });
  } else {
    initializeAds();
  }
})();
