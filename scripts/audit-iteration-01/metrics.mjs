export function inspect() {
  const clipped = [
    ...document.querySelectorAll(
      ".product-card h3, .product-card .card-name, .product-card .card-title",
    ),
  ]
    .filter(
      (el) =>
        el.clientHeight &&
        (el.scrollHeight > el.clientHeight + 1 ||
          el.scrollWidth > el.clientWidth + 1 ||
          /…$/.test(el.textContent.trim())),
    )
    .map((el) => el.textContent.trim());
  const overlap = [];
  // Measure painted text line rectangles. A transparent part of an image is
  // still part of its layout box; these cases stay in the geometry report.
  for (const block of document.querySelectorAll(
    ".promo-banner,.category-hero,.ed-wholesale-hero",
  )) {
    const img = block.querySelector("img.promo-art,img");
    if (!img) continue;
    const i = img.getBoundingClientRect();
    for (const text of block.querySelectorAll(
      ".promo-copy h2,.promo-copy p,h1,dt,dd",
    )) {
      const range = document.createRange();
      range.selectNodeContents(text);
      for (const b of range.getClientRects()) {
        const w = Math.min(i.right, b.right) - Math.max(i.left, b.left),
          h = Math.min(i.bottom, b.bottom) - Math.max(i.top, b.top);
        if (w > 1 && h > 1)
          overlap.push({
            block: block.className,
            text: text.textContent.trim(),
            w: Math.round(w),
            h: Math.round(h),
          });
      }
    }
  }
  const doc = document.documentElement;
  return {
    viewport: [innerWidth, innerHeight],
    document: [doc.scrollWidth, doc.scrollHeight],
    overflow: doc.scrollWidth > doc.clientWidth + 1,
    h1: document.querySelectorAll("main h1").length,
    cartRows: document.querySelectorAll(".ck-line").length,
    title: document.title,
    missing: [...document.images]
      .filter((i) => i.complete && i.currentSrc && !i.naturalWidth)
      .map((i) => i.getAttribute("src")),
    clippedTitles: clipped,
    bannerOverlap: overlap,
    rootFont: parseFloat(getComputedStyle(doc).fontSize),
    gridWidth:
      document.querySelector(".site-grid")?.getBoundingClientRect().width ??
      null,
  };
}
