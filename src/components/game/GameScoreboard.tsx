"use client";

import { useState } from "react";
import { FaTrophy } from "react-icons/fa";
import { Button, EmptyState, Modal, Text, cn } from "@neiist/ui";
import type { Dictionary } from "@/i18n/dictionaries";
import type { GameScoreEntry } from "@/types/game";
import styles from "@/styles/components/game/GameScoreboard.module.css";

interface GameScoreboardProps {
  entries: GameScoreEntry[];
  dict: Dictionary["game"];
  collapsible?: boolean;
}

export default function GameScoreboard({
  entries,
  dict,
  collapsible = false,
}: GameScoreboardProps) {
  const [open, setOpen] = useState(false);

  const list = (
    <ol className={cn(styles.list, collapsible && styles.board)}>
      {entries.map((entry, idx) => (
        <li
          key={`${entry.name}-${entry.score}`}
          className={cn(
            styles.row,
            collapsible && styles.modalRow,
            collapsible && idx === 0 && styles.rowFirst
          )}>
          <span className={cn(styles.rank, idx === 0 && styles.rankFirst)}>#{idx + 1}</span>
          <span className={styles.name}>{entry.name}</span>
          <span>{entry.score}</span>
        </li>
      ))}
    </ol>
  );

  if (!collapsible) {
    return (
      <section
        className={cn(styles.board, styles.panel)}
        aria-label={dict.leaderboard_title}
        onMouseDown={(e) => e.stopPropagation()}
        onTouchStart={(e) => e.stopPropagation()}>
        {entries.length > 0 ? (
          list
        ) : (
          <Text size="sm" variant="muted">
            {dict.leaderboard_empty}
          </Text>
        )}
      </section>
    );
  }

  return (
    <>
      <Button
        variant="ghost"
        color="neutral"
        size="sm"
        shape="pill"
        className={styles.trigger}
        onClick={() => setOpen(true)}
        aria-label={dict.leaderboard_label}>
        <FaTrophy className={styles.icon} aria-hidden="true" />
        {dict.leaderboard_trigger}
      </Button>

      <Modal
        open={open}
        onClose={() => setOpen(false)}
        size="sm"
        title={dict.leaderboard_title}
        closeLabel={dict.leaderboard_close}>
        {entries.length > 0 ? (
          list
        ) : (
          <EmptyState icon={<FaTrophy aria-hidden="true" />} title={dict.leaderboard_empty} />
        )}
      </Modal>
    </>
  );
}
