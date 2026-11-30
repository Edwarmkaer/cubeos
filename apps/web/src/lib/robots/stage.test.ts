import assert from "node:assert/strict";
import { test } from "node:test";

import { createStage, MAX_ACT_MS, nextWake, type StageEvent, stageReduce, type StageState } from "./stage.ts";

const rand = () => 0.5;
const run = (events: StageEvent[], s: StageState = createStage()) => events.reduce((acc, e) => stageReduce(acc, e, rand), s);

test("en la portada abre el hexápodo y luego se turnan con el dron, con pausas vacías", () => {
  let s = run([
    { type: "register", actor: "drone", now: 0 },
    { type: "register", actor: "hexapod", now: 10 },
  ]);
  assert.equal(s.current, null);
  assert.ok(s.until !== null && s.until <= 1500, "el hexápodo entra apenas se va la carga");
  s = stageReduce(s, { type: "tick", now: s.until! }, rand);
  assert.equal(s.current, "hexapod");
  s = stageReduce(s, { type: "exit", actor: "hexapod", now: 20000 }, rand);
  assert.equal(s.current, null);
  assert.equal(s.until, 20000 + 2000);
  s = stageReduce(s, { type: "tick", now: 21999 }, rand);
  assert.equal(s.current, null);
  s = stageReduce(s, { type: "tick", now: 22000 }, rand);
  assert.equal(s.current, "drone");
  s = stageReduce(s, { type: "exit", actor: "drone", now: 40000 }, rand);
  s = stageReduce(s, { type: "tick", now: 42000 }, rand);
  assert.equal(s.current, "hexapod");
});

test("nunca hay dos actores: un pedido con la escena ocupada no hace nada", () => {
  let s = run([
    { type: "register", actor: "hexapod", now: 0 },
    { type: "register", actor: "drone", now: 0 },
    { type: "tick", now: 1500 },
  ]);
  assert.equal(s.current, "hexapod");
  s = stageReduce(s, { type: "request", actor: "drone", now: 1600 }, rand);
  assert.equal(s.current, "hexapod");
  s = stageReduce(s, { type: "exit", actor: "drone", now: 1700 }, rand);
  assert.equal(s.current, "hexapod", "salir sin estar en escena no cambia nada");
});

test("fuera de la portada solo vuela el dron, con pausas largas", () => {
  let s = run([{ type: "register", actor: "drone", now: 0 }]);
  assert.equal(s.until, 4500);
  s = stageReduce(s, { type: "tick", now: 4500 }, rand);
  assert.equal(s.current, "drone");
  s = stageReduce(s, { type: "exit", actor: "drone", now: 20000 }, rand);
  assert.equal(s.until, 20000 + 9000);
  s = stageReduce(s, { type: "tick", now: 29000 }, rand);
  assert.equal(s.current, "drone");
});

test("si el hexápodo se va de la página en plena actuación, la escena queda libre", () => {
  let s = run([
    { type: "register", actor: "drone", now: 0 },
    { type: "register", actor: "hexapod", now: 0 },
    { type: "tick", now: 1500 },
  ]);
  assert.equal(s.current, "hexapod");
  s = stageReduce(s, { type: "unregister", actor: "hexapod", now: 3000 }, rand);
  assert.equal(s.current, null);
  assert.deepEqual(s.actors, ["drone"]);
  assert.equal(s.until, 3000 + 9000);
});

test("un actor atascado sale solo tras el tiempo máximo", () => {
  let s = run([
    { type: "register", actor: "drone", now: 0 },
    { type: "request", actor: "drone", now: 0 },
  ]);
  assert.equal(nextWake(s), MAX_ACT_MS + 1);
  s = stageReduce(s, { type: "tick", now: MAX_ACT_MS + 1 }, rand);
  assert.equal(s.current, null);
});

test("sin actores no hay nada programado", () => {
  let s = run([
    { type: "register", actor: "drone", now: 0 },
    { type: "unregister", actor: "drone", now: 1 },
  ]);
  assert.equal(s.until, null);
  assert.equal(nextWake(s), null);
  s = stageReduce(s, { type: "tick", now: 1e9 }, rand);
  assert.equal(s.current, null);
});

test("el turno es al azar: a veces repite, pero nunca más de dos veces seguidas", () => {
  const always = () => 0; // siempre elige repetir
  let s = [
    { type: "register", actor: "hexapod", now: 0 },
    { type: "register", actor: "drone", now: 0 },
  ].reduce((acc, e) => stageReduce(acc, e as StageEvent, always), createStage());
  const seen: string[] = [];
  let now = 0;
  for (let i = 0; i < 6; i++) {
    now = s.until!;
    s = stageReduce(s, { type: "tick", now }, always);
    seen.push(s.current!);
    s = stageReduce(s, { type: "exit", actor: s.current!, now: now + 1000 }, always);
  }
  assert.deepEqual(seen, ["hexapod", "hexapod", "drone", "drone", "hexapod", "hexapod"]);
});

test("mientras el usuario lo controla no se le saca por tiempo, y lo controlado no cuenta", () => {
  let s = run([
    { type: "register", actor: "drone", now: 0 },
    { type: "request", actor: "drone", now: 0 },
    { type: "hold", actor: "drone", on: true, now: 1000 },
  ]);
  assert.equal(nextWake(s), null);
  s = stageReduce(s, { type: "tick", now: MAX_ACT_MS * 3 }, rand);
  assert.equal(s.current, "drone");
  s = stageReduce(s, { type: "hold", actor: "drone", on: false, now: 1000 + 600_000 }, rand);
  s = stageReduce(s, { type: "tick", now: MAX_ACT_MS + 600_000 }, rand);
  assert.equal(s.current, "drone", "los 10 minutos controlado no cuentan");
  s = stageReduce(s, { type: "tick", now: MAX_ACT_MS + 600_002 }, rand);
  assert.equal(s.current, null);
});
