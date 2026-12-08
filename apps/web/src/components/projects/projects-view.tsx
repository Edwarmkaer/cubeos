"use client";

import { IconCpu, IconPlus } from "@tabler/icons-react";
import { useConvexAuth, useQuery } from "convex/react";
import Link from "next/link";

import { NoBackend, hasBackend } from "@/components/convex-client-provider";
import { CubeLoader } from "@/components/cube-loader";
import { CommunityProjects } from "@/components/kits/kit-views";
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

function Mine() {
  const projects = useQuery(api.projects.list);

  if (projects === undefined || projects === null) {
    return (
      <div className="grid h-40 place-items-center text-[#b497cf]">
        <CubeLoader label="Cargando proyectos" />
      </div>
    );
  }

  return (
    <div className="grid gap-1.5 sm:grid-cols-2 lg:grid-cols-3">
      <Link href="/proyectos/nuevo" className={cn(TILE, "items-center justify-center gap-2 text-muted-foreground hover:text-foreground")}>
        <IconPlus className="size-6" stroke={1.75} />
        <span className="font-medium">Nuevo proyecto</span>
        {projects.length === 0 && <span className="text-center text-sm">Desde cero o a partir de uno de la comunidad.</span>}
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
  );
}

/** Sin sesión: invitación a entrar para crear y guardar proyectos. */
function SignedOut() {
  return (
    <div className={cn(TILE, "min-h-0 flex-row flex-wrap items-center justify-between gap-4 hover:bg-background")}>
      <div>
        <p className="font-medium">Crea tus propios proyectos</p>
        <p className="mt-0.5 text-sm text-muted-foreground">Entra para guardarlos en tu cuenta y seguir su armado, código y tablero.</p>
      </div>
      <Link href="/entrar?next=/proyectos" className={buttonVariants()}>
        Entrar
      </Link>
    </div>
  );
}

function MineSection() {
  const { isLoading, isAuthenticated } = useConvexAuth();
  if (isLoading) return <div className="h-40" />;
  return isAuthenticated ? <Mine /> : <SignedOut />;
}

/**
 * Proyectos (`/proyectos`): arriba los de la comunidad (proyectos modelo con armado y canales) y
 * debajo los tuyos. Ver docs/specs/proyectos.md §4.1.
 */
export function ProjectsView() {
  return (
    <div className="flex min-h-0 flex-1 flex-col overflow-y-auto [scrollbar-width:none]">
      <h1 className="text-2xl font-medium">Proyectos</h1>
      <section className="mt-6" aria-labelledby="comunidad">
        <h2 id="comunidad" className="text-sm text-muted-foreground">
          De la comunidad
        </h2>
        <div className="mt-3">
          <CommunityProjects />
        </div>
      </section>
      <section className="mt-10" aria-labelledby="mios">
        <h2 id="mios" className="text-sm text-muted-foreground">
          Mis proyectos
        </h2>
        <div className="mt-3">{hasBackend ? <MineSection /> : <NoBackend />}</div>
      </section>
    </div>
  );
}
