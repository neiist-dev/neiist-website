"use client";

import { useState } from "react";
import { FaCheck, FaChevronDown, FaHistory, FaStar } from "react-icons/fa";
import {
  Badge,
  Button,
  DataTable,
  DropdownMenu,
  EmptyState,
  Heading,
  type ColumnDef,
} from "@neiist/ui";
import type { Dictionary } from "@/i18n/dictionaries";
import styles from "@/styles/components/aoc/ScoreBoard.module.css";

type Entry = { id: number; rank: number; name: string; stars: number; points: number };
type SortKey = "stars" | "points";

export default function ScoreBoard({
  entriesByYear,
  currentYear,
  dict,
  emptyText,
}: {
  entriesByYear: Record<number, Entry[]>;
  currentYear: number;
  dict: Dictionary["advent_of_code"]["scoreboard"];
  emptyText: string;
}) {
  const [selectedYear, setSelectedYear] = useState<number>(currentYear);
  const [sortKey, setSortKey] = useState<SortKey>("points");
  const [sortDirection, setSortDirection] = useState<"asc" | "desc">("desc");

  const years = Object.keys(entriesByYear)
    .map(Number)
    .sort((a, b) => b - a);

  const entries = entriesByYear[selectedYear] ?? [];
  const dir = sortDirection === "desc" ? 1 : -1;
  const sorted = [...entries].sort((a, b) => {
    const primary = sortKey === "points" ? b.points - a.points : b.stars - a.stars;
    const secondary = sortKey === "points" ? b.stars - a.stars : b.points - a.points;
    const order = primary || secondary;
    if (order !== 0) return order * dir;
    return a.id - b.id;
  });

  const columns: ColumnDef<Entry>[] = [
    {
      id: "rank",
      header: dict.rank,
      align: "center",
      className: styles.rank,
      cell: (row) => row.rank,
    },
    {
      id: "name",
      header: dict.name,
      align: "center",
      cell: (row) => row.name,
    },
    {
      id: "stars",
      header: dict.stars,
      align: "center",
      sortable: true,
      cell: (row) => (
        <span className={styles.stars}>
          {row.stars} <FaStar className={styles.star} aria-hidden="true" />
        </span>
      ),
    },
    {
      id: "points",
      header: dict.points,
      align: "center",
      sortable: true,
      cell: (row) => <Badge>{row.points}</Badge>,
    },
  ];

  return (
    <section id="scoreboard" className={styles.section}>
      <div className={styles.header}>
        <Heading level={2} color="var(--aoc-accent)">
          {dict.title}
        </Heading>
        {years.length > 1 && (
          <DropdownMenu align="end">
            <DropdownMenu.Trigger>
              <Button
                type="button"
                variant="ghost"
                color="neutral"
                size="sm"
                aria-label={dict.year_label}>
                <FaHistory size={14} aria-hidden="true" />
                {selectedYear}
                <FaChevronDown size={12} aria-hidden="true" />
              </Button>
            </DropdownMenu.Trigger>
            <DropdownMenu.Content align="end" width="auto" mobileTitle={dict.year_label}>
              {years.map((year) => (
                <DropdownMenu.Item
                  key={year}
                  endIcon={
                    year === selectedYear ? <FaCheck size={12} aria-hidden="true" /> : undefined
                  }
                  onClick={() => setSelectedYear(year)}>
                  {year}
                </DropdownMenu.Item>
              ))}
            </DropdownMenu.Content>
          </DropdownMenu>
        )}
      </div>

      {sorted.length === 0 ? (
        <EmptyState title={emptyText} />
      ) : (
        <DataTable
          data={sorted}
          columns={columns}
          responsive="scroll"
          getRowId={(row) => String(row.id)}
          sortField={sortKey}
          sortDirection={sortDirection}
          onSortChange={(field, direction) => {
            if (field !== "stars" && field !== "points") return;
            if (field !== sortKey) {
              setSortKey(field);
              setSortDirection("desc");
            } else {
              setSortDirection(direction);
            }
          }}
        />
      )}
    </section>
  );
}
