"use client";

import { useAuthActions } from "@convex-dev/auth/react";
import { useQuery } from "convex/react";
import { useRouter } from "next/navigation";

import { RequireAuth } from "@/components/auth/require-auth";
import { Button } from "@/components/ui/button";
import { api } from "@convex/_generated/api";

function Account() {
  const me = useQuery(api.users.me);
  const { signOut } = useAuthActions();
  const router = useRouter();
  return (
    <div className="grid flex-1 place-items-center">
      <div className="flex w-full max-w-sm flex-col items-center text-center">
        {me?.image ? (
          // eslint-disable-next-line @next/next/no-img-element -- avatar del proveedor OAuth, dominio externo variable
          <img src={me.image} alt="" className="size-16 rounded-full" />
        ) : (
          <div className="grid size-16 place-items-center rounded-full bg-secondary text-2xl font-medium">{(me?.name ?? "?").slice(0, 1).toUpperCase()}</div>
        )}
        <h1 className="mt-4 text-xl font-medium">{me?.name ?? "Tu cuenta"}</h1>
        <Button
          variant="secondary"
          className="mt-8"
          onClick={async () => {
            await signOut();
            router.replace("/");
          }}
        >
          Cerrar sesión
        </Button>
      </div>
    </div>
  );
}

export function AccountView() {
  return (
    <RequireAuth>
      <Account />
    </RequireAuth>
  );
}
