"use client";

import { useEffect, useRef, useState } from "react";
import { FiChevronLeft, FiChevronRight } from "react-icons/fi";
import { FaArrowLeft } from "react-icons/fa";
import Link from "next/link";
import {
  FinishedVotingSession,
  GlobalVotingState,
  VotingSyncPayload,
  VOTING_SYNC_EVENT_TYPES,
} from "@/types/voting";
import { getUserVotesForSessionsAction, submitVotesAction } from "@/actions/voting";
import { Button, Alert, ColorfulText, Spinner } from "@neiist/ui";
import VotingGrid from "@/components/voting/VotingGrid";
import WinnerCard from "@/components/voting/WinnerCard";
import ReactMarkdown from "react-markdown";
import type { Dictionary } from "@/i18n/dictionaries";
import styles from "@/styles/pages/VotingPage.module.css";

interface VotingClientProps {
  initialGlobalState: GlobalVotingState;
  initialUserVotes: Record<number, string[]>;
  showLastResult: boolean;
  dict: Dictionary["voting"];
}

const EMPTY_VOTES: string[] = [];

const ConnectingView = ({ dict }: { dict: Dictionary["voting"] }) => (
  <div className={styles.waitingPage}>
    <h1 className={styles.waitingTitle}>
      <span>{dict.reconnecting}</span>
    </h1>
    <p className={styles.waitingSubtitle}>{dict.connecting_subtitle}</p>
    <div className={styles.waitingDots}>
      <span />
      <span />
      <span />
    </div>
  </div>
);

const LastResultsView = ({
  sessions = [],
  dict,
}: {
  sessions: FinishedVotingSession[];
  dict: Dictionary["voting"];
}) => {
  const [selectedIdx, setSelectedIdx] = useState(0);
  const safeIdx = Math.min(selectedIdx, Math.max(0, sessions.length - 1));
  const currentSession = sessions[safeIdx];

  if (!currentSession) return null;

  return (
    <div className={styles.resultPage}>
      <div className={styles.resultHeader}>
        <Link href="?" scroll={false} className={styles.backButton}>
          <FaArrowLeft /> {dict.back}
        </Link>
        <ColorfulText
          as="h1"
          className={styles.resultTitle}
          text={dict.last_results_title}
          chunk={true}
        />
      </div>

      {sessions.length > 1 && (
        <nav className={styles.sessionSelector} aria-label={dict.previous_sessions_aria}>
          <button
            type="button"
            className={styles.arrowButton}
            onClick={() =>
              setSelectedIdx((prev) => Math.max(0, Math.min(prev, sessions.length - 1) - 1))
            }
            disabled={safeIdx === 0}
            aria-label={dict.previous_session_aria}>
            <FiChevronLeft />
          </button>

          <div className={styles.sessionList}>
            {sessions.map((session, idx) => (
              <button
                key={session.id}
                type="button"
                className={`${styles.sessionTab} ${idx === safeIdx ? styles.selectedTab : ""}`}
                onClick={() => setSelectedIdx(idx)}>
                {session.name || dict.session_default_name.replace("{number}", String(idx + 1))}
              </button>
            ))}
          </div>

          <button
            type="button"
            className={styles.arrowButton}
            onClick={() => setSelectedIdx((prev) => Math.min(sessions.length - 1, prev + 1))}
            disabled={safeIdx >= sessions.length - 1}
            aria-label={dict.next_session_aria}>
            <FiChevronRight />
          </button>
        </nav>
      )}

      <div className={styles.resultContent}>
        <div className={styles.sessionInfo}>
          <h2 className={styles.sessionTitle}>{currentSession.name}</h2>
          {currentSession.description && (
            <div className={styles.sessionDescription}>
              <ReactMarkdown
                components={{
                  a: ({ ...props }) => <a {...props} target="_blank" rel="noopener noreferrer" />,
                }}>
                {currentSession.description}
              </ReactMarkdown>
            </div>
          )}
        </div>
        <WinnerCard
          results={currentSession.results || []}
          sessionType={currentSession.type}
          dict={dict}
        />
      </div>
    </div>
  );
};

const WaitingForNextSessionView = ({
  hasLastSession,
  dict,
}: {
  hasLastSession: boolean;
  dict: Dictionary["voting"];
}) => (
  <div className={styles.waitingPage}>
    <h1 className={styles.waitingTitle}>
      {dict.waiting_title_prefix}
      <br />
      <span>{dict.waiting_title_highlight}</span>
    </h1>
    <p className={styles.waitingSubtitle}>{dict.waiting_subtitle}</p>
    <div className={styles.waitingDots}>
      <span />
      <span />
      <span />
    </div>
    {hasLastSession && (
      <Link href="?view=lastresult" scroll={false} className={styles.lastResultButton}>
        {dict.view_previous_results}
      </Link>
    )}
  </div>
);

const VotesSubmittedView = ({
  dict,
  onReview,
}: {
  dict: Dictionary["voting"];
  onReview?: () => void;
}) => (
  <div className={styles.waitingPage}>
    <h1 className={styles.waitingTitle}>
      {dict.votes_submitted_prefix} <span>{dict.votes_submitted_highlight}</span>
    </h1>
    <p className={styles.waitingSubtitle}>{dict.votes_submitted_subtitle}</p>
    {onReview && (
      <div className={styles.reviewActionWrapper}>
        <Button variant="solid" color="primary" onClick={onReview}>
          {dict.change_vote}
        </Button>
      </div>
    )}
  </div>
);

export default function VotingClient({
  initialGlobalState,
  initialUserVotes,
  showLastResult,
  dict,
}: VotingClientProps) {
  const [globalState, setGlobalState] = useState<GlobalVotingState>(initialGlobalState);
  const [userVotes, setUserVotes] = useState<Record<number, string[]>>(initialUserVotes);
  const [selectedSessionIndex, setSelectedSessionIndex] = useState(0);
  const [reviewMode, setReviewMode] = useState(false);
  const [connectionStatus, setConnectionStatus] = useState<"connected" | "error">("connected");
  const [voteFlowState, setVoteFlowState] = useState<{
    status: "processing" | "success";
  } | null>(null);

  const voteTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const knownSessionIdsRef = useRef<Set<number>>(
    new Set(Object.keys(initialUserVotes).map(Number))
  );

  useEffect(() => {
    let source: EventSource | null = null;
    let reconnectTimer: ReturnType<typeof setTimeout> | null = null;
    let reconnectAttempts = 0;
    let disposed = false;

    const connect = () => {
      if (disposed) return;
      source = new EventSource("/api/voting/sync");

      source.onopen = () => {
        reconnectAttempts = 0;
        setConnectionStatus("connected");
      };

      source.onmessage = (event) => {
        try {
          const payload = JSON.parse(event.data) as VotingSyncPayload;
          if (payload.type === VOTING_SYNC_EVENT_TYPES.STATE_UPDATE) {
            setGlobalState(payload.state);
            const missingIds = (payload.state.activeSessions || [])
              .map((s) => s.sessionId)
              .filter((id) => !knownSessionIdsRef.current.has(id));
            if (missingIds.length > 0) {
              for (const id of missingIds) knownSessionIdsRef.current.add(id);
              void getUserVotesForSessionsAction(missingIds)
                .then((votes) => {
                  if (!disposed) setUserVotes((prev) => ({ ...votes, ...prev }));
                })
                .catch(() => {
                  for (const id of missingIds) knownSessionIdsRef.current.delete(id);
                });
            }
          }
          reconnectAttempts = 0;
          setConnectionStatus("connected");
        } catch (err) {
          console.error("Failed to parse SSE payload", err);
        }
      };

      source.onerror = (err) => {
        console.error("VotingSync SSE Error:", err);
        if (source?.readyState === EventSource.CLOSED && !disposed) {
          setConnectionStatus("error");
          const delay = Math.min(3000 * Math.pow(2, reconnectAttempts), 30000);
          reconnectAttempts++;
          reconnectTimer = setTimeout(connect, delay);
        }
      };
    };

    connect();

    return () => {
      disposed = true;
      if (voteTimeoutRef.current) clearTimeout(voteTimeoutRef.current);
      if (reconnectTimer) clearTimeout(reconnectTimer);
      source?.close();
    };
  }, []);

  const activeVotingSessions = globalState.activeSessions || [];
  const unvotedSessions = activeVotingSessions.filter(
    (session) => !userVotes[session.sessionId] || userVotes[session.sessionId].length === 0
  );
  const finishedSessions = globalState.finishedSessions || [];

  const displaySessions = reviewMode ? activeVotingSessions : unvotedSessions;
  const safeSessionIndex = Math.min(selectedSessionIndex, Math.max(0, displaySessions.length - 1));

  const handleVote = async (sessionId: number, nomineeIds: string[]) => {
    setVoteFlowState({ status: "processing" });

    try {
      await submitVotesAction(sessionId, nomineeIds);

      setVoteFlowState({ status: "success" });

      if (voteTimeoutRef.current) clearTimeout(voteTimeoutRef.current);
      voteTimeoutRef.current = setTimeout(() => {
        voteTimeoutRef.current = null;
        setUserVotes((prev) => ({ ...prev, [sessionId]: nomineeIds }));
        setVoteFlowState(null);
        setReviewMode(false);
      }, 800);
    } catch (error) {
      console.error("Failed to submit vote:", error);
      setVoteFlowState(null);
      Alert.error(error instanceof Error ? error.message : dict.vote_error);
    }
  };

  if (connectionStatus === "error") return <ConnectingView dict={dict} />;

  if (activeVotingSessions.length === 0) {
    if (showLastResult && finishedSessions.length > 0)
      return <LastResultsView sessions={finishedSessions} dict={dict} />;
    return <WaitingForNextSessionView hasLastSession={finishedSessions.length > 0} dict={dict} />;
  }

  if (unvotedSessions.length === 0 && !reviewMode)
    return <VotesSubmittedView dict={dict} onReview={() => setReviewMode(true)} />;

  const currentSession = displaySessions[safeSessionIndex];

  return (
    <div className={styles.activeSessions}>
      {voteFlowState && (
        <div className={styles.voteOverlayBackdrop}>
          <Spinner
            state={voteFlowState.status === "success" ? "success" : "loading"}
            title={voteFlowState.status === "success" ? dict.vote_success : dict.submitting_vote}
            size={voteFlowState.status === "success" ? 56 : 48}
          />
        </div>
      )}

      {displaySessions.length > 1 && (
        <nav className={styles.sessionSelector} aria-label={dict.voting_sessions_aria}>
          <button
            type="button"
            className={styles.arrowButton}
            onClick={() => setSelectedSessionIndex(Math.max(0, safeSessionIndex - 1))}
            disabled={safeSessionIndex === 0}
            aria-label={dict.previous_session_aria}>
            <FiChevronLeft />
          </button>

          <div className={styles.sessionList}>
            {displaySessions.map((session, idx) => (
              <button
                key={session.sessionId}
                type="button"
                className={`${styles.sessionTab} ${idx === safeSessionIndex ? styles.selectedTab : ""}`}
                onClick={() => setSelectedSessionIndex(idx)}>
                {session.sessionName ||
                  dict.session_default_name.replace("{number}", String(idx + 1))}
              </button>
            ))}
          </div>

          <button
            type="button"
            className={styles.arrowButton}
            onClick={() =>
              setSelectedSessionIndex(Math.min(displaySessions.length - 1, safeSessionIndex + 1))
            }
            disabled={safeSessionIndex >= displaySessions.length - 1}
            aria-label={dict.next_session_aria}>
            <FiChevronRight />
          </button>
        </nav>
      )}

      {currentSession && (
        <VotingGrid
          key={currentSession.sessionId}
          sessionId={currentSession.sessionId}
          sessionName={currentSession.sessionName}
          sessionDescription={currentSession.sessionDescription}
          sessionType={currentSession.sessionType}
          maxChoices={currentSession.maxChoices ?? 1}
          nominees={currentSession.nominees}
          selectedNomineeIds={userVotes[currentSession.sessionId] ?? EMPTY_VOTES}
          onVote={(nomineeIds) => handleVote(currentSession.sessionId, nomineeIds)}
          dict={dict}
        />
      )}
    </div>
  );
}
