// Progress tree layout. Pure and deterministic: every cell comes from a fixed-seed PRNG
// (no Math.random), so the tree is identical on every render and every build.

export type CellKind = "leaf" | "star" | "orange" | "blue" | "red" | "plain";

export interface TreeCell {
  char: string;
  kind: CellKind;
}

export interface TreeRow {
  id: string;
  cells: TreeCell[];
}

export interface TreeLayout {
  topper: TreeRow[]; // 3 rows
  foliage: TreeRow[]; // days * 2 rows, top to bottom (mapped bottom-to-top to challenges in Tree.tsx)
  base: TreeRow[]; // 2 trunk rows + 1 ground row
}

const SEED = 2026;
const ORNAMENT_CHANCE = 0.2; // about 1 in 5 interior cells

const ORANGE: TreeCell = { char: "o", kind: "orange" };
const BLUE: TreeCell = { char: "O", kind: "blue" };
const RED: TreeCell = { char: "@", kind: "red" };

// mulberry32: tiny seeded PRNG, returns numbers in [0, 1)
function createRandom(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function plainRow(id: string, text: string): TreeRow {
  return { id, cells: Array.from(text, (char): TreeCell => ({ char, kind: "plain" })) };
}

// Row k is 3 + 2k cells wide: '>' on the left edge, '<' on the right edge, one '*' on an
// interior cell, and about 1 in 5 of the other interior cells is an ornament
function foliageRow(k: number, random: () => number): TreeRow {
  const width = 3 + 2 * k;
  const middle = k + 1; // width is odd, so there is exactly one middle cell
  const starAt = 1 + Math.floor(random() * (width - 2));
  const cells: TreeCell[] = [];

  for (let i = 0; i < width; i++) {
    if (i === 0) {
      cells.push({ char: ">", kind: "leaf" });
    } else if (i === width - 1) {
      cells.push({ char: "<", kind: "leaf" });
    } else if (i === starAt) {
      cells.push({ char: "*", kind: "star" });
    } else if (random() < ORNAMENT_CHANCE) {
      const roll = random();
      cells.push({ ...(roll < 1 / 3 ? ORANGE : roll < 2 / 3 ? BLUE : RED) });
    } else {
      const left = i < middle || (i === middle && random() < 0.5);
      cells.push({ char: left ? ">" : "<", kind: "leaf" });
    }
  }

  return { id: `foliage-${k}`, cells };
}

export function buildTreeLayout(days: number): TreeLayout {
  const random = createRandom(SEED);
  const rows = days * 2;
  const foliage = Array.from({ length: rows }, (_, k) => foliageRow(k, random));
  const groundWidth = 3 + 2 * (rows - 1);

  return {
    topper: [
      plainRow("topper-0", "|"),
      plainRow("topper-1", "\\|/"),
      plainRow("topper-2", "--*--"),
    ],
    foliage,
    base: [
      plainRow("trunk-0", "[_]"),
      plainRow("trunk-1", "[_]"),
      plainRow("ground", "^".repeat(groundWidth)),
    ],
  };
}

// Built once per number of days and reused: the layout never depends on the data
const layouts = new Map<number, TreeLayout>();

export function getTreeLayout(days: number): TreeLayout {
  let layout = layouts.get(days);
  if (!layout) {
    layout = buildTreeLayout(days);
    layouts.set(days, layout);
  }
  return layout;
}
