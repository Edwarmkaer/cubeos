"use client";

import { useMutation } from "convex/react";
import { useCallback, useEffect, useRef } from "react";

import { MicroduckAssembly } from "@/components/assembly/microduck-assembly";
import { RequireAuth } from "@/components/auth/require-auth";
import { ProjectLoading, ProjectMissing } from "@/components/projects/project-overview";
import { ProjectNav } from "@/components/projects/project-nav";
import { useProject } from "@/components/projects/use-project";
import type { Project } from "@/components/projects/use-project";
import { microduckSteps } from "@/lib/assembly/microduck";
import { api } from "@convex/_generated/api";

const SAVE_DELAY_MS = 800;

/** Armado del proyecto: el paso a paso del proyecto de la comunidad del que parte, con el progreso guardado en el proyecto. */
function Loaded({ project }: { project: Project }) {
  const setAssembly = useMutation(api.projects.setAssembly);
  const timer = useRef<number | undefined>(undefined);
  const saved = useRef(project.assemblyDone.length);
  useEffect(() => () => window.clearTimeout(timer.current), []);

  const onBuilt = useCallback(
    (built: number) => {
      if (built === saved.current) return;
      window.clearTimeout(timer.current);
      timer.current = window.setTimeout(() => {
        saved.current = built;
        void setAssembly({ id: project._id, done: microduckSteps.slice(0, built).map((s) => s.id) });
      }, SAVE_DELAY_MS);
    },
    [project._id, setAssembly],
  );

  const kit = project.model.kind === "kit" ? project.model.kitSlug : null;
  return (
    <div className="flex h-full min-h-0 flex-col">
      <ProjectNav id={project._id} name={project.name} model={project.model} />
      <div className="min-h-0 flex-1">
        {kit === "microduck" ? (
          <MicroduckAssembly initial={project.assemblyDone.length} onBuilt={onBuilt} />
        ) : (
          <div className="grid h-full place-items-center text-center text-muted-foreground">Este proyecto no tiene armado guiado.</div>
        )}
      </div>
    </div>
  );
}

function Page() {
  const project = useProject();
  if (project === undefined) return <ProjectLoading />;
  if (project === null) return <ProjectMissing />;
  return <Loaded key={project._id} project={project} />;
}

export function ProjectAssembly() {
  return (
    <RequireAuth>
      <Page />
    </RequireAuth>
  );
}
