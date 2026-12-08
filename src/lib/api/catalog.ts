import { mockCatalog } from "./mock/catalog";
import { httpCatalog } from "./http/catalog";
import type { CatalogRepository } from "./types";

export const catalog: CatalogRepository =
  process.env.DATA_SOURCE === "http" ? httpCatalog : mockCatalog;
