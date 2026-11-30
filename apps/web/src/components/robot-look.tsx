"use client";

import { Environment, Lightformer } from "@react-three/drei";
import { useFrame } from "@react-three/fiber";
import { EffectComposer, Outline, SMAA, SSAO } from "@react-three/postprocessing";
import type { OutlineEffect } from "postprocessing";
import { useRef } from "react";
import * as THREE from "three";

import { canDrive, hasEverControlled, isControlled, isHovered } from "@/components/robot-control";
import type { Actor } from "@/lib/robots/stage";

// Aspecto común de los robots de la web (hexápodo y dron): mismo material, misma luz y mismo
// acabado. Basado en el ejemplo react-pp-outlines de pmndrs (MIT):
// https://github.com/pmndrs/examples/tree/main/examples/react-pp-outlines
// SSAO + SMAA con luz de entorno hecha de Lightformers.

/** Acabados de prueba para los robots; LOOK elige el activo. */
const LOOKS = {
  porcelana: { color: "#d9d5e1", metalness: 0.12, roughness: 0.55 },
  grafito: { color: "#3b3747", metalness: 0.55, roughness: 0.42 },
  lavanda: { color: "#b497cf", metalness: 0.2, roughness: 0.5 },
} as const;
const LOOK: keyof typeof LOOKS = "grafito";

export const robotMaterial = new THREE.MeshStandardMaterial(LOOKS[LOOK]);
export const ROBOT_ACCENT = "#b497cf";

/** Ajustes del lienzo WebGL compartidos: sin antialias propio (lo hace SMAA) y fondo transparente. */
export const ROBOT_GL = { antialias: false, alpha: true } as const;

const AO_COLOR = new THREE.Color("black");

/** Luz ambiente, contraluz lavanda y entorno de Lightformers. */
export function RobotLighting() {
  return (
    <>
      <ambientLight intensity={0.75 * Math.PI} />
      {/* Luz lavanda por detrás: separa el robot del fondo. */}
      <directionalLight position={[-3, 5, -7]} intensity={2.2} color={ROBOT_ACCENT} />
      <Environment resolution={256}>
        <group rotation={[-Math.PI / 2, 0, 0]}>
          <Lightformer intensity={4} rotation-x={Math.PI / 2} position={[0, 5, -9]} scale={[10, 10, 1]} />
          {[2, 0, 2, 0, 2, 0, 2, 0].map((x, i) => (
            <Lightformer key={i} form="circle" intensity={4} rotation={[Math.PI / 2, 0, 0]} position={[x, 4, i * 4]} scale={[4, 1, 1]} />
          ))}
          <Lightformer intensity={2} rotation-y={Math.PI / 2} position={[-5, 1, -1]} scale={[50, 2, 1]} />
          <Lightformer intensity={2} rotation-y={Math.PI / 2} position={[-5, -1, -1]} scale={[50, 2, 1]} />
          <Lightformer intensity={2} rotation-y={-Math.PI / 2} position={[10, 1, 0]} scale={[50, 2, 1]} />
        </group>
      </Environment>
    </>
  );
}

const NONE: THREE.Object3D[] = [];

/** Mallas de un modelo, para el contorno (la selección del contorno va malla a malla). */
export function meshesOf(root: THREE.Object3D): THREE.Object3D[] {
  const out: THREE.Object3D[] = [];
  root.traverse((o) => {
    if ((o as THREE.Mesh).isMesh) out.push(o);
  });
  return out;
}

// El mismo contorno blanco dice "se puede tomar" y "lo tienes tomado". Tomado: blanco pleno y fijo.
// Con el ratón encima: fijo pero más tenue. Y de vez en cuando parpadea rápido y tenue un par de
// veces para invitar a hacer clic, así nunca se confunde con el tomado.
const BREATH_S = 0.55; // segundos por parpadeo
const BREATHS = 2;
const INVITE_LEVEL = 0.4; // brillo máximo del parpadeo
const HOVER_LEVEL = 0.6;
const INVITE_EVERY: readonly [number, number] = [5, 9]; // s entre invitaciones
const INVITE_EVERY_AFTER: readonly [number, number] = [14, 24]; // una vez que ya lo probó
const between = ([lo, hi]: readonly [number, number]) => lo + Math.random() * (hi - lo);

/**
 * Oclusión ambiental (SSAO), contorno blanco difuminado del robot `actor` (igual que en
 * react-pp-outlines) y suavizado (SMAA). `outline` son sus mallas y tiene que ser un arreglo estable.
 */
export function RobotEffects({ actor, outline = NONE }: { actor?: Actor; outline?: THREE.Object3D[] }) {
  const effect = useRef<OutlineEffect>(null);
  const m = useRef({ level: 0, breathAt: -1, next: -1 });
  const drivable = useRef(canDrive());
  useFrame(({ clock }, dt) => {
    const e = effect.current;
    if (!e || !actor) return;
    // En celular no se maneja: sin contorno ni invitación.
    if (!drivable.current) {
      e.blendMode.opacity.value = 0;
      return;
    }
    const t = clock.elapsedTime;
    const s = m.current;
    // Primera vez, o el reloj se reinició (el lienzo se pausa fuera de escena).
    if (s.next < 0 || s.next > t + 60 || s.breathAt > t) {
      s.next = t + between(INVITE_EVERY);
      s.breathAt = -1;
    }
    const held = isControlled(actor);
    const steady = held || isHovered(actor);
    if (!steady && s.breathAt < 0 && t >= s.next) s.breathAt = t;
    let target = held ? 1 : steady ? HOVER_LEVEL : 0;
    if (s.breathAt >= 0) {
      const k = (t - s.breathAt) / BREATH_S;
      if (steady || k >= BREATHS) {
        s.breathAt = -1;
        s.next = t + between(hasEverControlled() ? INVITE_EVERY_AFTER : INVITE_EVERY);
      } else target = INVITE_LEVEL * (0.5 - 0.5 * Math.cos(k * 2 * Math.PI));
    }
    // Encendido y apagado suaves; el parpadeo ya es suave por sí solo.
    s.level = s.breathAt >= 0 ? target : THREE.MathUtils.damp(s.level, target, 14, Math.min(dt, 0.05));
    e.blendMode.opacity.value = s.level;
  });
  return (
    <EffectComposer multisampling={0} autoClear={false} enableNormalPass>
      <SSAO radius={0.05} intensity={90} luminanceInfluence={0.5} color={AO_COLOR} />
      <Outline ref={effect} selection={actor ? outline : NONE} visibleEdgeColor={0xffffff} hiddenEdgeColor={0xffffff} blur width={1000} edgeStrength={100} />
      <SMAA />
    </EffectComposer>
  );
}
