"use client";

// Lienzo del armado del Microduck: mismas luces, encuadre y acabado que el Visor (robot-frame).
// Las piezas de los pasos hechos están en su sitio; las del paso actual entran volando y llevan
// el contorno blanco; las que faltan se ven como fantasma lavanda en su lugar final.
import { OrbitControls, useGLTF } from "@react-three/drei";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import type { ThreeEvent } from "@react-three/fiber";
import { Suspense, useEffect, useMemo, useState } from "react";
import * as THREE from "three";

import { ROBOT_GL, RobotLighting } from "@/components/robot-look";
import {
  FOV,
  ModelEffects,
  NONE,
  VIEW_DIR,
  planFit,
  solidOf,
  stepFit,
  useFitYields,
  xray,
} from "@/components/visor/robot-frame";
import { ViewCube } from "@/components/visor/view-cube";
import type { Aim } from "@/components/visor/view-cube";

// Fantasma de lo que falta: el rayos X del Visor, más tenue para que mande lo ya armado.
const ghostMaterial = xray.clone();
ghostMaterial.opacity = 0.018;
import type { Fit, Orbit } from "@/components/visor/robot-frame";
import { partLabel, stepOf } from "@/lib/assembly/microduck";

const FLY = 0.55; // distancia de llegada, en fracción del tamaño del robot

type Piece = {
  mesh: THREE.Mesh;
  solid: THREE.Material;
  step: number;
  rest: THREE.Vector3;
  /** Desde dónde llega (marco del padre). */
  dir: THREE.Vector3;
  /** 0 = en su sitio, 1 = fuera (o fantasma). */
  t: number;
};

/** Piezas por paso, con nombre legible y cantidad. */
export type StepParts = { label: string; count: number }[][];

/** Coloca cada pieza según los pasos hechos (`built`); devuelve true si alguna sigue moviéndose. */
function placePieces(
  pieces: Piece[],
  built: number,
  ghost: boolean,
  k: number,
) {
  let moving = false;
  for (const p of pieces) {
    const target = p.step < built ? 0 : 1;
    if (p.t !== target) {
      p.t = THREE.MathUtils.lerp(p.t, target, k);
      if (Math.abs(p.t - target) < 1e-3) p.t = target;
      else moving = true;
    }
    // Pieza que falta y ya salió del todo: fantasma en su lugar final.
    const isGhost = p.step >= built && p.t === 1;
    p.mesh.material = isGhost ? ghostMaterial : p.solid;
    p.mesh.renderOrder = isGhost ? 1 : 0;
    p.mesh.visible = !isGhost || ghost;
    p.mesh.position.copy(p.rest);
    if (!isGhost) p.mesh.position.addScaledVector(p.dir, easeInOut(p.t));
  }
  return moving;
}

const easeInOut = (t: number) => t * t * (3 - 2 * t);

function Duck({
  url,
  built,
  ghost,
  aim,
  onParts,
  onPick,
}: {
  url: string;
  built: number;
  ghost: boolean;
  aim: Aim | null;
  onParts: (parts: StepParts) => void;
  onPick: (pick: { label: string; step: number } | null) => void;
}) {
  const { scene } = useGLTF(url);
  // Al cargar, cada pieza aparece ya donde corresponde (sin animar).
  const [builtAtLoad] = useState(built);
  const { root, pieces } = useMemo(() => {
    const root = scene.clone(true);
    root.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(root);
    const center = box.getCenter(new THREE.Vector3());
    const size = box.getSize(new THREE.Vector3()).length();
    const cache = new Map<THREE.Material, THREE.Material>();
    const pieces: Piece[] = [];
    root.traverse((o) => {
      const mesh = o as THREE.Mesh;
      if (!mesh.isMesh) return;
      const { part = "", body = "" } = mesh.userData as {
        part?: string;
        body?: string;
      };
      const step = stepOf(part, body);
      if (step < 0) return;
      // Llega desde afuera del robot, en la dirección de su centro, y un poco desde arriba.
      const offset = new THREE.Box3()
        .setFromObject(mesh)
        .getCenter(new THREE.Vector3())
        .sub(center);
      offset.y = Math.max(offset.y, 0) + size * 0.05;
      offset.setLength(size * FLY);
      const toParent = new THREE.Matrix3().setFromMatrix4(
        new THREE.Matrix4().copy(mesh.parent!.matrixWorld).invert(),
      );
      const t = step < builtAtLoad ? 0 : 1;
      pieces.push({
        mesh,
        solid: solidOf(mesh.material as THREE.Material, cache),
        step,
        rest: mesh.position.clone(),
        dir: offset.applyMatrix3(toParent),
        t,
      });
    });
    return { root, pieces };
  }, [scene, builtAtLoad]);

  // Lista de piezas por paso para el panel.
  useEffect(() => {
    const byStep: Map<string, number>[] = [];
    for (const p of pieces) {
      const label = partLabel((p.mesh.userData as { part: string }).part);
      const m = (byStep[p.step] ??= new Map());
      m.set(label, (m.get(label) ?? 0) + 1);
    }
    onParts(
      Array.from(byStep, (m) =>
        Array.from(m ?? [], ([label, count]) => ({ label, count })),
      ),
    );
  }, [pieces, onParts]);

  // Encuadre: todo el robot (las piezas que faltan cuentan como fantasma), desde tres cuartos.
  const get = useThree((s) => s.get);
  const invalidate = useThree((s) => s.invalidate);
  const fit = useMemo<Fit>(
    () => ({
      position: new THREE.Vector3(),
      target: new THREE.Vector3(),
      active: false,
    }),
    [],
  );
  const { width, height } = useThree((s) => s.size);
  useEffect(() => {
    const { camera, controls } = get();
    const orbit = controls as Orbit;
    const dir = orbit
      ? camera.position.clone().sub(orbit.target).normalize()
      : VIEW_DIR;
    planFit(fit, root, camera as THREE.PerspectiveCamera, dir);
    invalidate();
  }, [fit, get, root, width, height, invalidate]);
  useFitYields(fit);
  // Cubo de vistas y casa.
  useEffect(() => {
    if (!aim) return;
    planFit(fit, root, get().camera as THREE.PerspectiveCamera, aim.dir);
    invalidate();
  }, [aim, fit, root, get, invalidate]);

  // Se dibuja solo mientras algo se mueve (frameloop "demand").
  useEffect(() => invalidate(), [built, ghost, invalidate]);
  useFrame((state, dt) => {
    const k = 1 - Math.exp(-5 * Math.min(dt, 0.05));
    const framing = stepFit(fit, state.camera, state.controls as Orbit, k);
    if (placePieces(pieces, built, ghost, k) || framing) state.invalidate();
  });

  // Contorno blanco: la pieza elegida o, si no, las del paso actual. Arreglos estables.
  // La elección vale para el paso en que se hizo: al cambiar de paso vuelve el contorno del paso.
  const [pick, setPick] = useState<{ mesh: THREE.Mesh; at: number } | null>(
    null,
  );
  const picked = pick?.at === built ? pick.mesh : null;
  const current = useMemo(
    () => pieces.filter((p) => p.step === built - 1).map((p) => p.mesh),
    [pieces, built],
  );
  const outline = useMemo(
    () => (picked ? [picked] : current.length ? current : NONE),
    [picked, current],
  );
  useEffect(() => invalidate(), [outline, invalidate]);

  const onClick = (e: ThreeEvent<MouseEvent>) => {
    const p = pieces.find((x) => x.mesh === e.object);
    // Solo las piezas ya montadas (los fantasmas no se eligen).
    if (!p || p.step >= built) return;
    e.stopPropagation();
    setPick({ mesh: p.mesh, at: built });
    onPick({
      label: partLabel((p.mesh.userData as { part: string }).part),
      step: p.step,
    });
  };

  return (
    <>
      <primitive
        object={root}
        onClick={onClick}
        onPointerMissed={() => {
          setPick(null);
          onPick(null);
        }}
      />
      <ModelEffects selection={outline} />
    </>
  );
}

export default function MicroduckScene({
  modelUrl,
  built,
  ghost,
  onParts,
  onPick,
}: {
  modelUrl: string;
  built: number;
  ghost: boolean;
  onParts: (parts: StepParts) => void;
  onPick: (pick: { label: string; step: number } | null) => void;
}) {
  const [aim, setAim] = useState<Aim | null>(null);
  const aimAt = (dir: THREE.Vector3) =>
    setAim((a) => ({ dir, n: (a?.n ?? 0) + 1 }));
  return (
    <>
      <Canvas
        className="absolute! inset-0"
        frameloop="demand"
        dpr={[1, 1.5]}
        resize={{ offsetSize: true }}
        camera={{
          position: VIEW_DIR.clone().multiplyScalar(3).toArray(),
          fov: FOV,
          near: 0.01,
          far: 100,
        }}
        gl={ROBOT_GL}
        aria-label="Armado 3D del Microduck; arrastra para girarlo"
      >
        <RobotLighting />
        <Suspense fallback={null}>
          <Duck
            url={modelUrl}
            built={built}
            ghost={ghost}
            aim={aim}
            onParts={onParts}
            onPick={onPick}
          />
        </Suspense>
        <ViewCube frame={NO_FRAME} size={56} onAim={aimAt} />
        <OrbitControls
          makeDefault
          enablePan={false}
          enableDamping
          dampingFactor={0.08}
        />
      </Canvas>
    </>
  );
}

const NO_FRAME = { current: null };
