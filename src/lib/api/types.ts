export type Money = number;
export type Badge = "hit" | "new" | "sale";
export type Unit = "шт" | "рул" | "м²" | "кг";
export type PackUnit = "уп." | "кор." | "рул.";
export type CarrierCode =
  "cdek" | "yandex" | "ozon" | "dellin" | "pek" | "dpd" | "baikal" | "kit";

export interface ImageAsset {
  src: string;
  alt: string;
  width: number;
  height: number;
}
export interface Characteristic {
  label: string;
  value: string;
  group?: string;
}
export interface OptionValue {
  value: string;
  label: string;
}
export interface VariantAxis {
  code: string;
  label: string;
  unit?: string;
  values: OptionValue[];
}
export interface FilterDefinition {
  code: string;
  label: string;
  values: OptionValue[];
}
export interface Category {
  id: string;
  externalId1C: string | null;
  slug: string;
  name: string;
  icon: string;
  image: string;
  tile?: { label: string; image: string };
  hero: {
    title: string;
    specs: Characteristic[];
    image: string;
    artwork?: { phone: string; desktop: string };
  };
  productCount: number;
  sort: number;
  filters: FilterDefinition[];
}
export interface PriceTier {
  minPacks: number;
  discountPercent: number;
  label: string;
  tone: "green" | "purple";
}
export interface SourceRecord {
  url: string | null;
  priceBasis: "brief" | "popup" | "listing" | "demo";
  demo: boolean;
  note?: string;
}
export type MeasureAxis =
  "width" | "length" | "winding" | "mass" | "thickness" | "flap";
export type Measurements = Partial<Record<MeasureAxis, string>>;
export interface PackDetails {
  areaM2?: number;
  rollMassKg?: number;
  widthMm?: number;
}
export interface ProductPresentation {
  /** Optional for older HTTP responses and previously saved cart lines. */
  shortName?: string;
  art?: string;
  measurements?: Measurements;
  packDetails?: PackDetails;
}
export interface ProductVariant extends ProductPresentation {
  displayOrder?: number;
  id: string;
  externalId1C: string | null;
  article: string;
  name: string;
  options: Record<string, string>;
  pricePerUnit: Money;
  oldPricePerUnit?: Money;
  packQty: number;
  stock: { warehouseId: string; qty: number }[];
  available: boolean;
  images: ImageAsset[];
  characteristics: Characteristic[];
  badges: Badge[];
  source: SourceRecord;
}
export interface ProductListItem extends ProductPresentation {
  id: string;
  slug: string;
  name: string;
  categoryId: string;
  images: ImageAsset[];
  pricePerUnit: Money;
  oldPricePerUnit?: Money;
  unit: Unit;
  packQty: number;
  packUnitLabel: PackUnit;
  badges: Badge[];
  inStock: boolean;
  variantId: string;
  article: string;
  href: string;
  options: Record<string, string>;
  externalId1C: string | null;
  variantExternalId1C: string | null;
  priceTiers: PriceTier[];
}
export interface Product extends Omit<
  ProductListItem,
  "variantId" | "variantExternalId1C" | "href" | "options"
> {
  description: string;
  characteristics: Characteristic[];
  variantAxes: VariantAxis[];
  variants: ProductVariant[];
  priceType: string;
  certificates: { title: string; fileUrl: string; sizeKb: number }[];
  seo: { title: string; description: string };
}
export interface Factory {
  id: string;
  city: string;
  phone: string;
  address: string;
  coords: [number, number];
  rating: number;
  reviews: string;
  yandexUrl: string;
  placeholder?: boolean;
}
export interface PickupPoint {
  id: string;
  carrier: CarrierCode;
  city: string;
  address: string;
  coords: [number, number];
  freeDelivery: boolean;
}
export interface Contacts {
  company: {
    name: string;
    inn: string;
    kpp: string;
    ogrn: string;
    legalAddress: string;
    email: string;
    schedule: string;
  };
  factories: Factory[];
  messengers: { whatsapp: string; telegram: string; max: string };
}
export type SortOrder = "popular" | "price_asc" | "price_desc" | "size";
export interface ProductQuery {
  category?: string;
  q?: string;
  sort?: SortOrder;
  cover?: string;
  valve?: string;
  width?: string;
  length?: string;
  options?: Record<string, string>;
  optionSets?:Record<string,string[]>;
  minPrice?: number;
  maxPrice?: number;
  inStock?: boolean;
  page?: number;
  pageSize?: number;
}
export interface Paginated<T> {
  items: T[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
}
export interface CatalogRepository {
  getCategories(): Promise<Category[]>;
  getCategory(slug: string): Promise<Category | null>;
  getProducts(query?: ProductQuery): Promise<Paginated<ProductListItem>>;
  getAllProducts(): Promise<Product[]>;
  getProduct(slug: string): Promise<Product | null>;
  getPopular(): Promise<ProductListItem[]>;
  getDiscounted(): Promise<ProductListItem[]>;
  getContacts(): Promise<Contacts>;
}

export type {
  AddressDto,
  CalculatorConfig,
  CreateOrderDto,
  CreateOrderResult,
} from "@/lib/schemas/checkout";
