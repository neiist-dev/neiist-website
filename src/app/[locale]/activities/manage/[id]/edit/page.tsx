import { Suspense } from "react";
import { redirect } from "next/navigation";
import EventForm from "@/components/activities/admin/EventForm";
import { getActivityById } from "@/lib/db/repositories/event.repository";
import { getAllCategories, getAllProductsAdmin } from "@/lib/db/repositories/shop.repository";
import { ProductType, type EventTicketProduct } from "@/types/shop/product";
import { requirePermission } from "@/lib/auth";
import { defaultLocale, isValidLocale } from "@/i18n/i18n-config";
import { getDictionary } from "@/i18n/dictionaries";
import GlobalLoading from "@/app/loading";

interface PageProps {
  params: Promise<{ locale: string; id: string }>;
  searchParams: Promise<{ returnTo?: string; ticketId?: string }>;
}

async function EditEventContent({ params, searchParams }: PageProps) {
  await requirePermission("events:write");

  const [{ locale: rawLocale, id }, query] = await Promise.all([params, searchParams]);
  if (query.ticketId) await requirePermission("shop:write");

  const locale = isValidLocale(rawLocale) ? rawLocale : defaultLocale;
  const dict = getDictionary(locale);

  const [event, categories, allProducts] = await Promise.all([
    getActivityById(id),
    getAllCategories(),
    getAllProductsAdmin(),
  ]);
  if (!event) redirect(`/${locale}/activities/manage`);

  const ticketProducts = allProducts
    .filter(
      (p): p is EventTicketProduct =>
        p.product_type === ProductType._EVENT_TICKET && p.event_id === id
    )
    .sort((a, b) => a.id - b.id);

  const isAddingTicket = query.ticketId === "new";
  const requestedId = Number(query.ticketId);
  const activeTicket = isAddingTicket
    ? undefined
    : ((Number.isInteger(requestedId) && requestedId > 0
        ? ticketProducts.find((p) => p.id === requestedId)
        : undefined) ?? ticketProducts[0]);

  const safeBackHref =
    query.returnTo && query.returnTo.startsWith(`/${locale}/`) && !query.returnTo.startsWith("//")
      ? query.returnTo
      : `/${locale}/activities/manage`;

  return (
    <EventForm
      key={isAddingTicket ? "new" : String(activeTicket?.id ?? "none")}
      event={event}
      ticketProduct={activeTicket}
      ticketProducts={ticketProducts}
      categories={categories}
      initialWithTicket={Boolean(activeTicket) || isAddingTicket}
      isEdit={true}
      backHref={safeBackHref}
      dict={dict.activities_management}
      iconDict={dict.activities.details.icon_picker}
      productFormDict={dict.shop.product_form}
      ticketDict={dict.shop.ticket_form}
    />
  );
}

export default function EditEventPage(props: PageProps) {
  return (
    <Suspense fallback={<GlobalLoading />}>
      <EditEventContent {...props} />
    </Suspense>
  );
}
