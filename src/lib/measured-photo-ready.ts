// Runs before the storefront hydrates so a decoded product photo and its SVG guides
// paint together even when the JavaScript bundles are still in flight.
export const measuredPhotoReady = `document.addEventListener('load', function (event) {
  const img = event.target;
  if (!(img instanceof HTMLImageElement) || (!img.parentElement?.hasAttribute('data-measured-frame') && !img.hasAttribute('data-hero-priority')) || img.dataset.photoReady) return;
  const src = img.currentSrc || img.src;
  function show() {
    if (!img.naturalWidth || (img.currentSrc || img.src) !== src || img.dataset.photoReady) return;
    const entry = performance.getEntriesByName(src, 'resource').at(-1);
    img.dataset.photoReady = entry && entry.transferSize === 0 && entry.decodedBodySize > 0 ? 'cached' : 'fresh';
  }
  img.decode().then(show, show);
}, true);`;
