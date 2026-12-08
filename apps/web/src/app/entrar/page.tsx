import { Suspense } from "react";

import { AppShell } from "@/components/app-shell";
import { SignInView } from "@/components/auth/sign-in-view";

export const metadata = { title: "Entrar · CubeOS" };

export default function EntrarPage() {
  return (
    <AppShell>
      <Suspense>
        <SignInView />
      </Suspense>
    </AppShell>
  );
}
