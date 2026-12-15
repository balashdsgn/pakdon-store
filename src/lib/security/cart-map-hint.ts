// The static map can be the LCP image for a filled cart. The third-party map API still waits for intersection.
export const cartMapHint = `try {
  const saved = JSON.parse(localStorage.getItem('pad-shop-cart-v1') || 'null');
  const count = saved?.state?.lines?.length || 0;
  if (count && document.currentScript) document.currentScript.dataset.cartPreviewCount = String(Math.min(4, count));
  if (!count && !sessionStorage.getItem('pad:pending-payment') && document.currentScript) document.currentScript.dataset.emptyCart = 'true';
  const draft = JSON.parse(sessionStorage.getItem('pad:checkout-draft') || 'null');
  const delivery = draft?.deliveryMethod;
  if (count && !draft && document.currentScript) document.currentScript.dataset.cartPickup = 'true';
  if (count && (!delivery || delivery === 'factory_pickup') && (innerWidth >= 1024 || (count <= 3 && innerHeight >= 700))) {
    const link = document.createElement('link');
    link.rel = 'preload'; link.as = 'image';
    link.href = '/images/checkout/map.webp';
    document.head.appendChild(link);
  }
} catch {}`;
