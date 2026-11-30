"use client";

import { useEffect, useSyncExternalStore } from "react";

import { type Actor, createStage, nextWake, type StageEvent, stageReduce, type StageState } from "@/lib/robots/stage";

// Instancia única del director de escena para toda la web (ver lib/robots/stage.ts).
// El hexápodo se registra al montarse en la portada y el dron al montarse en el layout; cada uno
// pregunta si le toca salir y avisa cuando termina con `exitStage`.

let state: StageState = createStage();
const listeners = new Set<() => void>();
let timer: number | undefined;

type WithoutNow<T> = T extends unknown ? Omit<T, "now"> : never;

function dispatch(event: WithoutNow<StageEvent>) {
  const next = stageReduce(state, { ...event, now: performance.now() } as StageEvent);
  if (next !== state) {
    state = next;
    // En desarrollo deja el estado a mano para depurar desde la consola o las pruebas.
    if (process.env.NODE_ENV !== "production") (window as { __cubeosStage?: StageState }).__cubeosStage = state;
    listeners.forEach((l) => l());
  }
  schedule();
}

function schedule() {
  window.clearTimeout(timer);
  const at = nextWake(state);
  if (at === null) return;
  timer = window.setTimeout(() => {
    // Con la pestaña oculta no arranca a nadie: lo intenta otra vez al rato.
    if (!state.current && document.visibilityState !== "visible") {
      timer = window.setTimeout(schedule, 3000);
      return;
    }
    dispatch({ type: "tick" });
  }, Math.max(0, at - performance.now()));
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

const getServer = () => null;

/** Quién está en escena ahora (null: nadie). */
export function useStageActor(): Actor | null {
  return useSyncExternalStore(subscribe, () => state.current, getServer);
}

/** Momento (ms) en que entró el actor actual: identifica cada actuación (sirve de semilla). */
export function useStageSince(): number {
  return useSyncExternalStore(subscribe, () => state.since, () => 0);
}

/** Registra un actor mientras el componente está montado (y `enabled`). */
export function useStageActorRegistration(actor: Actor, enabled = true) {
  useEffect(() => {
    if (!enabled) return;
    dispatch({ type: "register", actor });
    return () => dispatch({ type: "unregister", actor });
  }, [actor, enabled]);
}

/** El actor avisa que ya salió de cuadro. */
export function exitStage(actor: Actor) {
  dispatch({ type: "exit", actor });
}

/** El usuario toma (o suelta) el control de un actor: mientras tanto no se le saca por tiempo. */
export function holdStage(actor: Actor, on: boolean) {
  dispatch({ type: "hold", actor, on });
}

/** Pide que un actor entre ya, si la escena está vacía (para probar o para un gesto puntual). */
export function requestStage(actor: Actor) {
  dispatch({ type: "request", actor });
}
