"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import styles from "@/styles/pages/DinnerPage.module.css";
import localFont from "next/font/local";

const handelsonTwo = localFont({
  src: "../../assets/fonts/handelson-two.otf",
  display: "swap",
});

type TimeLeft = {
  total: number;
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
};

interface CountdownProps {
  targetIso: string;
  serverNowIso: string;
  labels: {
    days: string;
    hours: string;
    minutes: string;
    seconds: string;
  };
}

function getTimeLeft(targetMs: number, nowMs: number): TimeLeft {
  if (!Number.isFinite(targetMs)) return { total: 0, days: 0, hours: 0, minutes: 0, seconds: 0 };

  const total = targetMs - nowMs;

  if (total <= 0) return { total: 0, days: 0, hours: 0, minutes: 0, seconds: 0 };

  return {
    total,
    days: Math.floor(total / (1000 * 60 * 60 * 24)),
    hours: Math.floor((total / (1000 * 60 * 60)) % 24),
    minutes: Math.floor((total / 1000 / 60) % 60),
    seconds: Math.floor((total / 1000) % 60),
  };
}

function formatTime(value: number): string {
  return String(value).padStart(2, "0");
}

export default function Countdown({ targetIso, serverNowIso, labels }: CountdownProps) {
  const router = useRouter();
  const targetMs = new Date(targetIso).getTime();
  const serverNowMs = new Date(serverNowIso).getTime();
  const [timeLeft, setTimeLeft] = useState<TimeLeft>(() => getTimeLeft(targetMs, serverNowMs));
  const refreshedRef = useRef(false);

  useEffect(() => {
    const clockOffset = Number.isFinite(serverNowMs) ? serverNowMs - Date.now() : 0;
    let interval: ReturnType<typeof setInterval> | null = null;

    const update = () => {
      const next = getTimeLeft(targetMs, Date.now() + clockOffset);
      setTimeLeft(next);
      if (next.total <= 0) {
        if (interval) {
          clearInterval(interval);
          interval = null;
        }
        if (!refreshedRef.current) {
          refreshedRef.current = true;
          router.refresh();
        }
      }
    };

    update();
    if (getTimeLeft(targetMs, Date.now() + clockOffset).total > 0)
      interval = setInterval(update, 1000);

    return () => {
      if (interval) clearInterval(interval);
    };
  }, [targetMs, serverNowMs, router]);

  return (
    <div className={`${styles.countdown} ${handelsonTwo.className}`}>
      <div className={styles.countdownItem}>
        <span className={styles.countdownValue}>{formatTime(timeLeft.days)}</span>
        <span className={styles.countdownLabel}>{labels.days}</span>
      </div>
      <span className={styles.countdownDot}>•</span>
      <div className={styles.countdownItem}>
        <span className={styles.countdownValue}>{formatTime(timeLeft.hours)}</span>
        <span className={styles.countdownLabel}>{labels.hours}</span>
      </div>
      <span className={styles.countdownDot}>•</span>
      <div className={styles.countdownItem}>
        <span className={styles.countdownValue}>{formatTime(timeLeft.minutes)}</span>
        <span className={styles.countdownLabel}>{labels.minutes}</span>
      </div>
      <span className={styles.countdownDot}>•</span>
      <div className={styles.countdownItem}>
        <span className={styles.countdownValue}>{formatTime(timeLeft.seconds)}</span>
        <span className={styles.countdownLabel}>{labels.seconds}</span>
      </div>
    </div>
  );
}
