import { AppShell } from "@/components/app-shell";
import { NewProjectWizard } from "@/components/projects/new-project-wizard";

export const metadata = { title: "Nuevo proyecto · CubeOS" };

export default function NuevoProyectoPage() {
  return (
    <AppShell>
      <NewProjectWizard />
    </AppShell>
  );
}
