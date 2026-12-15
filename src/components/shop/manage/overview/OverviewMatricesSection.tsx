import { Card, ColorSwatch, HeatmapMatrix } from "@neiist/ui";
import type { Dictionary } from "@/i18n/dictionaries";
import styles from "@/styles/components/shop/manage/ShopOverview.module.css";
import { formatCount, type OverviewProductMatrix } from "@/utils/shop/shopOverviewUtils";

interface OverviewMatricesSectionProps {
  matrices: OverviewProductMatrix[];
  dict: Dictionary["shop_overview"];
}

export default function OverviewMatricesSection({ matrices, dict }: OverviewMatricesSectionProps) {
  if (matrices.length === 0) return null;

  return (
    <section className={styles.section}>
      <h2 className={styles.sectionTitle}>{dict.matrix_section}</h2>
      <div className={styles.matrixGrid}>
        {matrices.map(({ key, name, matrix }) => (
          <Card key={key}>
            <Card.Header
              title={name}
              description={dict.matrix_subtitle
                .replace(
                  "{units}",
                  formatCount(matrix.total, dict.units_count_one, dict.units_count)
                )
                .replace("{rows}", matrix.rowName.toLowerCase())
                .replace("{cols}", matrix.colName.toLowerCase())}
            />
            <Card.Body>
              <HeatmapMatrix
                cornerLabel={matrix.rowName}
                transposedCornerLabel={matrix.colName}
                totalLabel={dict.col_total}
                rows={matrix.rows.map((row) => ({
                  id: row.key,
                  label: row.label,
                  leading: row.hex ? (
                    <ColorSwatch color={row.hex} size="sm" ariaLabel={row.label} />
                  ) : undefined,
                  total: matrix.rowTotals[row.key] ?? 0,
                }))}
                cols={matrix.cols.map((col) => ({
                  id: col.key,
                  label: col.label,
                  total: matrix.colTotals[col.key] ?? 0,
                }))}
                getValue={(rowId, colId) => matrix.cells[rowId]?.[colId] ?? 0}
                grandTotal={matrix.total}
              />
            </Card.Body>
          </Card>
        ))}
      </div>
    </section>
  );
}
