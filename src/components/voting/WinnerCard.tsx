import Image from "next/image";
import { SessionResult, VotingType, isUserVotingType } from "@/types/voting";
import styles from "@/styles/components/voting/WinnerCard.module.css";
import { getFirstAndLastName } from "@/utils/userUtils";
import type { Dictionary } from "@/i18n/dictionaries";

interface WinnerCardProps {
  results: SessionResult[];
  sessionType?: VotingType;
  dict: Dictionary["voting"];
}

export default function WinnerCard({ results, sessionType, dict }: WinnerCardProps) {
  const nonZeroResults = results.filter((r) => r.voteCount > 0);

  if (nonZeroResults.length === 0) {
    return (
      <div className={styles.emptyState}>
        <p>{dict.no_votes_cast}</p>
      </div>
    );
  }

  let currentRank = 1;
  let lastVoteCount = -1;
  const rankedResults: Array<{ result: SessionResult; rank: number }> = [];
  for (let i = 0; i < nonZeroResults.length; i++) {
    const result = nonZeroResults[i];
    if (result.voteCount !== lastVoteCount) currentRank = i + 1;
    lastVoteCount = result.voteCount;
    if (currentRank > 3) break;
    rankedResults.push({ result, rank: currentRank });
  }

  const rankCounts = new Map<number, number>();
  for (const item of rankedResults) {
    rankCounts.set(item.rank, (rankCounts.get(item.rank) ?? 0) + 1);
  }
  const hasTopTie = Array.from(rankCounts.values()).some((count) => count > 1);
  const isUserType = isUserVotingType(sessionType);

  return (
    <div className={`${styles.resultsGrid} ${!hasTopTie ? styles.podiumOrder : ""}`}>
      {rankedResults.map(({ result, rank }) => {
        const displayName = isUserType
          ? getFirstAndLastName(result.nomineeName)
          : result.nomineeName;
        const photoSrc =
          result.nomineePhotoPath ||
          (isUserType ? result.nomineeUserPhoto || "/default_user.png" : null);
        const isTextOnly = !photoSrc;

        return (
          <div key={result.nomineeId} className={`${styles.card} ${styles[`rank${rank}`] || ""}`}>
            <div className={styles.imageCard}>
              <div className={styles.rankBadge}>
                {dict.rank_format.replace("{rank}", String(rank))}
              </div>

              {photoSrc ? (
                <Image src={photoSrc} alt={result.nomineeName} fill className={styles.image} />
              ) : (
                <div className={styles.textFront}>
                  <span className={styles.textFrontTitle}>{displayName}</span>
                </div>
              )}
            </div>

            <div className={styles.infoWrap}>
              {!isTextOnly && <h3 className={styles.name}>{displayName}</h3>}
              <p className={styles.votes}>
                {result.voteCount} {result.voteCount === 1 ? dict.vote_singular : dict.vote_plural}
              </p>
            </div>
          </div>
        );
      })}
    </div>
  );
}
