// The static map can be the LCP image for a filled cart. The third-party map API still waits for intersection.
const hint = `try {
  const saved = JSON.parse(localStorage.getItem('pad-shop-cart-v1') || 'null');
  const count = saved?.state?.lines?.length || 0;
  if (count && (innerWidth >= 1024 || (count === 1 && innerHeight >= 700))) {
    const link = document.createElement('link');
    link.rel = 'preload'; link.as = 'image';
    link.href = '/images/checkout/map.webp';
    document.head.appendChild(link);
  }
} catch {}`;
export function CartMapPreload() {
  return <script dangerouslySetInnerHTML={{ __html: hint }} />;
}
