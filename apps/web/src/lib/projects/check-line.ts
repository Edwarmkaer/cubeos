/** «Probar formato»: qué entiende CubeOS de una línea pegada del monitor serie. */

import { detectFormat, parseLine } from "../telemetry/parse.ts";

export type LineCheck =
  | { ok: false; reason: string }
  | { ok: true; format: "json" | "csv" | "kv"; values: Record<string, number>; known: string[]; extra: string[]; missing: string[] };

const NAMES = { json: "JSON", csv: "CSV", kv: "clave=valor" } as const;
export const formatName = (f: keyof typeof NAMES) => NAMES[f];

export function checkLine(line: string, declared: readonly string[]): LineCheck {
  const text = line.trim();
  if (!text) return { ok: false, reason: "Pega una línea de tu monitor serie." };
  if (text.includes("\n")) return checkLine(text.split("\n").find((l) => l.trim()) ?? "", declared);
  const format = detectFormat(text);
  if (format === "json" && !isJson(text)) return { ok: false, reason: "Empieza como JSON pero no lo es: revisa comillas y comas." };
  const parsed = parseLine(text, format);
  if (parsed.kind === "header") return { ok: false, reason: "Es una cabecera CSV (solo nombres). CubeOS la usa para nombrar las columnas; envía también líneas con números." };
  if (parsed.kind === "skip") return { ok: false, reason: text.startsWith("#") ? "Las líneas que empiezan por # se ignoran (comentarios)." : "No hay ningún número que leer en esta línea." };
  const keys = Object.keys(parsed.values);
  const set = new Set(declared);
  return {
    ok: true,
    format,
    values: parsed.values,
    known: keys.filter((k) => set.has(k)),
    extra: keys.filter((k) => !set.has(k)),
    missing: declared.filter((k) => !(k in parsed.values)),
  };
}

function isJson(text: string) {
  try {
    JSON.parse(text);
    return true;
  } catch {
    return false;
  }
}
