"use client";

import { usePathname, useRouter } from "next/navigation";
import { FiExternalLink } from "react-icons/fi";
import { Modal, Stack, Text } from "@neiist/ui";
import styles from "@/styles/components/advent-of-code/JoinModal.module.css";
import type { Dictionary } from "@/i18n/dictionaries";

interface JoinModalProps {
  dict: Dictionary["advent_of_code"]["join"];
  joinCode: string | null;
  aocUrl: string;
}

export default function JoinModal({ dict, joinCode, aocUrl }: JoinModalProps) {
  const router = useRouter();
  const pathname = usePathname();

  // The modal is open while the URL has ?join=1, so closing it just removes the parameter
  const close = () => router.replace(pathname, { scroll: false });

  return (
    <Modal
      open
      onClose={close}
      title={dict.title}
      closeLabel={dict.close}
      size="md"
      className={styles.modal}>
      <Stack gap="lg" className={styles.root}>
        <Stack gap="sm">
          <Text size="sm">{dict.intro}</Text>
          <div role="note" className={styles.notice}>
            <Text size="md">{dict.name_notice}</Text>
          </div>
        </Stack>

        <ol className={styles.steps}>
          {dict.steps.map((step) => (
            <li key={step}>{step}</li>
          ))}
        </ol>

        {joinCode ? (
          <Stack gap="sm">
            <Text size="sm">{dict.code_label}</Text>
            <code className={styles.code}>{joinCode}</code>
          </Stack>
        ) : (
          <Text>{dict.code_missing}</Text>
        )}

        {/* TODO(ui): use the lib Button once it supports href (this opens an external site) */}
        <a
          href={aocUrl}
          target="_blank"
          rel="noopener noreferrer"
          className={styles.cta}
          aria-label={`${dict.button} ${dict.opens_new_tab}`}>
          {dict.button}
          <FiExternalLink aria-hidden="true" />
        </a>
      </Stack>
    </Modal>
  );
}
