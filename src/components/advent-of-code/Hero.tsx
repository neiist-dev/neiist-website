import Link from "next/link";
import type { ReactNode } from "react";
import type { Dictionary } from "@/i18n/dictionaries";
import { FiArrowDown } from "react-icons/fi";
import { Heading, Text } from "@neiist/ui";
import styles from "@/styles/components/advent-of-code/Hero.module.css";

interface HeroProps {
  dict: Dictionary["advent_of_code"];
  basePath: string;
  tree: ReactNode;
}

export default function Hero({ dict, basePath, tree }: HeroProps) {
  return (
    <section className={styles.hero}>
      <Heading level={1} className={styles.title}>
        {dict.title}
      </Heading>

      <div className={styles.content}>
        <div className={styles.description}>
          <Text size="md">{dict.about_text}</Text>
        </div>

        <aside className={styles.side}>
          <Heading level={2}>{dict.prizes_title}</Heading>
          {dict.prizes.map((prize) => (
            <Text key={prize} size="md">
              {prize}
            </Text>
          ))}
        </aside>
      </div>

      <div className={styles.treeSlot}>{tree}</div>

      <Link href={`${basePath}/advent-of-code?join=1`} scroll={false} className={styles.signUp}>
        {dict.sign_up}
      </Link>

      <a href="#scoreboard" className={styles.arrowDown} aria-label={dict.scoreboard_label}>
        <FiArrowDown aria-hidden="true" />
      </a>
    </section>
  );
}
