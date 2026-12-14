import { PageHeader } from "../components/PageHeader";
import { DemoCard } from "../components/DemoCard";
import { Card, ColorSwatch, HeatmapMatrix } from "@neiist/ui";

const MATRIX: Record<string, Record<string, number>> = {
  navy: { xs: 2, s: 8, m: 15, l: 11, xl: 4 },
  forest: { xs: 0, s: 5, m: 9, l: 6, xl: 2 },
  sand: { xs: 1, s: 3, m: 4, l: 2, xl: 0 },
};

export function HeatmapMatrixDemo() {
  return (
    <>
      <PageHeader
        title="HeatmapMatrix"
        description="2D intensity matrix with discrete WCAG-safe contrast levels and row/column totals."
      />

      <DemoCard
        title="Variant Allocation Matrix"
        description="Uses discrete data-level buckets with horizontal scroll on narrow screens.">
        <Card>
          <Card.Header title="Distribution by Colour & Size" description="72 items total" />
          <Card.Body>
            <HeatmapMatrix
              cornerLabel="Colour"
              transposedCornerLabel="Size"
              totalLabel="Total"
              rows={[
                {
                  id: "navy",
                  label: "Navy",
                  leading: <ColorSwatch color="#1e3a8a" size="sm" ariaLabel="Navy" />,
                  total: 40,
                },
                {
                  id: "forest",
                  label: "Forest",
                  leading: <ColorSwatch color="#166534" size="sm" ariaLabel="Forest" />,
                  total: 22,
                },
                {
                  id: "sand",
                  label: "Sand",
                  leading: <ColorSwatch color="#d6c7a9" size="sm" ariaLabel="Sand" />,
                  total: 10,
                },
              ]}
              cols={[
                { id: "xs", label: "XS", total: 3 },
                { id: "s", label: "S", total: 16 },
                { id: "m", label: "M", total: 28 },
                { id: "l", label: "L", total: 19 },
                { id: "xl", label: "XL", total: 6 },
              ]}
              getValue={(rowId, colId) => MATRIX[rowId]?.[colId] ?? 0}
              grandTotal={72}
            />
          </Card.Body>
        </Card>
      </DemoCard>
    </>
  );
}
