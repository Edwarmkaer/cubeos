"use client";

// Visor 3D de un robot por piezas: modos Sólido / Líneas / Rayos X y explosión.
// Inspirado en el visor de getsetrobotics.com/explore/microduck; el acabado es el de los robots de la portada.
// Ocupa el 100% del bloque y no dibuja caja propia (eso lo pone Tile).
import { Component, Suspense, lazy, useEffect, useState } from "react";
import type { ReactNode } from "react";

import { useMounted } from "@/components/assembly/scene-boundary";
import { RotateCcw } from "lucide-react";

import { Button } from "@/components/ui/button";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { AttitudeCube } from "@/components/visor/attitude-cube";
import type { Attitude, ViewMode } from "@/components/visor/robot-viewer-scene";
import { cn } from "@/lib/utils";

const RobotScene = lazy(() => import("@/components/visor/robot-viewer-scene"));

const VIEWS: { id: ViewMode; label: string }[] = [
  { id: "solid", label: "Sólido" },
  { id: "lines", label: "Líneas" },
  { id: "xray", label: "Rayos X" },
];

/** Si el modelo falla al cargar o no hay WebGL, se muestra `fallback` en su lugar. */
class Fallback extends Component<{ fallback: ReactNode; children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  render() {
    return this.state.failed ? this.props.fallback : this.props.children;
  }
}

/** ¿Existe el archivo? Evita montar WebGL para un modelo que no está. */
function useAvailable(url: string) {
  const [state, setState] = useState<{ url: string; ok: boolean } | null>(null);
  useEffect(() => {
    let alive = true;
    // blob: y data: (modelos subidos por el usuario) no admiten HEAD, pero ya están en memoria.
    if (!/^https?:|^\//.test(url)) {
      queueMicrotask(() => alive && setState({ url, ok: true }));
    } else {
      fetch(url, { method: "HEAD" })
        .then((r) => alive && setState({ url, ok: r.ok }))
        .catch(() => alive && setState({ url, ok: false }));
    }
    return () => {
      alive = false;
    };
  }, [url]);
  return state?.url === url ? state.ok : null;
}

export function RobotViewer({
  modelUrl,
  attitude,
  mode,
  className,
}: {
  modelUrl: string;
  attitude: Attitude | null;
  /** "grid": solo el modelo. "focus": estilos, explosión, piezas movibles, zoom y reorganizar. */
  mode: "grid" | "focus";
  className?: string;
}) {
  const mounted = useMounted();
  const available = useAvailable(modelUrl);
  const [view, setView] = useState<ViewMode>("solid");
  const [explode, setExplode] = useState(0);
  const [resetToken, setResetToken] = useState(0);
  const focus = mode === "focus";
  // Al volver a la vista simple, el robot se rearma (lo movido a mano vuelve a su sitio).
  const [prevMode, setPrevMode] = useState(mode);
  if (mode !== prevMode) {
    setPrevMode(mode);
    if (mode === "grid") {
      setExplode(0);
      setResetToken((t) => t + 1);
    }
  }
  const reorganize = () => {
    setExplode(0);
    setResetToken((t) => t + 1);
  };

  const cube = <AttitudeCube roll={attitude?.roll ?? 0} pitch={attitude?.pitch ?? 0} yaw={attitude?.yaw ?? 0} large={focus} />;
  const ready = mounted && available === true;

  return (
    <div className={cn("flex h-full min-h-0 w-full flex-1 flex-col", className)}>
      {/* Ampliado, los clics en el lienzo son para las piezas y no deben reducir el bloque (Tile). */}
      <div className="relative grid min-h-0 flex-1" data-no-toggle={focus ? "" : undefined}>
        {available === false ? (
          cube
        ) : ready ? (
          <Fallback key={modelUrl} fallback={cube}>
            <Suspense fallback={null}>
              <RobotScene
                modelUrl={modelUrl}
                attitude={attitude}
                view={focus ? view : "solid"}
                explode={focus ? explode : 0}
                interactive={focus}
                resetToken={resetToken}
              />
            </Suspense>
          </Fallback>
        ) : null}
      </div>
      {/* Vista simple: solo el modelo. Ampliado: estilos, explosión y reorganizar en la línea del título (estándar de bloques). */}
      {ready && focus && (
        <>
          <div className="absolute top-1.5 right-2 z-10 flex items-center gap-2 group-data-[focused]/tile:right-11 group-data-[editing]/tile:hidden" data-no-toggle="">
            <ToggleGroup
              aria-label="Vista del modelo"
              value={[view]}
              onValueChange={(v: unknown[]) => v[0] && setView(v[0] as ViewMode)}
            >
              {VIEWS.map((v) => (
                <ToggleGroupItem key={v.id} value={v.id}>
                  {v.label}
                </ToggleGroupItem>
              ))}
            </ToggleGroup>
            <label className="flex h-8 items-center gap-2 px-1 text-sm text-muted-foreground">
              Explosión
              <input
                type="range"
                min={0}
                max={1}
                step={0.01}
                value={explode}
                onChange={(e) => setExplode(Number(e.target.value))}
                className="w-24 accent-[#b497cf]"
              />
            </label>
            <Button variant="ghost" size="icon" onClick={reorganize} aria-label="Reorganizar" title="Reorganizar">
              <RotateCcw />
            </Button>
          </div>
          <p className="pointer-events-none absolute bottom-3 left-4 text-xs text-muted-foreground">
            Clic en una pieza para marcarla · arrástrala para moverla · rueda para zoom
          </p>
        </>
      )}
    </div>
  );
}
