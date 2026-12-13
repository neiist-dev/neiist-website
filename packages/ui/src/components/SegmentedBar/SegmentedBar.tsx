import React from "react";
import styles from "./SegmentedBar.module.css";
import { cn } from "../../utils/cn";

export interface SegmentedBarItem {
  id: string;
  label: React.ReactNode;
  value: number;
  formattedValue?: React.ReactNode;
  shareLabel?: React.ReactNode;
  color?: string;
  title?: string;
}

export interface SegmentedBarProps extends Omit<React.ComponentPropsWithRef<"div">, "title"> {
  data: SegmentedBarItem[];
  title?: React.ReactNode;
  subtitle?: React.ReactNode;
  size?: "sm" | "md";
  showLegend?: boolean;
  emptyMessage?: React.ReactNode;
}

export function SegmentedBar({
  data,
  title,
  subtitle,
  size = "md",
  showLegend = true,
  emptyMessage = "No data.",
  className,
  ref,
  ...props
}: SegmentedBarProps) {
  const total = data.reduce((acc, seg) => acc + Math.max(0, seg.value), 0);
  const trackLabel = props["aria-label"] ?? "Distribution";

  return (
    <div
      ref={ref}
      className={cn(styles.segmentedBar, styles[`size-${size}`], className)}
      {...props}>
      {(title || subtitle) && (
        <div className={styles.header}>
          {title && <span className={styles.title}>{title}</span>}
          {subtitle && <span className={styles.subtitle}>{subtitle}</span>}
        </div>
      )}

      {total <= 0 ? (
        <p className={styles.empty}>{emptyMessage}</p>
      ) : (
        <>
          <div className={styles.track} role="img" aria-label={trackLabel}>
            {data
              .filter((segment) => segment.value > 0)
              .map((segment) => (
                <span
                  key={segment.id}
                  title={segment.title}
                  className={styles.segment}
                  style={{
                    flexGrow: segment.value,
                    ...(segment.color ? { backgroundColor: segment.color } : {}),
                  }}
                />
              ))}
          </div>

          {showLegend && (
            <ul className={styles.legend}>
              {data.map((segment) => (
                <li key={segment.id} className={styles.legendItem}>
                  <span
                    className={styles.dot}
                    style={segment.color ? { backgroundColor: segment.color } : undefined}
                    aria-hidden="true"
                  />
                  <span className={styles.legendLabel}>{segment.label}</span>
                  {segment.formattedValue !== undefined && (
                    <strong className={styles.legendValue}>{segment.formattedValue}</strong>
                  )}
                  {segment.shareLabel !== undefined && (
                    <span className={styles.legendShare}>{segment.shareLabel}</span>
                  )}
                </li>
              ))}
            </ul>
          )}
        </>
      )}
    </div>
  );
}
