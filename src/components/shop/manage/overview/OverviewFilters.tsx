"use client";

import { useRouter } from "next/navigation";
import { format } from "date-fns";
import { enGB, pt } from "date-fns/locale";
import { DateInput, Field, MultiSelect, PillSelector } from "@neiist/ui";
import type { Dictionary } from "@/i18n/dictionaries";
import type { Locale } from "@/i18n/i18n-config";
import styles from "@/styles/components/shop/manage/ShopOverview.module.css";
import { PERIOD_PRESETS, type PeriodPreset } from "@/utils/shop/shopOverviewUtils";

interface OverviewFiltersProps {
  basePath: string;
  locale: Locale;
  preset: PeriodPreset | null;
  fromIso?: string;
  toIso?: string;
  productKeys: string[];
  productOptions: Array<{ value: string; label: string }>;
  dict: Dictionary["shop_overview"];
}

export default function OverviewFilters({
  basePath,
  locale,
  preset,
  fromIso,
  toIso,
  productKeys,
  productOptions,
  dict,
}: OverviewFiltersProps) {
  const router = useRouter();
  const dateLocale = locale === "en" ? enGB : pt;
  const fromDate = fromIso ? new Date(`${fromIso}T00:00:00`) : undefined;
  const toDate = toIso ? new Date(`${toIso}T00:00:00`) : undefined;

  const pushParams = (next: {
    preset?: PeriodPreset | null;
    from?: string;
    to?: string;
    products?: string[];
  }) => {
    const params = new URLSearchParams();
    if (next.preset) {
      params.set("preset", next.preset);
    } else {
      if (next.from) params.set("from", next.from);
      if (next.to) params.set("to", next.to);
    }
    if (next.products?.length) {
      params.set("products", next.products.join(","));
    }
    const qs = params.toString();
    router.replace(`${basePath}/orders/overview${qs ? `?${qs}` : ""}`, { scroll: false });
  };

  const handlePreset = (nextPreset: string) => {
    pushParams({ preset: nextPreset as PeriodPreset, products: productKeys });
  };

  const handleDateChange = (key: "from" | "to", date?: Date) => {
    const formatted = date ? format(date, "yyyy-MM-dd") : undefined;
    pushParams({
      preset: null,
      from: key === "from" ? formatted : fromIso,
      to: key === "to" ? formatted : toIso,
      products: productKeys,
    });
  };

  const handleProductsChange = (nextProducts: string[]) => {
    pushParams({
      preset,
      from: fromIso,
      to: toIso,
      products: nextProducts,
    });
  };

  return (
    <section className={styles.filters} aria-label={dict.filters_label}>
      <Field label={dict.period_label} className={styles.periodField}>
        <PillSelector
          size="sm"
          value={preset ?? "__custom__"}
          onChange={handlePreset}
          options={PERIOD_PRESETS.map((option) => ({
            id: option,
            label: dict.presets[option],
          }))}
        />
      </Field>

      <div className={styles.fields}>
        <Field label={dict.from_label} className={styles.dateField}>
          <DateInput
            value={fromDate}
            onChange={(date) => handleDateChange("from", date)}
            placeholder={dict.date_placeholder}
            mobileDrawerTitle={dict.from_label}
            locale={dateLocale}
          />
        </Field>
        <Field label={dict.to_label} className={styles.dateField}>
          <DateInput
            value={toDate}
            onChange={(date) => handleDateChange("to", date)}
            placeholder={dict.date_placeholder}
            mobileDrawerTitle={dict.to_label}
            locale={dateLocale}
          />
        </Field>
        <Field label={dict.product_label} className={styles.productField}>
          <MultiSelect
            availableItems={productOptions}
            selectedItems={productKeys}
            onChange={handleProductsChange}
            placeholder={dict.product_placeholder}
            searchPlaceholder={dict.product_search}
            noSelectionLabel={dict.all_products_selected}
            mobileDrawerTitle={dict.product_label}
          />
        </Field>
      </div>
    </section>
  );
}
