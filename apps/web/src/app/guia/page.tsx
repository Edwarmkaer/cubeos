import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { requireLiveSection } from "@/lib/sections";

export const metadata: Metadata = {
  title: "Guía · CubeOS",
  description: "Qué es CubeOS y cómo usarlo: armar tu modelo 3D, conectar tu placa y observar su telemetría.",
};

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

const link = "underline underline-offset-2 hover:text-foreground";

export default function GuidePage() {
  requireLiveSection();
  return (
    <main className="mx-auto w-full max-w-5xl px-6 pt-16 pb-36 lg:px-10">
      <h1 className="font-display text-5xl font-semibold tracking-[-0.01em]">Control de misión para tus máquinas</h1>
      <p className="mt-4 max-w-2xl text-lg leading-8 text-pretty text-muted-foreground">
        CubeOS es una consola en el navegador para robots, CanSats y cualquier placa con USB: conectas el
        dispositivo, ves su telemetría en vivo y sigues el armado de su modelo 3D. No hay servidor: tus datos no
        salen del navegador.
      </p>

      <ol className="mt-14 grid gap-10 md:grid-cols-3">
        {steps.map((s) => (
          <li key={s.n} className="border-t border-foreground/15 pt-6">
            <p className="font-mono text-xs text-[var(--chart-roll)]">{s.n}</p>
            <h2 className="mt-3 font-display text-3xl font-semibold">{s.title}</h2>
            <p className="mt-3 text-base leading-7 text-muted-foreground">{s.text}</p>
            <Link href={s.href} className="group mt-5 inline-flex items-center gap-2 text-base font-medium">
              {s.cta}
              <ArrowRight className="size-4 transition-transform duration-200 ease-out group-hover:translate-x-1" />
            </Link>
          </li>
        ))}
      </ol>

      <section className="mt-16 border-t border-foreground/15 pt-6">
        <h2 className="font-display text-2xl font-semibold">Requisitos</h2>
        <p className="mt-3 max-w-2xl text-base leading-7 text-muted-foreground">
          Para conectar una placa necesitas Chrome o Edge en escritorio (usan Web Serial). El visor y el armado
          funcionan en cualquier navegador moderno, también con datos de demostración.
        </p>
      </section>

      <footer className="mt-16 space-y-2 border-t border-foreground/15 pt-6 text-sm text-muted-foreground">
        <p>
          Proyecto personal de Edwar, de código abierto en{" "}
          <a className={link} href="https://github.com/Edwarmkaer/cubeos">
            GitHub
          </a>
          .
        </p>
        <p className="text-xs">
          Robot del inicio basado en{" "}
          <a className={link} href="https://sketchfab.com/3d-models/awarehexapod-15635645d90d4a4da2b8ba3d4e30d89e">
            “AwareHexapod”
          </a>{" "}
          de{" "}
          <a className={link} href="https://sketchfab.com/Pebegou">
            Pedro B. Goulart
          </a>
          , con licencia{" "}
          <a className={link} href="http://creativecommons.org/licenses/by/4.0/">
            CC BY 4.0
          </a>
          . Fondo PixelBlast de React Bits; navegación y carga basadas en componentes de 21st.dev.
        </p>
      </footer>
    </main>
  );
}
