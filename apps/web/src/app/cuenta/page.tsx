import { AppShell } from "@/components/app-shell";
import { AccountView } from "@/components/auth/account-view";

export const metadata = { title: "Cuenta · CubeOS" };

export default function CuentaPage() {
  return (
    <AppShell>
      <AccountView />
    </AppShell>
  );
}
