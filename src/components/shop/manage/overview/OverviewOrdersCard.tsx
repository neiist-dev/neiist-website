import { Card, SegmentedBar, StatGroup } from "@neiist/ui";
import type { Dictionary } from "@/i18n/dictionaries";
import styles from "@/styles/components/shop/manage/overview/OverviewFinanceCard.module.css";
import type { OrderStatus } from "@/types/shop/orderStatus";
import type { OverviewSummary } from "@/types/shop/overview";
import { formatCount, type OverviewRow } from "@/utils/shop/shopOverviewUtils";

interface OverviewOrdersCardProps {
  summary: OverviewSummary;
  statuses: OverviewRow[];
  dict: Dictionary["shop_overview"];
}

const STATUS_COLORS: Record<OrderStatus, string> = {
  pending: "var(--ui-warning)",
  paid: "var(--primary-colour)",
  ready: "var(--tertiary-colour)",
  delivered: "var(--ui-success)",
  cancelled: "var(--ui-neutral)",
};

export default function OverviewOrdersCard({ summary, statuses, dict }: OverviewOrdersCardProps) {
  const totalUnits = statuses.reduce((acc, row) => acc + row.units, 0);

  return (
    <Card>
      <Card.Header title={dict.orders_title} />
      <Card.Body className={styles.body}>
        <StatGroup
          variant="accented"
          columns={4}
          items={[
            {
              id: "total",
              label: dict.summary_total.replace(
                "{orders}",
                formatCount(summary.total.orders, dict.orders_count_one, dict.orders_count)
              ),
              value: summary.total.units,
              featured: true,
            },
            {
              id: "paid",
              label: dict.summary_paid,
              value: summary.paid.units,
              note: formatCount(summary.paid.orders, dict.orders_count_one, dict.orders_count),
              color: "var(--primary-colour)",
            },
            {
              id: "pending",
              label: dict.summary_pending,
              value: summary.pending.units,
              note: formatCount(summary.pending.orders, dict.orders_count_one, dict.orders_count),
              color: "var(--warning-colour)",
            },
            {
              id: "cancelled",
              label: dict.summary_cancelled,
              value: summary.cancelled.units,
              note: formatCount(summary.cancelled.orders, dict.orders_count_one, dict.orders_count),
              color: "var(--border-colour)",
            },
          ]}
        />

        <SegmentedBar
          size="sm"
          aria-label={dict.status_bar_label}
          data={statuses.map((row) => ({
            id: row.key,
            label: row.label,
            value: row.units,
            formattedValue: row.units,
            shareLabel: `${totalUnits > 0 ? Math.round((row.units / totalUnits) * 100) : 0}%`,
            color: STATUS_COLORS[row.key as OrderStatus] ?? "var(--primary-colour)",
            title: `${row.label}: ${row.units}`,
          }))}
        />
      </Card.Body>
    </Card>
  );
}
