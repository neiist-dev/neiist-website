import { Suspense } from "react";
import ProductForm from "@/components/shop/manage/ProductForm";
import { getAllCategories } from "@/lib/db/repositories/shop.repository";
import { getActivitiesEvents } from "@/lib/db/repositories/event.repository";
import { requirePermission } from "@/lib/auth";
import { defaultLocale, isValidLocale, LocaleParams } from "@/i18n/i18n-config";
import { getDictionary } from "@/i18n/dictionaries";
import GlobalLoading from "@/app/loading";
import { deriveTicketStockFromActivity } from "@/lib/shop/pricing";
import type { Product } from "@/types/shop/product";

interface NewProductSearchParams {
  eventId?: string;
  returnTo?: string;
}

async function NewProductContent({
  params,
  searchParams,
}: {
  params: LocaleParams;
  searchParams: Promise<NewProductSearchParams>;
}) {
  await requirePermission("shop:write");

  const [{ locale: rawLocale }, query] = await Promise.all([params, searchParams]);
  const locale = isValidLocale(rawLocale) ? rawLocale : defaultLocale;
  const dict = getDictionary(locale).shop.product_form;

  const [categories, events] = await Promise.all([
    getAllCategories(),
    getActivitiesEvents().catch(() => []),
  ]);

  const matchedEvent = query.eventId ? events.find((ev) => ev.id === query.eventId) : undefined;
  const syncedStock = matchedEvent ? deriveTicketStockFromActivity(matchedEvent) : null;
  const prefillProduct: Partial<Product> | undefined =
    matchedEvent && syncedStock
      ? {
          name: matchedEvent.title,
          description: matchedEvent.description ?? "",
          price: 0,
          product_type: "event_ticket",
          channels: ["web"],
          event_id: matchedEvent.id,
          event_hook: "default_signup",
          stock_type: syncedStock.stock_type,
          stock_quantity: syncedStock.stock_quantity ?? 0,
          order_deadline: syncedStock.order_deadline,
        }
      : undefined;

  const safeBackHref =
    query.returnTo && query.returnTo.startsWith(`/${locale}/`) && !query.returnTo.startsWith("//")
      ? query.returnTo
      : `/${locale}/shop/manage`;

  return (
    <ProductForm
      product={prefillProduct}
      isEdit={false}
      backHref={safeBackHref}
      categories={categories}
      events={events}
      dict={dict}
    />
  );
}

export default function NewProductPage({
  params,
  searchParams,
}: {
  params: LocaleParams;
  searchParams: Promise<NewProductSearchParams>;
}) {
  return (
    <Suspense fallback={<GlobalLoading />}>
      <NewProductContent params={params} searchParams={searchParams} />
    </Suspense>
  );
}
