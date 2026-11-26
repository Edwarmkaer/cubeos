"use client";

import { Html } from "@react-three/drei";
import { Canvas, useFrame } from "@react-three/fiber";
import { useReducedMotion } from "motion/react";
import { useRef } from "react";
import * as THREE from "three";

// CanSat procedural: una lata con su electrónica. Las piezas se separan y se
// vuelven a juntar solas, como el armado de la app. Unidades en cm.
type Part = {
  name: string;
  y: number;
  spread: number;
  color: string;
  metal: number;
  rough: number;
  radius: number;
  height: number;
  label?: string;
};

const parts: Part[] = [
  { name: "Paracaídas", y: 6.4, spread: 6.5, color: "#d9a650", metal: 0.1, rough: 0.7, radius: 1.6, height: 0.9, label: "Paracaídas" },
  { name: "Tapa", y: 5.55, spread: 4.2, color: "#c4c8d2", metal: 0.85, rough: 0.32, radius: 3.3, height: 0.25 },
  { name: "Radio", y: 3.9, spread: 2.8, color: "#173a2c", metal: 0.1, rough: 0.55, radius: 2.9, height: 0.16, label: "Radio" },
  { name: "Sensores", y: 1.9, spread: 1.4, color: "#182a4a", metal: 0.1, rough: 0.55, radius: 2.9, height: 0.16, label: "Sensores" },
  { name: "Microcontrolador", y: -0.1, spread: 0, color: "#173a2c", metal: 0.1, rough: 0.55, radius: 2.9, height: 0.16, label: "Microcontrolador" },
  { name: "Batería", y: -2.3, spread: -1.6, color: "#2b2d36", metal: 0.6, rough: 0.45, radius: 2.2, height: 2.2, label: "Batería" },
  { name: "Base", y: -5.55, spread: -4.2, color: "#c4c8d2", metal: 0.85, rough: 0.32, radius: 3.3, height: 0.25 },
];

const SHELL_RADIUS = 3.3;
const SHELL_HEIGHT = 10.9;

function CanSat({ still }: { still: boolean }) {
  const group = useRef<THREE.Group>(null);
  const shell = useRef<THREE.Mesh>(null);
  const meshes = useRef<(THREE.Group | null)[]>([]);

  useFrame(({ clock, pointer }) => {
    const t = clock.elapsedTime;
    // 0 = armado, 1 = explosionado. Respira con pausas en ambos extremos.
    const wave = still ? 0.55 : Math.min(1, Math.max(0, 0.5 + 0.9 * Math.sin(t * 0.6)));
    const explode = wave * wave * (3 - 2 * wave);
    parts.forEach((p, i) => {
      const node = meshes.current[i];
      if (node) node.position.y = p.y + p.spread * explode * 1.35;
    });
    if (shell.current) {
      const material = shell.current.material as THREE.MeshPhysicalMaterial;
      material.opacity = 0.28 * (1 - explode) + 0.04;
    }
    if (group.current) {
      const targetY = still ? 0.6 : t * 0.25 + pointer.x * 0.5;
      group.current.rotation.y += (targetY - group.current.rotation.y) * 0.08;
      group.current.rotation.x = 0.28 + pointer.y * -0.12;
    }
  });

  return (
    <group ref={group} scale={0.15}>
      <mesh ref={shell}>
        <cylinderGeometry args={[SHELL_RADIUS, SHELL_RADIUS, SHELL_HEIGHT, 48, 1, true]} />
        <meshPhysicalMaterial
          color="#9fb4c0"
          metalness={0.3}
          roughness={0.25}
          transparent
          opacity={0.2}
          side={THREE.DoubleSide}
          depthWrite={false}
        />
      </mesh>
      {parts.map((p, i) => (
        <group
          key={p.name}
          ref={(node) => {
            meshes.current[i] = node;
          }}
          position={[0, p.y, 0]}
        >
          <mesh>
            <cylinderGeometry args={[p.radius, p.radius, p.height, 40]} />
            <meshStandardMaterial color={p.color} metalness={p.metal} roughness={p.rough} />
          </mesh>
          {p.label && (
            <Html position={[p.radius + 1.2, 0, 0]} center={false} className="pointer-events-none">
              <span className="whitespace-nowrap font-mono text-[10px] tracking-wider text-[var(--chart-roll)] uppercase opacity-80">
                — {p.label}
              </span>
            </Html>
          )}
        </group>
      ))}
    </group>
  );
}

export function LandingCanSat({ active = true }: { active?: boolean }) {
  const reduced = Boolean(useReducedMotion());
  return (
    <Canvas
      frameloop={active ? "always" : "never"}
      dpr={[1, 1.75]}
      camera={{ position: [0, 0.4, 7.2], fov: 32 }}
      gl={{ antialias: true, alpha: true }}
      aria-label="Modelo 3D de un CanSat que se arma y se desarma"
    >
      <hemisphereLight args={["#bcd7ff", "#1b1b26", 1.1]} />
      <directionalLight position={[4, 6, 5]} intensity={2.2} />
      <directionalLight position={[-5, 2, -3]} intensity={1.1} color="#63c4d5" />
      <CanSat still={reduced} />
    </Canvas>
  );
}
