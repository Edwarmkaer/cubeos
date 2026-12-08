import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { test } from "node:test";

import { KITS, kitBySlug, kitModelUrl } from "./kits.ts";
import { assemblyTotal } from "./projects/progress.ts";

test("kits: cada kit tiene su modelo en public/models y su licencia", () => {
  for (const kit of KITS) {
    assert.ok(existsSync(`public${kitModelUrl(kit.slug)}`), kit.slug);
    assert.ok(existsSync(`public/models/${kit.slug}-licencia.txt`), kit.slug);
  }
});

test("kits: slugs únicos y canales sin repetir", () => {
  assert.equal(new Set(KITS.map((k) => k.slug)).size, KITS.length);
  for (const kit of KITS) assert.equal(new Set(kit.channels.map((c) => c.key)).size, kit.channels.length);
});

test("assemblyTotal: solo los kits con armado tienen pasos", () => {
  assert.equal(assemblyTotal({ kind: "kit", kitSlug: "microduck" }), kitBySlug("microduck")!.steps);
  assert.equal(assemblyTotal({ kind: "kit", kitSlug: "crazyflie" }), 0);
  assert.equal(assemblyTotal({ kind: "none" }), 0);
});
