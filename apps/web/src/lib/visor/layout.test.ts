import assert from "node:assert/strict";
import { test } from "node:test";

import { addBlock, defaultBoard, findSpot, initialBoard, readingOrder, removeBlock, withLayout } from "./layout.ts";

test("por defecto: monitor a la izquierda y modelo a la derecha, llenando la pantalla", () => {
  const b = defaultBoard();
  assert.deepEqual(b.blocks.map((x) => x.id), ["monitor", "model"]);
  assert.deepEqual(b.layout.map((c) => [c.x, c.w, c.h]), [[0, 5, 12], [5, 7, 12]]);
});

test("un bloque nuevo va al primer hueco o, si no cabe, debajo", () => {
  assert.deepEqual(findSpot([], 3, 3), { x: 0, y: 0 });
  assert.deepEqual(findSpot([{ i: "a", x: 0, y: 0, w: 6, h: 12 }], 3, 3), { x: 6, y: 0 });
  assert.deepEqual(findSpot(defaultBoard().layout, 3, 3), { x: 0, y: 12 });
});

test("monitor y modelo son únicos; el monitor no se quita", () => {
  const b = defaultBoard();
  assert.equal(addBlock(b, "model"), b);
  assert.equal(removeBlock(b, "monitor"), b);
  const sinModelo = removeBlock(b, "model");
  assert.deepEqual(sinModelo.blocks.map((x) => x.id), ["monitor"]);
  assert.equal(addBlock(sinModelo, "model").blocks.length, 2);
});

test("añadir y quitar un valor de un canal", () => {
  const b = addBlock(defaultBoard(), "value", "temperature");
  const v = b.blocks.at(-1)!;
  assert.equal(v.kind, "value");
  assert.equal(v.channel, "temperature");
  assert.ok(b.layout.some((c) => c.i === v.id));
  assert.deepEqual(removeBlock(b, v.id), defaultBoard());
});

test("el layout guardado ignora celdas sin bloque y campos extra", () => {
  const b = withLayout(defaultBoard(), [
    { i: "monitor", x: 0, y: 0, w: 4, h: 6, moved: false } as never,
    { i: "fantasma", x: 0, y: 0, w: 1, h: 1 },
  ]);
  assert.deepEqual(b.layout, [{ i: "monitor", x: 0, y: 0, w: 4, h: 6 }]);
});

test("en móvil se apilan por filas y luego columnas", () => {
  const b = { ...defaultBoard(), layout: [{ i: "monitor", x: 0, y: 6, w: 12, h: 6 }, { i: "model", x: 0, y: 0, w: 12, h: 6 }] };
  assert.deepEqual(readingOrder(b).map((x) => x.id), ["model", "monitor"]);
});

test("tablero inicial: valores arriba, monitor y modelo debajo", () => {
  const b = initialBoard({ hasModel: true, channels: ["t", "h", "p", "uv", "v"] });
  const at = (i: string) => b.layout.find((c) => c.i === i)!;
  assert.deepEqual([at("value:t").x, at("value:t").y, at("value:v").x, at("value:v").y], [0, 0, 0, 3]);
  assert.deepEqual([at("monitor").y, at("monitor").h, at("model").x], [6, 6, 5]);
  assert.equal(new Set(b.blocks.map((x) => x.id)).size, b.blocks.length);
});

test("tablero inicial sin modelo ni canales: solo el monitor a todo lo ancho", () => {
  assert.deepEqual(initialBoard({ hasModel: false, channels: [] }), {
    blocks: [{ id: "monitor", kind: "monitor" }],
    layout: [{ i: "monitor", x: 0, y: 0, w: 12, h: 12 }],
  });
});
