// Rutina de comportamientos para los robots del hero: una lista ordenada que se repite.
// Cada robot interpreta los modos a su manera (el hexápodo camina; un dron volaría).

export type Mode =
  /** Recorre su ruta. */
  | "walk"
  /** Se detiene, gira hacia la cámara (el usuario), levanta el frente y saluda con una pata. */
  | "greet"
  /** Avanza despacio y con cuidado, mirando alrededor. */
  | "explore"
  /** Se detiene y mira a un lado y al otro sin desplazarse. */
  | "scan"
  /** Se detiene a examinar el suelo que tiene delante. */
  | "probe"
  /** Se posa en el suelo, espera y vuelve a levantarse. */
  | "sit"
  /** Se detiene y baja el cuerpo, respirando. */
  | "rest";

export type Step = { mode: Mode; seconds: number };

export const HEXAPOD_ROUTINE: Step[] = [
  { mode: "walk", seconds: 6 },
  { mode: "greet", seconds: 3.8 },
  { mode: "walk", seconds: 5 },
  { mode: "scan", seconds: 3.6 },
  { mode: "explore", seconds: 7 },
  { mode: "probe", seconds: 3.4 },
  { mode: "walk", seconds: 6 },
  { mode: "sit", seconds: 5.2 },
  { mode: "walk", seconds: 4 },
  { mode: "rest", seconds: 2.4 },
];

export type RoutineClock = { index: number; time: number };

export function createClock(): RoutineClock {
  return { index: 0, time: 0 };
}

/** Avanza el reloj y devuelve el paso actual. `entered` es true en el fotograma en que empieza un paso. */
export function tick(
  clock: RoutineClock,
  dt: number,
  routine: Step[] = HEXAPOD_ROUTINE,
): { step: Step; time: number; progress: number; entered: boolean } {
  let entered = false;
  clock.time += dt;
  while (clock.time >= routine[clock.index].seconds) {
    clock.time -= routine[clock.index].seconds;
    clock.index = (clock.index + 1) % routine.length;
    entered = true;
  }
  const step = routine[clock.index];
  return { step, time: clock.time, progress: clock.time / step.seconds, entered };
}

/** Envolvente 0→1→0 dentro de [start, end] con rampas de `ramp` segundos. */
export function envelope(time: number, start: number, end: number, ramp = 0.35): number {
  if (time <= start || time >= end) return 0;
  return Math.min(1, (time - start) / ramp, (end - time) / ramp);
}

/**
 * Interpola una curva de fotogramas clave `[tiempo, valor]` (tiempos crecientes) con transiciones
 * suaves (smoothstep). Antes del primero y después del último mantiene sus valores.
 */
export function keyframes(time: number, frames: readonly (readonly [number, number])[]): number {
  if (time <= frames[0][0]) return frames[0][1];
  for (let i = 1; i < frames.length; i++) {
    const [t1, v1] = frames[i];
    if (time < t1) {
      const [t0, v0] = frames[i - 1];
      const s = (time - t0) / (t1 - t0);
      return v0 + (v1 - v0) * s * s * (3 - 2 * s);
    }
  }
  return frames[frames.length - 1][1];
}

/**
 * Arma una actuación corta para un robot que entra a escena: camina, hace `count` comportamientos
 * distintos elegidos al azar de `behaviours` (cada uno puede ser una secuencia de pasos) separados
 * por tramos caminando, y termina caminando (el componente lo saca de cuadro desde ahí).
 */
export function planAct(
  behaviours: readonly (readonly Step[])[],
  count: number,
  rand: () => number,
  walk: { mode: Mode; seconds: number } = { mode: "walk", seconds: 4 },
): Step[] {
  const pool = [...behaviours];
  const steps: Step[] = [{ ...walk, seconds: walk.seconds + 1.5 }];
  for (let i = 0; i < count && pool.length; i++) {
    const [chosen] = pool.splice(Math.floor(rand() * pool.length) % pool.length, 1);
    steps.push(...chosen.map((s) => ({ ...s })), { ...walk });
  }
  return steps;
}
