import Image from "next/image";
import Link from "next/link";
import type { Dictionary } from "@/i18n/dictionaries";
import { FiArrowDown } from "react-icons/fi";
import { Heading, Text } from "@neiist/ui";
import tree from "@/assets/advent-of-code/tree.png";
import greeting from "@/assets/advent-of-code/FelizNatal.png";
import styles from "@/styles/components/advent-of-code/Hero.module.css";

interface HeroProps {
  dict: Dictionary["advent_of_code"];
  basePath: string;
}

export default function Hero({ dict, basePath }: HeroProps) {
  return (
    <section className={styles.hero}>
      <Heading level={1} className={styles.title}>
        {dict.title}
      </Heading>

      <div className={styles.content}>
        <div className={styles.description}>
          <Heading level={2}>{dict.about_title}</Heading>
          <Text size="md">{dict.about_text}</Text>
          <div className={styles.imageWrapper}>
            <Image
              src={greeting}
              alt={dict.greeting_alt}
              fill
              sizes="(max-width: 800px) 100vw, 66vw"
              className={styles.imageCover}
            />
          </div>
        </div>

        <aside className={styles.side}>
          <Heading level={2}>{dict.prizes_title}</Heading>
          {dict.prizes.map((prize) => (
            <Text key={prize} size="md">
              {prize}
            </Text>
          ))}
          <div className={styles.imageWrapper}>
            <Image
              src={tree}
              alt=""
              fill
              sizes="(max-width: 800px) 100vw, 33vw"
              className={styles.imageContain}
            />
          </div>
        </aside>
      </div>

      <Link href={`${basePath}/advent-of-code?join=1`} scroll={false} className={styles.signUp}>
        {dict.sign_up}
      </Link>

      <a href="#scoreboard" className={styles.arrowDown} aria-label={dict.scoreboard_label}>
        <FiArrowDown aria-hidden="true" />
      </a>
    </section>
  );
}
