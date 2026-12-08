import { AppShell } from "@/components/app-shell";
import { ProjectOverview } from "@/components/projects/project-overview";

export const metadata = { title: "Proyecto · CubeOS" };

export default function ProyectoPage() {
  return (
    <AppShell>
      <ProjectOverview />
    </AppShell>
  );
}
