import type { Dictionary } from "@/i18n/dictionaries";
import { getTreeLayout, type TreeCell, type TreeRow } from "@/lib/treeLayout";
import styles from "@/styles/components/advent-of-code/Tree.module.css";

interface TreeProps {
  lit: boolean[]; // lit[k] is row k, top to bottom (see lib/aggregate.ts)
  dict: Dictionary["advent_of_code"]["tree"];
}

interface Run {
  start: number;
  className: string;
  text: string;
}

// Consecutive characters with the same class become one <span>
function toRuns(cells: TreeCell[], classOf: (_cell: TreeCell) => string): Run[] {
  const runs: Run[] = [];
  cells.forEach((cell, index) => {
    const className = classOf(cell);
    const last = runs[runs.length - 1];
    if (last && last.className === className) last.text += cell.char;
    else runs.push({ start: index, className, text: cell.char });
  });
  return runs;
}

function Line({
  row,
  classOf,
  title,
}: {
  row: TreeRow;
  classOf: (_cell: TreeCell) => string;
  title?: string;
}) {
  return (
    <span className={styles.row} title={title}>
      {toRuns(row.cells, classOf).map((run) => (
        <span key={run.start} className={run.className}>
          {run.text}
        </span>
      ))}
    </span>
  );
}

function foliageClass(cell: TreeCell, isLit: boolean, part: number): string {
  if (!isLit) return styles.dim;
  switch (cell.kind) {
    case "star":
      return part === 1 ? styles.silver : styles.gold;
    case "orange":
      return styles.orange;
    case "blue":
      return styles.blue;
    case "red":
      return styles.red;
    default:
      return styles.leaf;
  }
}

function fill(template: string, day: number, part: number): string {
  return template.replace("{day}", String(day)).replace("{part}", String(part));
}

export default function Tree({ lit, dict }: TreeProps) {
  const layout = getTreeLayout(lit.length / 2);
  const topperLit = lit.length > 0 && lit.every(Boolean);

  // Screen row k (top to bottom) shows challenge c: the bottom row is day 1 part 1
  const challengeOf = (k: number) => lit.length - 1 - k;
  const titleOf = (c: number) =>
    fill(lit[c] === true ? dict.row_done : dict.row_pending, Math.floor(c / 2) + 1, (c % 2) + 1);

  return (
    <div className={styles.wrapper}>
      <pre className={styles.tree} aria-hidden="true">
        {layout.topper.map((row) => (
          <Line
            key={row.id}
            row={row}
            classOf={() => (topperLit ? styles.topperLit : styles.dim)}
          />
        ))}
        {layout.foliage.map((row, k) => {
          const c = challengeOf(k);
          return (
            <Line
              key={row.id}
              row={row}
              title={titleOf(c)}
              classOf={(cell) => foliageClass(cell, lit[c] === true, (c % 2) + 1)}
            />
          );
        })}
        {layout.base.map((row) => (
          <Line key={row.id} row={row} classOf={() => styles.base} />
        ))}
      </pre>
      <ul className={styles.srOnly} aria-label={dict.label}>
        {lit.map((_, c) => (
          <li key={titleOf(c)}>{titleOf(c)}</li>
        ))}
      </ul>
    </div>
  );
}
