import { useState } from "react";
import { PageHeader } from "../components/PageHeader";
import { DemoCard } from "../components/DemoCard";
import { Stack, Tabs, Text } from "@neiist/ui";
import { FiGrid, FiInfo, FiList, FiSettings, FiUsers } from "react-icons/fi";

export const TabsDemo = () => {
  const [mode, setMode] = useState("grid");

  const adminTabs = [
    {
      id: "teams",
      name: "Equipas",
      icon: <FiUsers size={18} />,
      content: <Text>Conteúdo das equipas...</Text>,
    },
    {
      id: "bodies",
      name: "Órgãos Sociais",
      icon: <FiSettings size={18} />,
      content: <Text>Conteúdo dos órgãos sociais...</Text>,
    },
    {
      id: "aboutUs-order",
      name: "Sobre Nós",
      icon: <FiInfo size={18} />,
      content: <Text>Conteúdo de Sobre Nós...</Text>,
    },
  ];

  return (
    <>
      <PageHeader title="Tabs" description="Documentation and examples for the Tabs component." />

      <DemoCard title="Admin Dashboard Tabs">
        <Tabs tabs={adminTabs} />
      </DemoCard>

      <DemoCard
        title="Pill Variant & Selector Mode"
        description="Compact recessed track with optional contentless tabs for mode or metric switching.">
        <Stack gap="md">
          <Tabs
            variant="pill"
            value={mode}
            onChange={setMode}
            tabs={[
              { id: "grid", name: "Grid", icon: <FiGrid size={16} /> },
              { id: "list", name: "List", icon: <FiList size={16} /> },
              { id: "board", name: "Board", disabled: true },
            ]}
          />
          <Text>Active mode: {mode}</Text>
        </Stack>
      </DemoCard>
    </>
  );
};
