"use client";

import { IconCheck, IconDots } from "@tabler/icons-react";
import { useMutation } from "convex/react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";

import { RequireAuth } from "@/components/auth/require-auth";
import { CubeLoader } from "@/components/cube-loader";
import { ProjectNav } from "@/components/projects/project-nav";
import { useProject } from "@/components/projects/use-project";
import { Button, buttonVariants } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { nextStep, projectSteps } from "@/lib/projects/progress";
import type { StepId } from "@/lib/projects/progress";
import { cn } from "@/lib/utils";
import { api } from "@convex/_generated/api";
import type { Doc } from "@convex/_generated/dataModel";

export function ProjectMissing() {
  return (
    <div className="grid flex-1 place-items-center text-center">
      <div>
        <p className="text-xl font-medium">No encontramos este proyecto</p>
        <p className="mt-1 text-muted-foreground">Puede que se haya eliminado o que sea de otra cuenta.</p>
        <Link href="/proyectos" className={cn(buttonVariants({ variant: "secondary" }), "mt-6")}>
          Ver mis proyectos
        </Link>
      </div>
    </div>
  );
}

export function ProjectLoading() {
  return (
    <div className="grid flex-1 place-items-center text-[#b497cf]">
      <CubeLoader label="Cargando el proyecto" />
    </div>
  );
}

/** Menú «…» del proyecto: renombrar y eliminar (con confirmación en el mismo menú). */
function ProjectMenu({ project }: { project: Doc<"projects"> }) {
  const router = useRouter();
  const rename = useMutation(api.projects.rename);
  const remove = useMutation(api.projects.remove);
  const [open, setOpen] = useState(false);
  const [mode, setMode] = useState<"menu" | "rename" | "delete">("menu");
  const [name, setName] = useState(project.name);
  const box = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const close = (e: PointerEvent) => !box.current?.contains(e.target as Node) && setOpen(false);
    const esc = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("pointerdown", close);
    window.addEventListener("keydown", esc);
    return () => {
      window.removeEventListener("pointerdown", close);
      window.removeEventListener("keydown", esc);
    };
  }, [open]);

  const item = "w-full rounded-lg px-3 py-2 text-left text-sm transition-colors hover:bg-foreground/[0.06]";
  return (
    <div ref={box} className="relative">
      <Button
        variant="ghost"
        size="icon"
        aria-label="Opciones del proyecto"
        aria-expanded={open}
        onClick={() => {
          setOpen(!open);
          setMode("menu");
          setName(project.name);
        }}
      >
        <IconDots className="size-5" />
      </Button>
      {open && (
        <div className="absolute top-full right-0 z-30 mt-1 w-64 rounded-xl bg-secondary p-1.5 shadow-2xl shadow-black/40">
          {mode === "menu" && (
            <>
              <button type="button" className={item} onClick={() => setMode("rename")}>
                Renombrar
              </button>
              <button type="button" className={cn(item, "text-destructive")} onClick={() => setMode("delete")}>
                Eliminar proyecto
              </button>
            </>
          )}
          {mode === "rename" && (
            <form
              className="grid gap-2 p-1.5"
              onSubmit={async (e) => {
                e.preventDefault();
                await rename({ id: project._id, name });
                setOpen(false);
              }}
            >
              <Input value={name} onChange={(e) => setName(e.target.value)} maxLength={60} autoFocus className="h-9" />
              <Button type="submit" size="sm" disabled={!name.trim()}>
                Guardar
              </Button>
            </form>
          )}
          {mode === "delete" && (
            <div className="grid gap-2 p-1.5 text-sm">
              <p>
                Se eliminará <span className="font-medium">{project.name}</span> con su tablero. No se puede deshacer.
              </p>
              <Button
                variant="destructive"
                size="sm"
                onClick={async () => {
                  await remove({ id: project._id });
                  router.replace("/proyectos");
                }}
              >
                Eliminar
              </Button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

function Overview({ project }: { project: Doc<"projects"> }) {
  const setCodeDone = useMutation(api.projects.setCodeDone);
  const steps = projectSteps(project);
  const current = nextStep(project).id;
  const actions: Record<StepId, React.ReactNode> = {
    armado: (
      <Link href={`/p/${project._id}/armado`} className={buttonVariants({ size: "sm" })}>
        Continuar armado
      </Link>
    ),
    codigo: (
      <div className="flex gap-1.5">
        <Link href={`/p/${project._id}/codigo`} className={buttonVariants({ size: "sm", variant: current === "codigo" ? "default" : "secondary" })}>
          Ver código
        </Link>
        <Button size="sm" variant="ghost" onClick={() => void setCodeDone({ id: project._id, done: !project.codeDone })}>
          {project.codeDone ? "Desmarcar" : "Ya lo tengo"}
        </Button>
      </div>
    ),
    conectar: (
      <Link href={`/p/${project._id}/tablero`} className={buttonVariants({ size: "sm", variant: current === "conectar" ? "default" : "secondary" })}>
        Conectar placa
      </Link>
    ),
    tablero: (
      <Link href={`/p/${project._id}/tablero`} className={buttonVariants({ size: "sm", variant: current === "tablero" ? "default" : "secondary" })}>
        Abrir tablero
      </Link>
    ),
  };

  return (
    <div className="flex min-h-0 flex-1 flex-col overflow-y-auto [scrollbar-width:none]">
      <div className="mx-auto w-full max-w-3xl">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h1 className="text-3xl font-medium">{project.name}</h1>
            <p className="mt-1 text-muted-foreground">
              USB · {project.connection.baudRate} baudios
              {project.model.kind === "none" && " · sin modelo 3D"}
            </p>
          </div>
          <ProjectMenu project={project} />
        </div>

        <ol className="mt-8 grid gap-1.5">
          {steps.map((s, i) => (
            <li
              key={s.id}
              className={cn(
                "flex flex-wrap items-center gap-4 rounded-xl p-5 transition-colors sm:flex-nowrap",
                s.id === current && !s.done ? "bg-secondary" : "bg-background",
              )}
            >
              <span
                className={cn(
                  "grid size-8 shrink-0 place-items-center rounded-full text-sm font-medium",
                  s.done ? "bg-[#b497cf]/20 text-[#b497cf]" : s.id === current ? "bg-foreground text-background" : "bg-foreground/[0.06] text-muted-foreground",
                )}
              >
                {s.done ? <IconCheck className="size-4" stroke={2.5} /> : i + 1}
              </span>
              <div className="min-w-0 flex-1">
                <p className={cn("font-medium", s.done && "text-muted-foreground")}>{s.title}</p>
                <p className="mt-0.5 text-sm text-muted-foreground">{s.detail}</p>
              </div>
              <div className="shrink-0">{actions[s.id]}</div>
            </li>
          ))}
        </ol>

        <div className="mt-8">
          <p className="text-sm text-muted-foreground">Canales</p>
          {project.channels.length ? (
            <div className="mt-2 flex flex-wrap gap-1.5">
              {project.channels.map((c) => (
                <span key={c.key} className="flex items-center gap-2 rounded-full bg-foreground/[0.05] px-3 py-1 text-sm">
                  {c.label}
                  <span className="font-mono text-xs text-muted-foreground">
                    {c.key}
                    {c.unit && ` · ${c.unit}`}
                  </span>
                </span>
              ))}
            </div>
          ) : (
            <p className="mt-1 text-sm">Se detectarán cuando conectes la placa.</p>
          )}
        </div>
      </div>
    </div>
  );
}

function Page() {
  const project = useProject();
  if (project === undefined) return <ProjectLoading />;
  if (project === null) return <ProjectMissing />;
  return (
    <>
      <ProjectNav id={project._id} name={project.name} model={project.model} />
      <Overview project={project} />
    </>
  );
}

export function ProjectOverview() {
  return (
    <RequireAuth>
      <Page />
    </RequireAuth>
  );
}
