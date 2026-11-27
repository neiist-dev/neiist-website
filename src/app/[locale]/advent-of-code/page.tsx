import Hero from "@/components/advent-of-code/Hero";
import ScoreBoard from "@/components/advent-of-code/ScoreBoard";
import { getDictionary } from "@/i18n/dictionaries";
import { defaultLocale, isValidLocale, LocaleParams } from "@/i18n/i18n-config";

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

export default async function AdventOfCodePage({ params }: { params: LocaleParams }) {
  const { locale: rawLocale } = await params;
  const locale = isValidLocale(rawLocale) ? rawLocale : defaultLocale;
  const dict = getDictionary(locale);

  return (
    <>
      <Hero dict={dict.advent_of_code} basePath={`/${locale}`} />
      <ScoreBoard entries={mockLeaderboard} />
    </>
  );
}
