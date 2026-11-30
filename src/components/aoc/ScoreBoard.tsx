"use client";

import { useState } from "react";
import { FaStar } from "react-icons/fa";
import { Badge, EmptyState, Heading, Table } from "@neiist/ui";
import type { Dictionary } from "@/i18n/dictionaries";
import styles from "@/styles/components/aoc/ScoreBoard.module.css";

type Entry = { id: number; rank: number; name: string; stars: number; points: number };
type SortKey = "stars" | "points";

export default function ScoreBoard({
  entries,
  dict,
  emptyText,
  error,
  loadingText,
}: {
  entries: Entry[];
  dict: Dictionary["advent_of_code"]["scoreboard"];
  emptyText: string;
  error?: string | null;
  loadingText?: string | null;
}) {
  const [sortKey, setSortKey] = useState<SortKey>("points");
  const [desc, setDesc] = useState(true);

  function toggleSort(key: SortKey) {
    if (key === sortKey) setDesc(!desc);
    else {
      setSortKey(key);
      setDesc(true);
    }
  }

  const sorted = [...entries].sort((a, b) => {
    const primary = sortKey === "points" ? b.points - a.points : b.stars - a.stars;
    const secondary = sortKey === "points" ? b.stars - a.stars : b.points - a.points;
    const order = primary || secondary;
    if (order !== 0) return desc ? order : -order;
    return a.id - b.id;
  });

  const arrow = (key: SortKey) => (key === sortKey ? (desc ? "↓" : "↑") : "↕");
  const ariaSort = (key: SortKey) =>
    key === sortKey ? (desc ? "descending" : "ascending") : "none";

  return (
    <section id="scoreboard" className={styles.section}>
      <Heading level={2} color="var(--aoc-accent)">
        {dict.title}
      </Heading>
      {error ? (
        <p role="alert">{error}</p>
      ) : loadingText ? (
        <p role="status">{loadingText}</p>
      ) : sorted.length === 0 ? (
        <EmptyState title={emptyText} />
      ) : (
        <Table responsive="scroll">
          <Table.Head>
            <Table.Row>
              <Table.HeaderCell data-align="center" className={styles.headerCell}>
                {dict.rank}
              </Table.HeaderCell>
              <Table.HeaderCell data-align="center" className={styles.headerCell}>
                {dict.name}
              </Table.HeaderCell>
              <Table.HeaderCell
                data-align="center"
                aria-sort={ariaSort("stars")}
                className={styles.headerCell}>
                <button
                  type="button"
                  onClick={() => toggleSort("stars")}
                  className={styles.sortBtn}>
                  {dict.stars} <span aria-hidden="true">{arrow("stars")}</span>
                </button>
              </Table.HeaderCell>
              <Table.HeaderCell
                data-align="center"
                aria-sort={ariaSort("points")}
                className={styles.headerCell}>
                <button
                  type="button"
                  onClick={() => toggleSort("points")}
                  className={styles.sortBtn}>
                  {dict.points} <span aria-hidden="true">{arrow("points")}</span>
                </button>
              </Table.HeaderCell>
            </Table.Row>
          </Table.Head>
          <Table.Body>
            {sorted.map((e) => (
              <Table.Row key={e.id}>
                <Table.Cell data-align="center" className={styles.rank}>
                  {e.rank}
                </Table.Cell>
                <Table.Cell data-align="center">{e.name}</Table.Cell>
                <Table.Cell data-align="center">
                  <span className={styles.stars}>
                    {e.stars} <FaStar className={styles.star} aria-hidden="true" />
                  </span>
                </Table.Cell>
                <Table.Cell data-align="center">
                  <Badge>{e.points}</Badge>
                </Table.Cell>
              </Table.Row>
            ))}
          </Table.Body>
        </Table>
      )}
    </section>
  );
}
