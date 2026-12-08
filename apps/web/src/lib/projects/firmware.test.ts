import assert from "node:assert/strict";
import { test } from "node:test";

import { checkLine } from "./check-line.ts";
import { firmware, fnName } from "./firmware.ts";

const project = {
  name: "Estación",
  baudRate: 9600,
  channels: [
    { key: "temperature", label: "Temperatura", unit: "°C", digits: 1 },
    { key: "imu.roll", label: "Roll", unit: "°", digits: 2 },
  ],
};

test("fnName: nombres de función válidos", () => {
  assert.equal(fnName("temperature"), "Temperature");
  assert.equal(fnName("imu.roll"), "ImuRoll");
  assert.equal(fnName("3v3"), "C3v3");
});

test("firmware: usa los baudios y una función por canal", () => {
  for (const target of ["arduino", "esp32"] as const) {
    const code = firmware(target, project);
    assert.match(code, /Serial\.begin\(9600\)/);
    assert.match(code, /leerTemperature\(\)/);
    assert.match(code, /leerImuRoll\(\)/);
  }
  assert.match(firmware("micropython", project), /"imu\.roll": round\(leer_imu_roll\(\), 2\)/);
});

test("firmware: sin canales, un canal de ejemplo", () => {
  assert.match(firmware("arduino", { ...project, channels: [] }), /leerValor/);
});

test("firmware ESP32: la línea que imprime es el JSON que entiende CubeOS", () => {
  const fmt = firmware("esp32", project).match(/snprintf\(linea, sizeof linea, "(.*)",/)![1];
  const line = fmt.replace(/\\"/g, '"').replace(/%\.(\d)f/g, (_, d) => (1.5).toFixed(Number(d)));
  const res = checkLine(line, ["temperature", "imu.roll"]);
  assert.ok(res.ok && res.missing.length === 0 && res.extra.length === 0);
});

test("checkLine: reconoce canales declarados, nuevos y faltantes", () => {
  const res = checkLine('{"temperature":21.5,"hum":40}', ["temperature", "pressure"]);
  assert.ok(res.ok);
  assert.deepEqual([res.known, res.extra, res.missing], [["temperature"], ["hum"], ["pressure"]]);
});

test("checkLine: explica los errores comunes", () => {
  assert.equal(checkLine("", []).ok, false);
  assert.match((checkLine('{"t":1,}', []) as { reason: string }).reason, /JSON/);
  assert.match((checkLine("temp,hum", []) as { reason: string }).reason, /cabecera/);
  assert.ok(checkLine("t=21.5 h=40", ["t"]).ok);
});
