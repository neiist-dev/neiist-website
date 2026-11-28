import { Suspense } from "react";
import Hero from "@/components/advent-of-code/Hero";
import JoinModal from "@/components/advent-of-code/JoinModal";
import ScoreBoard from "@/components/advent-of-code/ScoreBoard";
import { YEAR } from "@/lib/aoc";
import { requireUser } from "@/lib/auth";
import { getDictionary, type Dictionary } from "@/i18n/dictionaries";
import { defaultLocale, isValidLocale, LocaleParams } from "@/i18n/i18n-config";

// The page reads params and searchParams at the top level, so it can't be an instant navigation.
// TODO(confirm): revisit when the leaderboard streams in (Part 5).
export const instant = false;

const mockLeaderboard = [
  { rank: 1, name: "MiguelR", stars: 11, points: 1920 },
  { rank: 2, name: "ÍrisE", stars: 6, points: 1750 },
  { rank: 3, name: "Random 1", stars: 6, points: 1600 },
  { rank: 4, name: "Random 2", stars: 5, points: 1410 },
  { rank: 5, name: "Random 3", stars: 4, points: 1400 },
  { rank: 6, name: "Random 4", stars: 4, points: 1400 },
  { rank: 7, name: "Random 5", stars: 4, points: 1400 },
  { rank: 8, name: "Random 6", stars: 4, points: 1400 },
  { rank: 9, name: "Random 7", stars: 4, points: 1400 },
];

type SearchParams = Promise<{ [key: string]: string | string[] | undefined }>;

// Renders the sign-up modal only when the URL has ?join=1 and the user is logged in
async function JoinGate({
  locale,
  dict,
  searchParams,
}: {
  locale: string;
  dict: Dictionary["advent_of_code"]["join"];
  searchParams: SearchParams;
}) {
  const { join } = await searchParams;
  if (join !== "1") return null;

  // Anonymous users go to the Fénix login and come back here with the modal open
  const returnUrl = encodeURIComponent(`/${locale}/advent-of-code?join=1`);
  await requireUser(`/api/auth/login?returnUrl=${returnUrl}`);

  // TODO: replace with the team's real key. Read on the server only, after the session check.
  const joinCode = process.env.AOC_JOIN_CODE?.trim() || null;

  return (
    <JoinModal
      dict={dict}
      joinCode={joinCode}
      aocUrl={`https://adventofcode.com/${YEAR}/auth/login`}
    />
  );
}

export default async function AdventOfCodePage({
  params,
  searchParams,
}: {
  params: LocaleParams;
  searchParams: SearchParams;
}) {
  const { locale: rawLocale } = await params;
  const locale = isValidLocale(rawLocale) ? rawLocale : defaultLocale;
  const dict = getDictionary(locale);

  return (
    <>
      <Hero dict={dict.advent_of_code} basePath={`/${locale}`} />
      <ScoreBoard entries={mockLeaderboard} />
      <Suspense fallback={null}>
        <JoinGate locale={locale} dict={dict.advent_of_code.join} searchParams={searchParams} />
      </Suspense>
    </>
  );
}
