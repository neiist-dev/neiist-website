import { PageHeader } from "../components/PageHeader";
import { DemoCard } from "../components/DemoCard";
import { BarList, Card, ColorSwatch } from "@neiist/ui";

export function BarListDemo() {
  return (
    <>
      <PageHeader
        title="BarList"
        description="Horizontal proportional bar list supporting single or stacked primary and secondary series."
      />

      <DemoCard
        title="Traffic by Region (Stacked)"
        description="Displays confirmed and pending values with leading swatches and notes.">
        <Card>
          <Card.Header title="Regional Breakdown" />
          <Card.Body>
            <BarList
              data={[
                {
                  id: "eu",
                  label: "Europe West",
                  leading: <ColorSwatch color="#2863fd" size="sm" ariaLabel="Europe West" />,
                  value: 420,
                  secondaryValue: 65,
                  caption: "61% of total",
                  secondaryCaption: "65 pending",
                },
                {
                  id: "na",
                  label: "North America",
                  leading: <ColorSwatch color="#10b981" size="sm" ariaLabel="North America" />,
                  value: 240,
                  secondaryValue: 20,
                  caption: "33% of total",
                  secondaryCaption: "20 pending",
                  color: "var(--ui-success)",
                },
                {
                  id: "ap",
                  label: "Asia Pacific",
                  leading: <ColorSwatch color="#f59e0b" size="sm" ariaLabel="Asia Pacific" />,
                  value: 48,
                  caption: "6% of total",
                  note: "Includes edge cache hits",
                  color: "var(--ui-warning)",
                },
              ]}
            />
          </Card.Body>
        </Card>
      </DemoCard>
    </>
  );
}
