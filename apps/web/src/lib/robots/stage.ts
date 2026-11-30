// Director de escena de los robots: decide quién sale y cuándo. Puro (sin DOM ni React).
// Regla de oro: nunca hay dos actores en escena a la vez. Cada actor entra, hace su número y avisa
// al salir (`exit`); entonces el escenario queda vacío un rato y le toca al siguiente.

export type Actor = "hexapod" | "drone";

/** Orden de los turnos y quién abre la función cuando está disponible. */
export const ACTOR_ORDER: readonly Actor[] = ["hexapod", "drone"];

export type StageState = {
  /** Actores disponibles en la página actual (el hexápodo solo existe en la portada). */
  actors: Actor[];
  /** Quién está en escena, o null si está vacía. */
  current: Actor | null;
  /** Momento (ms) en que el actual entró a escena. */
  since: number;
  /** Momento (ms) en que entra el siguiente si la escena está vacía; null si no hay nadie disponible. */
  until: number | null;
  /** Último actor que salió y cuántas veces seguidas le tocó (para no repetirlo de más). */
  last: Actor | null;
  streak: number;
  /** El usuario lo está controlando: no se le saca por tiempo. */
  held: boolean;
  /** Momento en que empezó el control y tiempo total controlado en esta actuación (no cuenta). */
  heldFrom: number;
  paused: number;
};

export type StageEvent =
  | { type: "register"; actor: Actor; now: number }
  | { type: "unregister"; actor: Actor; now: number }
  | { type: "exit"; actor: Actor; now: number }
  | { type: "request"; actor: Actor; now: number }
  | { type: "hold"; actor: Actor; on: boolean; now: number }
  | { type: "tick"; now: number };

/** Más que esto en escena se considera atascado (p. ej. pestaña en segundo plano) y se le saca. */
export const MAX_ACT_MS = 180_000;

type Range = readonly [number, number];
/** Pausa con la escena vacía entre actuaciones: corta en la portada, larga si solo vuela el dron. */
const GAP_WITH_HEXAPOD: Range = [800, 3200];
const GAP_DRONE_ONLY: Range = [6000, 12000];
/** Probabilidad de que repita el mismo actor (nunca más de MAX_STREAK veces seguidas). */
export const REPEAT_CHANCE = 0.3;
export const MAX_STREAK = 2;
/** Primera entrada de cada actor si es quien abre. */
// El hexápodo espera a que se desvanezca la pantalla de carga para que se vea su entrada.
const FIRST: Record<Actor, Range> = { hexapod: [1400, 1400], drone: [3000, 6000] };

const pick = ([lo, hi]: Range, rand: () => number) => lo + rand() * (hi - lo);

export function createStage(): StageState {
  return { actors: [], current: null, since: 0, until: null, last: null, streak: 0, held: false, heldFrom: 0, paused: 0 };
}

/** Pausa que sigue a una salida, según quién está disponible. */
export function gapFor(actors: readonly Actor[], rand: () => number): number {
  return pick(actors.includes("hexapod") ? GAP_WITH_HEXAPOD : GAP_DRONE_ONLY, rand);
}

/**
 * Siguiente actor, al azar: casi siempre le toca a otro que el que acaba de salir, a veces repite,
 * pero nunca más de MAX_STREAK veces seguidas.
 */
export function nextActor(s: StageState, rand: () => number = Math.random): Actor | null {
  if (!s.actors.length) return null;
  if (s.last === null) return s.actors[0]; // abre la función el primero en el orden
  const others = s.actors.filter((a) => a !== s.last);
  if (!others.length) return s.actors[0];
  const canRepeat = s.last !== null && s.actors.includes(s.last) && s.streak < MAX_STREAK;
  if (canRepeat && rand() < REPEAT_CHANCE) return s.last;
  return others[Math.floor(rand() * others.length) % others.length];
}

function sorted(actors: Actor[]): Actor[] {
  return ACTOR_ORDER.filter((a) => actors.includes(a));
}

function empty(s: StageState, now: number, rand: () => number, last: Actor | null): StageState {
  const streak = last !== null && last === s.last ? s.streak + 1 : 1;
  return { ...s, current: null, last, streak, held: false, paused: 0, until: s.actors.length ? now + gapFor(s.actors, rand) : null };
}

export function stageReduce(s: StageState, e: StageEvent, rand: () => number = Math.random): StageState {
  switch (e.type) {
    case "register": {
      if (s.actors.includes(e.actor)) return s;
      const actors = sorted([...s.actors, e.actor]);
      const next = { ...s, actors };
      if (s.current) return next;
      // Quien abre la función (el primero en el orden) adelanta la entrada si le toca antes.
      const opener = actors[0] === e.actor;
      const at = e.now + pick(FIRST[e.actor], rand);
      return { ...next, until: opener || s.until === null ? Math.min(s.until ?? Infinity, at) : s.until };
    }
    case "unregister": {
      if (!s.actors.includes(e.actor)) return s;
      const next = { ...s, actors: s.actors.filter((a) => a !== e.actor) };
      if (s.current === e.actor) return empty(next, e.now, rand, e.actor);
      return next.actors.length ? next : { ...next, until: null };
    }
    case "exit":
      return s.current === e.actor ? empty(s, e.now, rand, e.actor) : s;
    case "request":
      // Entrada a pedido (p. ej. para probar): solo si la escena está vacía.
      if (s.current || !s.actors.includes(e.actor)) return s;
      return { ...s, current: e.actor, since: e.now, paused: 0, until: null };
    case "hold":
      // El tiempo controlado no cuenta para sacarlo por tiempo.
      if (s.current !== e.actor) return s;
      if (e.on === s.held) return s;
      return e.on ? { ...s, held: true, heldFrom: e.now } : { ...s, held: false, paused: s.paused + e.now - s.heldFrom };
    case "tick": {
      if (s.current) return !s.held && e.now - s.since - s.paused > MAX_ACT_MS ? empty(s, e.now, rand, s.current) : s;
      if (s.until === null || e.now < s.until) return s;
      const actor = nextActor(s, rand);
      return actor ? { ...s, current: actor, since: e.now, paused: 0, until: null } : s;
    }
  }
}

/** Cuándo conviene volver a mirar el escenario (ms), o null si no hay nada pendiente. */
export function nextWake(s: StageState): number | null {
  if (s.current) return s.held ? null : s.since + s.paused + MAX_ACT_MS + 1;
  return s.until;
}
