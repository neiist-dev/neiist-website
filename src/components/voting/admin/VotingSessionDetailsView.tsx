"use client";

import { useState, useMemo } from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import {
  VotingSession,
  SessionResult,
  VotingNominee,
  VOTING_STATUS,
  formatVotingDateRange,
  getVotingActionConfirmMessage,
  isUserVotingType,
} from "@/types/voting";
import {
  DataTable,
  ColumnDef,
  Badge,
  Button,
  Modal,
  Progress,
  ColorfulText,
  ConfirmDialog,
  Alert,
} from "@neiist/ui";
import { FaArrowLeft } from "react-icons/fa";
import { FiDownload, FiPlay, FiEye, FiEyeOff } from "react-icons/fi";
import ReactMarkdown from "react-markdown";
import {
  startVotingAction,
  finishVotingAction,
  togglePublishResultsAction,
} from "@/actions/admin/voting";
import type { Dictionary } from "@/i18n/dictionaries";
import { useUser } from "@/context/UserContext";
import styles from "@/styles/components/voting/admin/VotingSessionDetailsView.module.css";

interface VotingSessionDetailsViewProps {
  session: VotingSession;
  results: SessionResult[];
  nominees: VotingNominee[];
  dict: Dictionary["voting_management"];
  locale?: string;
}

export default function VotingSessionDetailsView({
  session,
  results,
  nominees,
  dict,
  locale = "pt",
}: VotingSessionDetailsViewProps) {
  const { hasPermission } = useUser();
  const canWrite = hasPermission("voting:write");
  const router = useRouter();
  const [pendingAction, setPendingAction] = useState<"start" | "finish" | null>(null);
  const [selectedNominee, setSelectedNominee] = useState<VotingNominee | null>(null);

  const handleConfirmAction = async () => {
    if (!pendingAction) return;
    const type = pendingAction;
    setPendingAction(null);

    try {
      if (type === "start") await startVotingAction(session.id);
      else await finishVotingAction(session.id);

      Alert.success(dict.details[`${type}_success`]);
      router.refresh();
    } catch (err) {
      Alert.error(err instanceof Error ? err.message : dict.details[`${type}_error`] || "Erro");
    }
  };

  const handleTogglePublish = async () => {
    const nextState = !session.showResults;
    try {
      await togglePublishResultsAction(session.id, nextState);
      Alert.success(nextState ? dict.details.publish_success : dict.details.hide_success);
      router.refresh();
    } catch (err) {
      Alert.error(err instanceof Error ? err.message : dict.details.toggle_publish_error);
    }
  };

  const totalVoters = session.totalVotes;

  const combinedResults = useMemo<SessionResult[]>(() => {
    const resultsMap = new Map(results.map((r) => [r.nomineeId, r]));
    const nomineesMap = new Map(nominees.map((n) => [n.id, n]));
    const allIds = new Set([...nominees.map((n) => n.id), ...results.map((r) => r.nomineeId)]);

    const list: SessionResult[] = Array.from(allIds).map((id) => {
      const res = resultsMap.get(id);
      const nom = nomineesMap.get(id);
      return {
        nomineeId: id,
        nomineeName: nom?.name || res?.nomineeName || id,
        nomineePhotoPath: nom?.photoPath ?? res?.nomineePhotoPath ?? null,
        nomineeUserPhoto: nom?.userPhoto ?? res?.nomineeUserPhoto,
        description: nom?.description ?? res?.description ?? null,
        voteCount: res ? res.voteCount : 0,
      };
    });
    return list.sort(
      (a, b) =>
        b.voteCount - a.voteCount ||
        a.nomineeName.localeCompare(b.nomineeName) ||
        a.nomineeId.localeCompare(b.nomineeId)
    );
  }, [results, nominees]);

  const columns = useMemo<ColumnDef<SessionResult>[]>(
    () => [
      {
        id: "rank",
        header: dict.details.rank,
        dataLabel: dict.details.rank,
        width: 80,
        cell: (_row) => {
          const rank = combinedResults.filter((r) => r.voteCount > _row.voteCount).length + 1;
          const formattedRank = locale === "en" ? `#${rank}` : `${rank}º`;
          return <span className={styles.rankCell}>{formattedRank}</span>;
        },
      },
      {
        id: "nominee",
        header: dict.details.option_name,
        dataLabel: dict.details.option_name,
        isCardHeader: true,
        cell: (row) => {
          const isUserType = isUserVotingType(session.type);
          const photoUrl = isUserType
            ? (row.nomineeUserPhoto ?? `/api/user/photo/${row.nomineeId}`)
            : row.nomineePhotoPath || "/default_user.png";
          return (
            <div className={styles.nomineeCell}>
              <Image
                src={photoUrl}
                alt={row.nomineeName}
                width={44}
                height={44}
                className={styles.nomineePhoto}
              />
              <div className={styles.nomineeInfo}>
                <span className={styles.nomineeName}>{row.nomineeName}</span>
                {isUserType && <span className={styles.nomineeId}>{row.nomineeId}</span>}
              </div>
            </div>
          );
        },
      },
      {
        id: "description",
        header: dict.form.option_desc,
        dataLabel: dict.form.option_desc,
        cell: (row) => <span className={styles.descriptionCell}>{row.description || "—"}</span>,
      },
      {
        id: "votes",
        header: dict.table.voters,
        dataLabel: dict.table.voters,
        width: 120,
        cell: (row) => (
          <span className={styles.votesCell}>
            {row.voteCount} {dict.details.votes}
          </span>
        ),
      },
      {
        id: "percentage",
        header: dict.details.percentage,
        dataLabel: dict.details.percentage,
        cell: (row) => {
          const pct = totalVoters > 0 ? (row.voteCount / totalVoters) * 100 : 0;
          return (
            <div className={styles.percentageCell}>
              <Progress value={pct} max={100} />
              <span className={styles.percentageText}>{pct.toFixed(1)}%</span>
            </div>
          );
        },
      },
    ],
    [
      combinedResults,
      dict.details.option_name,
      dict.details.percentage,
      dict.details.rank,
      dict.details.votes,
      dict.form.option_desc,
      dict.table.voters,
      locale,
      session.type,
      totalVoters,
    ]
  );

  return (
    <div className={styles.container}>
      <Button
        type="button"
        variant="ghost"
        color="neutral"
        className={styles.backBtn}
        onClick={() => router.push(`/${locale}/voting/manage`)}>
        <FaArrowLeft /> {dict.details.back_to_manage}
      </Button>

      <header className={styles.header}>
        <div className={styles.titleArea}>
          <div className={styles.titleRow}>
            <ColorfulText as="h1" text={session.name} className={styles.title} />
            <div className={styles.badges}>
              <Badge
                variant={
                  session.status === VOTING_STATUS.VOTING
                    ? "primary"
                    : session.status === VOTING_STATUS.FINISHED
                      ? "danger"
                      : "outline"
                }>
                {dict.statuses[session.status]}
              </Badge>
            </div>
          </div>

          {session.description && (
            <div className={styles.description}>
              <ReactMarkdown
                components={{
                  a: ({ ...props }) => <a {...props} target="_blank" rel="noopener noreferrer" />,
                }}>
                {session.description}
              </ReactMarkdown>
            </div>
          )}

          <span className={styles.period}>
            {formatVotingDateRange(session.startAt, session.endAt, locale)}
          </span>
        </div>

        <div className={styles.actionsToolbar}>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => window.open(`/api/voting/${session.id}/export`, "_blank")}>
            <FiDownload size={14} />
            {dict.details.export_excel}
          </Button>

          {canWrite && session.status === VOTING_STATUS.IDLE && (
            <Button
              type="button"
              variant="primary"
              size="sm"
              onClick={() => setPendingAction("start")}>
              <FiPlay size={14} />
              {dict.details.start_action}
            </Button>
          )}

          {canWrite && session.status === VOTING_STATUS.VOTING && (
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setPendingAction("finish")}>
              {dict.details.finish_action}
            </Button>
          )}

          {canWrite && session.status === VOTING_STATUS.FINISHED && (
            <Button type="button" variant="outline" size="sm" onClick={handleTogglePublish}>
              {session.showResults ? <FiEyeOff size={14} /> : <FiEye size={14} />}
              {session.showResults ? dict.details.hide_results : dict.details.publish_results}
            </Button>
          )}
        </div>
      </header>

      <section className={styles.metricsGrid}>
        <div className={styles.metricCard}>
          <span className={styles.metricLabel}>{dict.table.voters}</span>
          <span className={styles.metricValue}>{totalVoters}</span>
        </div>
        <div className={styles.metricCard}>
          <span className={styles.metricLabel}>{dict.details.total_options}</span>
          <span className={styles.metricValue}>{combinedResults.length}</span>
        </div>
      </section>

      <section className={styles.resultsSection}>
        <div className={styles.resultsHeader}>
          <h2 className={styles.resultsTitle}>
            {dict.details.results_table}
            {session.status === VOTING_STATUS.VOTING ? ` (${dict.details.live})` : ""}
          </h2>
        </div>

        <DataTable
          data={combinedResults}
          columns={columns}
          getRowId={(row) => row.nomineeId}
          emptyMessage={dict.details.no_votes}
          responsive="cards"
          onRowClick={
            !isUserVotingType(session.type)
              ? (row) => {
                  const nom = nominees.find((n) => n.id === row.nomineeId);
                  const hasDetails = Boolean(
                    nom?.description || row.description || nom?.descriptionPhotoPath
                  );
                  if (!hasDetails) return;
                  setSelectedNominee(
                    nom || {
                      id: row.nomineeId,
                      name: row.nomineeName,
                      photoPath: row.nomineePhotoPath,
                      descriptionPhotoPath: row.nomineePhotoPath,
                      description: row.description,
                    }
                  );
                }
              : undefined
          }
        />
      </section>

      {selectedNominee && (
        <Modal
          open={Boolean(selectedNominee)}
          onClose={() => setSelectedNominee(null)}
          title={selectedNominee.name}
          size="md">
          {Boolean(selectedNominee.descriptionPhotoPath || selectedNominee.photoPath) && (
            <div className={styles.modalImageWrapper}>
              <Image
                src={(selectedNominee.descriptionPhotoPath || selectedNominee.photoPath)!}
                alt={selectedNominee.name}
                fill
                className={styles.modalImage}
              />
            </div>
          )}

          {selectedNominee.description && (
            <div className={styles.modalDescription}>
              <ReactMarkdown
                components={{
                  a: ({ ...props }) => <a {...props} target="_blank" rel="noopener noreferrer" />,
                }}>
                {selectedNominee.description}
              </ReactMarkdown>
            </div>
          )}

          <Modal.Footer>
            <Button variant="outline" type="button" onClick={() => setSelectedNominee(null)}>
              {dict.details.close || "Fechar"}
            </Button>
          </Modal.Footer>
        </Modal>
      )}

      {pendingAction && (
        <ConfirmDialog
          open
          title={dict.details[`${pendingAction}_action`]}
          message={getVotingActionConfirmMessage(pendingAction, session, dict.details, locale)}
          confirmLabel={dict.details.confirm_yes}
          cancelLabel={dict.details.confirm_cancel}
          onConfirm={handleConfirmAction}
          onCancel={() => setPendingAction(null)}
        />
      )}
    </div>
  );
}
