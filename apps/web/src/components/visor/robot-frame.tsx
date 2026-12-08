"use client";

// Piezas comunes de los lienzos del robot (Visor y Armado): encuadre ajustado, materiales y el
// acabado del ejemplo react-pp-outlines de pmndrs (MIT):
// https://github.com/pmndrs/examples/tree/main/examples/react-pp-outlines
// oclusión ambiental (SSAO), contorno blanco difuminado en la selección, SMAA y grano.
import { EffectComposer, Noise, Outline, SMAA, SSAO } from "@react-three/postprocessing";
import { useThree } from "@react-three/fiber";
import { BlendFunction } from "postprocessing";
import { useEffect } from "react";
import * as THREE from "three";

import { ROBOT_ACCENT } from "@/components/robot-look";

export const DEG = Math.PI / 180;
export const NONE: THREE.Object3D[] = [];
const AO_COLOR = new THREE.Color("black");

/** Rayos X: piezas translúcidas lavanda (también "fantasma" de lo que falta por armar). */
export const xray = new THREE.MeshBasicMaterial({ color: ROBOT_ACCENT, transparent: true, opacity: 0.07, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending });

/** Material del CAD listo para mostrar; las piezas vienen sin normales, así que con sombreado plano. */
export function solidOf(original: THREE.Material, cache: Map<THREE.Material, THREE.Material>) {
  let solid = cache.get(original);
  if (!solid) {
    const m = original.clone() as THREE.MeshStandardMaterial;
    m.flatShading = true;
    // El blanco puro del CAD se quema con la luz de entorno y pierde volumen: se baja un poco.
    if (m.color) m.color.multiplyScalar(0.8);
    m.envMapIntensity = 0.7;
    cache.set(original, (solid = m));
  }
  return solid;
}

/** Pausa la órbita de la cámara mientras se arrastra una pieza. */
export function setOrbit(controls: unknown, enabled: boolean) {
  if (controls) (controls as { enabled: boolean }).enabled = enabled;
}

/** Dirección inicial de la cámara: tres cuartos de frente (el robot mira hacia +x), algo por encima. */
export const VIEW_DIR = new THREE.Vector3(2.2, 0.8, 1.4).normalize();
const FIT_MARGIN = 1.12; // aire alrededor del robot
export const FOV = 32;

export type Fit = { position: THREE.Vector3; target: THREE.Vector3; active: boolean };
export type Orbit = { target: THREE.Vector3; enabled: boolean } | null;

/**
 * Encuadre ajustado: busca la distancia mínima a la que la caja del robot entra en el lienzo
 * mirando desde `dir`, proyectando sus 8 esquinas (Bounds de drei usa la arista más larga en los
 * tres ejes y deja el modelo chico).
 */
export function planFit(fit: Fit, root: THREE.Object3D, camera: THREE.PerspectiveCamera, dir: THREE.Vector3) {
  const box = new THREE.Box3().setFromObject(root);
  if (box.isEmpty()) return;
  const center = box.getCenter(new THREE.Vector3());
  const view = new THREE.Matrix4().lookAt(dir, new THREE.Vector3(), camera.up); // cámara → mundo (solo giro)
  const toView = view.clone().transpose();
  const tanV = Math.tan((camera.fov * DEG) / 2);
  const tanH = tanV * camera.aspect;
  let distance = 0;
  const c = new THREE.Vector3();
  for (let i = 0; i < 8; i++) {
    c.set(i & 1 ? box.max.x : box.min.x, i & 2 ? box.max.y : box.min.y, i & 4 ? box.max.z : box.min.z);
    c.sub(center).applyMatrix4(toView);
    distance = Math.max(distance, c.z + (FIT_MARGIN * Math.abs(c.y)) / tanV, c.z + (FIT_MARGIN * Math.abs(c.x)) / tanH);
  }
  fit.target.copy(center);
  fit.position.copy(center).addScaledVector(dir, distance);
  fit.active = true;
  camera.near = distance / 50;
  camera.far = distance * 20;
  camera.updateProjectionMatrix();
}

/** Lleva cámara y órbita hacia el encuadre planeado; se suelta al llegar. Devuelve si sigue en camino. */
export function stepFit(fit: Fit, camera: THREE.Camera, controls: Orbit, k: number) {
  if (!fit.active) return false;
  camera.position.lerp(fit.position, k);
  controls?.target.lerp(fit.target, k);
  // Sin controles todavía (se montan después) se sigue intentando para centrar también la órbita.
  if (controls && camera.position.distanceToSquared(fit.position) < 1e-8 && controls.target.distanceToSquared(fit.target) < 1e-8) fit.active = false;
  return true;
}

/** Si el usuario agarra la vista, el encuadre animado se suelta (si no, le pelea el giro). */
export function useFitYields(fit: Fit) {
  const controls = useThree((s) => s.controls) as unknown as THREE.EventDispatcher<{ start: object }> | null;
  useEffect(() => {
    if (!controls) return;
    const stop = () => stopFit(fit);
    controls.addEventListener("start", stop);
    return () => controls.removeEventListener("start", stop);
  }, [controls, fit]);
}

function stopFit(fit: Fit) {
  fit.active = false;
}

/** Acabado del ejemplo: AO, contorno blanco de `selection` (arreglo estable), SMAA y grano. */
export function ModelEffects({ selection, grain = true }: { selection: THREE.Object3D[]; grain?: boolean }) {
  return (
    <EffectComposer multisampling={0} autoClear={false} enableNormalPass>
      <SSAO radius={0.05} intensity={grain ? 150 : 0} luminanceInfluence={0.5} color={AO_COLOR} />
      <Outline selection={selection} visibleEdgeColor={0xffffff} hiddenEdgeColor={0xffffff} blur width={1000} edgeStrength={100} />
      <SMAA />
      {/* Grano: las piezas dejan de verse lisas, como plástico impreso. */}
      <Noise premultiply blendFunction={BlendFunction.ADD} opacity={grain ? 0.35 : 0} />
    </EffectComposer>
  );
}
