"use client";

import { useGLTF } from "@react-three/drei";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { useReducedMotion } from "motion/react";
import { Suspense, useEffect, useMemo, useRef } from "react";
import * as THREE from "three";

import { footprints } from "@/components/landing-footprints";
import { meshesOf, RobotEffects, RobotLighting, ROBOT_GL, robotMaterial } from "@/components/robot-look";
import { type Anchor, controlAxes, isControlled, orientAnchor, useControllable } from "@/components/robot-control";
import { exitStage, useStageActor, useStageActorRegistration } from "@/components/robot-stage";
import { angleDelta, approach, footTarget, GAITS, type GaitName, strideFor, twoLinkIK } from "@/lib/robots/gait";
import { createClock, envelope, keyframes, planAct, type Step, tick } from "@/lib/robots/routine";

const ROBOT_SIZE = 3.4; // ancho del robot en unidades de la escena
const STEP_RATE = 6.2; // rad/s del ciclo de marcha
const PERIOD = (2 * Math.PI) / STEP_RATE; // segundos por ciclo completo
const MAX_SPEED = 1.5; // unidades/s al paso más lento
// Ritmos de la caminata (multiplican la velocidad). Cada tramo caminando elige uno al azar; más
// rápido también acorta el ciclo de la marcha para que los pasos no se alarguen de más.
const PACES = [1, 1.5, 2] as const;
const LEAVE_PACE = 2.4; // sale deprisa
const ENTER_PACE = 2.2; // entra deprisa
const DRIVE_PACE = 1.8; // ritmo cuando lo maneja el usuario
const DRIVE_EDGE = 0.82; // hasta dónde puede llevarlo el usuario (coordenadas normalizadas de pantalla)
const cadence = (pace: number) => pace ** 0.6;
const MAX_TURN = 1.3; // rad/s
const LIFT = 0.22; // altura del pie en el aire
// Periodo de cada marcha: la de onda (explorar) es más lenta y pausada que el trípode.
const GAIT_PERIOD: Record<GaitName, number> = { tripod: PERIOD, ripple: PERIOD * 1.5, wave: PERIOD * 2.2 };
const EXPLORE_SPEED = 0.42; // unidades/s
const LOOK_YAW = 0.45; // giro máximo del torso sin mover los pies
const NOTICE_NEAR = 2.6; // distancia del cursor (en el suelo) a la que el robot se fija en él
const NOTICE_FAR = 3.5; // distancia a la que deja de mirarlo
const NOTICE_MAX = 9; // segundos como máximo mirando el cursor antes de seguir con lo suyo
const WAVE_LEG = 0; // izquierda delantera
const PROBE_LEG = 3; // derecha delantera


// Fotogramas clave [segundos, valor] de los gestos con los pies fijos.
const SCAN_YAW = [[0.4, 0], [1, 1], [1.6, 1], [2.4, -1], [3, -1], [3.5, 0]] as const;
const SCAN_PITCH = [[0.4, 0], [1, 0.06], [1.6, -0.04], [2.4, 0.06], [3, -0.04], [3.5, 0]] as const;
const PROBE_REACH = [[0.5, 0], [1.1, 1], [2.8, 1], [3.3, 0]] as const;
const PROBE_TAP = [[0.5, 0], [1.1, 1], [1.4, 0], [1.6, 0.7], [1.85, 0], [2.05, 0.7], [2.3, 0], [2.5, 1], [3.3, 0]] as const;
const SIT_DEPTH = [[0.2, 0], [1.6, 1], [3.6, 1], [4.6, -0.12], [5.1, 0]] as const;

const GROUND = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);

// Actuación: entra caminando desde fuera de cuadro, hace 1 o 2 de estos números y se va.
const BEHAVIOURS: readonly (readonly Step[])[] = [
  [{ mode: "greet", seconds: 3.8 }],
  [{ mode: "scan", seconds: 3.6 }],
  [
    { mode: "explore", seconds: 6 },
    { mode: "probe", seconds: 3.4 },
  ],
  [{ mode: "sit", seconds: 5.2 }],
];
// Zona central del suelo (x, z): ahí no se detiene a hacer números, sigue caminando hasta salir.
const CENTER = { x: 2.4, zMin: -2.6, zMax: 1.6 };
const OFFSTAGE_EDGE = ROBOT_SIZE * 0.6; // distancia del centro al borde del robot, patas incluidas

// Recorrido cerrado por el suelo; el robot lo sigue persiguiendo un punto por delante.
// Tramos largos por los bordes: cruza el fondo de la vista (z negativo), baja por la derecha,
// atraviesa la franja de la frase de lado a lado, recorre el borde delantero y vuelve en diagonal
// al fondo. Por el centro solo pasa de largo (los números se hacen fuera de CENTER).
const PATH = new THREE.CatmullRomCurve3(
  [
    [-4.8, -4.2],
    [-1.6, -4.7],
    [1.8, -4.5],
    [4.8, -3.8],
    [5.2, -1.6],
    [2.6, -0.5],
    [-1.2, -0.4],
    [-4.6, -0.2],
    [-4.4, 1.8],
    [-2, 2.7],
    [1.2, 2.8],
    [3.8, 2.2],
    [5.4, 0.4],
    [3.4, -2],
    [-0.8, -3],
  ].map(([x, z]) => new THREE.Vector3(x, 0, z)),
  true,
  "centripetal",
);
const WAYPOINTS = PATH.getSpacedPoints(48).slice(0, -1);

const SHADOW_VERT = /* glsl */ `
  varying vec2 vUv;
  void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`;
const SHADOW_FRAG = /* glsl */ `
  varying vec2 vUv;
  void main() {
    float d = length(vUv - 0.5) * 2.0;
    gl_FragColor = vec4(0.0, 0.0, 0.0, 0.55 * (1.0 - smoothstep(0.15, 1.0, d)));
  }`;

const AXIS_Y = new THREE.Vector3(0, 1, 0);
const AXIS_Z = new THREE.Vector3(0, 0, 1);
const q = new THREE.Quaternion();

/** Pata con su geometría de reposo, medida en el marco del cuerpo. */
type Leg = {
  base: THREE.Object3D; // cadera (gira en el eje vertical)
  thigh: THREE.Object3D; // muslo
  feet: THREE.Object3D; // tibia
  rest: [THREE.Quaternion, THREE.Quaternion, THREE.Quaternion];
  tip: THREE.Vector3; // punta del pie en coordenadas locales de la tibia
  slot: number; // posición en LEG_NAMES, para el desfase de cada marcha
  neutral: THREE.Vector3; // punta del pie en reposo, marco del cuerpo
  hip: THREE.Vector3; // eje de la cadera, marco del cuerpo
  heading: number; // dirección de la pata en reposo
  femurAt: [number, number]; // articulación del muslo en el plano de la pata (h, v)
  l1: number;
  l2: number;
  femur0: number;
  tibia0: number;
  knee: 1 | -1;
  signs: [number, number, number]; // sentido de giro de cadera, muslo y tibia
};

const LEG_NAMES = [
  ["Left", "Front"],
  ["Left", "Mid"],
  ["Left", "Back"],
  ["Right", "Front"],
  ["Right", "Mid"],
  ["Right", "Back"],
] as const;

/** Coordenadas de un punto en el plano vertical de la pata: (distancia horizontal, altura). */
function legPlane(leg: Pick<Leg, "hip" | "heading">, p: THREE.Vector3): [number, number] {
  const dx = p.x - leg.hip.x;
  const dz = p.z - leg.hip.z;
  return [dx * Math.sin(leg.heading) + dz * Math.cos(leg.heading), p.y - leg.hip.y];
}

function setJoints(leg: Leg, hip: number, femur: number, tibia: number) {
  leg.base.quaternion.copy(leg.rest[0]).multiply(q.setFromAxisAngle(AXIS_Y, hip));
  leg.thigh.quaternion.copy(leg.rest[1]).multiply(q.setFromAxisAngle(AXIS_Z, femur));
  leg.feet.quaternion.copy(leg.rest[2]).multiply(q.setFromAxisAngle(AXIS_Z, tibia));
}

/** Cinemática inversa: lleva la punta del pie a `target` (marco del cuerpo). */
function solveLeg(leg: Leg, target: THREE.Vector3) {
  const dx = target.x - leg.hip.x;
  const dz = target.z - leg.hip.z;
  const hip = angleDelta(leg.heading, Math.atan2(dx, dz));
  const [hF, vF] = leg.femurAt;
  const h = Math.hypot(dx, dz);
  const { femur, tibia } = twoLinkIK(h - hF, target.y - leg.hip.y - vF, leg.l1, leg.l2, leg.knee);
  const dFemur = angleDelta(leg.femur0, femur);
  const dTibia = angleDelta(leg.tibia0, tibia) - dFemur;
  setJoints(leg, leg.signs[0] * hip, leg.signs[1] * dFemur, leg.signs[2] * dTibia);
}

/** Encadena las piezas y mide la geometría de cada pata para la cinemática inversa. */
function buildLegs(root: THREE.Object3D, frame: THREE.Object3D): Leg[] {
  const find = (name: string) => root.getObjectByName(name);
  const world = (o: THREE.Object3D, local = new THREE.Vector3()) => {
    frame.updateMatrixWorld(true);
    return o.localToWorld(local.clone());
  };
  const legs: Leg[] = [];
  for (const [slot, [side, pos]] of LEG_NAMES.entries()) {
    const base = find(`${side}${pos}_Base_visual`);
    const thigh = find(`${side}${pos}_Thigh_visual`);
    // El pie de la pata izquierda central viene mal nombrado en el modelo original.
    const feet = find(side === "Left" && pos === "Mid" ? "RightFront_Feet_visual001" : `${side}${pos}_Feet_visual`);
    if (!base || !thigh || !feet) continue;
    frame.updateMatrixWorld(true);
    base.attach(thigh);
    thigh.attach(feet);
    frame.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(feet);
    const tipWorld = new THREE.Vector3((box.min.x + box.max.x) / 2, box.min.y, (box.min.z + box.max.z) / 2);
    const tip = feet.worldToLocal(tipWorld.clone());
    const hip = world(base);
    const heading = Math.atan2(tipWorld.x - hip.x, tipWorld.z - hip.z);
    const geo = { hip, heading };
    const angles = () => {
      const [hF, vF] = legPlane(geo, world(thigh));
      const [hK, vK] = legPlane(geo, world(feet));
      const [hT, vT] = legPlane(geo, world(feet, tip));
      return { hF, vF, hK, vK, hT, vT, femur: Math.atan2(vK - vF, hK - hF), tibia: Math.atan2(vT - vK, hT - hK) };
    };
    const r = angles();
    const rest: Leg["rest"] = [base.quaternion.clone(), thigh.quaternion.clone(), feet.quaternion.clone()];
    // Sentido de cada articulación: se gira un poco y se mide hacia dónde se mueve la pata.
    const probe = (node: THREE.Object3D, axis: THREE.Vector3, read: () => number) => {
      const before = read();
      const saved = node.quaternion.clone();
      node.quaternion.multiply(q.setFromAxisAngle(axis, 0.05));
      const after = read();
      node.quaternion.copy(saved);
      return Math.sign(angleDelta(before, after)) || 1;
    };
    const tipHeading = () => {
      const t = world(feet, tip);
      return Math.atan2(t.x - hip.x, t.z - hip.z);
    };
    const signs: Leg["signs"] = [
      probe(base, AXIS_Y, tipHeading),
      probe(thigh, AXIS_Z, () => angles().femur),
      probe(feet, AXIS_Z, () => angles().tibia),
    ];
    const l1 = Math.hypot(r.hK - r.hF, r.vK - r.vF);
    const l2 = Math.hypot(r.hT - r.hK, r.vT - r.vK);
    // Rodilla hacia arriba o hacia abajo: la solución que reproduce la pose de reposo.
    const up = twoLinkIK(r.hT - r.hF, r.vT - r.vF, l1, l2, 1).femur;
    const knee: 1 | -1 = Math.abs(angleDelta(up, r.femur)) < 0.05 ? 1 : -1;
    legs.push({
      base,
      thigh,
      feet,
      rest,
      tip,
      slot,
      neutral: tipWorld.clone(),
      hip,
      heading,
      femurAt: [r.hF, r.vF],
      l1,
      l2,
      femur0: r.femur,
      tibia0: r.tibia,
      knee,
      signs,
    });
  }
  return legs;
}

function Hexapod({ still, onStage, onReady }: { still: boolean; onStage: boolean; onReady?: () => void }) {
  const { scene } = useGLTF("/models/hexapodo.glb");
  const { model, legs } = useMemo(() => {
    const root = scene.clone(true);
    root.traverse((o) => {
      if ((o as THREE.Mesh).isMesh) (o as THREE.Mesh).material = robotMaterial;
    });
    root.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(root);
    const size = box.getSize(new THREE.Vector3());
    const wrapper = new THREE.Group();
    wrapper.add(root);
    root.position.set(-(box.min.x + box.max.x) / 2, -box.min.y, -(box.min.z + box.max.z) / 2);
    wrapper.scale.setScalar(ROBOT_SIZE / Math.max(size.x, size.z));
    // La geometría de las patas se mide en el marco del cuerpo (el padre de `wrapper`).
    const frame = new THREE.Group();
    frame.add(wrapper);
    const legs = buildLegs(root, frame);
    frame.remove(wrapper);
    return { model: wrapper, legs };
  }, [scene]);

  const spin = useRef<THREE.Group>(null);
  const body = useRef<THREE.Group>(null);
  const shadow = useRef<THREE.Mesh>(null);
  const rig = useRef<{ legs: Leg[]; sitDepth: number }>({ legs: [], sitDepth: 0 });
  useEffect(() => {
    // Al sentarse baja el cuerpo hasta casi apoyar la panza: un poco menos que la altura de las caderas.
    const hips = Math.min(...legs.map((l) => l.hip.y));
    rig.current = { legs, sitDepth: legs.length ? hips * 0.72 : 0 };
  }, [legs]);

  // El modelo ya está montado: tras dos fotogramas (el primero ya pintado) avisa que está listo.
  useEffect(() => {
    if (!onReady) return;
    let id = requestAnimationFrame(() => {
      id = requestAnimationFrame(() => onReady());
    });
    return () => cancelAnimationFrame(id);
  }, [onReady]);

  // Último movimiento del cursor (coordenadas de la ventana), para que el robot se fije en él.
  const pointer = useRef({ x: 0, y: 0, at: -Infinity });
  useEffect(() => {
    const onMove = (e: PointerEvent) => {
      const p = pointer.current;
      p.x = e.clientX;
      p.y = e.clientY;
      p.at = performance.now();
    };
    const onLeave = () => {
      pointer.current.at = -Infinity;
    };
    window.addEventListener("pointermove", onMove, { passive: true });
    document.documentElement.addEventListener("pointerleave", onLeave);
    return () => {
      window.removeEventListener("pointermove", onMove);
      document.documentElement.removeEventListener("pointerleave", onLeave);
    };
  }, []);

  // Dónde está en la ventana (centro y radio en px), para saber si un clic cae sobre él.
  const onScreen = useRef<Anchor>({ x: 0, y: 0, r: 0, valid: false });
  useControllable("hexapod", onStage && !still, onScreen);
  const meshes = useMemo(() => meshesOf(model), [model]);

  // Estado del movimiento; vive en un ref porque cambia en cada fotograma.
  const motion = useRef({
    // Actuación: fuera de escena, actuando o saliendo de cuadro por `exitSide`.
    act: "off" as "off" | "perform" | "leave",
    steps: [] as Step[],
    done: 0, // pasos de la actuación ya terminados
    exitSide: 1,
    routine: createClock(),
    last: 0,
    ready: false,
    x: 0,
    z: 0,
    heading: 0,
    waypoint: 0,
    gait: "tripod" as GaitName,
    forward: 0, // velocidad de avance suavizada
    turn: 0, // velocidad de giro suavizada
    strafe: 0, // velocidad lateral suavizada (paso de cangrejo)
    lift: 0, // cuánto levanta los pies (0 = quieto)
    cycle: 0,
    // Pose del torso respecto a los pies (body shift/twist de hexapod_ros).
    pitch: 0,
    yaw: 0,
    roll: 0,
    shiftX: 0,
    shiftZ: 0,
    height: 0,
    scanDir: 1,
    pace: 1, // ritmo pedido para el tramo actual
    paceNow: 1, // ritmo suavizado
    driven: false, // el usuario lo estaba manejando en el fotograma anterior
    noticing: false, // mirando el cursor
    noticeSince: 0,
    noticeCooldown: 0,
  });
  const target = useMemo(() => new THREE.Vector3(), []);
  const inverse = useMemo(() => new THREE.Matrix4(), []);
  const tip = useMemo(() => new THREE.Vector3(), []);
  const ndc = useMemo(() => new THREE.Vector2(), []);
  const ray = useMemo(() => new THREE.Raycaster(), []);
  const cursor = useMemo(() => new THREE.Vector3(), []);
  const probe = useMemo(() => new THREE.Vector3(), []);


  // Si el director lo saca de escena a medias (p. ej. por tiempo), la próxima vez empieza de nuevo.
  useEffect(() => {
    if (onStage) return;
    motion.current.act = "off";
    onScreen.current.valid = false;
    footprints.points.length = 0;
  }, [onStage]);

  useFrame(({ clock, camera, size, gl }) => {
    const group = spin.current;
    const torso = body.current;
    const { legs: rigLegs, sitDepth } = rig.current;
    if (!group || !torso || still) return;
    const t = clock.elapsedTime;
    const m = motion.current;
    // R3F reinicia el reloj a 0 cada vez que el lienzo vuelve a pintar (fuera de escena no pinta):
    // sin el límite inferior, el primer paso saldría negativo y desarmaría todo el movimiento.
    const dt = THREE.MathUtils.clamp(t - m.last, 0, 0.05);
    m.last = t;
    // ¿Está (x, z) fuera de cuadro por el lado `side`, con el robot entero fuera?
    const offscreen = (x: number, z: number, side: number) => side * probe.set(x - side * OFFSTAGE_EDGE, 0, z).project(camera).x > 1.02;
    if (m.act === "off") {
      const act = planAct(BEHAVIOURS, Math.random() < 0.75 ? 1 : 2, Math.random, { mode: "walk", seconds: 6 }); // tramos largos por el borde
      m.gait = "tripod";
      m.turn = 0;
      m.strafe = 0;
      m.noticing = false;
      m.noticeCooldown = 0;
      // Entra caminando desde fuera de cuadro por un lado, hacia el punto del recorrido más
      // cercano a ese borde, ya en marcha.
      const side = Math.random() < 0.5 ? -1 : 1;
      let wp = 0;
      WAYPOINTS.forEach((w, i) => {
        if (side * w.x > side * WAYPOINTS[wp].x) wp = i;
      });
      m.z = WAYPOINTS[wp].z;
      m.x = side * 3;
      for (let i = 0; i < 80 && !offscreen(m.x, m.z, side); i++) m.x += side * 0.25;
      m.heading = Math.atan2(WAYPOINTS[wp].x - m.x, WAYPOINTS[wp].z - m.z);
      m.waypoint = wp;
      m.pace = m.paceNow = ENTER_PACE;
      m.forward = MAX_SPEED * ENTER_PACE;
      m.lift = 1;
      m.steps = act;
      m.routine = createClock();
      m.done = 0;
      m.act = "perform";
      m.ready = true;
    }

    // 0. ¿Dónde está el cursor sobre el suelo? Si se acerca, el robot interrumpe lo que hace y lo mira.
    const p = pointer.current;
    let cursorDist = Infinity;
    if (performance.now() - p.at < 4000) {
      const rect = gl.domElement.getBoundingClientRect();
      ndc.set(((p.x - rect.left) / rect.width) * 2 - 1, -((p.y - rect.top) / rect.height) * 2 + 1);
      if (Math.abs(ndc.x) <= 1 && Math.abs(ndc.y) <= 1) {
        ray.setFromCamera(ndc, camera);
        if (ray.ray.intersectPlane(GROUND, cursor)) cursorDist = Math.hypot(cursor.x - m.x, cursor.z - m.z);
      }
    }
    // No interrumpe un gesto a medias en el que está apoyado de forma especial (sentado o tanteando),
    // ni la entrada ni la salida de escena.
    const current = m.steps[m.routine.index].mode;
    const driving = isControlled("hexapod");
    if (m.driven && !driving) {
      // Lo sueltan: saluda donde quedó y sigue con su actuación (si ya se iba, la termina después).
      const greet: Step = { mode: "greet", seconds: 3.8 };
      if (m.act === "leave") {
        m.act = "perform";
        m.steps = [greet, { mode: "walk", seconds: 3 }];
        m.routine = createClock();
        m.done = 0;
      } else {
        m.steps.splice(m.routine.index, 0, greet);
        m.routine.time = 0;
      }
    }
    m.driven = driving;
    if (driving) m.noticing = false;
    const busy = driving || current === "sit" || current === "probe" || m.act === "leave" || m.done === 0;
    if (!m.noticing && !busy && t > m.noticeCooldown && cursorDist < NOTICE_NEAR) {
      m.noticing = true;
      m.noticeSince = t;
    } else if (m.noticing && (cursorDist > NOTICE_FAR || t - m.noticeSince > NOTICE_MAX)) {
      m.noticing = false;
      m.noticeCooldown = t + (t - m.noticeSince > NOTICE_MAX ? 6 : 1);
    }

    // 1. La rutina decide la orden: velocidad de avance, de giro y la pose del cuerpo.
    //    Mientras mira el cursor la rutina se queda en pausa.
    // Si un tramo caminando acaba en el centro, lo alarga hasta salir de él antes del siguiente número.
    const walking = m.steps[m.routine.index];
    const upcoming = m.steps[m.routine.index + 1];
    const inCenter = Math.abs(m.x) < CENTER.x && m.z > CENTER.zMin && m.z < CENTER.zMax;
    const hold = walking.mode === "walk" && upcoming && upcoming.mode !== "walk" && inCenter && m.routine.time + dt >= walking.seconds;
    const { step, time, entered } = tick(m.routine, driving || m.noticing || m.act === "leave" || hold ? 0 : dt, m.steps);
    if (entered) {
      m.done += 1;
      if (m.done >= m.steps.length) {
        // Terminó su número: sale de cuadro por el lado que tenga más cerca.
        m.act = "leave";
        m.exitSide = m.x < 0 ? -1 : 1;
      }
    }
    if (entered && step.mode === "scan") m.scanDir = -m.scanDir;
    // Entra deprisa; los tramos siguientes eligen ritmo al azar.
    if (entered && step.mode === "walk") m.pace = m.routine.index === 0 ? ENTER_PACE : PACES[Math.floor(Math.random() * PACES.length) % PACES.length];
    if (m.act === "leave") m.pace = LEAVE_PACE;
    if (driving) m.pace = DRIVE_PACE;
    m.paceNow = approach(m.paceNow, m.pace, 1.5, dt);
    let forward = 0;
    let turn = 0;
    let strafe = 0;
    let pitch = 0;
    let yaw = 0;
    let roll = 0;
    let shiftX = 0;
    let shiftZ = 0;
    let height = 0;
    let wave = 0;
    let reach = 0;
    let tap = 0;
    let gait: GaitName | null = null;
    const steer = (speed: number) => {
      let wp = WAYPOINTS[m.waypoint];
      if (Math.hypot(wp.x - m.x, wp.z - m.z) < 0.6) {
        m.waypoint = (m.waypoint + 1) % WAYPOINTS.length;
        wp = WAYPOINTS[m.waypoint];
      }
      const error = angleDelta(m.heading, Math.atan2(wp.x - m.x, wp.z - m.z));
      turn = THREE.MathUtils.clamp(error * 2.2, -MAX_TURN, MAX_TURN) * (speed / MAX_SPEED) ** 0.5;
      forward = speed * THREE.MathUtils.clamp(1 - Math.abs(error) / 1.1, 0.15, 1);
    };
    // Gira el torso (hasta `twist`) hacia `angle` y, si no le alcanza, gira en el sitio con la marcha.
    const lookAt = (angle: number, twist: number) => {
      const error = angleDelta(m.heading, angle);
      yaw = THREE.MathUtils.clamp(error, -twist, twist);
      const rest = error - yaw;
      turn = Math.abs(error) > twist + 0.08 ? THREE.MathUtils.clamp(rest * 2.5, -MAX_TURN, MAX_TURN) : 0;
      return Math.abs(error) < 0.12;
    };
    const legAt = (slot: number) => rigLegs.find((l) => l.slot === slot);

    if (driving) {
      // Lo maneja el usuario como un auto a control remoto: arriba/abajo avanza o retrocede hacia
      // donde mira su frente, y derecha/izquierda lo hacen girar sobre su eje (sin avanzar solo).
      gait = "tripod";
      const axes = controlAxes();
      forward = axes.y > 0 ? MAX_SPEED * m.paceNow * axes.y : MAX_SPEED * 0.6 * axes.y;
      turn = -axes.x * MAX_TURN * 1.2;
      height = 0.03;
    } else if (m.act === "leave") {
      gait = "tripod";
      const error = angleDelta(m.heading, Math.atan2(m.exitSide * 30 - m.x, THREE.MathUtils.clamp(m.z, -6, 2.4) - m.z));
      turn = THREE.MathUtils.clamp(error * 2.2, -MAX_TURN, MAX_TURN);
      forward = MAX_SPEED * m.paceNow * THREE.MathUtils.clamp(1 - Math.abs(error) / 1.1, 0.15, 1);
    } else if (m.noticing) {
      // Se fija en el cursor: gira el torso (y si hace falta el cuerpo) hacia él, alerta y un poco más alto.
      lookAt(Math.atan2(cursor.x - m.x, cursor.z - m.z), LOOK_YAW);
      pitch = 0.05;
      height = 0.05;
      roll = -yaw * 0.12;
    } else if (step.mode === "walk") {
      gait = "tripod";
      steer(MAX_SPEED * m.paceNow);
    } else if (step.mode === "explore") {
      // Marcha de onda, lenta, con pasos de cangrejo y mirando a los lados mientras avanza.
      gait = "wave";
      steer(EXPLORE_SPEED);
      strafe = Math.sin(time * 0.9) * 0.22;
      yaw = Math.sin(time * 1.1) * 0.3;
      pitch = 0.04;
      height = -0.04;
    } else if (step.mode === "greet") {
      // Gira hasta mirar a la cámara (al usuario); luego echa el cuerpo atrás y saluda con una pata.
      const facing = lookAt(Math.atan2(camera.position.x - m.x, camera.position.z - m.z), 0);
      wave = facing ? envelope(time, 1.2, step.seconds - 0.5) : 0;
      const leg = legAt(WAVE_LEG);
      if (leg) {
        // Desplaza el peso hacia el lado contrario a la pata que levanta.
        const n = Math.hypot(leg.neutral.x, leg.neutral.z) || 1;
        shiftX = (-leg.neutral.x / n) * 0.12 * wave;
        shiftZ = -0.08 * wave;
      }
      pitch = facing ? -0.13 - 0.05 * wave : 0;
      height = facing ? 0.06 : 0;
      yaw += Math.sin(t * 4.5) * 0.05 * wave; // un leve vaivén alegre mientras saluda
    } else if (step.mode === "scan") {
      // Mira a un lado y al otro girando solo el torso: los pies no se mueven.
      yaw = keyframes(time, SCAN_YAW) * m.scanDir * LOOK_YAW;
      pitch = keyframes(time, SCAN_PITCH);
      roll = -yaw * 0.15;
    } else if (step.mode === "probe") {
      // Se echa atrás y tantea el suelo de delante con una pata, dando golpecitos.
      reach = keyframes(time, PROBE_REACH);
      tap = keyframes(time, PROBE_TAP);
      const leg = legAt(PROBE_LEG);
      if (leg) {
        const n = Math.hypot(leg.neutral.x, leg.neutral.z) || 1;
        shiftX = (-leg.neutral.x / n) * 0.1 * reach;
      }
      shiftZ = -0.05 * reach;
      pitch = 0.07 * reach; // baja la cabeza para mirar dónde toca
      yaw = (legAt(PROBE_LEG)?.neutral.x ?? 0) > 0 ? 0.12 * reach : -0.12 * reach;
    } else if (step.mode === "sit") {
      // Se posa en el suelo como al apagarse (sit-down de hexapod_ros), espera y vuelve a levantarse.
      const k = keyframes(time, SIT_DEPTH);
      height = -sitDepth * k;
      pitch = 0.04 * Math.max(0, k);
    } else {
      height = -0.12;
    }

    // Cambio de marcha: solo con el robot detenido y los pies en su sitio, para que no patinen.
    if (gait && gait !== m.gait) {
      const stopped = Math.abs(m.forward) < 0.03 && Math.abs(m.turn) < 0.03 && Math.abs(m.strafe) < 0.03;
      if (stopped && m.lift < 0.03) {
        m.gait = gait;
        m.cycle = 0;
      } else {
        forward = 0;
        turn = 0;
        strafe = 0;
      }
    }
    const { duty, phase } = GAITS[m.gait];
    const period = GAIT_PERIOD[m.gait] / (m.gait === "tripod" ? cadence(m.paceNow) : 1);

    // 2. Suavizado de las órdenes (como el filtro paso bajo de hexapod_ros).
    m.forward = approach(m.forward, forward, 3, dt);
    m.turn = approach(m.turn, turn, 4, dt);
    m.strafe = approach(m.strafe, strafe, 3, dt);
    const moving = Math.min(1, Math.abs(m.forward) / 0.2 + Math.abs(m.turn) / 0.2 + Math.abs(m.strafe) / 0.2);
    m.lift = approach(m.lift, moving, 5, dt);
    m.pitch = approach(m.pitch, pitch, 4, dt);
    m.yaw = approach(m.yaw, yaw, 5, dt);
    m.roll = approach(m.roll, roll, 4, dt);
    m.shiftX = approach(m.shiftX, shiftX, 4, dt);
    m.shiftZ = approach(m.shiftZ, shiftZ, 4, dt);
    m.height = approach(m.height, height, 4, dt);
    m.cycle = (m.cycle + dt / period) % 1;

    // 3. Odometría: el cuerpo avanza exactamente lo que lo empujan los pies apoyados.
    m.heading += m.turn * dt;
    const sin = Math.sin(m.heading);
    const cos = Math.cos(m.heading);
    const fromX = m.x;
    const fromZ = m.z;
    m.x += (sin * m.forward + cos * m.strafe) * dt;
    m.z += (cos * m.forward - sin * m.strafe) * dt;
    if (driving) {
      // No deja sacarlo de cuadro: si el paso lo aleja más del borde permitido, no avanza.
      const outside = (x: number, z: number) => {
        probe.set(x, 0, z).project(camera);
        return Math.max(0, Math.abs(probe.x) - DRIVE_EDGE, Math.abs(probe.y) - DRIVE_EDGE);
      };
      if (outside(m.x, m.z) > outside(fromX, fromZ)) {
        m.x = fromX;
        m.z = fromZ;
      }
    }
    group.position.set(m.x, 0, m.z);
    group.rotation.y = m.heading;
    if (shadow.current) shadow.current.position.set(m.x, 0.005, m.z);

    // 4. Pose del cuerpo: los pies se resuelven en el marco del suelo, así que mover el torso
    //    (desplazarlo o girarlo) no los mueve. Más un leve balanceo con cada paso.
    const sway = m.gait === "tripod" ? 1 : 0.4;
    const bob = Math.abs(Math.sin(m.cycle * Math.PI * 2)) * 0.025 * m.lift * sway;
    torso.position.set(m.shiftX, m.height + bob, m.shiftZ);
    torso.rotation.set(m.pitch, m.yaw, m.roll + Math.sin(m.cycle * Math.PI * 2) * 0.015 * m.lift * sway, "YXZ");
    torso.updateMatrix();
    inverse.copy(torso.matrix).invert();

    // 5. Pies: trayectoria de la marcha en el marco del suelo y cinemática inversa en el del cuerpo.
    const stride = strideFor(m.forward, m.turn, period, duty, m.strafe);
    const grounded: boolean[] = [];
    rigLegs.forEach((leg) => {
      const f = footTarget(leg.neutral.x, leg.neutral.z, m.cycle + phase[leg.slot], stride, LIFT * m.lift, duty);
      target.set(f.x, leg.neutral.y + f.lift, f.z);
      let down = f.lift < 0.01;
      if (leg.slot === WAVE_LEG && wave > 0) {
        // Saludo con la pata delantera izquierda: arriba y adelante, oscilando de lado a lado.
        target.set(
          leg.neutral.x * (1 - 0.25 * wave) + Math.sin(t * 9) * 0.25 * wave,
          leg.neutral.y + 1.1 * wave,
          leg.neutral.z + 0.35 * wave,
        );
        down = wave < 0.05;
      } else if (leg.slot === PROBE_LEG && reach > 0) {
        // Tanteo: la pata se estira hacia delante y golpea el suelo; cada toque cuenta como apoyo.
        // Gira la pata hacia el frente sin estirarla más de lo que alcanza.
        const tapHeight = 0.3 * tap;
        const dist = Math.hypot(leg.neutral.x - leg.hip.x, leg.neutral.z - leg.hip.z) * (1 + 0.06 * reach);
        const aim = leg.heading - leg.heading * 0.65 * reach;
        target.set(leg.hip.x + Math.sin(aim) * dist, leg.neutral.y + tapHeight, leg.hip.z + Math.cos(aim) * dist);
        down = tapHeight < 0.01;
      }
      solveLeg(leg, target.applyMatrix4(inverse));
      grounded.push(down);
    });

    // 6. Pies apoyados -> píxeles del hero, para que el fondo los trate como cursores.
    group.updateMatrixWorld(true);
    const points = footprints.points;
    points.length = 0;
    rigLegs.forEach((leg, i) => {
      if (!grounded[i]) return;
      leg.feet.localToWorld(tip.copy(leg.tip)).project(camera);
      points.push({ x: ((tip.x + 1) / 2) * size.width, y: ((1 - tip.y) / 2) * size.height });
    });

    // 7. Ya fuera de cuadro: deja la escena libre para el siguiente actor.
    // Centro y radio en la ventana, para los clics.
    {
      const rect = gl.domElement.getBoundingClientRect();
      probe.set(m.x, 0.35, m.z).project(camera);
      const cxPx = rect.left + ((probe.x + 1) / 2) * rect.width;
      const cyPx = rect.top + ((1 - probe.y) / 2) * rect.height;
      probe.set(m.x + ROBOT_SIZE * 0.4, 0.35, m.z).project(camera);
      const o = onScreen.current;
      o.x = cxPx;
      o.y = cyPx;
      o.r = Math.abs(rect.left + ((probe.x + 1) / 2) * rect.width - cxPx);
      o.valid = true;
      // Hacia dónde mira, sobre el suelo, para las guías de manejo.
      orientAnchor(o, camera, rect, probe.set(m.x, 0.02, m.z), Math.sin(m.heading), Math.cos(m.heading), ROBOT_SIZE * 0.6);
    }

    if (m.act === "leave" && !driving && offscreen(m.x, m.z, m.exitSide)) {
      m.act = "off";
      points.length = 0;
      onScreen.current.valid = false;
      exitStage("hexapod");
    }
  });

  return (
    <>
      <group ref={spin}>
        <group ref={body}>
          <primitive object={model} />
        </group>
      </group>
      {/* Sombra difusa bajo el robot: lo apoya visualmente sobre el suelo. */}
      <mesh ref={shadow} rotation-x={-Math.PI / 2} position-y={0.005} renderOrder={-1}>
        <planeGeometry args={[ROBOT_SIZE * 1.15, ROBOT_SIZE * 1.15]} />
        <shaderMaterial vertexShader={SHADOW_VERT} fragmentShader={SHADOW_FRAG} transparent depthWrite={false} />
      </mesh>
      {/* Contorno blanco mientras lo maneja el usuario. */}
      <RobotEffects actor="hexapod" outline={meshes} />
    </>
  );
}

const CAMERA = new THREE.Vector3(0, 6.4, 10.2);
const TARGET = new THREE.Vector3(0, 0, 0.4);

/** En pantallas angostas aleja la cámara para que la ruta del robot siga dentro del cuadro. */
function Framing() {
  const { camera, size } = useThree();
  useEffect(() => {
    const k = THREE.MathUtils.clamp(1.25 / (size.width / size.height), 1, 2.1);
    camera.position.copy(TARGET).addScaledVector(CAMERA.clone().sub(TARGET), k);
    camera.lookAt(TARGET);
    camera.updateProjectionMatrix();
  }, [camera, size.width, size.height]);
  return null;
}

/**
 * `onReady` se llama una vez, cuando el robot ya está cargado y pintado: la página lo usa para
 * quitar la pantalla de carga.
 */
export function LandingHexapod({ active = true, onReady }: { active?: boolean; onReady?: () => void }) {
  const still = Boolean(useReducedMotion());
  // Con movimiento reducido no hay entradas ni salidas: el robot queda quieto a la vista.
  useStageActorRegistration("hexapod", !still);
  const onStage = useStageActor() === "hexapod";
  const visible = still || onStage;
  return (
    <Canvas
      // Fuera de escena no pinta nada (ni gasta GPU), pero el modelo sigue cargado para volver al momento.
      frameloop={!active || !visible ? "never" : still ? "demand" : "always"}
      dpr={[1, 1.75]}
      camera={{ position: CAMERA.toArray(), fov: 30, near: 0.1, far: 60 }}
      onCreated={({ camera }) => camera.lookAt(TARGET)}
      gl={ROBOT_GL}
      style={{ visibility: visible ? "visible" : "hidden" }}
      data-robot="hexapod"
      data-active={active && visible ? "true" : "false"}
      aria-label="Robot hexápodo caminando sobre un suelo de píxeles"
    >
      <Framing />
      <RobotLighting />
      <Suspense fallback={null}>
        <Hexapod still={still} onStage={onStage} onReady={onReady} />
      </Suspense>
    </Canvas>
  );
}
