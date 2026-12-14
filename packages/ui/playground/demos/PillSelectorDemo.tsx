import { useState } from "react";
import { FiGrid, FiList, FiColumns } from "react-icons/fi";
import { PillSelector, Stack, Text } from "@neiist/ui";
import { DemoCard } from "../components/DemoCard";
import { PageHeader } from "../components/PageHeader";

export function PillSelectorDemo() {
  const [view, setView] = useState("grid");
  const [range, setRange] = useState("30d");

  return (
    <>
      <PageHeader
        title="PillSelector"
        description="Draggable spring-animated pill selector for compact mode and metric switching."
      />

      <DemoCard
        title="With Icons & Disabled Option"
        description="Click or drag the active pill across options.">
        <Stack gap="md">
          <PillSelector
            value={view}
            onChange={setView}
            options={[
              { id: "grid", label: "Grid", icon: <FiGrid size={15} /> },
              { id: "list", label: "List", icon: <FiList size={15} /> },
              { id: "board", label: "Board", icon: <FiColumns size={15} />, disabled: true },
            ]}
          />
          <Text>Selected view: {view}</Text>
        </Stack>
      </DemoCard>

      <DemoCard title="Small & Full Width" description="Compact sizing or stretched full-width.">
        <Stack gap="md">
          <PillSelector
            size="sm"
            fullWidth
            value={range}
            onChange={setRange}
            options={[
              { id: "7d", label: "7 days" },
              { id: "30d", label: "30 days" },
              { id: "90d", label: "90 days" },
              { id: "all", label: "All time" },
            ]}
          />
          <Text>Active range: {range}</Text>
        </Stack>
      </DemoCard>
    </>
  );
}
