"use client";

import { type RefObject, useEffect, useSyncExternalStore } from "react";
import * as THREE from "three";

import { holdStage } from "@/components/robot-stage";
import type { Actor } from "@/lib/robots/stage";

// Control manual de los robots: un clic sobre el que está en escena lo toma y las flechas (o WASD) lo
// mueven; otro clic (o Esc) lo suelta y sigue con lo suyo. Cada robot registra cómo saber si un punto
// de la pantalla cae sobre él; aquí solo se decide a quién se controla y qué teclas están pulsadas.

/**
 * Dónde se ve un robot en la ventana (lo actualiza en cada fotograma): centro y radio en px y, si lo
 * da, hacia dónde mira: `f` es su frente y `s` su derecha, ya en perspectiva, en px desde el centro.
 */
export type Anchor = {
  x: number;
  y: number;
  r: number;
  valid: boolean;
  f?: [number, number];
  s?: [number, number];
};

const tmp = new THREE.Vector3();
/**
 * Guarda en `a` hacia dónde mira el robot en pantalla: su frente (`fx`, `fz` en el plano del suelo) y
 * su derecha, a `radius` unidades del punto `center`, proyectados con `camera` sobre el lienzo `rect`.
 */
export function orientAnchor(
  a: Anchor,
  camera: THREE.Camera,
  rect: { left: number; top: number; width: number; height: number },
  center: THREE.Vector3,
  fx: number,
  fz: number,
  radius: number,
) {
  const px = (v: THREE.Vector3): [number, number] => {
    v.project(camera);
    return [rect.left + ((v.x + 1) / 2) * rect.width, rect.top + ((1 - v.y) / 2) * rect.height];
  };
  const [cx, cy] = px(tmp.copy(center));
  const [ax, ay] = px(tmp.set(center.x + fx * radius, center.y, center.z + fz * radius));
  // Derecha del frente con el eje y hacia arriba: (-fz, fx).
  const [bx, by] = px(tmp.set(center.x - fz * radius, center.y, center.z + fx * radius));
  a.f = [ax - cx, ay - cy];
  a.s = [bx - cx, by - cy];
}

let controlled: Actor | null = null;
let hovered: Actor | null = null;
let everControlled = false;
const anchors = new Map<Actor, RefObject<Anchor>>();
const over = (a: Anchor, x: number, y: number) => a.valid && Math.hypot(x - a.x, y - a.y) <= a.r;
const listeners = new Set<() => void>();
const pressed = new Set<string>();

const KEYS: Record<string, "up" | "down" | "left" | "right"> = {
  ArrowUp: "up",
  KeyW: "up",
  ArrowDown: "down",
  KeyS: "down",
  ArrowLeft: "left",
  KeyA: "left",
  ArrowRight: "right",
  KeyD: "right",
};

function emit() {
  listeners.forEach((l) => l());
}

function setControlled(next: Actor | null) {
  if (next === controlled) return;
  if (controlled) holdStage(controlled, false);
  controlled = next;
  pressed.clear();
  if (next) {
    everControlled = true;
    holdStage(next, true);
  }
  if (process.env.NODE_ENV !== "production") (window as { __cubeosControl?: Actor | null }).__cubeosControl = next;
  emit();
}

/** Ejes del teclado ahora mismo: x a la derecha, y hacia arriba (o adelante), en -1..1. */
export function controlAxes(): { x: number; y: number } {
  const has = (dir: string) => [...pressed].some((code) => KEYS[code] === dir);
  return { x: (has("right") ? 1 : 0) - (has("left") ? 1 : 0), y: (has("up") ? 1 : 0) - (has("down") ? 1 : 0) };
}

export function isControlled(actor: Actor): boolean {
  return controlled === actor;
}

/** Si el ratón está sobre el robot ahora mismo. */
export function isHovered(actor: Actor): boolean {
  return hovered === actor;
}

/** Si hay ratón (o similar) con el que tomar un robot; en celular no se puede manejar. */
export function canDrive(): boolean {
  return typeof window !== "undefined" && window.matchMedia("(pointer: fine)").matches;
}

/** Si alguna vez en esta visita se tomó un robot (para invitar menos). */
export function hasEverControlled(): boolean {
  return everControlled;
}

/** Suelta el control (por ejemplo, si el robot sale de escena). */
export function releaseControl(actor: Actor) {
  if (controlled === actor) setControlled(null);
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

/** Quién está bajo control (null: nadie). */
export function useControlled(): Actor | null {
  return useSyncExternalStore(subscribe, () => controlled, () => null);
}

let installed = 0;
function install() {
  const onDown = (e: PointerEvent) => {
    // Solo con ratón: en táctil no hay teclado con que moverlo y quedaría congelado.
    if (e.pointerType === "touch") return;
    if (e.button !== 0 || (e.target as Element | null)?.closest("a, button, input, textarea, select")) return;
    for (const [actor, anchor] of anchors) {
      if (!over(anchor.current, e.clientX, e.clientY)) continue;
      setControlled(controlled === actor ? null : actor);
      return;
    }
  };
  const onMove = (e: PointerEvent) => {
    hovered = null;
    for (const [actor, a] of anchors) if (over(a.current, e.clientX, e.clientY)) hovered = actor;
    document.documentElement.style.cursor = hovered ? "pointer" : "";
  };
  const onKey = (e: KeyboardEvent) => {
    if (!controlled) return;
    if (e.type === "keydown" && e.code === "Escape") {
      setControlled(null);
      return;
    }
    if (!(e.code in KEYS)) return;
    e.preventDefault();
    if (e.type === "keydown") pressed.add(e.code);
    else pressed.delete(e.code);
  };
  const onBlur = () => pressed.clear();
  window.addEventListener("pointerdown", onDown);
  window.addEventListener("pointermove", onMove, { passive: true });
  window.addEventListener("keydown", onKey);
  window.addEventListener("keyup", onKey);
  window.addEventListener("blur", onBlur);
  return () => {
    window.removeEventListener("pointerdown", onDown);
    window.removeEventListener("pointermove", onMove);
    window.removeEventListener("keydown", onKey);
    window.removeEventListener("keyup", onKey);
    window.removeEventListener("blur", onBlur);
    hovered = null;
    document.documentElement.style.cursor = "";
  };
}
let uninstall: (() => void) | null = null;

/** Dónde se ve ahora un robot, si está registrado. */
export function robotAnchor(actor: Actor): Anchor | null {
  return anchors.get(actor)?.current ?? null;
}

/**
 * Hace a un robot controlable mientras está en escena. `anchor` es un objeto que el robot actualiza
 * en cada fotograma con su posición en la ventana (sirve para los clics y para la burbuja).
 */
export function useControllable(actor: Actor, enabled: boolean, anchor: RefObject<Anchor>) {
  useEffect(() => {
    if (!enabled || !canDrive()) return;
    anchors.set(actor, anchor);
    if (installed++ === 0) uninstall = install();
    return () => {
      anchors.delete(actor);
      releaseControl(actor);
      if (--installed === 0) uninstall?.();
    };
  }, [actor, enabled, anchor]);
}
