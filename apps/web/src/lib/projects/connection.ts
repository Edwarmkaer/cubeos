/** Estado de la conexión del proyecto, tal como lo ve el usuario (docs/specs/proyectos.md §4.6). */

export type LinkState = "unsupported" | "idle" | "connecting" | "waiting" | "live" | "lost";

export function linkState({
  supported,
  status,
  connectedAt,
  lastReadingAt,
}: {
  supported: boolean;
  status: "idle" | "connecting" | "live" | "error";
  connectedAt: number | null;
  lastReadingAt: number | undefined;
}): LinkState {
  if (!supported) return "unsupported";
  if (status === "connecting") return "connecting";
  if (status === "error") return "lost";
  if (status === "idle") return "idle";
  return lastReadingAt !== undefined && connectedAt !== null && lastReadingAt >= connectedAt ? "live" : "waiting";
}

/** Tras cuánto tiempo esperando datos se muestra la pista. */
export const WAIT_HINT_MS = 5000;

/** Claves que llegaron y el proyecto aún no declara. */
export function newChannels(declared: readonly string[], arrived: readonly string[]) {
  const known = new Set(declared);
  return arrived.filter((k) => !known.has(k));
}
