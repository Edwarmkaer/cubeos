"use client";

import { IconArrowRight, IconPlus } from "@tabler/icons-react";
import Link from "next/link";

import { MicroduckAssembly } from "@/components/assembly/microduck-assembly";
import { buttonVariants } from "@/components/ui/button";
import { RobotViewer } from "@/components/visor/robot-viewer";
import { KITS, kitModelUrl } from "@/lib/kits";
import type { Kit } from "@/lib/kits";
import { cn } from "@/lib/utils";

/** Proyectos de la comunidad: un bloque por proyecto con su modelo girando (arriba de /proyectos). */
export function CommunityProjects() {
  return (
    <div className="grid gap-1.5 sm:grid-cols-2 lg:grid-cols-3">
      {KITS.map((kit) => (
        <Link
          key={kit.slug}
          href={`/proyectos/${kit.slug}`}
          className="group flex flex-col rounded-xl bg-background p-5 outline-none transition-colors hover:bg-secondary focus-visible:ring-2 focus-visible:ring-ring/40"
        >
          <div className="pointer-events-none relative h-44">
            <RobotViewer modelUrl={kitModelUrl(kit.slug)} attitude={null} mode="grid" />
          </div>
          <p className="mt-4 text-lg font-medium">{kit.name}</p>
          <p className="mt-1 line-clamp-2 text-sm text-muted-foreground">{kit.summary}</p>
          <p className="mt-3 text-xs text-muted-foreground">
            {kit.difficulty} · {kit.steps ? `${kit.steps} pasos de armado` : "sin armado guiado"} · {kit.channels.length} canales
          </p>
        </Link>
      ))}
    </div>
  );
}

function Fact({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <p className="text-xs text-muted-foreground">{label}</p>
      <div className="mt-1.5">{children}</div>
    </div>
  );
}

/** Ficha de un proyecto de la comunidad (`/proyectos/[slug]`): modelo, electrónica, canales, crédito y cómo empezar. */
export function KitDetail({ kit }: { kit: Kit }) {
  return (
    <div className="grid min-h-0 flex-1 gap-1.5 overflow-y-auto [scrollbar-width:none] lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:overflow-visible">
      <section className="flex flex-col gap-6 rounded-xl bg-background p-6 [scrollbar-width:none] lg:overflow-y-auto">
        <div>
          <p className="text-sm text-muted-foreground">
            <Link href="/proyectos" className="transition-colors hover:text-foreground">
              Proyectos
            </Link>{" "}
            · Comunidad · {kit.difficulty}
          </p>
          <h1 className="mt-1 text-3xl font-medium">{kit.name}</h1>
          <p className="mt-2 text-foreground/80">{kit.summary}</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link href={`/proyectos/nuevo?kit=${kit.slug}`} className={cn(buttonVariants(), "h-10 px-4")}>
            <IconPlus className="size-4" stroke={2} />
            Crear mi proyecto a partir de este
          </Link>
          {kit.steps > 0 && (
            <Link href={`/proyectos/${kit.slug}/armado`} className={cn(buttonVariants({ variant: "secondary" }), "h-10 px-4")}>
              Ver armado · {kit.steps} pasos
              <IconArrowRight className="size-4" />
            </Link>
          )}
        </div>
        <Fact label="Electrónica">
          <ul className="flex flex-wrap gap-1.5 text-sm">
            {kit.hardware.map((h) => (
              <li key={h} className="rounded-md bg-foreground/[0.05] px-2 py-1">
                {h}
              </li>
            ))}
          </ul>
        </Fact>
        <Fact label="Canales que envía">
          <ul className="grid gap-1 text-sm">
            {kit.channels.map((c) => (
              <li key={c.key} className="flex gap-3">
                <span className="w-20 font-mono text-[var(--code-key)]">{c.key}</span>
                <span>{c.label}</span>
                {c.unit && <span className="text-muted-foreground">{c.unit}</span>}
              </li>
            ))}
          </ul>
          <p className="mt-2 text-xs text-muted-foreground">A {kit.baudRate} baudios, una línea JSON por lectura.</p>
        </Fact>
        <Fact label="Modelo">
          <p className="text-sm">
            {kit.credit.author} ·{" "}
            <a href={kit.credit.source} target="_blank" rel="noreferrer" className="underline decoration-foreground/30 underline-offset-2 hover:decoration-foreground">
              fuente
            </a>{" "}
            · {kit.credit.license}
          </p>
        </Fact>
      </section>
      <section className="relative min-h-[50dvh] rounded-xl bg-background">
        <RobotViewer modelUrl={kitModelUrl(kit.slug)} attitude={null} mode="focus" />
      </section>
    </div>
  );
}

/** Armado de un proyecto de la comunidad en modo lectura (sin cuenta: el progreso no se guarda). */
export function KitAssembly({ kit }: { kit: Kit }) {
  return (
    <div className="flex h-full min-h-0 flex-col">
      <div className="mb-4 flex shrink-0 flex-wrap items-center justify-between gap-3">
        <p className="text-sm">
          <Link href={`/proyectos/${kit.slug}`} className="text-muted-foreground transition-colors hover:text-foreground">
            {kit.name}
          </Link>{" "}
          <span className="text-muted-foreground">·</span> Armado
        </p>
        <Link href={`/proyectos/nuevo?kit=${kit.slug}`} className={cn(buttonVariants({ size: "sm" }))}>
          Crear proyecto y guardar mi progreso
        </Link>
      </div>
      <div className="min-h-0 flex-1">
        <MicroduckAssembly />
      </div>
    </div>
  );
}
