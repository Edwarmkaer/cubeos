import { AppShell } from "@/components/app-shell";
import { AssemblyPage } from "@/components/assembly/assembly-page";
import { requireLiveSection } from "@/lib/sections";

export default function ConstruccionPage() {
  requireLiveSection();
  return (
    <AppShell>
      <h1 className="sr-only">Armado 3D</h1>
      <AssemblyPage />
    </AppShell>
  );
}
