import assert from "node:assert/strict";
import { test } from "node:test";

import { floorPlane } from "./floor-plane.ts";

test("el centro de la pantalla es el centro del plano", () => {
  const { toPlane } = floorPlane(1920, 1060, 58);
  const p = toPlane(960, 530);
  assert.ok(Math.abs(p.x - 960) < 1e-6 && Math.abs(p.y - 530) < 1e-6);
});

test("ida y vuelta entre pantalla y plano", () => {
  const { toPlane, toScreen } = floorPlane(1920, 1060, 58);
  const p = toPlane(64, 104);
  const s = toScreen(p.x, p.y);
  assert.ok(Math.abs(s.x - 64) < 1e-6 && Math.abs(s.y - 104) < 1e-6);
});

test("arriba el plano se aleja: la misma distancia en pantalla cubre más plano", () => {
  const { toPlane } = floorPlane(1920, 1060, 58);
  const near = toPlane(1060, 900).x - toPlane(860, 900).x;
  const far = toPlane(1060, 100).x - toPlane(860, 100).x;
  assert.ok(far > near);
});
