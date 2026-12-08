import { AppShell } from "@/components/app-shell";
import { ProjectCode } from "@/components/projects/project-code";

export const metadata = { title: "Código · CubeOS" };

export default function CodigoPage() {
  return (
    <AppShell>
      <ProjectCode />
    </AppShell>
  );
}
