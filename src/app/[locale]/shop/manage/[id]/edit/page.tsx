import { Suspense } from "react";
import ProductForm from "@/components/shop/manage/ProductForm";
import { redirect } from "next/navigation";
import { getAllCategories, getProductAdmin } from "@/lib/db/repositories/shop.repository";
import { ProductType } from "@/types/shop/product";
import { requirePermission } from "@/lib/auth";
import GlobalLoading from "@/app/loading";
import { defaultLocale, isValidLocale } from "@/i18n/i18n-config";

import { getDictionary } from "@/i18n/dictionaries";

interface PageProps {
  params: Promise<{ locale: string; id: string }>;
  searchParams: Promise<{ returnTo?: string }>;
}

async function EditProductContent({ params, searchParams }: PageProps) {
  await requirePermission("shop:write");
  const [{ locale: rawLocale, id }, query] = await Promise.all([params, searchParams]);
  const locale = isValidLocale(rawLocale) ? rawLocale : defaultLocale;
  const dict = getDictionary(locale).shop.product_form;

  const productId = Number(id);

  if (!Number.isInteger(productId) || productId <= 0) redirect(`/${locale}/shop/manage`);

  const [product, categories] = await Promise.all([getProductAdmin(productId), getAllCategories()]);

  if (!product) redirect(`/${locale}/shop/manage`);

  const safeBackHref =
    query.returnTo && query.returnTo.startsWith(`/${locale}/`) && !query.returnTo.startsWith("//")
      ? query.returnTo
      : `/${locale}/shop/manage`;

  if (product.product_type === ProductType._EVENT_TICKET && product.event_id)
    redirect(
      `/${locale}/activities/manage/${product.event_id}/edit?ticketId=${product.id}&returnTo=${encodeURIComponent(safeBackHref)}`
    );

  return (
    <ProductForm
      product={product}
      isEdit={true}
      backHref={safeBackHref}
      categories={categories}
      dict={dict}
    />
  );
}

export default function EditProductPage(props: PageProps) {
  return (
    <Suspense fallback={<GlobalLoading />}>
      <EditProductContent {...props} />
    </Suspense>
  );
}
