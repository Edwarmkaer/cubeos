import { AppShell } from "@/components/app-shell";
import { ProjectBoard } from "@/components/projects/project-board";

export const metadata = { title: "Tablero · CubeOS" };

export default function TableroPage() {
  return (
    <AppShell>
      <ProjectBoard />
    </AppShell>
  );
}
