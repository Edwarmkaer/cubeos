"use client";

import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { Suspense, lazy, useEffect, useRef, useState } from "react";

import { SceneBoundary, useMounted } from "@/components/assembly/scene-boundary";
import { Reveal } from "@/components/reveal";

// WebGL solo existe en el navegador: el modelo se carga después de montar.
const LandingCanSat = lazy(() =>
  import("@/components/landing-cansat").then((m) => ({ default: m.LandingCanSat })),
);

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
  return (
    <div className="grid w-full items-center gap-10 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,0.9fr)]">
      <div>
        <Reveal>
          <p className="font-mono text-xs tracking-[0.18em] text-[var(--chart-roll)] uppercase">
            CubeOS · CanSat · robots · lo que construyas
          </p>
        </Reveal>
        <Reveal delay={0.08}>
          <h1 className="mt-6 text-balance font-display text-[clamp(3rem,7vw,5.25rem)] leading-[1.05] font-semibold tracking-[-0.02em]">
            Control de misión para tus máquinas
          </h1>
        </Reveal>
        <Reveal delay={0.16}>
          <p className="mt-7 max-w-[34rem] text-lg leading-8 text-muted-foreground">
            Arma el modelo paso a paso, conecta tu placa por USB y mira sus
            datos en vivo. Todo en el navegador, sin instalar nada.
          </p>
        </Reveal>
        <Reveal delay={0.24}>
          <div className="mt-10 flex flex-wrap items-center gap-x-8 gap-y-4">
            <Link
              href="/visor"
              className="pointer-events-auto group inline-flex items-center gap-2 text-lg font-medium"
            >
              Abrir la demo
              <ArrowRight className="size-5 transition-transform duration-200 ease-out group-hover:translate-x-1" />
            </Link>
            <Link
              href="/conectar"
              className="pointer-events-auto text-lg text-muted-foreground transition-colors hover:text-foreground"
            >
              Conectar mi placa
            </Link>
          </div>
        </Reveal>
      </div>
      <div
        ref={ref}
        className="pointer-events-auto relative h-[22rem] [contain-intrinsic-size:auto_none_auto_34rem] [content-visibility:auto] sm:h-[30rem] lg:h-[34rem]"
      >
        {mounted && (
          <SceneBoundary>
            <Suspense fallback={null}>
              <LandingCanSat active={active} />
            </Suspense>
          </SceneBoundary>
        )}
      </div>
    </div>
  );
}

const steps = [
  {
    n: "01",
    title: "Armar",
    text: "Carga tu modelo 3D y una guía en Markdown o JSON. Sigue el armado pieza por pieza, con la vista explosionada.",
    href: "/construccion",
    cta: "Ver el armado",
  },
  {
    n: "02",
    title: "Conectar",
    text: "Cualquier placa que escriba líneas por USB: JSON, CSV o clave=valor. Tú eliges qué campo es cada cosa.",
    href: "/conectar",
    cta: "Configurar la fuente",
  },
  {
    n: "03",
    title: "Observar",
    text: "Orientación, mapa y gráficas se generan desde tu perfil. Graba la sesión a CSV cuando quieras.",
    href: "/visor",
    cta: "Abrir el visor",
  },
];

export function LandingSteps() {
  return (
    <div className="mx-auto w-full max-w-6xl px-6 py-20 lg:px-10">
      <ol className="grid gap-10 md:grid-cols-3">
        {steps.map((s) => (
          <li key={s.n} className="border-t border-foreground/15 pt-6">
            <p className="font-mono text-xs text-[var(--chart-roll)]">{s.n}</p>
            <h2 className="mt-3 font-display text-3xl font-semibold">{s.title}</h2>
            <p className="mt-3 text-base leading-7 text-muted-foreground">{s.text}</p>
            <Link
              href={s.href}
              className="group mt-5 inline-flex items-center gap-2 text-base font-medium"
            >
              {s.cta}
              <ArrowRight className="size-4 transition-transform duration-200 ease-out group-hover:translate-x-1" />
            </Link>
          </li>
        ))}
      </ol>
      <p className="mt-20 text-sm text-muted-foreground">
        Proyecto personal de Edwar. Código abierto, sin servidor: tus datos no salen del navegador.
      </p>
    </div>
  );
}
