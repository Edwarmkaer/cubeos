"use client";

import { useEffect, useState, useSyncExternalStore } from "react";

import { CubeLoader } from "@/components/cube-loader";
import { Board } from "@/components/visor/board";
import { RobotViewer } from "@/components/visor/robot-viewer";
import { SerialMonitor } from "@/components/visor/serial-monitor";
import type { Board as BoardData } from "@/lib/visor/layout";
import { useTelemetryStore } from "@/lib/telemetry/store";
import { cn } from "@/lib/utils";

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

// La pantalla de carga se queda un instante (sin parpadeo) mientras el tablero toma tamaño.
const LOADER_MIN_MS = 700;
function useLoading() {
  const [done, setDone] = useState(false);
  useEffect(() => {
    const t = window.setTimeout(() => setDone(true), LOADER_MIN_MS);
    return () => window.clearTimeout(t);
  }, []);
  return !done;
}

/**
 * Visor: el tablero de bloques de un proyecto. El monitor muestra las líneas crudas de la placa y
 * el modelo 3D gira con roll/pitch/yaw si llegan. Ver docs/specs/visor.md y proyectos.md §4.6.
 */
export function VisorApp({
  header,
  notice,
  board,
  onBoard,
  onReset,
  modelUrl,
  empty,
}: {
  header?: React.ReactNode;
  /** Aviso sobre el tablero (p. ej. canales nuevos). */
  notice?: React.ReactNode;
  board: BoardData;
  onBoard: (board: BoardData) => void;
  onReset: () => void;
  /** Representación 3D del proyecto; null si no tiene. */
  modelUrl: string | null;
  /** Qué muestra el monitor antes de que llegue la primera línea. */
  empty: React.ReactNode;
}) {
  const wide = useWide();
  const latest = useTelemetryStore((s) => s.readings.at(-1));
  const att = useTelemetryStore((s) => s.profiles[s.source].attitude);
  const loading = useLoading();

  const pose = att && latest && [att.roll, att.pitch, att.yaw].every((k) => k in latest.values)
    ? { roll: latest.values[att.roll], pitch: latest.values[att.pitch], yaw: latest.values[att.yaw] }
    : null;

  return (
    <>
      {header}
      {notice}
      <h1 className="sr-only">Tablero del proyecto</h1>
      <div
        aria-hidden={!loading}
        className={cn(
          "fixed inset-0 z-40 grid place-items-center bg-well text-[#b497cf] transition-opacity duration-700 ease-out",
          !loading && "pointer-events-none opacity-0",
        )}
      >
        <CubeLoader label="Cargando el tablero" />
      </div>
      <Board
        wide={wide}
        board={board}
        onChange={onBoard}
        onReset={onReset}
        canAddModel={modelUrl !== null}
        render={(block, focused) =>
          block.kind === "monitor" ? (
            <SerialMonitor empty={empty} />
          ) : modelUrl ? (
            <RobotViewer modelUrl={modelUrl} attitude={pose} mode={focused ? "focus" : "grid"} />
          ) : null
        }
      />
    </>
  );
}
