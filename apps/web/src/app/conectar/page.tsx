import { AppShell } from "@/components/app-shell";
import { ConnectView } from "@/components/connect-view";
import { requireLiveSection } from "@/lib/sections";

export default function ConectarPage() {
  requireLiveSection();
  return (
    <AppShell>
      <h1 className="sr-only">Conectar fuente de datos</h1>
      <ConnectView />
    </AppShell>
  );
}
