import React from "react";
import styles from "./StatGroup.module.css";
import { cn } from "../../utils/cn";

export interface StatItem {
  id: string;
  label: React.ReactNode;
  value: React.ReactNode;
  note?: React.ReactNode;
  icon?: React.ReactNode;
  color?: string;
  featured?: boolean;
}

export interface StatGroupProps extends React.ComponentPropsWithRef<"dl"> {
  items: StatItem[];
  columns?: 2 | 3 | 4;
  variant?: "plain" | "accented";
}

export function StatGroup({
  items,
  columns = 4,
  variant = "plain",
  className,
  ref,
  ...props
}: StatGroupProps) {
  return (
    <dl
      ref={ref}
      className={cn(
        styles.statGroup,
        styles[`cols-${columns}`],
        styles[`variant-${variant}`],
        className
      )}
      {...props}>
      {items.map((item) => (
        <div
          key={item.id}
          data-featured={item.featured || undefined}
          style={
            variant === "accented" && !item.featured && item.color
              ? { borderInlineStartColor: item.color }
              : undefined
          }
          className={cn(styles.item, item.featured && styles.featured)}>
          <dt className={styles.label}>
            {item.icon && <span className={styles.icon}>{item.icon}</span>}
            <span>{item.label}</span>
          </dt>
          <dd className={styles.definition}>
            <strong
              className={styles.value}
              style={item.featured && item.color ? { color: item.color } : undefined}>
              {item.value}
            </strong>
            {item.note && <span className={styles.note}>{item.note}</span>}
          </dd>
        </div>
      ))}
    </dl>
  );
}
