import { Suspense } from "react";
import JoinInstructions from "@/components/advent-of-code/JoinInstructions";
import { requireUser } from "@/lib/auth";
import { YEAR } from "@/lib/aoc";
import { getDictionary } from "@/i18n/dictionaries";
import { defaultLocale, isValidLocale, LocaleParams } from "@/i18n/i18n-config";
import GlobalLoading from "@/app/loading";

async function JoinContent({ params }: { params: LocaleParams }) {
  await requireUser();

  const { locale: rawLocale } = await params;
  const locale = isValidLocale(rawLocale) ? rawLocale : defaultLocale;
  const dict = getDictionary(locale).advent_of_code.join;

  // TODO(confirm): replace with the team's real key. Read on the server only, after the session check.
  const joinCode = process.env.AOC_JOIN_CODE?.trim() || null;

  return (
    <JoinInstructions
      dict={dict}
      joinCode={joinCode}
      aocUrl={`https://adventofcode.com/${YEAR}/auth/login`}
      backHref={`/${locale}/advent-of-code`}
    />
  );
}

export default function AdventOfCodeJoinPage({ params }: { params: LocaleParams }) {
  return (
    <Suspense fallback={<GlobalLoading />}>
      <JoinContent params={params} />
    </Suspense>
  );
}
