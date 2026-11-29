import { Suspense } from "react";
import { connection } from "next/server";
import Hero from "@/components/advent-of-code/Hero";
import JoinModal from "@/components/advent-of-code/JoinModal";
import ScoreBoard from "@/components/advent-of-code/ScoreBoard";
import { AocError, getLeaderboard, YEAR, type AocErrorKind } from "@/lib/aoc";
import { requireUser } from "@/lib/auth";
import { getDictionary, type Dictionary } from "@/i18n/dictionaries";
import { defaultLocale, isValidLocale, LocaleParams } from "@/i18n/i18n-config";

// The page reads params at the top level, so it can't be an instant navigation.
// The leaderboard itself streams in through <Suspense> (see <Leaderboard>).
export const instant = false;

type SearchParams = Promise<{ [key: string]: string | string[] | undefined }>;

// Fetch/parse/cache failures become an error state instead of breaking the page.
async function loadEntries(): Promise<{
  entries: { rank: number; name: string; stars: number; points: number }[];
  errorKind: AocErrorKind | "unknown" | null;
}> {
  // Opt out of prerendering: the data comes from Redis (15 min cache), not from the build
  await connection();

  try {
    const members = await getLeaderboard();
    const entries = members.map((member, index) => ({
      rank: index + 1,
      name: member.name,
      stars: member.stars,
      points: member.score,
    }));
    return { entries, errorKind: null };
  } catch (error) {
    console.error("[aoc]", error);
    return { entries: [], errorKind: error instanceof AocError ? error.kind : "unknown" };
  }
}

// Loads the leaderboard on the server; the page shell does not wait for it
async function Leaderboard({ dict }: { dict: Dictionary["advent_of_code"] }) {
  const { entries, errorKind } = await loadEntries();
  const error = errorKind ? dict.error[errorKind] : null;

  return <ScoreBoard entries={entries} error={error} />;
}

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
      <Suspense fallback={<ScoreBoard entries={[]} loadingText={dict.advent_of_code.loading} />}>
        <Leaderboard dict={dict.advent_of_code} />
      </Suspense>
      <Suspense fallback={null}>
        <JoinGate locale={locale} dict={dict.advent_of_code.join} searchParams={searchParams} />
      </Suspense>
    </>
  );
}
