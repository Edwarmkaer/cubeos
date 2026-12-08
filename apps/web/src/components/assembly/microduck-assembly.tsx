"use client";

import { ChevronLeft, ChevronRight, Ghost, Pause, Play, Rewind } from "lucide-react";
import { Suspense, lazy, useCallback, useEffect, useState } from "react";

import { SceneBoundary, useMounted } from "@/components/assembly/scene-boundary";
import type { StepParts } from "@/components/assembly/microduck-scene";
import { Button } from "@/components/ui/button";
import { Toggle } from "@/components/ui/toggle";
import { Tile } from "@/components/visor/tile";
import { microduckSteps } from "@/lib/assembly/microduck";
import { cn } from "@/lib/utils";

/** Microduck de Pollen Robotics (Apache-2.0), convertido por piezas: ver microduck-licencia.txt. */
const MODEL_URL = "/models/microduck.glb";
const STEPS = microduckSteps;
const N = STEPS.length;
const PLAY_MS = 1500;

const MicroduckScene = lazy(() => import("@/components/assembly/microduck-scene"));

/**
 * Armado paso a paso del Microduck. `built` es cuántos pasos están hechos (0 = piezas sueltas,
 * N = robot completo). Reproducir arma o desarma solo, un paso cada PLAY_MS. En un proyecto,
 * `initial` es su progreso guardado y `onBuilt` avisa cada cambio para guardarlo.
 */
export function MicroduckAssembly({ initial, onBuilt }: { initial?: number; onBuilt?: (built: number) => void } = {}) {
  const mounted = useMounted();
  const [built, setBuilt] = useState(() => Math.min(N, Math.max(initial ?? 1, 0)));
  useEffect(() => onBuilt?.(built), [built, onBuilt]);
  const [play, setPlay] = useState<0 | 1 | -1>(0);
  const [ghost, setGhost] = useState(true);
  const [parts, setParts] = useState<StepParts>([]);
  const [pick, setPick] = useState<{ label: string; step: number } | null>(null);

  const go = (n: number) => {
    setPlay(0);
    setBuilt(Math.min(N, Math.max(0, n)));
  };

  // Reproducción: avanza (o retrocede) un paso cada PLAY_MS y se detiene sola en los extremos.
  const playing = (play === 1 && built < N) || (play === -1 && built > 0);
  useEffect(() => {
    if (!playing) return;
    const id = window.setInterval(() => setBuilt((b) => Math.min(N, Math.max(0, b + play))), PLAY_MS);
    return () => window.clearInterval(id);
  }, [playing, play]);

  const onParts = useCallback((p: StepParts) => setParts(p), []);
  const current = built > 0 ? STEPS[built - 1] : null;
  const list = built > 0 ? (parts[built - 1] ?? []) : [];

  return (
    <div className="grid h-full min-h-0 grid-rows-[50dvh_auto] gap-1.5 overflow-y-auto lg:grid-cols-[minmax(0,4fr)_minmax(0,8fr)] lg:grid-rows-1 lg:overflow-visible">
      <Tile title="Modelo" className="order-1 lg:order-2">
        <div className="absolute top-1.5 right-2 z-10 flex items-center gap-0.5 group-data-[focused]/tile:right-11">
          <Toggle pressed={ghost} onPressedChange={setGhost} aria-label="Ver lo que falta" title="Ver lo que falta">
            <Ghost />
          </Toggle>
        </div>
        <div className="relative grid min-h-0 flex-1" data-no-toggle="">
          {mounted && (
            <SceneBoundary>
              <Suspense fallback={null}>
                <MicroduckScene modelUrl={MODEL_URL} built={built} ghost={ghost} onParts={onParts} onPick={setPick} />
              </Suspense>
            </SceneBoundary>
          )}
          {pick && (
            <p className="pointer-events-none absolute bottom-0 left-0 rounded-md bg-background/80 px-2.5 py-1.5 text-xs backdrop-blur">
              {pick.label} <span className="text-muted-foreground">· paso {pick.step + 1}</span>
            </p>
          )}
        </div>
      </Tile>

      <Tile title="Armado" className="order-2 lg:order-1">
        <div className="flex min-h-0 flex-1 flex-col gap-5">
          <div>
            <p className="font-mono text-xs text-[#b497cf]">
              {built === 0 ? "Piezas sueltas" : `Paso ${String(built).padStart(2, "0")} / ${String(N).padStart(2, "0")}`}
            </p>
            <h3 className="mt-1 text-xl font-medium">{current ? current.title : "Microduck desarmado"}</h3>
            <p className="mt-1.5 text-sm text-foreground/80">
              {current ? current.instructions : "Todas las piezas están separadas. Avanza para empezar a armarlo."}
            </p>
            {list.length > 0 && (
              <ul className="mt-3 flex flex-wrap gap-1.5 text-xs">
                {list.map((p) => (
                  <li key={p.label} className="rounded-md bg-foreground/[0.05] px-2 py-1 text-muted-foreground">
                    {p.label}
                    {p.count > 1 && <span className="text-foreground"> ×{p.count}</span>}
                  </li>
                ))}
              </ul>
            )}
          </div>

          <ol className="-mx-1 min-h-0 flex-1 overflow-y-auto text-sm [scrollbar-width:thin] max-lg:flex-none">
            {STEPS.map((s, i) => (
              <li key={s.id}>
                <button
                  type="button"
                  onClick={() => go(i + 1)}
                  aria-current={i === built - 1 ? "step" : undefined}
                  className={cn(
                    "flex w-full items-center gap-3 rounded-md px-1 py-1.5 text-left transition-colors",
                    i === built - 1 ? "text-foreground" : i < built ? "text-foreground/70 hover:text-foreground" : "text-muted-foreground hover:text-foreground",
                  )}
                >
                  <span
                    className={cn(
                      "grid size-5 shrink-0 place-items-center rounded-full font-mono text-[10px]",
                      i === built - 1 ? "bg-[#b497cf] text-background" : i < built ? "bg-foreground/15" : "bg-foreground/[0.05]",
                    )}
                  >
                    {i + 1}
                  </span>
                  {s.title}
                </button>
              </li>
            ))}
          </ol>

          <div className="flex shrink-0 items-center gap-1">
            <Button size="icon" variant="ghost" aria-label="Paso anterior" title="Paso anterior" disabled={built === 0} onClick={() => go(built - 1)}>
              <ChevronLeft />
            </Button>
            <div
              className="relative mx-2 h-1 flex-1 rounded-full bg-foreground/10"
              role="progressbar"
              aria-label="Progreso del armado"
              aria-valuemin={0}
              aria-valuemax={N}
              aria-valuenow={built}
            >
              <span className="absolute inset-y-0 left-0 rounded-full bg-[#b497cf] transition-[width] duration-500" style={{ width: `${(built / N) * 100}%` }} />
            </div>
            <Button size="icon" variant="ghost" aria-label="Paso siguiente" title="Paso siguiente" disabled={built === N} onClick={() => go(built + 1)}>
              <ChevronRight />
            </Button>
            <Button
              size="icon"
              variant="ghost"
              aria-label={playing && play === 1 ? "Pausar" : "Armar solo"}
              title={playing && play === 1 ? "Pausar" : "Armar solo"}
              onClick={() => {
                if (playing && play === 1) return setPlay(0);
                if (built === N) setBuilt(0);
                setPlay(1);
              }}
            >
              {playing && play === 1 ? <Pause /> : <Play />}
            </Button>
            <Button
              size="icon"
              variant="ghost"
              aria-label={playing && play === -1 ? "Pausar" : "Desarmar"}
              title={playing && play === -1 ? "Pausar" : "Desarmar"}
              disabled={built === 0}
              onClick={() => setPlay(playing && play === -1 ? 0 : -1)}
            >
              {playing && play === -1 ? <Pause /> : <Rewind />}
            </Button>
          </div>
        </div>
      </Tile>
    </div>
  );
}
