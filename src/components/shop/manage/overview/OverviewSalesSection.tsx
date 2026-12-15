"use client";

import { useMemo, useState } from "react";
import { BarChart, BarList, Card, ColorSwatch, PillSelector, type BarListItem } from "@neiist/ui";
import type { Dictionary } from "@/i18n/dictionaries";
import type {
  OverviewBucketRow,
  OverviewOptionAggRow,
  OverviewPaymentBucketRow,
} from "@/lib/db/repositories/shop.repository";
import styles from "@/styles/components/shop/manage/overview/OverviewSalesSection.module.css";
import { formatMoney } from "@/utils/shop/moneyUtils";
import {
  formatCount,
  formatMetric,
  formatOverviewCampuses,
  formatOverviewChannels,
  formatOverviewOptions,
  formatOverviewPayments,
  type OverviewMetric,
  type OverviewRow,
} from "@/utils/shop/shopOverviewUtils";

interface OverviewSalesSectionProps {
  days: OverviewRow[];
  optionRows: OverviewOptionAggRow[];
  campuses: OverviewBucketRow[];
  payments: OverviewPaymentBucketRow[];
  channels: OverviewBucketRow[];
  paymentLabels: Record<string, string>;
  channelLabels: Record<string, string>;
  dict: Dictionary["shop_overview"];
}

function toBarListItems(
  rows: OverviewRow[],
  metric: OverviewMetric,
  dict: Dictionary["shop_overview"],
  options?: { notes?: Record<string, string>; showReceived?: boolean }
): BarListItem[] {
  const getTotal = (row: OverviewRow) => (metric === "amount" ? row.amount : row.units);
  const getPaid = (row: OverviewRow) => (metric === "amount" ? row.paidAmount : row.paidUnits);
  const getPending = (row: OverviewRow) =>
    metric === "amount" ? row.pendingAmount : row.pendingUnits;
  const grandTotal = rows.reduce((acc, row) => acc + getTotal(row), 0);

  return rows.map((row) => {
    const total = getTotal(row);
    const pending = getPending(row);
    const share = grandTotal > 0 ? Math.round((total / grandTotal) * 100) : 0;
    const shareText = dict.row_share.replace("{share}", String(share));

    return {
      id: row.key,
      label: row.label,
      leading: row.hex ? (
        <ColorSwatch color={row.hex} size="sm" ariaLabel={row.label} />
      ) : undefined,
      value: getPaid(row),
      secondaryValue: pending,
      formattedValue: formatMetric(total, metric),
      caption:
        options?.showReceived && row.paidAmount > 0
          ? dict.row_share_received
              .replace("{share}", shareText)
              .replace("{amount}", formatMoney(row.paidAmount))
          : shareText,
      secondaryCaption:
        pending > 0
          ? dict.row_pending.replace("{value}", formatMetric(pending, metric))
          : undefined,
      note: options?.notes?.[row.key],
      color: row.hex,
    };
  });
}

export default function OverviewSalesSection({
  days,
  optionRows,
  campuses,
  payments,
  channels,
  paymentLabels,
  channelLabels,
  dict,
}: OverviewSalesSectionProps) {
  const [metric, setMetric] = useState<OverviewMetric>("units");
  const [hoveredDayKey, setHoveredDayKey] = useState<string | null>(null);
  const [selectedDayKey, setSelectedDayKey] = useState<string | null>(null);

  const { filteredOptions, filteredCampuses, filteredPayments, paymentNotes, filteredChannels } =
    useMemo(() => {
      const paymentData = formatOverviewPayments(
        payments,
        paymentLabels,
        dict.no_payment,
        dict.fee_note,
        selectedDayKey
      );
      return {
        filteredOptions: formatOverviewOptions(optionRows, selectedDayKey),
        filteredCampuses: formatOverviewCampuses(campuses, dict.no_campus, selectedDayKey),
        filteredPayments: paymentData.rows,
        paymentNotes: paymentData.paymentNotes,
        filteredChannels: formatOverviewChannels(channels, channelLabels, selectedDayKey),
      };
    }, [
      selectedDayKey,
      campuses,
      channelLabels,
      channels,
      dict.fee_note,
      dict.no_campus,
      dict.no_payment,
      optionRows,
      paymentLabels,
      payments,
    ]);

  const getTotal = (day: OverviewRow) => (metric === "amount" ? day.amount : day.units);
  const getPaid = (day: OverviewRow) => (metric === "amount" ? day.paidAmount : day.paidUnits);
  const getPending = (day: OverviewRow) =>
    metric === "amount" ? day.pendingAmount : day.pendingUnits;
  const formatDayValue = (value: number) =>
    metric === "units"
      ? formatCount(value, dict.units_count_one, dict.units_count)
      : formatMetric(value, metric);

  const maxDay = Math.max(...days.map(getTotal), 0);
  const peakDay = days.reduce<OverviewRow | null>(
    (best, day) => (!best || getTotal(day) > getTotal(best) ? day : best),
    null
  );
  const describeDay = (day: OverviewRow) =>
    dict.daily_tooltip
      .replace("{day}", day.label)
      .replace("{value}", formatDayValue(getTotal(day)))
      .replace("{pending}", formatMetric(getPending(day), metric));

  const activeDay = days.find((day) => day.key === (hoveredDayKey ?? selectedDayKey));
  const chartDescription = activeDay
    ? describeDay(activeDay)
    : peakDay && maxDay > 0
      ? dict.daily_peak
          .replace("{day}", peakDay.label)
          .replace("{value}", formatDayValue(getTotal(peakDay)))
      : undefined;

  const allCards = [
    ...filteredOptions.map((group) => ({
      id: `opt-${group.key}`,
      title: group.name,
      items: toBarListItems(group.rows, metric, dict),
    })),
    {
      id: "campus",
      title: dict.section_campus,
      items: toBarListItems(filteredCampuses, metric, dict),
    },
    {
      id: "payment",
      title: dict.section_payment,
      items: toBarListItems(filteredPayments, metric, dict, {
        notes: paymentNotes,
        showReceived: true,
      }),
    },
    {
      id: "channel",
      title: dict.section_channel,
      items: toBarListItems(filteredChannels, metric, dict),
    },
  ];

  const tallCards = allCards.filter((card) => card.items.length >= 3);
  const shortCards = allCards.filter((card) => card.items.length < 3);

  return (
    <section className={styles.section}>
      <div className={styles.sectionHead}>
        <h2 className={styles.sectionTitle}>{dict.sales_section}</h2>
        <div className={styles.toolbar}>
          <ul className={styles.legend}>
            <li className={styles.legendPaid}>{dict.legend_paid}</li>
            <li className={styles.legendPending}>{dict.legend_pending}</li>
          </ul>
          <PillSelector
            size="sm"
            value={metric}
            onChange={(val) => setMetric(val as OverviewMetric)}
            options={[
              { id: "units", label: dict.metric_units },
              { id: "amount", label: dict.metric_amount },
            ]}
          />
        </div>
      </div>

      <Card>
        <Card.Header title={dict.daily_title} description={chartDescription} />
        <Card.Body>
          <BarChart
            activeId={hoveredDayKey}
            onActiveChange={setHoveredDayKey}
            selectedId={selectedDayKey}
            onSelect={(item) => setSelectedDayKey((prev) => (prev === item.id ? null : item.id))}
            formatValue={(val) => formatMetric(val, metric)}
            emptyMessage={dict.no_data}
            data={days.map((day) => ({
              id: day.key,
              label: day.label,
              value: getPaid(day),
              secondaryValue: getPending(day),
              ariaLabel: describeDay(day),
            }))}
          />
        </Card.Body>
      </Card>

      {[tallCards, shortCards]
        .filter((row) => row.length > 0)
        .map((row) => (
          <div key={row.map((card) => card.id).join("+")} className={styles.breakdownGrid}>
            {row.map((card) => (
              <Card key={card.id}>
                <Card.Header title={card.title} />
                <Card.Body>
                  <BarList data={card.items} emptyMessage={dict.no_data} />
                </Card.Body>
              </Card>
            ))}
          </div>
        ))}
    </section>
  );
}
