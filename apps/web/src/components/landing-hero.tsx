"use client";

import { Suspense, lazy, useCallback, useEffect, useRef, useState } from "react";

import { SceneBoundary, useMounted } from "@/components/assembly/scene-boundary";
import { CubeLoader } from "@/components/cube-loader";
import { floorText, footprints } from "@/components/landing-footprints";
import { LandingNav } from "@/components/landing-nav";
import { FLOOR_TILT, LandingTagline } from "@/components/landing-tagline";
import PixelBlast from "@/components/vendor/pixel-blast/PixelBlast";
import { cn } from "@/lib/utils";

// WebGL solo existe en el navegador: el modelo se carga después de montar.
const LandingHexapod = lazy(() =>
  import("@/components/landing-hexapod").then((m) => ({ default: m.LandingHexapod })),
);

// Si el 3D no llega a avisar (error, WebGL desactivado), la carga no se queda para siempre.
const LOADER_TIMEOUT_MS = 10000;

/** Pausa el render 3D cuando el navegador omite el contenedor (fuera de pantalla). */
function useRendering<T extends HTMLElement>() {
  const ref = useRef<T>(null);
  const [active, setActive] = useState(true);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if ("contentVisibility" in document.documentElement.style) {
      const onChange = (e: Event) => setActive(!(e as Event & { skipped: boolean }).skipped);
      el.addEventListener("contentvisibilityautostatechange", onChange);
      return () => el.removeEventListener("contentvisibilityautostatechange", onChange);
    }
    const io = new IntersectionObserver(([entry]) => setActive(entry.isIntersecting), { rootMargin: "200px" });
    io.observe(el);
    return () => io.disconnect();
  }, []);
  return { ref, active };
}

export function LandingHero() {
  const mounted = useMounted();
  const { ref, active } = useRendering<HTMLDivElement>();
  const [ready, setReady] = useState(false);
  const onReady = useCallback(() => setReady(true), []);
  useEffect(() => {
    const id = window.setTimeout(onReady, LOADER_TIMEOUT_MS);
    return () => window.clearTimeout(id);
  }, [onReady]);

  return (
    <div
      ref={ref}
      className="pointer-events-auto relative h-dvh min-h-[34rem] w-full [contain-intrinsic-size:auto_none_auto_44rem] [content-visibility:auto]"
    >
      {/* Fondo PixelBlast original, inclinado para que haga de suelo. Sin la onda de entrada:
          la escena aparece de golpe cuando se va la pantalla de carga. */}
      <div aria-hidden className="absolute inset-0">
        <PixelBlast
          tiltX={FLOOR_TILT}
          pixelSize={2.5}
          patternDensity={0.83}
          glow={0.3}
          edgeFade={0.25}
          hoverRadius={45}
          intro={false}
          brushes={footprints}
          textLayers={floorText}
        />
      </div>
      <LandingTagline ready={ready} />
      {mounted && (
        <div className="absolute inset-0">
          <SceneBoundary>
            <Suspense fallback={null}>
              <LandingHexapod active={active} onReady={onReady} />
            </Suspense>
          </SceneBoundary>
        </div>
      )}
      <LandingNav />
      {/* Pantalla de carga: tapa la escena hasta que el robot está pintado y luego se desvanece. */}
      <div
        aria-hidden={ready}
        className={cn(
          "absolute inset-0 z-30 grid place-items-center bg-well text-[#b497cf] transition-opacity duration-700 ease-out",
          ready && "pointer-events-none opacity-0",
        )}
      >
        <CubeLoader label="Cargando la escena" />
      </div>
    </div>
  );
}
