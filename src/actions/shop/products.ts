"use server";

import { revalidatePath, revalidateTag } from "next/cache";
import { requirePermission } from "@/lib/auth";
import {
  addProduct,
  changeProductStock,
  updateProduct,
  syncProductVariants,
  deleteProduct,
  getProduct,
  getProductNoCache,
  setProductSalesEnabled,
} from "@/lib/db/repositories/shop.repository";
import { getActivityByIdNoCache } from "@/lib/db/repositories/event.repository";
import { deriveTicketStockFromActivity } from "@/lib/shop/pricing";
import { Product, ProductVariantInput, StockChangeInput } from "@/types/shop/product";
import { fromCents, toCents } from "@/utils/shop/moneyUtils";

export interface SaveProductInput {
  name: string;
  description?: string | null;
  price: number;
  unit_cost?: number | null;
  category: string;
  stock_type: Product["stock_type"];
  stock_quantity?: number | null;
  order_start?: string | null;
  order_deadline?: string | null;
  estimated_delivery?: string | null;
  size_guide?: string | null;
  active?: boolean;
  product_type?: Product["product_type"];
  channels?: Product["channels"];
  event_id?: string | null;
  event_hook?: string | null;
  images?: string[];
  variants?: ProductVariantInput[];
  variantsToDelete?: number[];
}

function revalidateProductCaches(id: number): void {
  revalidateTag("products", "max");
  revalidateTag(`product-${id}`, "max");
  revalidateTag("activities", "max");
  revalidatePath("/[locale]/shop", "page");
  revalidatePath("/[locale]/shop/manage", "page");
  revalidatePath("/[locale]/orders/overview", "page");
  revalidatePath("/[locale]/shop/[id]", "page");
  revalidatePath("/[locale]/dinner", "page");
  revalidatePath("/[locale]/activities", "page");
  revalidatePath("/[locale]/activities/manage", "page");
  revalidatePath("/[locale]/activities/manage/[id]/edit", "page");
}

export async function createProductAction(data: SaveProductInput): Promise<Product> {
  await requirePermission("shop:write");

  const productType = data.product_type ?? "merchandise";
  const linkedActivity =
    productType === "event_ticket" && data.event_id
      ? await getActivityByIdNoCache(data.event_id)
      : null;
  const syncedStock = linkedActivity ? deriveTicketStockFromActivity(linkedActivity) : null;
  const hasVariants = Array.isArray(data.variants) && data.variants.length > 0;

  const newProduct = await addProduct({
    name: data.name,
    description: data.description,
    price: data.price,
    unit_cost: data.unit_cost != null ? fromCents(toCents(data.unit_cost)) : null,
    images: data.images || [],
    category: data.category,
    stock_type: syncedStock ? syncedStock.stock_type : data.stock_type,
    stock_quantity:
      syncedStock && !hasVariants ? syncedStock.stock_quantity : (data.stock_quantity ?? null),
    order_start: data.order_start ?? null,
    order_deadline: syncedStock ? syncedStock.order_deadline : (data.order_deadline ?? null),
    estimated_delivery: data.estimated_delivery ?? null,
    size_guide: data.size_guide ?? null,
    active: true,
    product_type: productType,
    channels:
      Array.isArray(data.channels) && data.channels.length > 0 ? data.channels : ["web", "pos"],
    event_id: data.event_id || null,
    event_hook: data.event_hook || null,
  });

  if (!newProduct) throw new Error("Falha ao criar artigo na base de dados");

  if (hasVariants) await syncProductVariants(newProduct.id, data.variants);

  revalidateProductCaches(newProduct.id);

  const fullProduct = await getProduct(newProduct.id);
  return fullProduct || newProduct;
}

export async function updateProductAction(id: number, data: SaveProductInput): Promise<Product> {
  await requirePermission("shop:write");

  const existing = await getProductNoCache(id);
  const productType = data.product_type ?? existing?.product_type ?? "merchandise";
  const linkedActivity =
    productType === "event_ticket" && data.event_id
      ? await getActivityByIdNoCache(data.event_id)
      : null;
  const syncedStock = linkedActivity ? deriveTicketStockFromActivity(linkedActivity) : null;
  const hasVariants =
    (Array.isArray(data.variants) && data.variants.length > 0) ||
    Boolean(existing?.variants?.length);

  const updated = await updateProduct(id, {
    name: data.name,
    description: data.description,
    price: data.price,
    unit_cost:
      data.unit_cost === undefined
        ? undefined
        : data.unit_cost === null
          ? null
          : fromCents(toCents(data.unit_cost)),
    images: data.images || [],
    category: data.category,
    stock_type: syncedStock ? syncedStock.stock_type : data.stock_type,
    stock_quantity: syncedStock && !hasVariants ? syncedStock.stock_quantity : data.stock_quantity,
    order_start: data.order_start,
    order_deadline: syncedStock ? syncedStock.order_deadline : data.order_deadline,
    estimated_delivery: data.estimated_delivery,
    size_guide: data.size_guide,
    active: data.active ?? existing?.active ?? true,
    product_type: data.product_type,
    channels: data.channels,
    event_id: data.event_id || null,
    event_hook: data.event_hook || null,
  });

  if (!updated) throw new Error("Falha ao atualizar artigo na base de dados");

  if (
    (Array.isArray(data.variants) && data.variants.length > 0) ||
    (Array.isArray(data.variantsToDelete) && data.variantsToDelete.length > 0)
  ) {
    await syncProductVariants(id, data.variants, data.variantsToDelete);
  }

  revalidateProductCaches(id);

  const fullProduct = await getProduct(id);
  if (!fullProduct) throw new Error("Artigo não encontrado após atualização");
  return fullProduct;
}

export async function deleteProductAction(id: number): Promise<{ success: boolean }> {
  await requirePermission("shop:write");

  const existing = await getProductNoCache(id);
  if (!existing) throw new Error("Artigo não encontrado");
  if (existing.active !== false)
    throw new Error("Desative as vendas antes de eliminar definitivamente");

  await deleteProduct(id);
  revalidateProductCaches(id);

  return { success: true };
}

export async function setProductSalesEnabledAction(id: number, enabled: boolean): Promise<Product> {
  await requirePermission("shop:write");

  const updated = await setProductSalesEnabled(id, enabled);
  if (!updated) throw new Error("Artigo não encontrado");

  revalidateProductCaches(id);
  return updated;
}

export async function changeProductStockAction(
  productId: number,
  changes: StockChangeInput[]
): Promise<Product> {
  await requirePermission("shop:write");

  if (!Array.isArray(changes) || changes.length === 0)
    throw new Error("Nenhuma alteração de stock especificada");

  for (const item of changes) {
    if (item.delta !== undefined && !Number.isInteger(item.delta))
      throw new Error("Variação de stock inválida");

    if (item.set !== undefined && (!Number.isInteger(item.set) || item.set < 0))
      throw new Error("Quantidade de stock inválida");

    if (item.delta === undefined && item.set === undefined)
      throw new Error("Nenhuma alteração de stock especificada");
  }

  const updated = await changeProductStock(productId, changes);
  if (!updated) throw new Error("Artigo não encontrado");

  revalidateProductCaches(productId);
  return updated;
}
