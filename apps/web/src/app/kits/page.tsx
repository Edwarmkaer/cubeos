import { AppShell } from "@/components/app-shell";
import { KitsView } from "@/components/kits/kit-views";

export const metadata = { title: "Kits · CubeOS" };

export default function KitsPage() {
  return (
    <AppShell>
      <KitsView />
    </AppShell>
  );
}
