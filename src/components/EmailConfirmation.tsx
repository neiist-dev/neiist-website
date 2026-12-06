"use client";

import { useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Button } from "@neiist/ui";
import type { Dictionary } from "@/i18n/dictionaries";
import styles from "@/styles/pages/EmailConfirmation.module.css";

interface EmailConfirmationClientProps {
  locale: string;
  dict: Dictionary["email_confirmation"];
}

export default function EmailConfirmation({ locale, dict }: EmailConfirmationClientProps) {
  const searchParams = useSearchParams();
  const token = searchParams.get("token")?.trim() || "";
  const [status, setStatus] = useState<"pending" | "submitting" | "confirmed" | "error">(
    token ? "pending" : "confirmed"
  );
  const [errorMessage, setErrorMessage] = useState<string>("");

  const handleConfirm = async () => {
    if (!token || status === "submitting") return;
    setStatus("submitting");
    setErrorMessage("");
    try {
      const res = await fetch("/api/user/verify-email/confirm", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token }),
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.error || dict.error_invalid);
      }
      setStatus("confirmed");
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : dict.error_invalid);
      setStatus("error");
    }
  };

  return (
    <div className={styles.container}>
      <div className={styles.card}>
        {status === "confirmed" ? (
          <>
            <h2 className={styles.title}>{dict.title}</h2>
            <div className={styles.icon}>✔️</div>
            <p className={styles.text}>
              {dict.message_p1}
              <br />
              {dict.message_p2}{" "}
              <Link href={`/${locale}/profile`} className={styles.link}>
                {dict.profile_link}
              </Link>
              .
            </p>
          </>
        ) : (
          <>
            <h2 className={styles.title}>{dict.confirm_title}</h2>
            <p className={styles.text}>{status === "error" ? errorMessage : dict.confirm_prompt}</p>
            {status !== "error" ? (
              <Button
                type="button"
                variant="solid"
                onClick={handleConfirm}
                disabled={status === "submitting"}>
                {status === "submitting" ? dict.confirming : dict.confirm_button}
              </Button>
            ) : (
              <Link href={`/${locale}/profile`} className={styles.link}>
                {dict.profile_link}
              </Link>
            )}
          </>
        )}
      </div>
    </div>
  );
}
