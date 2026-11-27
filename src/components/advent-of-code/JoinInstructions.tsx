import Link from "next/link";
import { FiExternalLink } from "react-icons/fi";
import { Container, Heading, Stack, Text } from "@neiist/ui";
import styles from "@/styles/components/advent-of-code/JoinInstructions.module.css";
import type { Dictionary } from "@/i18n/dictionaries";

interface JoinInstructionsProps {
  dict: Dictionary["advent_of_code"]["join"];
  joinCode: string | null;
  aocUrl: string;
  backHref: string;
}

export default function JoinInstructions({
  dict,
  joinCode,
  aocUrl,
  backHref,
}: JoinInstructionsProps) {
  return (
    <Container size="md" className={styles.page}>
      <Stack gap="lg">
        <Heading level={1}>{dict.title}</Heading>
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

        <a
          href={aocUrl}
          target="_blank"
          rel="noopener noreferrer"
          className={styles.cta}
          aria-label={`${dict.button} ${dict.opens_new_tab}`}>
          {dict.button}
          <FiExternalLink aria-hidden="true" />
        </a>

        <Link href={backHref} className={styles.back}>
          {dict.back}
        </Link>
      </Stack>
    </Container>
  );
}
