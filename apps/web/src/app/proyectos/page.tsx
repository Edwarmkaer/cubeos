import { AppShell } from "@/components/app-shell";
import { ProjectsView } from "@/components/projects/projects-view";

export const metadata = { title: "Proyectos · CubeOS" };

export default function ProyectosPage() {
  return (
    <AppShell>
      <ProjectsView />
    </AppShell>
  );
}
