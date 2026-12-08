"use client";

import { RequireAuth } from "@/components/auth/require-auth";
import { ProjectLoading, ProjectMissing } from "@/components/projects/project-overview";
import { ProjectNav } from "@/components/projects/project-nav";
import { useProject } from "@/components/projects/use-project";
import { VisorApp } from "@/components/visor/visor-app";

/** Tablero del proyecto. Fase 1: el Visor de siempre bajo la cabecera del proyecto (la fase 2 lo liga al proyecto). */
function Page() {
  const project = useProject();
  if (project === undefined) return <ProjectLoading />;
  if (project === null) return <ProjectMissing />;
  return <VisorApp header={<ProjectNav id={project._id} name={project.name} hasModel={project.model.kind !== "none"} />} />;
}

export function ProjectBoard() {
  return (
    <RequireAuth>
      <Page />
    </RequireAuth>
  );
}
