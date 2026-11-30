import assert from "node:assert/strict";
import { test } from "node:test";

import { planGrid } from "./visor-layout.ts";

test("sin foco: orientación y mapa comparten la fila de arriba y las métricas la de abajo", () => {
  const plan = planGrid(["att", "map"], ["a", "b", "c", "d"], null);
  assert.equal(plan.columns.split("minmax").length - 1, 4);
  assert.deepEqual(plan.cells.att, { column: "1 / span 2", row: "1" });
  assert.deepEqual(plan.cells.map, { column: "3 / span 2", row: "1" });
  assert.deepEqual(plan.cells.d, { column: "4 / span 1", row: "2" });
});

test("muchas métricas se reparten en varias filas", () => {
  const plan = planGrid([], ["a", "b", "c", "d", "e", "f", "g", "h"], null);
  assert.equal(plan.rows.split("minmax").length - 1, 2);
  assert.equal(plan.cells.e.row, "2");
});

test("con foco: la tarjeta ocupa la columna principal y el resto va al riel", () => {
  const plan = planGrid(["att", "map"], ["a", "b"], "a");
  assert.deepEqual(plan.cells.a, { column: "1", row: "1 / 4" });
  assert.deepEqual(plan.cells.att, { column: "2", row: "1" });
  assert.deepEqual(plan.cells.b, { column: "2", row: "3" });
});

test("un foco que ya no existe se ignora", () => {
  const plan = planGrid(["att"], ["a"], "gone");
  assert.equal(plan.cells.att.row, "1");
  assert.equal(plan.cells.a.row, "2");
});
