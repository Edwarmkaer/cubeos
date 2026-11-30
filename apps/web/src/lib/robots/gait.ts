// Marcha de un hexápodo controlada por velocidad, sin dependencias de three.js.
// Basada en el esquema de hexapod_ros (KevinOchs/hexapod_ros, gait.cpp): el cuerpo recibe una
// velocidad (avance y giro), los pies apoyados se desplazan en sentido contrario y lo empujan, y
// los pies en el aire vuelven a su punto neutro. Las articulaciones salen de la cinemática inversa.

/** Media zancada en el marco del cuerpo: desplazamiento (x, z) y giro (yaw) de un apoyo completo. */
export type Stride = { x: number; z: number; yaw: number };

export type FootTarget = { x: number; z: number; lift: number; grounded: boolean };

export type GaitName = "tripod" | "ripple" | "wave";

/**
 * Marchas de un hexápodo. `duty` es la fracción del ciclo que cada pie pasa apoyado y `phase` el
 * desfase de cada pata, en el orden [izq. delantera, izq. media, izq. trasera, der. delantera,
 * der. media, der. trasera]. Trípode: dos grupos de tres alternándose (rápida, 3 pies en el suelo).
 * Ondulada (ripple): cada lado de atrás hacia delante, los lados a medio ciclo (4 pies en el suelo).
 * Onda (wave): una pata cada vez, de atrás hacia delante (lenta, 5 pies en el suelo).
 */
export const GAITS: Record<GaitName, { duty: number; phase: readonly number[] }> = {
  tripod: { duty: 1 / 2, phase: [0, 1 / 2, 0, 1 / 2, 0, 1 / 2] },
  // Desfase = duty - instante en que la pata empieza a volar.
  ripple: { duty: 2 / 3, phase: [2 / 3 - 2 / 3, 2 / 3 - 1 / 3, 2 / 3, 2 / 3 - 1 / 6, 2 / 3 - 5 / 6, 2 / 3 - 1 / 2] },
  wave: { duty: 5 / 6, phase: [5 / 6 - 5 / 6, 5 / 6 - 4 / 6, 5 / 6 - 3 / 6, 5 / 6 - 2 / 6, 5 / 6 - 1 / 6, 5 / 6] },
};

/**
 * Posición del pie (marco del cuerpo, plano del suelo) en un punto del ciclo de su pata.
 * `cycle` en [0, 1): durante la fracción `duty` está apoyado (barrido lineal de +zancada a -zancada,
 * así el cuerpo avanza a velocidad constante); el resto vuela de vuelta con un arco de altura `height`.
 */
export function footTarget(
  nx: number,
  nz: number,
  cycle: number,
  stride: Stride,
  height: number,
  duty = 0.5,
): FootTarget {
  const u = ((cycle % 1) + 1) % 1;
  let k: number;
  let lift = 0;
  if (u < duty) {
    k = 1 - (2 * u) / duty;
  } else {
    const s = (u - duty) / (1 - duty);
    k = -Math.cos(Math.PI * s);
    lift = height * Math.sin(Math.PI * s);
  }
  // Giro del punto neutro alrededor del centro del cuerpo (misma convención que rotation.y de three).
  const a = k * stride.yaw;
  const x = nx * Math.cos(a) + nz * Math.sin(a);
  const z = -nx * Math.sin(a) + nz * Math.cos(a);
  return { x: x + k * stride.x, z: z + k * stride.z, lift, grounded: u < duty };
}

/**
 * Media zancada que corresponde a una velocidad (avance, giro y paso lateral): durante el apoyo
 * (`duty` · periodo) el pie recorre dos medias zancadas, así que media zancada = v · duty · periodo / 2.
 */
export function strideFor(forward: number, turn: number, period: number, duty = 0.5, strafe = 0): Stride {
  const k = (duty * period) / 2;
  return { x: strafe * k, z: forward * k, yaw: turn * k };
}

/** Diferencia angular más corta de `from` a `to`, en (-π, π]. */
export function angleDelta(from: number, to: number): number {
  return Math.atan2(Math.sin(to - from), Math.cos(to - from));
}

/** Acerca `value` a `target` con un suavizado exponencial independiente de los fotogramas. */
export function approach(value: number, target: number, rate: number, dt: number): number {
  return value + (target - value) * (1 - Math.exp(-rate * dt));
}

/** Cinemática inversa de dos eslabones en un plano: ángulos absolutos de muslo y tibia. */
export function twoLinkIK(
  dx: number,
  dy: number,
  l1: number,
  l2: number,
  knee: 1 | -1,
): { femur: number; tibia: number } {
  const reach = Math.min(Math.max(Math.hypot(dx, dy), Math.abs(l1 - l2) + 1e-6), l1 + l2 - 1e-6);
  const toTarget = Math.atan2(dy, dx);
  const cos = (l1 * l1 + reach * reach - l2 * l2) / (2 * l1 * reach);
  const femur = toTarget + knee * Math.acos(Math.min(1, Math.max(-1, cos)));
  const kx = l1 * Math.cos(femur);
  const ky = l1 * Math.sin(femur);
  const tibia = Math.atan2(reach * Math.sin(toTarget) - ky, reach * Math.cos(toTarget) - kx);
  return { femur, tibia };
}
