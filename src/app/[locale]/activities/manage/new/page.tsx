import { Suspense } from "react";
import EventForm from "@/components/activities/admin/EventForm";
import { getAllCategories } from "@/lib/db/repositories/shop.repository";
import { requirePermission } from "@/lib/auth";
import { defaultLocale, isValidLocale, LocaleParams } from "@/i18n/i18n-config";
import { getDictionary } from "@/i18n/dictionaries";
import GlobalLoading from "@/app/loading";

interface NewEventSearchParams {
  withTicket?: string;
  returnTo?: string;
}

async function NewEventContent({
  params,
  searchParams,
}: {
  params: LocaleParams;
  searchParams: Promise<NewEventSearchParams>;
}) {
  await requirePermission("events:write");

  const [{ locale: rawLocale }, query] = await Promise.all([params, searchParams]);
  const initialWithTicket = query.withTicket === "1" || query.withTicket === "true";
  if (initialWithTicket) {
    await requirePermission("shop:write");
  }
  const locale = isValidLocale(rawLocale) ? rawLocale : defaultLocale;
  const dict = getDictionary(locale);
  const categories = await getAllCategories();

  const safeBackHref =
    query.returnTo && query.returnTo.startsWith(`/${locale}/`) && !query.returnTo.startsWith("//")
      ? query.returnTo
      : `/${locale}/activities/manage`;

  return (
    <EventForm
      categories={categories}
      initialWithTicket={initialWithTicket}
      isEdit={false}
      backHref={safeBackHref}
      dict={dict.activities_management}
      iconDict={dict.activities.details.icon_picker}
      productFormDict={dict.shop.product_form}
      ticketDict={dict.shop.ticket_form}
    />
  );
}

export default function NewEventPage({
  params,
  searchParams,
}: {
  params: LocaleParams;
  searchParams: Promise<NewEventSearchParams>;
}) {
  return (
    <Suspense fallback={<GlobalLoading />}>
      <NewEventContent params={params} searchParams={searchParams} />
    </Suspense>
  );
}
