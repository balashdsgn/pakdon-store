import { it, expect } from "vitest";
import { catalog } from "@/lib/api/catalog";
it("категории с товарами открывают типоразмеры с ценой и фасовкой", async () => {
  const categories = await catalog.getCategories();
  expect(categories).toHaveLength(12);
  for (const c of categories.filter((c) => c.productCount)) {
    const page = await catalog.getProducts({ category: c.slug });
    expect(page.total).toBe(c.productCount);
    for (const tile of page.items) {
      expect(tile.packQty).toBeGreaterThan(0);
      expect(tile.pricePerUnit).toBeGreaterThan(0);
      expect(tile.href).toContain(tile.slug);
    }
  }
});
