"use client";

// Escena 3D del robot por piezas. Acabado del ejemplo react-pp-outlines de pmndrs (MIT):
// https://github.com/pmndrs/examples/tree/main/examples/react-pp-outlines
// materiales del CAD, oclusión ambiental (SSAO), contorno blanco difuminado
// en la pieza elegida y suavizado SMAA, con luz de entorno hecha de Lightformers.
import { OrbitControls, useGLTF } from "@react-three/drei";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import type { ThreeEvent } from "@react-three/fiber";
import { Suspense, useEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";

import { ROBOT_ACCENT, ROBOT_GL, RobotLighting } from "@/components/robot-look";
import {
  DEG,
  FOV,
  ModelEffects,
  NONE,
  VIEW_DIR,
  planFit,
  setOrbit,
  solidOf,
  stepFit,
  useFitYields,
  xray,
} from "@/components/visor/robot-frame";
import type { Fit, Orbit } from "@/components/visor/robot-frame";
import { ViewCube, aimInWorld } from "@/components/visor/view-cube";
import type { Aim } from "@/components/visor/view-cube";

export type ViewMode = "solid" | "lines" | "xray";
export type Attitude = { roll: number; pitch: number; yaw: number };

const occluder = new THREE.MeshBasicMaterial({
  colorWrite: false,
  polygonOffset: true,
  polygonOffsetFactor: 1,
  polygonOffsetUnits: 1,
});
const lineLines = new THREE.LineBasicMaterial({
  color: "#e8e8f0",
  transparent: true,
  opacity: 0.85,
});
const lineXray = new THREE.LineBasicMaterial({
  color: ROBOT_ACCENT,
  transparent: true,
  opacity: 0.45,
  depthWrite: false,
  blending: THREE.AdditiveBlending,
});

const EDGE_ANGLE = 30; // grados: solo aristas de CAD, no la malla triangulada
const EXPLODE_DISTANCE = 0.6; // fracción del tamaño del modelo con la explosión al máximo

type Part = {
  mesh: THREE.Mesh;
  solid: THREE.Material;
  /** Aristas: se crean la primera vez que se piden (Líneas / Rayos X), no al cargar. */
  edges: THREE.LineSegments | null;
  rest: THREE.Vector3;
  dir: THREE.Vector3;
  /** Desplazamiento a mano (marco del padre). */
  moved: THREE.Vector3;
};

function applyMode(
  parts: Part[],
  mode: ViewMode,
  edgeCache: Map<THREE.BufferGeometry, THREE.EdgesGeometry>,
) {
  for (const p of parts) {
    p.mesh.material =
      mode === "solid" ? p.solid : mode === "lines" ? occluder : xray;
    p.mesh.renderOrder = mode === "xray" ? 1 : 0;
    if (mode === "solid" && !p.edges) continue;
    if (!p.edges) {
      let geometry = edgeCache.get(p.mesh.geometry);
      if (!geometry)
        edgeCache.set(
          p.mesh.geometry,
          (geometry = new THREE.EdgesGeometry(p.mesh.geometry, EDGE_ANGLE)),
        );
      p.edges = new THREE.LineSegments(geometry, lineLines);
      p.edges.raycast = () => {};
      p.mesh.add(p.edges);
    }
    p.edges.visible = mode !== "solid";
    p.edges.material = mode === "lines" ? lineLines : lineXray;
  }
}

function placeParts(parts: Part[], explode: number) {
  for (const p of parts)
    p.mesh.position.copy(p.rest).addScaledVector(p.dir, explode).add(p.moved);
}

/** Devuelve las piezas a su sitio poco a poco; true cuando ya llegaron. */
function settleParts(parts: Part[], k: number) {
  let done = true;
  for (const p of parts) {
    p.moved.multiplyScalar(1 - k);
    if (p.moved.lengthSq() > 1e-10) done = false;
    else p.moved.set(0, 0, 0);
  }
  return done;
}

function Robot({
  url,
  view,
  explode,
  interactive,
  resetToken,
  aim,
  selected,
  onSelect,
}: {
  url: string;
  view: ViewMode;
  explode: number;
  interactive: boolean;
  resetToken: number;
  aim: Aim | null;
  selected: THREE.Object3D | null;
  onSelect: (part: THREE.Object3D | null) => void;
}) {
  const { scene } = useGLTF(url);
  const { root, parts, edgeCache } = useMemo(() => {
    const root = scene.clone(true);
    root.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(root);
    const center = box.getCenter(new THREE.Vector3());
    const size = box.getSize(new THREE.Vector3()).length();
    const parts: Part[] = [];
    const edgeCache = new Map<THREE.BufferGeometry, THREE.EdgesGeometry>();
    const solidCache = new Map<THREE.Material, THREE.Material>();
    root.traverse((o) => {
      const mesh = o as THREE.Mesh;
      if (!mesh.isMesh) return;
      // Material del CAD; las piezas vienen sin normales, así que con sombreado plano.
      const original = mesh.material as THREE.MeshStandardMaterial;
      const solid = solidOf(original, solidCache);
      // La explosión empuja cada pieza desde el centro del robot, expresada en el marco de su padre.
      const offset = new THREE.Box3()
        .setFromObject(mesh)
        .getCenter(new THREE.Vector3())
        .sub(center);
      // Las piezas que están casi en el centro igual se separan un poco, hacia arriba.
      if (offset.length() < size * 0.02) offset.set(0, size * 0.02, 0);
      offset.multiplyScalar(EXPLODE_DISTANCE);
      const toParent = new THREE.Matrix3().setFromMatrix4(
        new THREE.Matrix4().copy(mesh.parent!.matrixWorld).invert(),
      );
      parts.push({
        mesh,
        solid,
        edges: null,
        rest: mesh.position.clone(),
        dir: offset.applyMatrix3(toParent),
        moved: new THREE.Vector3(),
      });
    });
    return { root, parts, edgeCache };
  }, [scene]);

  const get = useThree((s) => s.get);
  const camera = useThree((s) => s.camera);
  // Se dibuja solo cuando algo cambia (frameloop "demand"): cada cambio pide su cuadro.
  const invalidate = useThree((s) => s.invalidate);
  useEffect(() => {
    applyMode(parts, view, edgeCache);
    invalidate();
  }, [parts, view, edgeCache, invalidate]);
  useEffect(() => invalidate(), [explode, selected, invalidate]);

  // Encuadre propio. Al montar, desde la vista de tres cuartos; después, desde donde mire el usuario.
  const fit = useMemo<Fit>(
    () => ({
      position: new THREE.Vector3(),
      target: new THREE.Vector3(),
      active: false,
    }),
    [],
  );
  const refit = (fromStart = false) => {
    const { camera, controls } = get();
    const orbit = controls as Orbit;
    const dir =
      fromStart || !orbit
        ? VIEW_DIR
        : camera.position.clone().sub(orbit.target).normalize();
    planFit(fit, root, camera as THREE.PerspectiveCamera, dir);
  };
  const refitRef = useRef(refit);
  useEffect(() => {
    refitRef.current = refit;
  });
  useFitYields(fit);
  useEffect(() => {
    // Primer encuadre sin animación.
    refitRef.current(true);
    stepFit(fit, get().camera, get().controls as Orbit, 1);
    invalidate();
  }, [fit, get, root, invalidate]);

  // Cuando el bloque cambia de tamaño (ampliar, girar el celular) se reencuadra al terminar la animación.
  const { width, height } = useThree((s) => s.size);
  useEffect(() => {
    const id = window.setTimeout(() => {
      refitRef.current();
      invalidate();
    }, 500);
    return () => window.clearTimeout(id);
  }, [width, height, invalidate]);
  // Volver a la vista simple o Reorganizar: también vuelve a la vista de tres cuartos.
  useEffect(() => {
    if (resetToken) refitRef.current(true);
  }, [resetToken]);
  // Cubo de vistas y casa: encuadre desde la dirección pedida.
  useEffect(() => {
    if (!aim) return;
    planFit(
      fit,
      root,
      get().camera as THREE.PerspectiveCamera,
      aimInWorld(aim.dir, root.parent),
    );
    invalidate();
  }, [aim, fit, root, get, invalidate]);

  // Explosión suavizada y "Reorganizar" (las piezas movidas a mano vuelven a su sitio).
  const eased = useRef(explode);
  const moving = useRef(false);
  const resetting = useRef(false);
  useEffect(() => {
    if (!resetToken) return;
    resetting.current = true;
    invalidate();
  }, [resetToken, invalidate]);
  useFrame((state, dt) => {
    const k = 1 - Math.exp(-12 * Math.min(dt, 0.05));
    if (
      stepFit(
        fit,
        state.camera,
        state.controls as Orbit,
        1 - Math.exp(-6 * Math.min(dt, 0.05)),
      )
    )
      state.invalidate();
    let changed = false;
    if (resetting.current) {
      resetting.current = !settleParts(parts, k);
      changed = true;
      if (!resetting.current) moving.current = true;
    }
    if (Math.abs(eased.current - explode) > 1e-3) {
      eased.current = THREE.MathUtils.lerp(eased.current, explode, k);
      moving.current = true;
      changed = true;
    } else if (moving.current && !resetting.current) {
      // Asentado: posición exacta y la cámara reencuadra para que ninguna pieza quede fuera.
      moving.current = false;
      eased.current = explode;
      placeParts(parts, explode);
      refitRef.current();
      state.invalidate();
      return;
    }
    if (changed) {
      placeParts(parts, eased.current);
      state.invalidate();
    }
  });

  // Arrastre de piezas sobre un plano frente a la cámara que pasa por la pieza.
  const drag = useRef<{
    part: Part;
    plane: THREE.Plane;
    last: THREE.Vector3;
  } | null>(null);
  const hit = useMemo(() => new THREE.Vector3(), []);
  const partOf = (o: THREE.Object3D) => parts.find((p) => p.mesh === o) ?? null;

  const onPointerDown = (e: ThreeEvent<PointerEvent>) => {
    if (!interactive) return;
    const part = partOf(e.object);
    if (!part) return;
    e.stopPropagation();
    onSelect(part.mesh);
    const normal = camera.getWorldDirection(new THREE.Vector3());
    const point = part.mesh.getWorldPosition(new THREE.Vector3());
    const plane = new THREE.Plane().setFromNormalAndCoplanarPoint(
      normal,
      point,
    );
    if (!e.ray.intersectPlane(plane, hit)) return;
    drag.current = { part, plane, last: hit.clone() };
    (e.target as Element).setPointerCapture?.(e.pointerId);
    setOrbit(get().controls, false);
    // Se suelta pase lo que pase (fuera del lienzo, toque cancelado, cambio de pestaña): la órbita no queda trabada.
    const release = () => {
      drag.current = null;
      setOrbit(get().controls, true);
      window.removeEventListener("pointerup", release);
      window.removeEventListener("pointercancel", release);
      window.removeEventListener("blur", release);
    };
    window.addEventListener("pointerup", release);
    window.addEventListener("pointercancel", release);
    window.addEventListener("blur", release);
  };
  const onPointerMove = (e: ThreeEvent<PointerEvent>) => {
    const d = drag.current;
    if (!d || !e.ray.intersectPlane(d.plane, hit)) return;
    e.stopPropagation();
    const delta = hit.clone().sub(d.last);
    d.last.copy(hit);
    // Del mundo al marco del padre de la pieza (el modelo puede estar girado por la orientación).
    const toParent = new THREE.Matrix3().setFromMatrix4(
      new THREE.Matrix4().copy(d.part.mesh.parent!.matrixWorld).invert(),
    );
    d.part.moved.add(delta.applyMatrix3(toParent));
    placeParts([d.part], eased.current);
    invalidate();
  };
  // Al salir del modo ampliado a media maniobra, la órbita vuelve.
  useEffect(() => {
    if (!interactive) setOrbit(get().controls, true);
  }, [interactive, get]);

  // Contorno blanco del ejemplo: solo la pieza elegida. Arreglo estable (Outline vacía su selección si cambia).
  const outline = useMemo(() => (selected ? [selected] : NONE), [selected]);

  return (
    <>
      <primitive
        object={root}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerOver={(e: ThreeEvent<PointerEvent>) =>
          interactive &&
          partOf(e.object) &&
          (document.body.style.cursor = "grab")
        }
        onPointerOut={() => (document.body.style.cursor = "")}
      />
      <ModelEffects selection={outline} grain={view === "solid"} />
    </>
  );
}

/** Gira el modelo hacia la orientación recibida (mismo orden que el cubo CSS), suavizado. */
function AttitudeGroup({
  attitude,
  group,
  children,
}: {
  attitude: Attitude | null;
  group: React.RefObject<THREE.Group | null>;
  children: React.ReactNode;
}) {
  const target = useMemo(() => new THREE.Quaternion(), []);
  const euler = useMemo(() => new THREE.Euler(), []);
  const invalidate = useThree((s) => s.invalidate);
  useEffect(() => invalidate(), [attitude, invalidate]);
  useFrame((state, dt) => {
    const g = group.current;
    if (!g) return;
    if (attitude)
      target.setFromEuler(
        euler.set(
          attitude.pitch * DEG,
          attitude.yaw * DEG,
          attitude.roll * DEG,
        ),
      );
    else target.identity();
    if (g.quaternion.angleTo(target) < 2e-3) return; // ~0.1°: ya llegó, no se redibuja
    g.quaternion.slerp(target, 1 - Math.exp(-10 * Math.min(dt, 0.05)));
    state.invalidate();
  });
  return <group ref={group}>{children}</group>;
}

/**
 * Lienzo 3D del robot. Se carga aparte (lazy) para que three no entre en el resto del visor.
 * `interactive`: elegir piezas (contorno), arrastrarlas y hacer zoom. Sin él solo se gira la vista.
 */
export default function RobotScene({
  modelUrl,
  attitude,
  view,
  explode,
  interactive,
  resetToken,
}: {
  modelUrl: string;
  attitude: Attitude | null;
  view: ViewMode;
  explode: number;
  interactive: boolean;
  resetToken: number;
}) {
  const [selected, setSelected] = useState<THREE.Object3D | null>(null);
  const active = interactive ? selected : null;
  const [aim, setAim] = useState<Aim | null>(null);
  const model = useRef<THREE.Group>(null);
  const aimAt = (dir: THREE.Vector3) =>
    setAim((a) => ({ dir, n: (a?.n ?? 0) + 1 }));
  return (
    <>
      <Canvas
        className="absolute! inset-0"
        // Sin cambios no se dibuja: el acabado (AO, contorno, SMAA) es caro y antes corría 60 veces por segundo quieto.
        frameloop="demand"
        dpr={[1, 1.5]}
        // El bloque se anima con transform (scale): medir con offset* evita tomar el tamaño a medio animar.
        resize={{ offsetSize: true }}
        camera={{
          position: VIEW_DIR.clone().multiplyScalar(3).toArray(),
          fov: FOV,
          near: 0.01,
          far: 100,
        }}
        gl={ROBOT_GL}
        onPointerMissed={() => setSelected(null)}
        aria-label="Modelo 3D del robot; arrastra para girarlo"
      >
        <RobotLighting />
        <Suspense fallback={null}>
          <AttitudeGroup attitude={attitude} group={model}>
            <Robot
              url={modelUrl}
              view={view}
              explode={explode}
              interactive={interactive}
              resetToken={resetToken}
              aim={aim}
              selected={active}
              onSelect={setSelected}
            />
          </AttitudeGroup>
        </Suspense>
        <ViewCube frame={model} size={interactive ? 64 : 44} onAim={aimAt} />
        <OrbitControls
          makeDefault
          enablePan={false}
          enableZoom={interactive}
          enableDamping
          dampingFactor={0.08}
        />
      </Canvas>
    </>
  );
}
