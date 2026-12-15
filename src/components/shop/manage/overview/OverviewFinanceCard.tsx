"use client";

import { useEffect } from "react";
import { Alert, Card, SegmentedBar, StatGroup } from "@neiist/ui";
import type { Dictionary } from "@/i18n/dictionaries";
import styles from "@/styles/components/shop/manage/overview/OverviewFinanceCard.module.css";
import type { OverviewFinance } from "@/types/shop/overview";
import { formatMoney } from "@/utils/shop/moneyUtils";
import { formatCount } from "@/utils/shop/shopOverviewUtils";

interface OverviewFinanceCardProps {
  finance: OverviewFinance;
  pendingUnits: number;
  dict: Dictionary["shop_overview"];
}

function formatMargin(margin: number | null): string {
  return margin === null ? "—" : `${Math.round(margin * 100)}%`;
}

export default function OverviewFinanceCard({
  finance,
  pendingUnits,
  dict,
}: OverviewFinanceCardProps) {
  const { expected, paid } = finance;
  const isLoss = expected.profit < 0;

  useEffect(() => {
    if (finance.missingCost.length === 0) return;
    const id = Alert.warning(
      dict.finance_missing_cost_short.replace("{count}", String(finance.missingCost.length)),
      {
        description: finance.missingCost.map((product) => product.name).join(", "),
        duration: Infinity,
      }
    );
    return () => {
      Alert.dismiss(id);
    };
  }, [dict.finance_missing_cost_short, finance.missingCost]);

  const flowSegments = [
    {
      id: "profit",
      label: dict.flow_profit,
      value: Math.max(expected.profit, 0),
      color: "var(--ui-success)",
    },
    {
      id: "cost",
      label: dict.flow_cost,
      value: expected.cost,
      color: "var(--primary-colour)",
    },
    {
      id: "fees",
      label: dict.flow_fees,
      value: expected.fees,
      color: "var(--ui-warning)",
    },
    {
      id: "discounts",
      label: dict.flow_discounts,
      value: expected.discounts,
      color: "var(--tertiary-colour)",
    },
  ];

  const flowTotal = flowSegments.reduce((acc, seg) => acc + seg.value, 0);

  return (
    <Card>
      <Card.Body className={styles.body}>
        <StatGroup
          variant="accented"
          columns={4}
          items={[
            {
              id: "expected-profit",
              label: dict.finance_expected_profit,
              value: formatMoney(expected.profit),
              note: dict.finance_margin.replace("{margin}", formatMargin(expected.margin)),
              color: isLoss ? "var(--ui-danger)" : "var(--ui-success)",
              featured: true,
            },
            {
              id: "received",
              label: dict.finance_received,
              value: formatMoney(paid.net),
              note: formatCount(paid.units, dict.units_count_one, dict.units_count),
              color: "var(--primary-colour)",
            },
            {
              id: "to-receive",
              label: dict.finance_to_receive,
              value: formatMoney(finance.pendingNet),
              note: formatCount(pendingUnits, dict.units_count_one, dict.units_count),
              color: "var(--ui-warning)",
            },
            {
              id: "profit-so-far",
              label: dict.finance_profit_so_far,
              value: formatMoney(paid.profit),
              note: dict.finance_margin.replace("{margin}", formatMargin(paid.margin)),
              color: "var(--ui-success)",
            },
          ]}
        />

        <SegmentedBar
          title={dict.flow_title}
          subtitle={dict.flow_subtitle.replace("{gross}", formatMoney(expected.gross))}
          aria-label={dict.flow_title}
          data={flowSegments.map((seg) => ({
            id: seg.id,
            label: seg.label,
            value: seg.value,
            formattedValue: formatMoney(seg.value),
            shareLabel: `${flowTotal > 0 ? Math.round((seg.value / flowTotal) * 100) : 0}%`,
            color: seg.color,
            title: `${seg.label}: ${formatMoney(seg.value)}`,
          }))}
        />
      </Card.Body>
    </Card>
  );
}
