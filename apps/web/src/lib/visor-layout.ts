// Reparto de la pantalla del visor: sin foco, orientación y mapa arriba y las métricas abajo;
// con una tarjeta enfocada, esa ocupa la columna principal y el resto queda en un riel a la derecha.

export type GridPlan = {
  columns: string;
  rows: string;
  /** Posición de cada tarjeta por id (valores para grid-column / grid-row). */
  cells: Record<string, { column: string; row: string }>;
};

const MAX_METRICS_PER_ROW = 6;
const MAX_RAIL_ROWS = 5;

const gcd = (a: number, b: number): number => (b ? gcd(b, a % b) : a);
const lcm = (a: number, b: number) => (a * b) / gcd(a, b);
const repeat = (n: number, track: string) => Array.from({ length: n }, () => track).join(" ");

export function planGrid(big: string[], metrics: string[], focus: string | null): GridPlan {
  const all = [...big, ...metrics];
  const cells: GridPlan["cells"] = {};

  if (focus && all.includes(focus) && all.length > 1) {
    const rest = all.filter((id) => id !== focus);
    const railCols = rest.length > MAX_RAIL_ROWS ? 2 : 1;
    const railRows = Math.ceil(rest.length / railCols);
    cells[focus] = { column: "1", row: `1 / ${railRows + 1}` };
    rest.forEach((id, i) => {
      cells[id] = { column: String(2 + (i % railCols)), row: String(1 + Math.floor(i / railCols)) };
    });
    return {
      columns: `minmax(0, ${railCols === 2 ? 2.6 : 3}fr) ${repeat(railCols, "minmax(0, 1fr)")}`,
      rows: repeat(railRows, "minmax(0, 1fr)"),
      cells,
    };
  }

  const metricRows = Math.ceil(metrics.length / MAX_METRICS_PER_ROW);
  const perRow = metricRows ? Math.ceil(metrics.length / metricRows) : 0;
  const cols = lcm(big.length || 1, perRow || 1);
  const rows: string[] = [];

  if (big.length) {
    rows.push(metrics.length ? "minmax(0, 1.75fr)" : "minmax(0, 1fr)");
    const span = cols / big.length;
    big.forEach((id, i) => {
      cells[id] = { column: `${1 + i * span} / span ${span}`, row: "1" };
    });
  }
  const first = rows.length + 1;
  for (let r = 0; r < metricRows; r++) rows.push("minmax(0, 1fr)");
  const span = cols / (perRow || 1);
  metrics.forEach((id, i) => {
    cells[id] = { column: `${1 + (i % perRow) * span} / span ${span}`, row: String(first + Math.floor(i / perRow)) };
  });

  return { columns: repeat(cols, "minmax(0, 1fr)"), rows: rows.join(" ") || "minmax(0, 1fr)", cells };
}
