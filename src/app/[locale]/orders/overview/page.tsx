import { Suspense } from "react";
import Link from "next/link";
import { endOfDay, format, isValid, startOfDay } from "date-fns";
import { FiBarChart2 } from "react-icons/fi";
import { Button, ColorfulText, EmptyState } from "@neiist/ui";
import GlobalLoading from "@/app/loading";
import OverviewFilters from "@/components/shop/manage/overview/OverviewFilters";
import OverviewFinanceCard from "@/components/shop/manage/overview/OverviewFinanceCard";
import OverviewMatricesSection from "@/components/shop/manage/overview/OverviewMatricesSection";
import OverviewOrdersCard from "@/components/shop/manage/overview/OverviewOrdersCard";
import OverviewProductTable from "@/components/shop/manage/overview/OverviewProductTable";
import OverviewSalesSection from "@/components/shop/manage/overview/OverviewSalesSection";
import { getDictionary } from "@/i18n/dictionaries";
import { defaultLocale, isValidLocale, LocaleParams } from "@/i18n/i18n-config";
import { requirePermission } from "@/lib/auth";
import {
  getShopOverview,
  getShopOverviewProducts,
} from "@/lib/db/repositories/shopOverview.repository";
import styles from "@/styles/components/shop/manage/ShopOverview.module.css";
import { RESERVATION } from "@/types/shop/payment";
import {
  formatOverviewDays,
  formatOverviewMatrices,
  formatOverviewStatuses,
  getPresetRange,
  PERIOD_PRESETS,
  type PeriodPreset,
} from "@/utils/shop/shopOverviewUtils";

interface PageProps {
  params: LocaleParams;
  searchParams: Promise<{
    preset?: string;
    from?: string;
    to?: string;
    products?: string;
  }>;
}

function parseDateParam(raw?: string): Date | undefined {
  if (!raw) return undefined;
  const parsed = new Date(`${raw}T00:00:00`);
  return isValid(parsed) ? parsed : undefined;
}

function isPeriodPreset(val?: string): val is PeriodPreset {
  return Boolean(val && (PERIOD_PRESETS as readonly string[]).includes(val));
}

async function ShopOverviewContent({ params, searchParams }: PageProps) {
  await requirePermission(["shop:read", "shop:write"], { match: "all" });

  const [{ locale: rawLocale }, resolvedSearch] = await Promise.all([params, searchParams]);
  const locale = isValidLocale(rawLocale) ? rawLocale : defaultLocale;
  const dict = getDictionary(locale);
  const overviewDict = dict.shop_overview;

  const hasCustomDates = Boolean(resolvedSearch.from || resolvedSearch.to);
  const preset: PeriodPreset | null = isPeriodPreset(resolvedSearch.preset)
    ? resolvedSearch.preset
    : hasCustomDates
      ? null
      : "academic_year";

  const presetRange = preset ? getPresetRange(preset) : {};
  const fromDate = preset ? presetRange.from : parseDateParam(resolvedSearch.from);
  const toDate = preset ? presetRange.to : parseDateParam(resolvedSearch.to);
  const productKeys = (resolvedSearch.products ?? "")
    .split(",")
    .map((k) => k.trim())
    .filter(Boolean);

  const [overview, overviewProducts] = await Promise.all([
    getShopOverview({
      from: fromDate ? startOfDay(fromDate) : undefined,
      to: toDate ? endOfDay(toDate) : undefined,
      productKeys,
    }),
    getShopOverviewProducts(),
  ]);

  const productOptions = overviewProducts.map((p) => ({
    value: p.product_key,
    label: p.product_name,
  }));

  const { summary, finance, products: productFinance } = overview;
  const statuses = formatOverviewStatuses(overview.statuses, dict.orders_table.status);
  const matrices = formatOverviewMatrices(overview.matrix_cells);
  const days = formatOverviewDays(overview.days);
  const isEmpty = summary.total.units === 0 && summary.cancelled.units === 0;

  const basePath = `/${locale}`;

  return (
    <main className={styles.container}>
      <ColorfulText as="h1" className={styles.title} text={overviewDict.title} />

      <OverviewFilters
        basePath={basePath}
        locale={locale}
        preset={preset}
        fromIso={fromDate ? format(fromDate, "yyyy-MM-dd") : undefined}
        toIso={toDate ? format(toDate, "yyyy-MM-dd") : undefined}
        productKeys={productKeys}
        productOptions={productOptions}
        dict={overviewDict}
      />

      {isEmpty ? (
        <EmptyState
          icon={<FiBarChart2 size={64} />}
          title={overviewDict.empty_title}
          description={overviewDict.empty_hint}
          action={
            <Link href={`${basePath}/orders/overview?preset=all_time`}>
              <Button variant="outline" size="sm">
                {overviewDict.empty_action}
              </Button>
            </Link>
          }
        />
      ) : (
        <>
          <OverviewFinanceCard
            finance={finance}
            pendingUnits={summary.pending.units}
            dict={overviewDict}
          />

          <OverviewProductTable rows={productFinance} dict={overviewDict} />

          <OverviewOrdersCard summary={summary} statuses={statuses} dict={overviewDict} />

          <OverviewMatricesSection matrices={matrices} dict={overviewDict} />

          <OverviewSalesSection
            days={days}
            optionRows={overview.option_rows}
            campuses={overview.campuses}
            payments={overview.payments}
            channels={overview.channels}
            paymentLabels={{ ...dict.payments.methods, [RESERVATION]: overviewDict.reservation }}
            channelLabels={dict.shop_management.channels}
            dict={overviewDict}
          />
        </>
      )}
    </main>
  );
}

export default function ShopOverviewPage(props: PageProps) {
  return (
    <Suspense fallback={<GlobalLoading />}>
      <ShopOverviewContent {...props} />
    </Suspense>
  );
}
