import { Suspense } from "react";
import { cacheLife, cacheTag } from "next/cache";
import { FaGift, FaTrophy, FaTshirt } from "react-icons/fa";
import { Badge, Card, ColorfulText, Heading, Stack, Text } from "@neiist/ui";
import GlobalLoading from "@/app/loading";
import ScoreBoard from "@/components/aoc/ScoreBoard";
import Tree from "@/components/aoc/Tree";
import AocJoinOverlay from "@/components/aoc/AocJoinOverlay";
import { rowStates } from "@/lib/aoc/aggregate";
import {
  DEFAULT_DAYS,
  getActiveAocActivity,
  getAocSignupState,
  getCurrentAocYear,
} from "@/lib/aoc/leaderboard";
import { getLeaderboardFromDb, getSignedUpAocUsers } from "@/lib/db/repositories/aoc.repository";
import { getDictionary } from "@/i18n/dictionaries";
import { defaultLocale, isValidLocale, locales, type LocaleParams } from "@/i18n/i18n-config";
import styles from "@/styles/pages/Aoc.module.css";

export function generateStaticParams() {
  return locales.map((locale) => ({ locale }));
}

const PRIZE_STYLES = [
  {
    icon: FaTrophy,
    iconClass: styles.prizeIconGold,
    badgeVariant: "primary" as const,
    badgeClass: styles.badgeFirst,
  },
  { icon: FaGift, iconClass: styles.prizeIconSilver, badgeVariant: "primary" as const },
  { icon: FaTshirt, iconClass: styles.prizeIconBronze, badgeVariant: "secondary" as const },
];

async function getCachedAocData() {
  "use cache";
  cacheLife("minutes");
  cacheTag("aoc", "activities");

  const year = getCurrentAocYear();
  const [activity, members, signedUpUsers] = await Promise.all([
    getActiveAocActivity(year).catch((err) => {
      console.error("[aoc] Failed to load active AoC activity:", err);
      return null;
    }),
    getLeaderboardFromDb(year).catch((err) => {
      console.error("[aoc] Failed to load AoC leaderboard from DB:", err);
      return [];
    }),
    getSignedUpAocUsers(year).catch((err) => {
      console.error("[aoc] Failed to load signed-up AoC users:", err);
      return [];
    }),
  ]);

  return {
    year,
    signupState: getAocSignupState(activity),
    members,
    numDays: members[0]?.days.length || DEFAULT_DAYS,
    signedUpUsers,
  };
}

async function AocContent({ params }: { params: LocaleParams }) {
  const { locale: rawLocale } = await params;
  const locale = isValidLocale(rawLocale) ? rawLocale : defaultLocale;
  const dict = getDictionary(locale).advent_of_code;

  const { year, signupState, members, numDays, signedUpUsers } = await getCachedAocData();

  const memberById = new Map(members.map((member) => [member.id, member]));
  const entries = signedUpUsers
    .map((user) => {
      const live = memberById.get(user.aocId);
      return {
        id: user.aocId,
        name: live?.name || user.aocName || `anonymous #${user.aocId}`,
        stars: live?.stars ?? 0,
        points: live?.score ?? 0,
      };
    })
    .sort((a, b) => b.points - a.points || b.stars - a.stars || a.id - b.id)
    .map((entry, index) => ({ ...entry, rank: index + 1 }));

  return (
    <div className={styles.page}>
      <section className={styles.hero}>
        <ColorfulText as="h1" text={dict.title} className={styles.title} />
        <Stack gap="sm" className={styles.about}>
          {dict.about_paragraphs.map((paragraph) => (
            <Text key={paragraph} size="md" className={styles.lead}>
              {paragraph}
            </Text>
          ))}
        </Stack>

        <div className={styles.treeCol}>
          <Tree lit={rowStates(members, numDays)} dict={dict.tree} />
          <AocJoinOverlay
            dict={dict.join}
            signUpLabel={dict.sign_up}
            signedUpLabel={dict.signed_up}
            comingSoonLabel={dict.coming_soon}
            signupsClosedLabel={dict.signups_closed}
            scoreboardLabel={dict.scoreboard_label}
            signupState={signupState}
            year={year}
          />
        </div>

        <div className={styles.prizesCol}>
          <Heading level={2} className={styles.prizesTitle}>
            {dict.prizes_title}
          </Heading>
          <div className={styles.prizesBento}>
            {dict.prizes.map((prize, index) => {
              const style = PRIZE_STYLES[index] ?? PRIZE_STYLES[2];
              const Icon = style.icon;
              return (
                <Card
                  key={prize.rank}
                  variant="elevated"
                  className={
                    index === 0 ? `${styles.prizeCard} ${styles.prizeFeatured}` : styles.prizeCard
                  }>
                  <div className={styles.prizeHeader}>
                    <Badge variant={style.badgeVariant} className={style.badgeClass}>
                      {prize.rank}
                    </Badge>
                    <Icon className={style.iconClass} aria-hidden="true" />
                  </div>
                  <Heading level={4} className={styles.prizeTitle}>
                    {prize.title}
                  </Heading>
                  <Text size="sm" variant="muted" className={styles.prizeDetail}>
                    {prize.detail}
                  </Text>
                </Card>
              );
            })}
          </div>
        </div>
      </section>

      <ScoreBoard entries={entries} dict={dict.scoreboard} emptyText={dict.empty} />
    </div>
  );
}

export default function AdventOfCodePage({ params }: { params: LocaleParams }) {
  return (
    <Suspense fallback={<GlobalLoading />}>
      <AocContent params={params} />
    </Suspense>
  );
}
