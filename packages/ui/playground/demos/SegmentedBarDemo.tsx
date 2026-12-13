import { PageHeader } from "../components/PageHeader";
import { DemoCard } from "../components/DemoCard";
import { Card, SegmentedBar, Stack } from "@neiist/ui";

export function SegmentedBarDemo() {
  return (
    <>
      <PageHeader
        title="SegmentedBar"
        description="Proportional multi-segment horizontal distribution bar with optional dot legend."
      />

      <DemoCard
        title="Storage Allocation"
        description="Medium-sized distribution bar with header and legend.">
        <Card>
          <Card.Body>
            <SegmentedBar
              title="Cloud Storage Breakdown"
              subtitle="128 GB total capacity"
              aria-label="Storage allocation"
              data={[
                {
                  id: "media",
                  label: "Media",
                  value: 54,
                  formattedValue: "54 GB",
                  shareLabel: "42%",
                  color: "var(--ui-primary)",
                },
                {
                  id: "backups",
                  label: "Backups",
                  value: 32,
                  formattedValue: "32 GB",
                  shareLabel: "25%",
                  color: "var(--ui-success)",
                },
                {
                  id: "logs",
                  label: "Logs",
                  value: 18,
                  formattedValue: "18 GB",
                  shareLabel: "14%",
                  color: "var(--ui-warning)",
                },
                {
                  id: "free",
                  label: "Available",
                  value: 24,
                  formattedValue: "24 GB",
                  shareLabel: "19%",
                  color: "var(--ui-neutral)",
                },
              ]}
            />
          </Card.Body>
        </Card>
      </DemoCard>

      <DemoCard title="Compact Size" description="Small variant without legend.">
        <Stack gap="md">
          <SegmentedBar
            size="sm"
            showLegend={false}
            aria-label="Task status"
            data={[
              { id: "done", label: "Done", value: 72, color: "var(--ui-success)" },
              { id: "progress", label: "In Progress", value: 18, color: "var(--ui-info)" },
              { id: "blocked", label: "Blocked", value: 10, color: "var(--ui-danger)" },
            ]}
          />
        </Stack>
      </DemoCard>
    </>
  );
}
