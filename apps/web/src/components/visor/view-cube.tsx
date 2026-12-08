"use client";

// Cubo de vistas al estilo Tinkercad, dentro del mismo lienzo (Hud de drei, encima del acabado).
// Geometría del GizmoViewcube de drei (MIT, https://github.com/pmndrs/drei): 6 caras, 12 aristas y
// 8 esquinas que se pueden pulsar. Cambios: textos en español, gira con el robot (no con el mundo)
// en el mismo cuadro que la cámara, y al pulsar se usa el encuadre propio (drei gira alrededor del
// origen y pierde el centro del robot).
import { Hud, OrthographicCamera } from "@react-three/drei";
import { useFrame, useThree } from "@react-three/fiber";
import type { ThreeEvent } from "@react-three/fiber";
import { useEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";

/** Petición de encuadre hacia una dirección del marco del robot; `n` cambia en cada clic. */
export type Aim = { dir: THREE.Vector3; n: number };

// Orden de materiales de BoxGeometry: +x, -x, +y, -y, +z, -z. El robot mira hacia +x.
const FACES = ["Frente", "Atrás", "Arriba", "Abajo", "Der", "Izq"];
// Giro del texto en arriba/abajo para que se lean con el frente hacia abajo de la pantalla.
const FACE_SPIN = [0, 0, -Math.PI / 2, Math.PI / 2, 0, 0];
const FACE = { bg: "#e4e2ea", text: "#2b2933", stroke: "#a9a6b6" };
const HOVER = new THREE.Color("#b497cf");
const WHITE = new THREE.Color("white");
const TILT = 1e-3; // vista recta desde arriba/abajo: un pelo hacia el frente para fijar la orientación

const at = (x: number, y: number, z: number) =>
  new THREE.Vector3(x, y, z).multiplyScalar(0.38);
const EDGES = [
  [1, 1, 0],
  [1, 0, 1],
  [1, 0, -1],
  [1, -1, 0],
  [0, 1, 1],
  [0, 1, -1],
  [0, -1, 1],
  [0, -1, -1],
  [-1, 1, 0],
  [-1, 0, 1],
  [-1, 0, -1],
  [-1, -1, 0],
].map(([x, y, z]) => ({
  pos: at(x, y, z),
  size: [x ? 0.25 : 0.5, y ? 0.25 : 0.5, z ? 0.25 : 0.5] as const,
}));
const CORNERS = [
  [1, 1, 1],
  [1, 1, -1],
  [1, -1, 1],
  [1, -1, -1],
  [-1, 1, 1],
  [-1, 1, -1],
  [-1, -1, 1],
  [-1, -1, -1],
].map(([x, y, z]) => ({ pos: at(x, y, z), size: [0.25, 0.25, 0.25] as const }));

/** El clic es del cubo: ni las piezas de detrás ni el bloque (que se ampliaría) lo reciben. */
function claim(e: ThreeEvent<MouseEvent>) {
  e.stopPropagation();
  e.nativeEvent.stopPropagation();
}

/** Dirección de cámara para una cara, arista o esquina (en el marco del robot). */
function dirOf(v: THREE.Vector3) {
  const d = v.clone().normalize();
  if (Math.abs(d.y) > 0.999) d.x = TILT; // arriba / abajo exactos
  return d.normalize();
}

function faceTexture(label: string, spin: number) {
  const c = document.createElement("canvas");
  c.width = c.height = 128;
  const g = c.getContext("2d")!;
  g.fillStyle = FACE.bg;
  g.fillRect(0, 0, 128, 128);
  g.strokeStyle = FACE.stroke;
  g.lineWidth = 4;
  g.strokeRect(2, 2, 124, 124);
  g.translate(64, 64);
  g.rotate(spin);
  g.fillStyle = FACE.text;
  g.font = `600 ${label.length > 5 ? 21 : 24}px Inter, system-ui, sans-serif`;
  g.textAlign = "center";
  g.textBaseline = "middle";
  g.fillText(label.toUpperCase(), 0, 2);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

/** Arista o esquina: invisible hasta pasar el cursor; al pulsarla mira desde esa diagonal. */
function Hotspot({
  pos,
  size,
  onAim,
}: {
  pos: THREE.Vector3;
  size: readonly [number, number, number];
  onAim: (dir: THREE.Vector3) => void;
}) {
  const [hover, setHover] = useState(false);
  return (
    <mesh
      position={pos}
      scale={1.01}
      onPointerOver={(e) => (e.stopPropagation(), setHover(true))}
      onPointerOut={(e) => (e.stopPropagation(), setHover(false))}
      onPointerDown={(e) => e.stopPropagation()}
      onClick={(e) => (claim(e), onAim(dirOf(pos)))}
    >
      <boxGeometry args={[...size]} />
      <meshBasicMaterial
        color={HOVER}
        transparent
        opacity={0.85}
        visible={hover}
        toneMapped={false}
      />
    </mesh>
  );
}

/**
 * Cubo de vistas en la esquina inferior derecha del lienzo. `frame`: el grupo que gira con la
 * orientación recibida (las caras son las del robot). `size`: lado del cubo en px.
 */
export function ViewCube({
  frame,
  size,
  onAim,
}: {
  frame: React.RefObject<THREE.Object3D | null>;
  size: number;
  onAim: (dir: THREE.Vector3) => void;
}) {
  const { width, height } = useThree((s) => s.size);
  const group = useRef<THREE.Group>(null);
  const materials = useMemo(
    () =>
      FACES.map(
        (label, i) =>
          new THREE.MeshBasicMaterial({
            map: faceTexture(label, FACE_SPIN[i]),
            toneMapped: false,
          }),
      ),
    [],
  );
  useEffect(
    () => () => materials.forEach((m) => (m.map?.dispose(), m.dispose())),
    [materials],
  );
  const outline = useMemo(
    () => new THREE.EdgesGeometry(new THREE.BoxGeometry(1, 1, 1)),
    [],
  );
  const [hover, setHover] = useState<number | null>(null);
  useEffect(() => {
    materials.forEach((m, i) => m.color.copy(i === hover ? HOVER : WHITE));
  }, [hover, materials]);

  // Mismo giro que el robot visto desde la cámara, después de mover la cámara (prioridad 1).
  const q = useMemo(() => new THREE.Quaternion(), []);
  const model = useMemo(() => new THREE.Quaternion(), []);
  useFrame(({ camera }) => {
    if (frame.current) frame.current.getWorldQuaternion(model);
    else model.identity();
    group.current?.quaternion.copy(
      q.copy(camera.quaternion).invert().multiply(model),
    );
  }, 1);

  const margin = size * 0.95;
  const onFace = (e: ThreeEvent<MouseEvent>) => {
    e.stopPropagation();
    claim(e);
    if (e.face) onAim(dirOf(e.face.normal));
  };
  return (
    <Hud renderPriority={2}>
      <OrthographicCamera makeDefault position={[0, 0, 200]} />
      <group
        position={[width / 2 - margin, -height / 2 + margin, 0]}
        scale={size}
      >
        <group ref={group}>
          <mesh
            material={materials}
            onPointerMove={(e) => (
              e.stopPropagation(),
              setHover(Math.floor((e.faceIndex ?? 0) / 2))
            )}
            onPointerOut={(e) => (e.stopPropagation(), setHover(null))}
            onPointerDown={(e) => e.stopPropagation()}
            onClick={onFace}
          >
            <boxGeometry />
          </mesh>
          <lineSegments geometry={outline} scale={1.002}>
            <lineBasicMaterial color="#6f6b80" toneMapped={false} />
          </lineSegments>
          {EDGES.map((h, i) => (
            <Hotspot key={`e${i}`} {...h} onAim={onAim} />
          ))}
          {CORNERS.map((h, i) => (
            <Hotspot key={`c${i}`} {...h} onAim={onAim} />
          ))}
        </group>
      </group>
    </Hud>
  );
}

/** Dirección pedida en el marco del robot → mundo. */
export function aimInWorld(dir: THREE.Vector3, frame: THREE.Object3D | null) {
  const out = dir.clone();
  if (frame)
    out.applyQuaternion(frame.getWorldQuaternion(new THREE.Quaternion()));
  return out;
}
