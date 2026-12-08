import assert from "node:assert/strict";
import { test } from "node:test";

import { nextStep, nextStepLabel, projectSteps } from "./progress.ts";

const base = { _id: "p", model: { kind: "none" }, assemblyDone: [], codeDone: false };

test("sin modelo no hay paso de armado; empieza por el código", () => {
  assert.deepEqual(projectSteps(base).map((s) => s.id), ["codigo", "conectar", "tablero"]);
  assert.equal(nextStep(base).id, "codigo");
  assert.equal(nextStepLabel(base), "Escribe el código");
});

test("con armado pendiente, el armado va primero y muestra el avance", () => {
  const p = { ...base, model: { kind: "kit" }, assemblyDone: ["a"], assemblyTotal: 3 };
  const [armado] = projectSteps(p);
  assert.equal(armado.id, "armado");
  assert.match(armado.detail, /1\/3/);
  assert.equal(nextStep(p).id, "armado");
});

test("con código hecho toca conectar; con la primera lectura, todo listo", () => {
  assert.equal(nextStep({ ...base, codeDone: true }).id, "conectar");
  const listo = { ...base, codeDone: true, firstReadingAt: 1 };
  assert.ok(projectSteps(listo).every((s) => s.done));
  assert.equal(nextStepLabel(listo), "Listo · abre el tablero");
});
