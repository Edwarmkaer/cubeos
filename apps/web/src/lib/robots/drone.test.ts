import assert from "node:assert/strict";
import { test } from "node:test";

import { cameoDuration, createQuad, DASH_DEPTH, TRICKS, GRAVITY, planCameo, quadStep, seeded, SIDES, thrustRatio, tiltFromAccel } from "./drone.ts";

const gains = { kp: 6, kd: 2 * Math.sqrt(6), maxAccel: 8 };

test("el controlador lleva el dron al punto y se queda quieto", () => {
  const q = createQuad({ x: -5, y: 1, z: 0 });
  const target = { x: 1, y: -0.5, z: 0.4 };
  for (let i = 0; i < 600; i++) quadStep(q, target, 1 / 60, gains);
  assert.ok(Math.hypot(q.p.x - 1, q.p.y + 0.5, q.p.z - 0.4) < 0.01);
  assert.ok(Math.hypot(q.v.x, q.v.y, q.v.z) < 0.01);
});

test("la aceleración nunca supera el límite", () => {
  const q = createQuad({ x: 0, y: 0, z: 0 });
  for (let i = 0; i < 120; i++) {
    quadStep(q, { x: 50, y: -20, z: 0 }, 1 / 60, gains);
    assert.ok(Math.hypot(q.a.x, q.a.y, q.a.z) <= gains.maxAccel + 1e-9);
  }
});

test("para acelerar hacia un lado inclina el empuje hacia ese lado", () => {
  const right = tiltFromAccel({ x: 3, y: 0, z: 0 });
  // Girar "arriba" (0, 1, 0) un ángulo θ alrededor de z da (-sin θ, cos θ): debe apuntar a +x.
  assert.ok(-Math.sin(right.aboutZ) > 0);
  const toward = tiltFromAccel({ x: 0, y: 0, z: 3 });
  // Alrededor de x, "arriba" queda en (0, cos θ, sin θ): debe apuntar a +z.
  assert.ok(Math.sin(toward.aboutX) > 0);
  const still = tiltFromAccel({ x: 0, y: 0, z: 0 });
  assert.equal(still.aboutZ, -0);
  assert.equal(thrustRatio({ x: 0, y: 0, z: 0 }), 1);
  assert.ok(thrustRatio({ x: 0, y: GRAVITY / 2, z: 0 }) > 1.4);
});

test("cada aparición entra y sale por fuera del cuadro y se queda dentro mientras tanto", () => {
  const [halfW, halfH] = [4, 2];
  for (let seed = 1; seed < 200; seed++) {
    const rand = seeded(seed);
    const side = SIDES[seed % 3];
    const c = planCameo(side, rand, halfW, halfH);
    const outside = (p: { x: number; y: number }) => Math.abs(p.x) > halfW || p.y > halfH;
    assert.ok(outside(c.entry) && outside(c.exit), `semilla ${seed}`);
    assert.ok(Math.abs(c.hover.x) < halfW * 0.8 && Math.abs(c.hover.y) < halfH * 0.8, `semilla ${seed}`);
    if (side !== "top") assert.equal(Math.sign(c.hover.x), side === "left" ? -1 : 1);
    assert.ok(Math.abs(c.hover2.x) < halfW * 0.8 && Math.abs(c.hover2.y) < halfH * 0.8, `semilla ${seed}`);
    if (side !== "top") assert.equal(Math.sign(c.hover2.x), Math.sign(c.hover.x));
    assert.equal(c.targets.length, c.steps.length);
    assert.ok(cameoDuration(c) > 8 && cameoDuration(c) < 30, `duración ${cameoDuration(c)}`);
  }
});

test("la misma semilla da la misma aparición", () => {
  assert.deepEqual(planCameo("left", seeded(7), 4, 2), planCameo("left", seeded(7), 4, 2));
  const r = seeded(3);
  for (let i = 0; i < 1000; i++) {
    const v = r();
    assert.ok(v >= 0 && v < 1);
  }
});

test("cada aparición hace números distintos y todos sus puntos quedan a la vista", () => {
  const [halfW, halfH, camZ] = [4, 2, 6];
  const counts = new Map<string, number>();
  for (let seed = 1; seed < 400; seed++) {
    const c = planCameo(SIDES[seed % 3], seeded(seed), halfW, halfH);
    assert.equal(c.steps.length, c.targets.length);
    assert.equal(c.steps.length, c.tricks.length);
    const named = new Set(c.tricks.filter((t) => t !== null));
    assert.equal(named.size, 3, `semilla ${seed}: ${[...named].join()}`);
    for (const t of named) counts.set(t!, (counts.get(t!) ?? 0) + 1);
    assert.equal(c.flip, named.has("flip"));
    // Todos los puntos menos el último (la salida) se ven: más lejos de la cámara cabe más.
    c.targets.slice(0, -1).forEach((p) => {
      const room = (camZ - p.z) / camZ;
      assert.ok(Math.abs(p.x) < halfW * room && Math.abs(p.y) < halfH * room, `semilla ${seed}`);
    });
    if (named.has("dash")) assert.ok(c.targets.some((p) => p.z === DASH_DEPTH));
    assert.ok(c.weakProp >= 0 && c.weakProp < 4);
  }
  for (const t of TRICKS) assert.ok((counts.get(t) ?? 0) > 50, `${t} casi nunca sale`);
});
