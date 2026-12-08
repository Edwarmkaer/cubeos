import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";

import { microduckSteps, partLabel, stepOf } from "./microduck.ts";

// Mallas del GLB real: el bloque JSON de un .glb empieza en el byte 20 (cabecera de 12 + 8 del bloque).
const glb = readFileSync(new URL("../../../public/models/microduck.glb", import.meta.url));
const json = JSON.parse(glb.subarray(20, 20 + glb.readUInt32LE(12)).toString("utf8")) as {
  nodes: { mesh?: number; extras?: { part?: string; body?: string } }[];
};
const meshes = json.nodes.filter((n) => n.mesh !== undefined).map((n) => n.extras as { part: string; body: string });

test("cada malla del Microduck pertenece a un paso", () => {
  assert.equal(meshes.length, 67);
  const orphans = meshes.filter((m) => stepOf(m.part, m.body) < 0);
  assert.deepEqual(orphans, []);
});

test("ningún paso queda vacío", () => {
  const used = new Set(meshes.map((m) => stepOf(m.part, m.body)));
  microduckSteps.forEach((s, i) => assert.ok(used.has(i), `paso vacío: ${s.id}`));
});

test("las piezas sueltas mandan sobre su eslabón", () => {
  assert.equal(microduckSteps[stepOf("top_head_shell", "bottom_head_shell")].id, "cierre");
  assert.equal(microduckSteps[stepOf("np_f550_f570_3200mah", "trunk_base")].id, "bateria");
  assert.equal(microduckSteps[stepOf("trunk_base", "trunk_base")].id, "tronco");
});

test("toda pieza tiene un nombre legible", () => {
  for (const m of meshes) assert.doesNotMatch(partLabel(m.part), /_/, m.part);
  assert.equal(partLabel("xl330_mg"), "Servo XL330 (piñones metálicos)");
});
