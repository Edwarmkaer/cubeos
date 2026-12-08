/** Organización de los bloques del visor: qué bloques hay y dónde está cada uno en la rejilla. */

export type BlockKind = "monitor" | "model" | "value" | "chart";
export type Block = { id: string; kind: BlockKind; channel?: string };
export type Cell = { i: string; x: number; y: number; w: number; h: number };
export type Board = { blocks: Block[]; layout: Cell[] };

/** Columnas de la rejilla y filas que llenan la pantalla (más filas añaden desplazamiento). */
export const COLS = 12;
export const ROWS = 12;

/** Tamaño inicial y mínimo de cada tipo de bloque, en celdas. */
export const SIZES: Record<BlockKind, { w: number; h: number; minW: number; minH: number }> = {
  monitor: { w: 5, h: 12, minW: 3, minH: 3 },
  model: { w: 7, h: 12, minW: 3, minH: 3 },
  value: { w: 3, h: 3, minW: 2, minH: 2 },
  chart: { w: 6, h: 4, minW: 3, minH: 3 },
};

/** Monitor y modelo son únicos; el monitor no se quita porque ahí se conecta la placa. */
export const SINGLETON: BlockKind[] = ["monitor", "model"];
export const REMOVABLE = (b: Block) => b.kind !== "monitor";

export function defaultBoard(): Board {
  return {
    blocks: [
      { id: "monitor", kind: "monitor" },
      { id: "model", kind: "model" },
    ],
    layout: [
      { i: "monitor", x: 0, y: 0, ...pick(SIZES.monitor) },
      { i: "model", x: 5, y: 0, ...pick(SIZES.model) },
    ],
  };
}

function pick({ w, h }: { w: number; h: number }) {
  return { w, h };
}

const overlaps = (a: Omit<Cell, "i">, b: Omit<Cell, "i">) =>
  a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;

/** Primer hueco libre (de arriba abajo, de izquierda a derecha); si no cabe, debajo de todo. */
export function findSpot(layout: Cell[], w: number, h: number): { x: number; y: number } {
  const bottom = layout.reduce((m, c) => Math.max(m, c.y + c.h), 0);
  for (let y = 0; y + h <= Math.max(ROWS, bottom); y++) {
    for (let x = 0; x + w <= COLS; x++) {
      if (!layout.some((c) => overlaps(c, { x, y, w, h }))) return { x, y };
    }
  }
  return { x: 0, y: bottom };
}

export function addBlock(board: Board, kind: BlockKind, channel?: string): Board {
  if (SINGLETON.includes(kind) && board.blocks.some((b) => b.kind === kind)) return board;
  const id = SINGLETON.includes(kind) ? kind : `${kind}:${channel ?? ""}:${Date.now().toString(36)}`;
  const { w, h } = SIZES[kind];
  const spot = findSpot(board.layout, w, h);
  return {
    blocks: [...board.blocks, { id, kind, ...(channel ? { channel } : {}) }],
    layout: [...board.layout, { i: id, ...spot, w, h }],
  };
}

export function removeBlock(board: Board, id: string): Board {
  const block = board.blocks.find((b) => b.id === id);
  if (!block || !REMOVABLE(block)) return board;
  return { blocks: board.blocks.filter((b) => b.id !== id), layout: board.layout.filter((c) => c.i !== id) };
}

/** Guarda solo posición y tamaño de los bloques que existen. */
export function withLayout(board: Board, layout: readonly Cell[]): Board {
  const ids = new Set(board.blocks.map((b) => b.id));
  return { ...board, layout: layout.filter((c) => ids.has(c.i)).map(({ i, x, y, w, h }) => ({ i, x, y, w, h })) };
}

/** Orden de lectura (filas y luego columnas): el que se usa en móvil, donde los bloques se apilan. */
export function readingOrder(board: Board): Block[] {
  const pos = new Map(board.layout.map((c) => [c.i, c]));
  return [...board.blocks].sort((a, b) => {
    const pa = pos.get(a.id), pb = pos.get(b.id);
    return (pa?.y ?? 0) - (pb?.y ?? 0) || (pa?.x ?? 0) - (pb?.x ?? 0);
  });
}

/**
 * Tablero con el que nace un proyecto: arriba un Valor por canal declarado (cuatro por fila) y
 * debajo el Monitor y, si hay representación, el Modelo, llenando el resto de la pantalla.
 */
export function initialBoard({ hasModel, channels }: { hasModel: boolean; channels: string[] }): Board {
  const perRow = 4;
  const rows = Math.ceil(channels.length / perRow);
  const top = rows * SIZES.value.h;
  const h = Math.max(ROWS - top, 6);
  const values = channels.map((channel, n) => ({
    block: { id: `value:${channel}`, kind: "value" as const, channel },
    cell: { i: `value:${channel}`, x: (n % perRow) * SIZES.value.w, y: Math.floor(n / perRow) * SIZES.value.h, w: SIZES.value.w, h: SIZES.value.h },
  }));
  const monitorW = hasModel ? SIZES.monitor.w : COLS;
  return {
    blocks: [{ id: "monitor", kind: "monitor" }, ...(hasModel ? [{ id: "model", kind: "model" as const }] : []), ...values.map((v) => v.block)],
    layout: [
      { i: "monitor", x: 0, y: top, w: monitorW, h },
      ...(hasModel ? [{ i: "model", x: monitorW, y: top, w: COLS - monitorW, h }] : []),
      ...values.map((v) => v.cell),
    ],
  };
}
