import { FiActivity, FiCheckCircle, FiClock, FiUsers } from "react-icons/fi";
import { PageHeader } from "../components/PageHeader";
import { DemoCard } from "../components/DemoCard";
import { Card, StatGroup, Stack } from "@neiist/ui";

export function StatGroupDemo() {
  return (
    <>
      <PageHeader
        title="StatGroup"
        description="Semantic definition-list strip for key metrics, supporting featured KPIs and accented borders."
      />

      <DemoCard
        title="Accented Variant with Featured KPI"
        description="Highlights a primary metric alongside supporting figures.">
        <Card>
          <Card.Body>
            <StatGroup
              variant="accented"
              columns={4}
              items={[
                {
                  id: "uptime",
                  label: "System Uptime",
                  value: "99.98%",
                  note: "+0.04% vs last month",
                  color: "var(--ui-success)",
                  featured: true,
                },
                {
                  id: "requests",
                  label: "Requests / min",
                  value: "14,280",
                  note: "Peak 19,400",
                  icon: <FiActivity size={14} />,
                  color: "var(--ui-primary)",
                },
                {
                  id: "latency",
                  label: "Median Latency",
                  value: "42 ms",
                  note: "p95 at 118 ms",
                  icon: <FiClock size={14} />,
                  color: "var(--ui-warning)",
                },
                {
                  id: "users",
                  label: "Active Sessions",
                  value: "1,842",
                  note: "Across 3 regions",
                  icon: <FiUsers size={14} />,
                  color: "var(--ui-info)",
                },
              ]}
            />
          </Card.Body>
        </Card>
      </DemoCard>

      <DemoCard title="Plain 3-Column Strip" description="Compact layout without accent borders.">
        <Stack gap="md">
          <StatGroup
            variant="plain"
            columns={3}
            items={[
              {
                id: "passed",
                label: "Checks Passed",
                value: "128",
                icon: <FiCheckCircle size={14} />,
                color: "var(--ui-success)",
              },
              { id: "pending", label: "Queued", value: "14", color: "var(--ui-neutral)" },
              { id: "failed", label: "Failed", value: "2", color: "var(--ui-danger)" },
            ]}
          />
        </Stack>
      </DemoCard>
    </>
  );
}
