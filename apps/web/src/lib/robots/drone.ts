// Vuelo de un cuadricóptero para las apariciones del dron, sin dependencias de three.js.
// Modelo sencillo de simulador (estilo Gazebo): un controlador PD lleva el dron hacia un punto,
// la aceleración está limitada y la inclinación del cuerpo sale de esa aceleración, igual que en
// un multirrotor real, que acelera inclinando el empuje.

import type { Step } from "./routine.ts";

export type Vec3 = { x: number; y: number; z: number };
export type QuadState = { p: Vec3; v: Vec3; a: Vec3 };
export type QuadGains = { kp: number; kd: number; maxAccel: number };

export const GRAVITY = 9.81;

export function createQuad(p: Vec3): QuadState {
  return { p: { ...p }, v: { x: 0, y: 0, z: 0 }, a: { x: 0, y: 0, z: 0 } };
}

/** Un paso del controlador de posición: PD hacia `target` con la aceleración limitada a `maxAccel`. */
export function quadStep(s: QuadState, target: Vec3, dt: number, { kp, kd, maxAccel }: QuadGains): QuadState {
  let ax = kp * (target.x - s.p.x) - kd * s.v.x;
  let ay = kp * (target.y - s.p.y) - kd * s.v.y;
  let az = kp * (target.z - s.p.z) - kd * s.v.z;
  const mag = Math.hypot(ax, ay, az);
  if (mag > maxAccel) {
    const k = maxAccel / mag;
    ax *= k;
    ay *= k;
    az *= k;
  }
  s.a.x = ax;
  s.a.y = ay;
  s.a.z = az;
  s.v.x += ax * dt;
  s.v.y += ay * dt;
  s.v.z += az * dt;
  s.p.x += s.v.x * dt;
  s.p.y += s.v.y * dt;
  s.p.z += s.v.z * dt;
  return s;
}

/**
 * Inclinación del empuje para conseguir una aceleración horizontal (marco del mundo, y hacia arriba).
 * Devuelve los giros alrededor de los ejes z y x (convención de three.js) que llevan el vector
 * "arriba" hacia la dirección del empuje necesario: (ax, g + ay, az).
 */
export function tiltFromAccel(a: Vec3, g = GRAVITY): { aboutZ: number; aboutX: number } {
  const up = Math.max(0.1 * g, g + a.y);
  return { aboutZ: -Math.atan2(a.x, up), aboutX: Math.atan2(a.z, up) };
}

/** Empuje relativo al de estar suspendido (1 = flotando quieto). */
export function thrustRatio(a: Vec3, g = GRAVITY): number {
  return Math.hypot(a.x, g + a.y, a.z) / g;
}

/** Generador pseudoaleatorio con semilla (mulberry32): la misma semilla da la misma aparición. */
export function seeded(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export type Side = "left" | "right" | "top";
export const SIDES: readonly Side[] = ["left", "right", "top"];

/**
 * Números del dron, además de entrar, mirar alrededor y salir:
 * - figure8: un ocho en el aire, inclinándose en las curvas.
 * - peek: se acerca a la pantalla, curiosea al usuario y vuelve.
 * - spin: pirueta, dos vueltas rápidas sobre su eje con un saltito.
 * - stall: un motor falla un instante, cae y se tambalea, y se recupera.
 * - dash: cruza por el fondo de la vista a toda velocidad y vuelve.
 * - flip: vuelta completa en el aire.
 * - wave: saluda balanceándose.
 */
export type Trick = "figure8" | "peek" | "spin" | "stall" | "dash" | "flip" | "wave";
export const TRICKS: readonly Trick[] = ["figure8", "peek", "spin", "stall", "dash", "flip", "wave"];

/** Duración y modo genérico de la rutina con que se anuncia cada número. */
const TRICK_STEP: Record<Exclude<Trick, "dash">, Step> = {
  figure8: { mode: "explore", seconds: 5 },
  peek: { mode: "probe", seconds: 3.6 },
  spin: { mode: "scan", seconds: 2.4 },
  stall: { mode: "rest", seconds: 3 },
  flip: { mode: "greet", seconds: 2.4 },
  wave: { mode: "greet", seconds: 2.4 },
};

export type Cameo = {
  /** Pasos de la rutina: entra volando, mira alrededor, hace sus números y se va. */
  steps: Step[];
  /** Número de cada paso (null: volar al punto o mirar alrededor). */
  tricks: (Trick | null)[];
  entry: Vec3;
  hover: Vec3;
  /** Segundo punto donde se reubica a mitad de la rutina, del mismo lado. */
  hover2: Vec3;
  /** Punto al que va en cada paso (el último es la salida). */
  targets: Vec3[];
  exit: Vec3;
  /** Si hace un flip en algún momento. */
  flip: boolean;
  /** Sentido en que mira primero al explorar (1 o -1). */
  look: number;
  /** Hélice que falla en el número `stall` (0 a 3). */
  weakProp: number;
};

/** Punto fuera del cuadro por un lado. `halfW`/`halfH`: medio ancho y medio alto visibles en z = 0. */
function offscreen(side: Side, halfW: number, halfH: number, rand: () => number, margin: number): Vec3 {
  if (side === "top") return { x: (rand() - 0.5) * halfW, y: halfH + margin, z: 0 };
  const x = (halfW + margin) * (side === "left" ? -1 : 1);
  return { x, y: (rand() * 0.6 - 0.1) * halfH, z: 0 };
}

/** Profundidad del cruce por el fondo (z negativo: lejos de la cámara). */
export const DASH_DEPTH = -9;

/**
 * Planea una aparición: entra por `side`, se queda suspendido cerca de ese borde (sin tapar el
 * centro), hace `count` números distintos al azar y sale por un lado al azar. Todo en unidades de
 * la escena; `halfW`/`halfH` son el medio ancho y alto visibles en el plano z = 0.
 */
export function planCameo(side: Side, rand: () => number, halfW: number, halfH: number, margin = 1, count = 3): Cameo {
  const entry = offscreen(side, halfW, halfH, rand, margin);
  const hover: Vec3 =
    side === "top"
      ? { x: clamp(entry.x, -0.5 * halfW, 0.5 * halfW), y: halfH * (0.25 + rand() * 0.2), z: 0.4 }
      : {
          x: (side === "left" ? -1 : 1) * halfW * (0.5 + rand() * 0.15),
          y: halfH * (rand() * 0.45 - 0.05),
          z: 0.4,
        };
  const exitSide = SIDES[Math.floor(rand() * SIDES.length) % SIDES.length];
  const exit = offscreen(exitSide, halfW, halfH, rand, margin * 2);
  // A mitad de la rutina se reubica: arriba cruza al otro lado; a los costados cambia de altura.
  const hover2: Vec3 =
    side === "top"
      ? { x: -Math.sign(hover.x || 1) * halfW * (0.3 + rand() * 0.15), y: halfH * (0.3 + rand() * 0.15), z: 0.4 }
      : {
          x: Math.sign(hover.x) * halfW * (0.55 + rand() * 0.12),
          y: hover.y > halfH * 0.18 ? halfH * (-0.2 + rand() * 0.1) : halfH * (0.38 + rand() * 0.1),
          z: 0.4,
        };

  const steps: Step[] = [];
  const tricks: (Trick | null)[] = [];
  const targets: Vec3[] = [];
  const push = (step: Step, at: Vec3, trick: Trick | null = null) => {
    steps.push({ ...step });
    targets.push({ ...at });
    tricks.push(trick);
  };
  push({ mode: "walk", seconds: 2.4 }, hover);
  push({ mode: "scan", seconds: 2.6 }, hover);

  const pool = [...TRICKS];
  const chosen: Trick[] = [];
  for (let i = 0; i < count && pool.length; i++) chosen.push(pool.splice(Math.floor(rand() * pool.length) % pool.length, 1)[0]);
  let at = hover;
  chosen.forEach((trick, i) => {
    if (trick === "dash") {
      // Cruza al otro lado por el fondo (allí cabe más a lo ancho) y vuelve a su segundo punto.
      // La cámara mira desde arriba: al fondo, una altura negativa queda en la franja alta del cuadro.
      const far = { x: -Math.sign(at.x || 1) * halfW * 1.4, y: -halfH * (0.4 + rand() * 0.4), z: DASH_DEPTH };
      push({ mode: "walk", seconds: 2.8 }, far, "dash");
      push({ mode: "walk", seconds: 2.8 }, hover2, "dash");
      at = hover2;
      return;
    }
    if (i > 0 && at !== hover2) {
      push({ mode: "walk", seconds: 2.2 }, hover2);
      at = hover2;
    }
    push(TRICK_STEP[trick], at, trick);
  });
  push({ mode: "walk", seconds: 2.2 }, exit);
  return {
    steps,
    tricks,
    entry,
    hover,
    hover2,
    targets,
    exit,
    flip: chosen.includes("flip"),
    look: rand() < 0.5 ? -1 : 1,
    weakProp: Math.floor(rand() * 4) % 4,
  };
}

function clamp(v: number, lo: number, hi: number) {
  return Math.min(hi, Math.max(lo, v));
}

export function cameoDuration(c: Cameo): number {
  return c.steps.reduce((sum, s) => sum + s.seconds, 0);
}
