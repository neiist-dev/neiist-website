import { Suspense } from "react";
import ProductForm from "@/components/shop/manage/ProductForm";
import { redirect } from "next/navigation";
import { getAllCategories, getProductAdmin } from "@/lib/db/repositories/shop.repository";
import { getActivitiesEvents } from "@/lib/db/repositories/event.repository";
import { requirePermission } from "@/lib/auth";
import GlobalLoading from "@/app/loading";
import { defaultLocale, isValidLocale } from "@/i18n/i18n-config";

import { getDictionary } from "@/i18n/dictionaries";

interface PageProps {
  params: Promise<{ locale: string; id: string }>;
}

async function EditProductContent({ params }: PageProps) {
  await requirePermission("shop:write");
  const { locale: rawLocale, id } = await params;
  const locale = isValidLocale(rawLocale) ? rawLocale : defaultLocale;
  const dict = getDictionary(locale).shop.product_form;

  const productId = Number(id);

  if (!Number.isInteger(productId) || productId <= 0) redirect(`/${locale}/shop/manage`);

  const [product, categories, events] = await Promise.all([
    getProductAdmin(productId),
    getAllCategories(),
    getActivitiesEvents().catch(() => []),
  ]);

  if (!product) redirect(`/${locale}/shop/manage`);

  return (
    <ProductForm
      product={product}
      isEdit={true}
      backHref={`/${locale}/shop/manage`}
      categories={categories}
      events={events}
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
