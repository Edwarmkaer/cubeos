import { AppShell } from "@/components/app-shell";
import { ProjectAssembly } from "@/components/projects/project-assembly";

export const metadata = { title: "Armado · CubeOS" };

export default function ArmadoPage() {
  return (
    <AppShell>
      <ProjectAssembly />
    </AppShell>
  );
}
