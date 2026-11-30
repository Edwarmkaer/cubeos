"use client";

import { useGLTF } from "@react-three/drei";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { useReducedMotion } from "motion/react";
import { Suspense, useEffect, useMemo, useRef } from "react";
import * as THREE from "three";

import { type Anchor, controlAxes, isControlled, orientAnchor, useControllable } from "@/components/robot-control";
import { ROBOT_ACCENT, meshesOf, RobotEffects, RobotLighting, ROBOT_GL, robotMaterial } from "@/components/robot-look";
import {
  exitStage,
  requestStage,
  useStageActor,
  useStageActorRegistration,
  useStageSince,
} from "@/components/robot-stage";
import {
  type Cameo,
  createQuad,
  planCameo,
  quadStep,
  seeded,
  type Side,
  SIDES,
  thrustRatio,
  tiltFromAccel,
} from "@/lib/robots/drone";
import { angleDelta, approach } from "@/lib/robots/gait";
import { createClock, envelope, keyframes, type Step, tick } from "@/lib/robots/routine";

// Modelo: Crazyflie 2.X de Bitcraze (MIT), del repositorio crazyflie-simulation, con las cuatro
// hélices como piezas separadas para poder girarlas. Ver public/models/crazyflie-licencia.txt.
const MODEL = "/models/crazyflie.glb";

// Mismo material que el hexápodo en todas las piezas; solo el disco de barrido de las hélices
// lleva el acento lavanda.
const DISC = new THREE.MeshBasicMaterial({
  color: ROBOT_ACCENT,
  transparent: true,
  opacity: 0,
  depthWrite: false,
  side: THREE.DoubleSide,
});

const DRONE_SIZE = 1.15; // ancho del dron en unidades de la escena
const CAMERA_Z = 6;
const FOV = 35;
const CAMERA_TILT = 0.42; // rad: la cámara mira un poco desde arriba para ver el dron en planta
const FACING_CAMERA = -Math.PI / 2; // giro que deja el frente (+x del modelo) mirando a la cámara
const PROP_SPIN = 38; // rad/s visibles en suspensión (más rápido parpadearía por aliasing)
const GAINS = { kp: 6, kd: 2 * Math.sqrt(6), maxAccel: 9 };
const DRIVE_SPEED = 5.5; // unidades/s cuando lo maneja el usuario
const DRIVE_TURN = 3.6; // rad/s de giro sobre su eje
const DRIVE_EDGE = 0.86; // fracción del medio cuadro hasta donde puede llevarlo
// Cuánto puede alejarlo o acercarlo (z). Más al fondo se ve diminuto, pegado al suelo.
const DRIVE_DEPTH: readonly [number, number] = [-6, 2.5];
const DRIVE_ALTITUDE = 0.3; // al tomarlo sube al menos a esta fracción del medio alto: se ve en el aire
// Manejado responde más rápido que en sus números (más rígido y con más aceleración).
const DRIVE_GAINS = { kp: 14, kd: 2 * Math.sqrt(14), maxAccel: 24 };
const RELEASE_GREET: Step = { mode: "greet", seconds: 2.4 }; // saludo al soltarlo
const EXIT_GAINS = { kp: 3, kd: 2 * Math.sqrt(3) * 0.8, maxAccel: 14 };

// Fotogramas clave [segundos, valor] de los gestos.
const SCAN_YAW = [[0.2, 0], [0.8, 1], [1.4, 1], [2.1, -1], [2.6, 0]] as const;
const WAVE_ROLL = [[0.2, 0], [0.5, 0.35], [0.8, -0.35], [1.1, 0.35], [1.4, -0.35], [1.7, 0]] as const;
const FLIP_ROLL = [[0.5, 0], [0.95, 1]] as const; // vuelta completa, en fracción de 2π
const FLIP_HOP = [[0, 0], [0.4, 0.45], [1.1, 0.45], [1.6, 0]] as const;
const PEEK_IN = [[0.2, 0], [1, 1], [2.6, 1], [3.4, 0]] as const; // se acerca a la pantalla y vuelve
const PEEK_HEIGHT = 1.3; // altura a la que se asoma (queda a media pantalla)
const PEEK_TILT = [[1, 0], [1.4, 0.3], [1.9, 0.3], [2.3, -0.25], [2.6, 0]] as const; // ladea la cabeza
const SPIN_HOP = [[0, 0], [0.4, 0.35], [1.9, 0.35], [2.3, 0]] as const;
const SPIN_TURN = [[0.35, 0], [1.9, 1]] as const; // dos vueltas, en fracción de 4π
const STALL_MOTOR = [[0.3, 0], [0.45, 1], [1.3, 1], [1.7, 0]] as const; // el motor falla y vuelve
const STALL_DROP = [[0.3, 0], [0.9, 0.7], [1.5, 0.55], [2.1, -0.12], [2.6, 0]] as const;

type Prop = { node: THREE.Object3D; dir: number; disc: THREE.Mesh };

/**
 * Gira cada hélice en su sentido y ajusta la opacidad de su disco de barrido. La hélice `weak` gira
 * solo una fracción `weakness` (un motor que falla).
 */
function spinProps(props: Prop[], angle: number, opacity: number, weak = -1, weakness = 1) {
  props.forEach((p, i) => {
    const k = i === weak ? weakness : 1;
    p.node.rotation.y += p.dir * angle * k;
    (p.disc.material as THREE.MeshBasicMaterial).opacity = opacity * k;
  });
}

/** Medio ancho y medio alto visibles en el plano z = 0. */
function viewHalf(width: number, height: number) {
  const halfH = Math.tan(THREE.MathUtils.degToRad(FOV / 2)) * CAMERA_Z;
  return { halfW: halfH * (width / height), halfH };
}

function Drone({ side, seed, onDone }: { side: Side; seed: number; onDone: () => void }) {
  const { scene } = useGLTF(MODEL);
  const size = useThree((s) => s.size);
  const { model, props } = useMemo(() => {
    const root = scene.clone(true);
    const props: Prop[] = [];
    root.traverse((o) => {
      const mesh = o as THREE.Mesh;
      if (!mesh.isMesh) return;
      mesh.material = robotMaterial;
    });
    root.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(root);
    const dims = box.getSize(new THREE.Vector3());
    const wrapper = new THREE.Group();
    wrapper.add(root);
    root.position.set(-(box.min.x + box.max.x) / 2, -(box.min.y + box.max.y) / 2, -(box.min.z + box.max.z) / 2);
    wrapper.scale.setScalar(DRONE_SIZE / Math.max(dims.x, dims.z));
    // Hélices: las de las diagonales giran en el mismo sentido (fl/br horario, fr/bl antihorario).
    for (const name of ["prop_fl", "prop_fr", "prop_bl", "prop_br"]) {
      const node = root.getObjectByName(name);
      if (!node) continue;
      // Disco translúcido bajo cada hélice: insinúa el barrido cuando gira rápido.
      const span = new THREE.Box3().setFromObject(node).getSize(new THREE.Vector3());
      const radius = Math.max(span.x, span.z) / 2;
      const disc = new THREE.Mesh(new THREE.CircleGeometry(radius, 32), DISC.clone());
      disc.rotation.x = -Math.PI / 2;
      disc.position.copy(node.position);
      root.add(disc);
      props.push({ node, dir: name === "prop_fl" || name === "prop_br" ? -1 : 1, disc });
    }
    return { model: wrapper, props };
  }, [scene]);

  const cameo = useMemo<Cameo>(() => {
    const { halfW, halfH } = viewHalf(size.width, size.height);
    return planCameo(side, seeded(seed), halfW, halfH, DRONE_SIZE * 1.4);
    // El plan se fija al empezar la aparición; un cambio de tamaño a mitad no lo rehace.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [side, seed]);

  // Las hélices se animan desde useFrame: viven en un ref, no en el valor del hook.
  const propsRef = useRef<Prop[]>([]);
  useEffect(() => {
    propsRef.current = props;
  }, [props]);

  const tilt = useRef<THREE.Group>(null);
  const heading = useRef<THREE.Group>(null);
  const roll = useRef<THREE.Group>(null);
  const flight = useRef({
    quad: createQuad(cameo.entry),
    clock: createClock(),
    leg: 0, // cuántos pasos de la rutina han terminado
    yaw: side === "left" ? 0 : side === "right" ? Math.PI : FACING_CAMERA, // entra mirando hacia donde vuela
    roll: 0,
    spin: 0,
    legYaw: 0, // rumbo al empezar el paso actual (base de la pirueta)
    done: false,
    driven: false, // el usuario lo manejaba en el fotograma anterior
    drive: { x: 0, y: 0, z: 0.4 }, // punto al que lo lleva el usuario
    greetAt: null as { x: number; y: number; z: number } | null, // saludo al soltarlo, ahí mismo
    greetTime: 0,
  });

  // Dónde está en la ventana (centro y radio en px), para saber si un clic cae sobre él.
  const onScreen = useRef<Anchor>({ x: 0, y: 0, r: 0, valid: false });
  useControllable("drone", true, onScreen);
  const meshes = useMemo(() => meshesOf(model), [model]);
  const probe = useMemo(() => new THREE.Vector3(), []);
  const doneRef = useRef(onDone);
  useEffect(() => {
    doneRef.current = onDone;
  }, [onDone]);

  useFrame(({ clock, camera }, delta) => {
    const f = flight.current;
    if (f.done || !tilt.current || !heading.current || !roll.current) return;
    const dt = Math.min(0.05, delta);
    const t = clock.elapsedTime;

    // 0. Control del usuario: al tomarlo, la rutina se pausa; al soltarlo saluda ahí y la retoma.
    const driving = isControlled("drone");
    if (driving && !f.driven) {
      const { halfH } = viewHalf(size.width, size.height);
      f.drive = { ...f.quad.p, y: Math.max(f.quad.p.y, halfH * DRIVE_ALTITUDE) };
    }
    if (!driving && f.driven) {
      f.greetAt = { ...f.quad.p };
      f.greetTime = 0;
    }
    f.driven = driving;
    if (driving) {
      const axes = controlAxes();
      const { halfW, halfH } = viewHalf(size.width, size.height);
      // Como un dron a control remoto: derecha/izquierda lo giran sobre su eje y arriba/abajo lo
      // llevan hacia donde apunta su frente (o hacia atrás), a la misma altura.
      f.yaw -= axes.x * DRIVE_TURN * dt;
      const push = axes.y * DRIVE_SPEED * (axes.y < 0 ? 0.7 : 1) * dt;
      f.drive.x += Math.cos(f.yaw) * push;
      f.drive.z = THREE.MathUtils.clamp(f.drive.z - Math.sin(f.yaw) * push, DRIVE_DEPTH[0], DRIVE_DEPTH[1]);
      // Más lejos de la cámara cabe más a lo ancho.
      const room = (CAMERA_Z - f.drive.z) / CAMERA_Z;
      f.drive.x = THREE.MathUtils.clamp(f.drive.x, -halfW * DRIVE_EDGE * room, halfW * DRIVE_EDGE * room);
      f.drive.y = THREE.MathUtils.clamp(f.drive.y, -halfH * DRIVE_EDGE, halfH * DRIVE_EDGE);
    }
    const greeting = !driving && f.greetAt !== null;
    const routine = tick(f.clock, driving || greeting ? 0 : dt, cameo.steps);
    const { entered } = routine;
    let { step, time } = routine;
    if (driving) step = { mode: "walk", seconds: 1 };
    if (greeting) {
      f.greetTime += dt;
      step = RELEASE_GREET;
      time = f.greetTime;
      if (f.greetTime >= RELEASE_GREET.seconds) f.greetAt = null;
    }
    if (entered) {
      f.leg += 1;
      f.legYaw = f.yaw;
    }
    if (f.leg >= cameo.steps.length) {
      f.done = true;
      doneRef.current();
      return;
    }
    const leaving = !driving && !greeting && f.leg === cameo.steps.length - 1;

    // 1. Orden de posición y de rumbo según el paso de la rutina y su número.
    const trick = driving || greeting ? null : cameo.tricks[f.leg];
    const target = { ...(driving ? f.drive : greeting && f.greetAt ? f.greetAt : cameo.targets[f.leg]) };
    const bob = Math.sin(t * 2.3) * 0.05; // nunca está del todo quieto en el aire
    let yaw: number | null = null;
    let rollTarget = 0;
    let spinYaw: number | null = null; // pirueta: giro directo, sin buscar el camino corto
    let weakness = 1; // vueltas de la hélice que falla
    if (trick === "figure8") {
      // Un ocho en el aire (en planta, visto desde arriba); en las curvas se inclina solo.
      const w = (2 * Math.PI) / step.seconds;
      const e = envelope(time, 0, step.seconds, 0.6);
      const { halfW } = viewHalf(size.width, size.height);
      target.x += Math.sin(w * time) * Math.min(1.3, halfW * 0.28) * e;
      target.z += Math.sin(2 * w * time) * 0.9 * e;
      target.y += Math.sin(w * time) * 0.25 * e;
    } else if (trick === "peek") {
      // Se acerca a la pantalla, se queda mirando al usuario ladeando la cabeza y vuelve.
      const k = keyframes(time, PEEK_IN);
      target.x *= 1 - 0.45 * k;
      target.z += 2.6 * k;
      // Al acercarse sube: visto desde arriba, si no, se iría al borde inferior del cuadro.
      target.y += (PEEK_HEIGHT - target.y) * k + bob;
      yaw = FACING_CAMERA;
      rollTarget = keyframes(time, PEEK_TILT) * k;
    } else if (trick === "spin") {
      // Pirueta: salta un poco y da dos vueltas rápidas sobre su eje.
      target.y += keyframes(time, SPIN_HOP);
      spinYaw = keyframes(time, SPIN_TURN) * Math.PI * 4 * cameo.look;
    } else if (trick === "stall") {
      // Un motor falla: cae, se tambalea hacia ese lado y se recupera con un rebote.
      const k = keyframes(time, STALL_MOTOR);
      weakness = 1 - 0.85 * k;
      target.y += bob - keyframes(time, STALL_DROP);
      rollTarget = k * (0.3 * Math.sin(t * 17) + 0.25 * (cameo.weakProp % 2 ? 1 : -1));
      yaw = f.yaw;
    } else if (trick === "flip" || trick === "wave" || step.mode === "greet") {
      target.y += bob;
      yaw = FACING_CAMERA;
      if (trick === "flip") {
        // Sube un poco, da una vuelta completa sobre sí mismo y vuelve a su sitio.
        target.y += keyframes(time, FLIP_HOP);
        rollTarget = keyframes(time, FLIP_ROLL) * Math.PI * 2;
      } else {
        rollTarget = keyframes(time, WAVE_ROLL) * envelope(time, 0, step.seconds, 0.3);
      }
    } else if (step.mode === "scan") {
      target.y += bob;
      // El segundo vistazo mira primero hacia el otro lado.
      yaw = FACING_CAMERA + keyframes(time, SCAN_YAW) * cameo.look * (f.leg > 2 ? -1 : 1) * 1.1;
    } else if (!leaving && trick !== "dash") {
      target.y += bob * Math.min(1, time);
    }

    // 2. Dinámica: controlador PD con aceleración limitada; al irse acelera más fuerte.
    // El cruce por el fondo también va a toda velocidad.
    const q = quadStep(f.quad, target, dt, driving ? DRIVE_GAINS : leaving || trick === "dash" ? EXIT_GAINS : GAINS);
    tilt.current.position.set(q.p.x, q.p.y, q.p.z);
    probe.set(q.p.x, q.p.y, q.p.z).project(camera);
    const o = onScreen.current;
    o.x = ((probe.x + 1) / 2) * size.width;
    o.y = ((1 - probe.y) / 2) * size.height;
    probe.set(q.p.x + DRONE_SIZE * 0.75, q.p.y, q.p.z).project(camera);
    o.r = Math.max(36, Math.abs(((probe.x + 1) / 2) * size.width - o.x));
    o.valid = true;

    // 3. Rumbo: al viajar apunta el frente hacia donde va; en los gestos, hacia la cámara.
    const speed = Math.hypot(q.v.x, q.v.z);
    if (driving) yaw = f.yaw; // el rumbo lo da el usuario
    if (yaw === null) yaw = speed > 0.6 ? Math.atan2(-q.v.z, q.v.x) : step.mode === "walk" && !leaving ? FACING_CAMERA : f.yaw;
    if (spinYaw !== null) f.yaw = f.legYaw + spinYaw;
    else f.yaw += angleDelta(f.yaw, yaw) * (1 - Math.exp(-4 * dt));
    heading.current.rotation.y = f.yaw;
    // Hacia dónde mira, en su plano horizontal, para las guías de manejo.
    orientAnchor(o, camera, { left: 0, top: 0, width: size.width, height: size.height }, probe.set(q.p.x, q.p.y, q.p.z), Math.cos(f.yaw), -Math.sin(f.yaw), DRONE_SIZE * 0.85);

    // 4. Actitud: el cuerpo se inclina hacia donde acelera (el empuje empuja en diagonal).
    const { aboutZ, aboutX } = tiltFromAccel(q.a);
    tilt.current.rotation.set(aboutX, 0, aboutZ, "XZY");
    f.roll = trick === "flip" ? rollTarget : approach(f.roll, rollTarget, 10, dt);
    roll.current.rotation.x = f.roll;

    // 5. Motores: más empuje, más vueltas. Los discos aparecen con la velocidad.
    const thrust = thrustRatio(q.a);
    f.spin = approach(f.spin, PROP_SPIN * (0.7 + 0.5 * thrust), 6, dt);
    const opacity = THREE.MathUtils.clamp((thrust - 0.6) * 0.18, 0.06, 0.16);
    spinProps(propsRef.current, f.spin * dt, opacity, trick === "stall" ? cameo.weakProp : -1, weakness);
  });

  return (
    <>
      <group ref={tilt} position={[cameo.entry.x, cameo.entry.y, cameo.entry.z]}>
        <group ref={heading}>
          <group ref={roll}>
            <primitive object={model} />
          </group>
        </group>
      </group>
      {/* Contorno blanco mientras lo maneja el usuario. */}
      <RobotEffects actor="drone" outline={meshes} />
    </>
  );
}

/**
 * Apariciones del dron por toda la web: cuando el director de escena le da turno (ver
 * robot-stage.ts) entra volando por un lado o por arriba, mira alrededor, saluda (o hace un flip)
 * y se va. Es una capa encima de la página que no recibe clics; su lienzo 3D solo existe mientras
 * dura la aparición, y nunca coincide con el hexápodo.
 * Para pedirlo a mano: `window.dispatchEvent(new Event("cubeos:drone"))`.
 */
export function DroneCameo() {
  const reduced = Boolean(useReducedMotion());
  useStageActorRegistration("drone", !reduced);
  const onStage = useStageActor() === "drone";
  const since = useStageSince();

  useEffect(() => {
    const onRequest = () => requestStage("drone");
    window.addEventListener("cubeos:drone", onRequest);
    return () => window.removeEventListener("cubeos:drone", onRequest);
  }, []);

  if (!onStage || reduced) return null;
  // Cada actuación tiene su semilla (el momento en que entró): de ella salen el lado y el vuelo.
  const seed = Math.floor(since * 1000) | 0;
  const side = SIDES[Math.abs(seed) % SIDES.length];
  return (
    <div aria-hidden className="pointer-events-none fixed inset-0 z-40">
      <Canvas
        dpr={[1, 1.5]}
        camera={{ position: [0, CAMERA_Z * Math.sin(CAMERA_TILT), CAMERA_Z * Math.cos(CAMERA_TILT)], fov: FOV, near: 0.1, far: 40 }}
        onCreated={({ camera }) => camera.lookAt(0, 0, 0)}
        gl={ROBOT_GL}
        data-robot="drone"
        data-active="true"
        style={{ pointerEvents: "none" }}
      >
        <RobotLighting />
        <Suspense fallback={null}>
          <Drone key={seed} side={side} seed={seed} onDone={() => exitStage("drone")} />
        </Suspense>
      </Canvas>
    </div>
  );
}
