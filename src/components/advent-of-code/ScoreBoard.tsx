"use client";

import { useState } from "react";
import { FaStar } from "react-icons/fa";
import { Badge, Heading, Table } from "@neiist/ui";
import styles from "@/styles/components/advent-of-code/ScoreBoard.module.css";

type Entry = { rank: number; name: string; stars: number; points: number };
type SortKey = "stars" | "points";

export default function ScoreBoard({
  entries,
  error,
  loadingText,
}: {
  entries: Entry[];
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

  const sorted = [...entries].sort((a, b) =>
    desc ? b[sortKey] - a[sortKey] : a[sortKey] - b[sortKey]
  );

  const arrow = (key: SortKey) => (key === sortKey ? (desc ? "↓" : "↑") : "↕");
  const ariaSort = (key: SortKey) =>
    key === sortKey ? (desc ? "descending" : "ascending") : "none";

  return (
    <section id="scoreboard" className={styles.section}>
      <Heading level={2} color="var(--scoreboard-accent)">
        Leader Board
      </Heading>
      {error ? (
        <p role="alert">{error}</p>
      ) : loadingText ? (
        <p role="status">{loadingText}</p>
      ) : (
        <Table responsive="scroll">
          <Table.Head>
            <Table.Row>
              <Table.HeaderCell data-align="center" className={styles.headerCell}>
                Rank
              </Table.HeaderCell>
              <Table.HeaderCell data-align="center" className={styles.headerCell}>
                Name
              </Table.HeaderCell>
              <Table.HeaderCell
                data-align="center"
                aria-sort={ariaSort("stars")}
                className={styles.headerCell}>
                <button
                  type="button"
                  onClick={() => toggleSort("stars")}
                  className={styles.sortBtn}>
                  Stars <span aria-hidden="true">{arrow("stars")}</span>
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
                  Points <span aria-hidden="true">{arrow("points")}</span>
                </button>
              </Table.HeaderCell>
            </Table.Row>
          </Table.Head>
          <Table.Body>
            {sorted.map((e) => (
              <Table.Row key={`${e.rank}-${e.name}`}>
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
