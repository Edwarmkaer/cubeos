import assert from "node:assert/strict";
import { test } from "node:test";

import { linkState, newChannels } from "./connection.ts";

const base = { supported: true, status: "live" as const, connectedAt: 1000, lastReadingAt: undefined };

test("linkState: sin Web Serial", () => assert.equal(linkState({ ...base, supported: false }), "unsupported"));
test("linkState: conectado sin lecturas, esperando", () => assert.equal(linkState(base), "waiting"));
test("linkState: lecturas de una sesión anterior no cuentan", () => assert.equal(linkState({ ...base, lastReadingAt: 500 }), "waiting"));
test("linkState: con lecturas nuevas, en vivo", () => assert.equal(linkState({ ...base, lastReadingAt: 1500 }), "live"));
test("linkState: error, conexión perdida", () => assert.equal(linkState({ ...base, status: "error" }), "lost"));
test("newChannels: solo las no declaradas, en orden de llegada", () =>
  assert.deepEqual(newChannels(["temp"], ["temp", "hum", "uv"]), ["hum", "uv"]));
