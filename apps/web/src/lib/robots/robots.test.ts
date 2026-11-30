import assert from "node:assert/strict";
import { test } from "node:test";

import { angleDelta, footTarget, GAITS, strideFor, twoLinkIK } from "./gait.ts";
import { createClock, envelope, HEXAPOD_ROUTINE, keyframes, planAct, tick } from "./routine.ts";

const near = (a: number, b: number, eps = 1e-6) => Math.abs(a - b) < eps;

test("el pie apoyado barre de +zancada a -zancada sin levantarse", () => {
  const stride = { x: 0, z: 0.4, yaw: 0 };
  const start = footTarget(1, 0, 0, stride, 0.3);
  const end = footTarget(1, 0, 0.4999, stride, 0.3);
  assert.ok(near(start.z, 0.4) && start.grounded && start.lift === 0);
  assert.ok(end.z < -0.39 && end.grounded);
  const swing = footTarget(1, 0, 0.75, stride, 0.3);
  assert.ok(!swing.grounded && near(swing.lift, 0.3));
});

test("la marcha es continua a lo largo del ciclo", () => {
  const stride = { x: 0, z: 0.4, yaw: 0.3 };
  let prev = footTarget(1, 0.5, 0, stride, 0.3);
  for (let i = 1; i <= 400; i++) {
    const f = footTarget(1, 0.5, i / 400, stride, 0.3);
    assert.ok(Math.hypot(f.x - prev.x, f.z - prev.z) < 0.02, `salto en ${i}`);
    prev = f;
  }
});

test("al girar, los pies apoyados rotan alrededor del centro del cuerpo", () => {
  const f = footTarget(0, 1, 0, { x: 0, z: 0, yaw: 0.2 }, 0);
  assert.ok(near(Math.hypot(f.x, f.z), 1));
  assert.ok(near(f.x, Math.sin(0.2)));
});

test("la zancada corresponde a la velocidad pedida", () => {
  const s = strideFor(2, 1, 1);
  assert.equal(s.z, 0.5);
  assert.equal(s.yaw, 0.25);
});

test("la cinemática inversa alcanza el punto pedido", () => {
  const { femur, tibia } = twoLinkIK(1.2, -0.5, 1, 1, 1);
  const x = Math.cos(femur) + Math.cos(tibia);
  const y = Math.sin(femur) + Math.sin(tibia);
  assert.ok(near(x, 1.2, 1e-9) && near(y, -0.5, 1e-9));
});

test("angleDelta toma el giro más corto", () => {
  assert.ok(near(angleDelta(3, -3), 2 * Math.PI - 6, 1e-9));
});

test("la rutina avanza y vuelve a empezar", () => {
  const clock = createClock();
  const total = HEXAPOD_ROUTINE.reduce((sum, s) => sum + s.seconds, 0);
  assert.equal(tick(clock, 1).step.mode, "walk");
  const second = tick(clock, HEXAPOD_ROUTINE[0].seconds);
  assert.equal(second.step.mode, HEXAPOD_ROUTINE[1].mode);
  assert.ok(second.entered);
  tick(clock, total);
  assert.equal(clock.index, 1);
});

test("envelope sube, se mantiene y baja", () => {
  assert.equal(envelope(0, 1, 3), 0);
  assert.equal(envelope(2, 1, 3), 1);
  assert.ok(envelope(1.1, 1, 3) > 0 && envelope(1.1, 1, 3) < 1);
});

test("cada marcha deja apoyados los pies que le corresponden", () => {
  const still = { x: 0, z: 0, yaw: 0 };
  for (const [name, minGrounded] of [["tripod", 3], ["ripple", 4], ["wave", 5]] as const) {
    const { duty, phase } = GAITS[name];
    for (let i = 0; i < 600; i++) {
      const c = i / 600;
      const down = phase.filter((p) => footTarget(1, 0, c + p, still, 0.2, duty).grounded).length;
      assert.ok(down >= minGrounded, `${name}: ${down} pies apoyados en ${c}`);
    }
  }
});

test("el trípode mantiene los dos grupos de siempre", () => {
  assert.deepEqual(GAITS.tripod.phase, [0, 0.5, 0, 0.5, 0, 0.5]);
});

test("los pies apoyados no patinan al avanzar y desplazarse de lado, con cualquier marcha", () => {
  const period = 2;
  for (const name of ["tripod", "ripple", "wave"] as const) {
    const { duty } = GAITS[name];
    const [forward, strafe] = [0.8, 0.3];
    const stride = strideFor(forward, 0, period, duty, strafe);
    // Posición en el suelo = cuerpo (avanza a velocidad constante) + pie en el marco del cuerpo.
    const world = (tau: number) => {
      const f = footTarget(1, 0.5, tau / period, stride, 0.2, duty);
      return [strafe * tau + f.x, forward * tau + f.z];
    };
    const [x0, z0] = world(0);
    for (let tau = 0; tau < duty * period; tau += 0.01) {
      const [x, z] = world(tau);
      assert.ok(near(x, x0, 1e-9) && near(z, z0, 1e-9), `${name} patina en ${tau}`);
    }
  }
});

test("al girar en el sitio, el pie apoyado queda fijo en el suelo", () => {
  const period = 1.5;
  const { duty } = GAITS.wave;
  const turn = 0.9;
  const stride = strideFor(0, turn, period, duty);
  const world = (tau: number) => {
    const f = footTarget(0.4, 1, tau / period, stride, 0, duty);
    const h = turn * tau; // rotation.y del cuerpo
    return [f.x * Math.cos(h) + f.z * Math.sin(h), -f.x * Math.sin(h) + f.z * Math.cos(h)];
  };
  const [x0, z0] = world(0);
  for (let tau = 0; tau < duty * period; tau += 0.01) {
    const [x, z] = world(tau);
    assert.ok(near(x, x0, 1e-9) && near(z, z0, 1e-9), `patina en ${tau}`);
  }
});

test("keyframes mantiene los extremos e interpola suave", () => {
  const frames = [
    [1, 0],
    [2, 1],
    [3, 1],
    [4, -1],
  ] as const;
  assert.equal(keyframes(0, frames), 0);
  assert.equal(keyframes(2.5, frames), 1);
  assert.equal(keyframes(9, frames), -1);
  assert.ok(near(keyframes(1.5, frames), 0.5));
  assert.ok(keyframes(1.1, frames) < 0.1); // arranca despacio
  let prev = -Infinity;
  for (let t = 1; t <= 2; t += 0.01) {
    const v = keyframes(t, frames);
    assert.ok(v >= prev - 1e-12);
    prev = v;
  }
});

test("la rutina usa solo modos conocidos y pasos con duración", () => {
  const modes = new Set(["walk", "greet", "explore", "scan", "probe", "sit", "rest"]);
  for (const s of HEXAPOD_ROUTINE) assert.ok(modes.has(s.mode) && s.seconds > 0);
});

test("una actuación alterna caminatas y comportamientos distintos", () => {
  const behaviours = [[{ mode: "greet", seconds: 3 }], [{ mode: "scan", seconds: 3 }], [{ mode: "explore", seconds: 5 }, { mode: "probe", seconds: 3 }]] as const;
  for (let seed = 0; seed < 20; seed++) {
    let k = seed;
    const rand = () => ((k = (k * 9301 + 49297) % 233280) / 233280);
    const act = planAct(behaviours, 2, rand);
    assert.equal(act[0].mode, "walk");
    assert.equal(act.at(-1)!.mode, "walk");
    const modes = act.filter((s) => s.mode !== "walk").map((s) => s.mode);
    assert.ok(modes.length >= 2 && new Set(modes).size === modes.length, modes.join());
  }
  assert.equal(planAct(behaviours, 9, Math.random).filter((s) => s.mode !== "walk").length, 4);
});
