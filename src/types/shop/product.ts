import { buildProductImageUrl, restoreVariantOptionOrder } from "@/utils/shop/shopUtils";
import { parseDbNumeric } from "@/utils/shop/moneyUtils";

export enum ProductType {
  _MERCHANDISE = "merchandise",
  _EVENT_TICKET = "event_ticket",
  _FOOD_DRINK = "food_drink",
}

export type ProductChannel = "web" | "pos" | "fast-pos";
export type StockType = "limited" | "on_demand" | "untracked";

interface ProductFields {
  id: number;
  name: string;
  description?: string | null;
  price: number;
  unit_cost?: number | null;
  images: string[];
  category?: string | null;
  channels: ProductChannel[];
  stock_type: StockType;
  stock_quantity?: number | null;
  order_start?: string | null;
  order_deadline?: string | null;
  active?: boolean;
  variants: ProductVariant[];
}

export interface MerchandiseProduct extends ProductFields {
  product_type: ProductType._MERCHANDISE;
  estimated_delivery?: string | null;
  size_guide?: string | null;
}

export interface EventTicketProduct extends ProductFields {
  product_type: ProductType._EVENT_TICKET;
  event_id?: string | null;
  event_hook?: string | null;
}

export interface FoodDrinkProduct extends ProductFields {
  product_type: ProductType._FOOD_DRINK;
}

export type Product = MerchandiseProduct | EventTicketProduct | FoodDrinkProduct;

export interface dbProduct {
  id: number;
  name: string;
  description: string | null;
  price: string | number;
  unit_cost?: string | number | null;
  images: string[] | null;
  category: string | null;
  product_type?: string | null;
  channels?: string[] | string | null;
  stock_type: string;
  stock_quantity: number | null;
  event_id?: string | null;
  event_hook?: string | null;
  order_start: string | null;
  order_deadline: string | null;
  estimated_delivery?: string | null;
  size_guide?: string | null;
  active: boolean | null;
  variants: dbProductVariant[] | null;
}

export interface ProductVariant {
  id: number;
  sku?: string | null;
  images?: string[];
  price_modifier: number;
  cost_modifier?: number | null;
  stock_quantity?: number | null;
  active: boolean;
  options: Record<string, string>;
  label?: string | null;
}

export interface dbProductVariant {
  id: number;
  product_id?: number | null;
  sku: string | null;
  images: string[] | null;
  price_modifier: number | string | null;
  cost_modifier?: number | string | null;
  stock_quantity: number | null;
  active: boolean;
  options: Record<string, string> | null;
  label: string | null;
}

export type ProductVariantInput = Partial<ProductVariant>;

export type ProductInput = Partial<
  Omit<MerchandiseProduct, "product_type"> & Omit<EventTicketProduct, "product_type">
> & { product_type?: ProductType };

export type CreateProductInput = ProductInput &
  Pick<ProductFields, "name" | "price" | "stock_type">;

export type ProductInventoryStatus =
  "sales_disabled" | "scheduled" | "closed" | "sold_out" | "on_sale";

export interface StockChangeInput {
  variantId?: number | null;
  delta?: number;
  set?: number;
}

export interface CartItem {
  product: Product;
  variantId?: number;
  quantity: number;
}

export interface ValidateProductRulesOptions {
  orderUserIstid?: string | null;
  enforceChannel?: boolean;
  enforceTicketRules?: boolean;
}

function parseProductChannels(raw: string[] | string | null | undefined): ProductChannel[] {
  const items = Array.isArray(raw)
    ? raw
    : typeof raw === "string"
      ? raw
          .replace(/^\{|\}$/g, "")
          .split(",")
          .map((s) => s.replace(/^"+|"+$/g, "").trim())
      : [];
  const channels = items.filter((c): c is ProductChannel => Boolean(c));
  return channels.length > 0 ? channels : ["web", "pos"];
}

export function mapdbProductToProduct(row: dbProduct): Product {
  const mappedVariants = (row.variants ?? []).map((variant): ProductVariant => ({
    id: variant.id,
    sku: variant.sku ?? undefined,
    images: variant.images ? variant.images.map(buildProductImageUrl) : undefined,
    price_modifier: parseDbNumeric(variant.price_modifier ?? 0),
    cost_modifier:
      variant.cost_modifier != null ? parseDbNumeric(variant.cost_modifier) : undefined,
    stock_quantity: variant.stock_quantity ?? undefined,
    active: Boolean(variant.active),
    options: variant.options ?? {},
    label: variant.label ?? undefined,
  }));

  const base: ProductFields = {
    id: row.id,
    name: row.name,
    description: row.description ?? undefined,
    price: parseDbNumeric(row.price),
    unit_cost: row.unit_cost != null ? parseDbNumeric(row.unit_cost) : undefined,
    images: (row.images ?? []).map(buildProductImageUrl),
    category: row.category ?? undefined,
    channels: parseProductChannels(row.channels),
    stock_type: (row.stock_type as StockType) || "limited",
    stock_quantity: row.stock_quantity ?? undefined,
    order_start: row.order_start ?? undefined,
    order_deadline: row.order_deadline ?? undefined,
    active: row.active ?? true,
    variants: restoreVariantOptionOrder(mappedVariants),
  };

  if (row.product_type === ProductType._EVENT_TICKET)
    return {
      ...base,
      product_type: ProductType._EVENT_TICKET,
      event_id: row.event_id ?? undefined,
      event_hook: row.event_hook ?? undefined,
    };

  if (row.product_type === ProductType._FOOD_DRINK)
    return { ...base, product_type: ProductType._FOOD_DRINK };

  return {
    ...base,
    product_type: ProductType._MERCHANDISE,
    estimated_delivery: row.estimated_delivery ?? undefined,
    size_guide: row.size_guide ?? undefined,
  };
}
