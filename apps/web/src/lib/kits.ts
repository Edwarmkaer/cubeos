/**
 * Catálogo de kits: proyectos modelo publicados por CubeOS (docs/specs/proyectos.md §4.7).
 * Viven en el código y no en Convex: los cura CubeOS y sus modelos están en /public/models.
 */

import { microduckSteps } from "./assembly/microduck.ts";
import { guessField } from "./telemetry/profile.ts";

export type KitChannel = { key: string; label: string; unit: string; digits: number };

export type Kit = {
  slug: string;
  name: string;
  summary: string;
  difficulty: "Inicial" | "Intermedio" | "Avanzado";
  /** Electrónica con la que se monta (o una sugerencia si el modelo no la define). */
  hardware: string[];
  channels: KitChannel[];
  baudRate: number;
  /** Pasos del armado guiado; 0 si el kit no trae armado. */
  steps: number;
  credit: { author: string; license: string; source: string };
};

const ch = (...keys: string[]): KitChannel[] =>
  keys.map((key) => {
    const g = guessField(key);
    return { key, label: g.label, unit: g.unit, digits: g.digits };
  });

export const KITS: Kit[] = [
  {
    slug: "microduck",
    name: "Microduck",
    summary: "Robot bípedo pequeño con servos XL330. Su IMU envía la orientación y el tablero lo mueve en 3D.",
    difficulty: "Avanzado",
    hardware: ["Servos Dynamixel XL330", "IMU", "Batería LiPo 3200 mAh"],
    channels: ch("roll", "pitch", "yaw", "voltage"),
    baudRate: 115200,
    steps: microduckSteps.length,
    credit: { author: "Pollen Robotics", license: "Apache-2.0", source: "https://github.com/pollen-robotics/microduck_rl" },
  },
  {
    slug: "crazyflie",
    name: "Crazyflie",
    summary: "Nanodron de 27 g. Envía orientación, altitud y batería; ideal para probar el bloque Modelo.",
    difficulty: "Intermedio",
    hardware: ["Crazyflie 2.1", "Flow deck (altitud)", "Batería LiPo 250 mAh"],
    channels: ch("roll", "pitch", "yaw", "alt", "voltage"),
    baudRate: 115200,
    steps: 0,
    credit: { author: "Bitcraze AB", license: "MIT", source: "https://github.com/bitcraze/crazyflie-simulation" },
  },
  {
    slug: "hexapodo",
    name: "Hexápodo",
    summary: "Robot de seis patas. Su IMU envía la orientación del cuerpo mientras camina.",
    difficulty: "Intermedio",
    hardware: ["Sugerido: ESP32", "18 servos", "IMU MPU-6050"],
    channels: ch("roll", "pitch", "yaw", "voltage"),
    baudRate: 115200,
    steps: 0,
    credit: { author: "Pedro B. Goulart", license: "CC BY 4.0", source: "https://sketchfab.com/3d-models/awarehexapod-15635645d90d4a4da2b8ba3d4e30d89e" },
  },
];

export function kitBySlug(slug: string): Kit | undefined {
  return KITS.find((k) => k.slug === slug);
}

export const kitModelUrl = (slug: string) => `/models/${slug}.glb`;
