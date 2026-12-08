"use client";

import { useEffect, useState, useSyncExternalStore } from "react";

import { CubeLoader } from "@/components/cube-loader";
import { Board } from "@/components/visor/board";
import { RobotViewer } from "@/components/visor/robot-viewer";
import { SerialMonitor } from "@/components/visor/serial-monitor";
import { useTelemetryStore } from "@/lib/telemetry/store";
import { useSource } from "@/lib/telemetry/use-source";
import { cn } from "@/lib/utils";

/** Microduck de Pollen Robotics (Apache-2.0), convertido por piezas: ver microduck-licencia.txt. */
const MODEL_URL = "/models/microduck.glb";

const WIDE = "(min-width: 768px)";
function useWide() {
  return useSyncExternalStore(
    (cb) => {
      const mq = window.matchMedia(WIDE);
      mq.addEventListener("change", cb);
      return () => mq.removeEventListener("change", cb);
    },
    () => window.matchMedia(WIDE).matches,
    () => true,
  );
}

// La pantalla de carga se queda al menos un instante (sin parpadeo) y nunca más que el tope.
const LOADER_MIN_MS = 700;
const LOADER_MAX_MS = 2500;
function useLoading(ready: boolean) {
  const [minDone, setMinDone] = useState(false);
  const [maxDone, setMaxDone] = useState(false);
  useEffect(() => {
    const a = window.setTimeout(() => setMinDone(true), LOADER_MIN_MS);
    const b = window.setTimeout(() => setMaxDone(true), LOADER_MAX_MS);
    return () => {
      window.clearTimeout(a);
      window.clearTimeout(b);
    };
  }, []);
  return !maxDone && !(minDone && ready);
}

/**
 * Visor: tablero de bloques organizable. Por defecto, a la izquierda el monitor con las líneas
 * crudas de la placa y a la derecha su representación 3D, que gira con roll/pitch/yaw si llegan.
 * Ver docs/specs/visor.md.
 */
export function VisorApp({ header }: { header?: React.ReactNode }) {
  // Sin datos de ejemplo: el tablero espera a que conectes tu placa.
  useSource({ autoDemo: false });
  const wide = useWide();
  const status = useTelemetryStore((s) => s.status);
  const latest = useTelemetryStore((s) => s.readings.at(-1));
  const att = useTelemetryStore((s) => s.profiles[s.source].attitude);
  const loading = useLoading(status !== "connecting");

  const pose = att && latest && [att.roll, att.pitch, att.yaw].every((k) => k in latest.values)
    ? { roll: latest.values[att.roll], pitch: latest.values[att.pitch], yaw: latest.values[att.yaw] }
    : null;

  return (
    <>
      {header}
      <h1 className="sr-only">Visor de telemetría</h1>
      <div
        aria-hidden={!loading}
        className={cn(
          "fixed inset-0 z-40 grid place-items-center bg-well text-[#b497cf] transition-opacity duration-700 ease-out",
          !loading && "pointer-events-none opacity-0",
        )}
      >
        <CubeLoader label="Cargando el visor" />
      </div>
      <Board
        wide={wide}
        render={(block, focused) =>
          block.kind === "monitor" ? (
            <SerialMonitor />
          ) : (
            <RobotViewer modelUrl={MODEL_URL} attitude={pose} mode={focused ? "focus" : "grid"} />
          )
        }
      />
    </>
  );
}
