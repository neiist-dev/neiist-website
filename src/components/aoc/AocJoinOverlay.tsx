"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { FiArrowDown, FiCheck, FiCopy, FiExternalLink } from "react-icons/fi";
import { Alert, Button, Field, Input, Modal, PageIndicator, Stack, Text } from "@neiist/ui";
import { useUser } from "@/context/UserContext";
import type { Dictionary } from "@/i18n/dictionaries";
import type { AocSignupState } from "@/lib/aoc/leaderboard";
import styles from "@/styles/components/aoc/AocJoinOverlay.module.css";

interface AocJoinOverlayProps {
  dict: Dictionary["advent_of_code"]["join"];
  signUpLabel: string;
  signedUpLabel: string;
  comingSoonLabel: string;
  signupsClosedLabel: string;
  scoreboardLabel: string;
  signupState: AocSignupState;
  year: number;
}

interface JoinStatus {
  joinCode: string | null;
  aocId: number | null;
  isSignedUp: boolean;
  signupState: AocSignupState;
}

const TOTAL_STEPS = 3;

export default function AocJoinOverlay({
  dict,
  signUpLabel,
  signedUpLabel,
  comingSoonLabel,
  signupsClosedLabel,
  scoreboardLabel,
  signupState,
  year,
}: AocJoinOverlayProps) {
  const router = useRouter();
  const { user } = useUser();
  const [open, setOpen] = useState(false);
  const [step, setStep] = useState(0);
  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [status, setStatus] = useState<JoinStatus | null>(null);
  const [aocIdInput, setAocIdInput] = useState("");
  const [fieldError, setFieldError] = useState<string | null>(null);

  // Scope the dark AoC theme strictly while /aoc is mounted
  useEffect(() => {
    document.documentElement.dataset.aocTheme = "true";
    return () => {
      delete document.documentElement.dataset.aocTheme;
    };
  }, []);

  const loadJoinStatus = useCallback(async (signal?: AbortSignal): Promise<JoinStatus | null> => {
    const res = await fetch("/api/aoc/join", { credentials: "include", signal });
    if (res.status === 401) return null;
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data: JoinStatus = await res.json();
    setStatus(data);
    if (data.aocId) setAocIdInput(String(data.aocId));
    return data;
  }, []);

  // Load the user's current AoC link status so the button reflects signed-up state
  useEffect(() => {
    if (!user) {
      setStatus(null);
      return;
    }

    const controller = new AbortController();
    setLoading(true);
    loadJoinStatus(controller.signal)
      .catch(() => {})
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });

    return () => controller.abort();
  }, [user, loadJoinStatus]);

  const handleOpen = async () => {
    if (!user) {
      Alert.warning(dict.login_required);
      return;
    }

    setOpen(true);
    setStep(0);
    setFieldError(null);

    if (!status) {
      setLoading(true);
      try {
        const data = await loadJoinStatus();
        if (!data) {
          setOpen(false);
          Alert.warning(dict.login_required);
        }
      } catch {
        Alert.error(dict.load_error);
      } finally {
        setLoading(false);
      }
    }
  };

  const handleCopyCode = async () => {
    if (!status?.joinCode) return;
    try {
      await navigator.clipboard.writeText(status.joinCode);
      Alert.success(dict.code_copied);
    } catch {
      Alert.error(dict.copy_error);
    }
  };

  const handleSubmit = async () => {
    const trimmed = aocIdInput.trim();
    if (!/^\d+$/.test(trimmed) || Number(trimmed) <= 0) {
      setFieldError(dict.aoc_id_invalid);
      return;
    }

    setFieldError(null);
    setSubmitting(true);
    try {
      const res = await fetch("/api/aoc/sign-up", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ aocId: Number(trimmed) }),
      });

      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setFieldError(data.error || dict.submit_error);
        return;
      }

      setStatus((prev) =>
        prev
          ? { ...prev, aocId: Number(trimmed), isSignedUp: true }
          : { joinCode: null, aocId: Number(trimmed), isSignedUp: true, signupState }
      );
      Alert.success(dict.submit_success);
      setOpen(false);
      router.refresh();
    } catch {
      setFieldError(dict.submit_error);
    } finally {
      setSubmitting(false);
    }
  };

  const handleScrollToScoreboard = () => {
    const el = document.getElementById("scoreboard");
    if (!el) return;
    const prefersReduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    el.scrollIntoView({ behavior: prefersReduced ? "auto" : "smooth", block: "start" });
  };

  const isSignedUp = Boolean(status?.isSignedUp);
  const effectiveState = status?.signupState ?? signupState;

  return (
    <>
      <div className={styles.actions}>
        {isSignedUp ? (
          <Button variant="solid" color="primary" disabled>
            <FiCheck aria-hidden="true" /> {signedUpLabel}
          </Button>
        ) : effectiveState === "coming_soon" ? (
          <Button variant="solid" color="primary" disabled>
            {comingSoonLabel}
          </Button>
        ) : effectiveState === "closed" ? (
          <Button variant="solid" color="primary" disabled>
            {signupsClosedLabel}
          </Button>
        ) : (
          <Button variant="solid" color="primary" onClick={handleOpen}>
            {signUpLabel}
          </Button>
        )}
        <button
          type="button"
          className={styles.arrowDown}
          aria-label={scoreboardLabel}
          onClick={handleScrollToScoreboard}>
          <FiArrowDown aria-hidden="true" />
        </button>
      </div>

      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title={dict.title}
        closeLabel={dict.close}
        size="md">
        <Modal.Body>
          <Stack gap="lg">
            {step === 0 && (
              <>
                <Text size="sm" className={styles.modalText}>
                  {dict.step1_intro}
                </Text>
                {loading ? (
                  <Text size="sm" variant="muted" className={styles.modalText}>
                    {dict.loading_code}
                  </Text>
                ) : status?.joinCode ? (
                  <Stack gap="sm">
                    <Text size="sm" className={styles.modalText}>
                      {dict.code_label}
                    </Text>
                    <div className={styles.codeRow}>
                      <code className={styles.code}>{status.joinCode}</code>
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={handleCopyCode}
                        aria-label={dict.copy_code}>
                        <FiCopy aria-hidden="true" />
                      </Button>
                    </div>
                  </Stack>
                ) : (
                  <Text size="sm" variant="muted" className={styles.modalText}>
                    {dict.code_missing}
                  </Text>
                )}
                <a
                  href={`https://adventofcode.com/${year}/leaderboard/private`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={styles.externalLink}>
                  {dict.step1_link} <FiExternalLink aria-hidden="true" />
                </a>
              </>
            )}

            {step === 1 && (
              <>
                <Text size="sm" className={styles.modalText}>
                  {dict.step2_intro}
                </Text>
                <a
                  href={`https://adventofcode.com/${year}/settings`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={styles.externalLink}>
                  {dict.step2_link} <FiExternalLink aria-hidden="true" />
                </a>
              </>
            )}

            {step === 2 && (
              <>
                <Text size="sm" className={styles.modalText}>
                  {dict.step3_intro}
                </Text>
                <Field label={dict.aoc_id_label} error={fieldError ?? undefined} required>
                  <Input
                    id="aoc-id-input"
                    type="text"
                    inputMode="numeric"
                    value={aocIdInput}
                    onChange={(e) => {
                      setAocIdInput(e.target.value);
                      if (fieldError) setFieldError(null);
                    }}
                    placeholder={dict.aoc_id_placeholder}
                  />
                </Field>
              </>
            )}
          </Stack>
        </Modal.Body>

        <Modal.Footer>
          <div className={styles.modalFooter}>
            <PageIndicator count={TOTAL_STEPS} activeIndex={step} onSelect={setStep} />
            <div className={styles.modalFooterActions}>
              {step > 0 && (
                <Button
                  type="button"
                  variant="ghost"
                  onClick={() => setStep((s) => Math.max(0, s - 1))}
                  disabled={submitting}>
                  {dict.back}
                </Button>
              )}
              {step < TOTAL_STEPS - 1 ? (
                <Button
                  type="button"
                  variant="solid"
                  color="primary"
                  onClick={() => setStep((s) => Math.min(TOTAL_STEPS - 1, s + 1))}>
                  {dict.next}
                </Button>
              ) : (
                <Button
                  type="button"
                  variant="solid"
                  color="primary"
                  onClick={handleSubmit}
                  loading={submitting}
                  disabled={submitting}>
                  {submitting ? dict.submitting : dict.submit}
                </Button>
              )}
            </div>
          </div>
        </Modal.Footer>
      </Modal>
    </>
  );
}
