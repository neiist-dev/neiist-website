import React from "react";
import styles from "./BarList.module.css";
import { cn } from "../../utils/cn";

export interface BarListItem {
  id: string;
  label: React.ReactNode;
  leading?: React.ReactNode;
  value: number;
  secondaryValue?: number;
  formattedValue?: React.ReactNode;
  caption?: React.ReactNode;
  secondaryCaption?: React.ReactNode;
  note?: React.ReactNode;
  color?: string;
}

export interface BarListProps extends React.ComponentPropsWithRef<"div"> {
  data: BarListItem[];
  max?: number;
  emptyMessage?: React.ReactNode;
}

export function BarList({
  data,
  max,
  emptyMessage = "No data.",
  className,
  ref,
  ...props
}: BarListProps) {
  const computedMax =
    max ??
    Math.max(
      ...data.map((item) => Math.max(0, item.value) + Math.max(0, item.secondaryValue ?? 0)),
      0
    );

  return (
    <div ref={ref} className={cn(styles.barList, className)} {...props}>
      {data.length === 0 ? (
        <p className={styles.empty}>{emptyMessage}</p>
      ) : (
        <ul className={styles.list}>
          {data.map((item) => {
            const primary = Math.max(0, item.value);
            const secondary = Math.max(0, item.secondaryValue ?? 0);
            const primaryPct = computedMax > 0 ? Math.min(100, (primary / computedMax) * 100) : 0;
            const secondaryPct =
              computedMax > 0 ? Math.min(100 - primaryPct, (secondary / computedMax) * 100) : 0;
            const colorStyle = item.color ? { backgroundColor: item.color } : undefined;

            return (
              <li key={item.id} className={styles.row}>
                <div className={styles.rowHead}>
                  <span className={styles.label}>
                    {item.leading}
                    <span className={styles.labelText}>{item.label}</span>
                  </span>
                  <span className={styles.value}>{item.formattedValue ?? primary + secondary}</span>
                </div>

                <div className={styles.track}>
                  <span
                    className={styles.primaryFill}
                    style={{ inlineSize: `${primaryPct}%`, ...colorStyle }}
                  />
                  {secondary > 0 && (
                    <span
                      className={styles.secondaryFill}
                      style={{ inlineSize: `${secondaryPct}%`, ...colorStyle }}
                    />
                  )}
                </div>

                {(item.caption !== undefined || item.secondaryCaption !== undefined) && (
                  <div className={styles.rowFoot}>
                    <span>{item.caption}</span>
                    {item.secondaryCaption !== undefined && <span>{item.secondaryCaption}</span>}
                  </div>
                )}

                {item.note && <p className={styles.note}>{item.note}</p>}
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
