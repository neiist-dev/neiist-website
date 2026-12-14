"use client";

import React from "react";
import styles from "./BarChart.module.css";
import { cn } from "../../utils/cn";
import { useControllableState } from "../../utils/useControllableState";

export interface BarChartItem {
  id: string;
  label: string;
  value: number;
  secondaryValue?: number;
  ariaLabel?: string;
}

export interface BarChartProps extends Omit<React.ComponentPropsWithRef<"div">, "onSelect"> {
  data: BarChartItem[];
  max?: number;
  maxLabels?: number;
  formatValue?: (_value: number) => string;
  color?: string;
  activeId?: string | null;
  onActiveChange?: (_id: string | null) => void;
  selectedId?: string | null;
  onSelect?: (_item: BarChartItem) => void;
  emptyMessage?: React.ReactNode;
}

export function BarChart({
  data,
  max,
  maxLabels = 10,
  formatValue = String,
  color,
  activeId,
  onActiveChange,
  selectedId = null,
  onSelect,
  emptyMessage = "No data.",
  className,
  ref,
  ...props
}: BarChartProps) {
  const [hoveredId, setHoveredId] = useControllableState<string | null>({
    prop: activeId,
    defaultProp: null,
    onChange: onActiveChange,
  });

  const computedMax =
    max ??
    Math.max(
      ...data.map((item) => Math.max(0, item.value) + Math.max(0, item.secondaryValue ?? 0)),
      0
    );

  const labelEvery = Math.max(1, Math.ceil(data.length / Math.max(1, maxLabels)));
  const isClickable = Boolean(onSelect);
  const isInspectable = Boolean(onActiveChange) || activeId !== undefined;
  const regionLabel = props["aria-label"] ?? (props["aria-labelledby"] ? undefined : "Bar chart");
  const colorStyle = color ? { backgroundColor: color } : undefined;

  if (data.length === 0) {
    return (
      <div ref={ref} className={cn(styles.barChart, className)} {...props}>
        <p className={styles.empty}>{emptyMessage}</p>
      </div>
    );
  }

  return (
    <div
      ref={ref}
      role="region"
      className={cn(styles.barChart, className)}
      {...props}
      aria-label={regionLabel}>
      <div className={styles.grid} aria-hidden="true">
        <span>{formatValue(computedMax)}</span>
        <span>{formatValue(Math.round(computedMax / 2))}</span>
        <span>{formatValue(0)}</span>
      </div>

      <ol
        className={styles.columns}
        data-has-selection={selectedId !== null || undefined}
        onMouseLeave={() => setHoveredId(null)}>
        {data.map((item, index) => {
          const primary = Math.max(0, item.value);
          const secondary = Math.max(0, item.secondaryValue ?? 0);
          const primaryPct = computedMax > 0 ? Math.min(100, (primary / computedMax) * 100) : 0;
          const secondaryPct =
            computedMax > 0 ? Math.min(100 - primaryPct, (secondary / computedMax) * 100) : 0;
          const isActive = hoveredId === item.id;
          const isSelected = selectedId === item.id;
          const itemLabel = item.ariaLabel ?? `${item.label}: ${formatValue(primary + secondary)}`;

          const barContent = (
            <>
              {secondary > 0 && (
                <span
                  className={styles.secondary}
                  style={{ blockSize: `${secondaryPct}%`, ...colorStyle }}
                />
              )}
              <span
                className={styles.primary}
                style={{ blockSize: `${primaryPct}%`, ...colorStyle }}
              />
            </>
          );

          return (
            <li key={item.id} className={styles.column}>
              {isClickable ? (
                <button
                  type="button"
                  className={cn(styles.bar, styles.clickable)}
                  data-active={isActive || undefined}
                  data-selected={isSelected || undefined}
                  aria-label={itemLabel}
                  aria-pressed={isSelected}
                  onMouseEnter={() => setHoveredId(item.id)}
                  onMouseLeave={() => setHoveredId(null)}
                  onFocus={() => setHoveredId(item.id)}
                  onBlur={() => setHoveredId(null)}
                  onClick={() => onSelect?.(item)}>
                  {barContent}
                </button>
              ) : (
                <div
                  className={styles.bar}
                  data-active={isActive || undefined}
                  data-selected={isSelected || undefined}
                  aria-label={itemLabel}
                  tabIndex={isInspectable ? 0 : undefined}
                  onMouseEnter={() => setHoveredId(item.id)}
                  onMouseLeave={() => setHoveredId(null)}
                  onFocus={isInspectable ? () => setHoveredId(item.id) : undefined}
                  onBlur={isInspectable ? () => setHoveredId(null) : undefined}>
                  {barContent}
                </div>
              )}
              <span className={styles.axisLabel} aria-hidden="true">
                {index % labelEvery === 0 ? item.label : ""}
              </span>
            </li>
          );
        })}
      </ol>
    </div>
  );
}
