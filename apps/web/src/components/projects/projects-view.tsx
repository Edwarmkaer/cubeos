"use client";

import { IconCpu, IconPlus } from "@tabler/icons-react";
import { useQuery } from "convex/react";
import Link from "next/link";

import { RequireAuth } from "@/components/auth/require-auth";
import { CubeLoader } from "@/components/cube-loader";
import { buttonVariants } from "@/components/ui/button";
import { nextStepLabel } from "@/lib/projects/progress";
import { cn } from "@/lib/utils";
import { api } from "@convex/_generated/api";

const ago = new Intl.RelativeTimeFormat("es", { numeric: "auto" });
function since(t: number) {
  const min = Math.round((t - Date.now()) / 60000);
  if (min > -60) return ago.format(min, "minute");
  const h = Math.round(min / 60);
  if (h > -24) return ago.format(h, "hour");
  return ago.format(Math.round(h / 24), "day");
}

const TILE = "flex min-h-40 flex-col rounded-xl bg-background p-5 outline-none transition-colors hover:bg-secondary focus-visible:ring-2 focus-visible:ring-ring/40";

function Projects() {
  const projects = useQuery(api.projects.list);

  if (projects === undefined || projects === null) {
    return (
      <div className="grid flex-1 place-items-center text-[#b497cf]">
        <CubeLoader label="Cargando proyectos" />
      </div>
    );
  }

  if (projects.length === 0) {
    return (
      <div className="grid flex-1 place-items-center">
        <div className="flex max-w-md flex-col items-center text-center">
          <h1 className="text-2xl font-medium">Aún no tienes proyectos</h1>
          <p className="mt-2 text-muted-foreground">
            Un proyecto reúne todo: su modelo 3D, el armado, el código de tu placa y el tablero con sus datos.
          </p>
          <Link href="/proyectos/nuevo" className={cn(buttonVariants({ size: "lg" }), "mt-8 h-11 px-5")}>
            <IconPlus className="size-4" stroke={2} />
            Crear proyecto
          </Link>
          <Link href="/kits" className="mt-4 text-sm text-muted-foreground underline-offset-4 transition-colors hover:text-foreground hover:underline">
            o empieza desde un kit
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="flex min-h-0 flex-1 flex-col overflow-y-auto [scrollbar-width:none]">
      <h1 className="text-2xl font-medium">Proyectos</h1>
      <div className="mt-6 grid gap-1.5 sm:grid-cols-2 lg:grid-cols-3">
        <Link href="/proyectos/nuevo" className={cn(TILE, "items-center justify-center gap-2 text-muted-foreground hover:text-foreground")}>
          <IconPlus className="size-6" stroke={1.75} />
          <span className="font-medium">Nuevo proyecto</span>
        </Link>
        {projects.map((p) => (
          <Link key={p._id} href={`/p/${p._id}`} className={TILE}>
            <IconCpu className="size-7 text-muted-foreground" stroke={1.5} />
            <p className="mt-auto truncate text-lg font-medium">{p.name}</p>
            <p className="mt-1 flex justify-between gap-3 text-sm text-muted-foreground">
              <span className="truncate">{nextStepLabel(p)}</span>
              <span className="shrink-0">{since(p.updatedAt)}</span>
            </p>
          </Link>
        ))}
      </div>
    </div>
  );
}

export function ProjectsView() {
  return (
    <RequireAuth>
      <Projects />
    </RequireAuth>
  );
}
