import { Suspense } from "react";
import { redirect } from "next/navigation";
import ProductForm from "@/components/shop/manage/ProductForm";
import { getAllCategories } from "@/lib/db/repositories/shop.repository";
import { requirePermission } from "@/lib/auth";
import { defaultLocale, isValidLocale, LocaleParams } from "@/i18n/i18n-config";
import { getDictionary } from "@/i18n/dictionaries";
import GlobalLoading from "@/app/loading";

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

  const safeBackHref =
    query.returnTo && query.returnTo.startsWith(`/${locale}/`) && !query.returnTo.startsWith("//")
      ? query.returnTo
      : `/${locale}/shop/manage`;

  if (query.eventId)
    redirect(
      `/${locale}/activities/manage/${query.eventId}/edit?returnTo=${encodeURIComponent(safeBackHref)}`
    );

  const categories = await getAllCategories();

  return <ProductForm isEdit={false} backHref={safeBackHref} categories={categories} dict={dict} />;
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
