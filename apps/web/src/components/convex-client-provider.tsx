"use client";

import { ConvexAuthProvider } from "@convex-dev/auth/react";
import { ConvexReactClient } from "convex/react";

import { api } from "@convex/_generated/api";

const url = process.env.NEXT_PUBLIC_CONVEX_URL;
const convex = url ? new ConvexReactClient(url) : null;

/** Si hay backend configurado. Sin `NEXT_PUBLIC_CONVEX_URL` (CI, previews) las cuentas no funcionan. */
export const hasBackend = convex !== null;

/** Lo que se ve en lugar de cuentas y proyectos cuando no hay backend configurado. */
export function NoBackend() {
  return (
    <div className="grid flex-1 place-items-center text-center">
      <div className="max-w-sm">
        <p className="text-xl font-medium">Cuentas no disponibles</p>
        <p className="mt-1 text-muted-foreground">
          Este despliegue no tiene backend configurado (falta <code className="font-mono text-sm">NEXT_PUBLIC_CONVEX_URL</code>).
        </p>
      </div>
    </div>
  );
}

/** Cliente de Convex con sesión (tokens en el navegador; ver ADR 0008). */
export function ConvexClientProvider({ children }: { children: React.ReactNode }) {
  if (!convex) return <>{children}</>;
  return (
    <ConvexAuthProvider
      client={convex}
      api={{ refreshSession: api.auth.refreshSession, signOut: api.auth.signOut, isAuthenticated: api.auth.isAuthenticated }}
    >
      {children}
    </ConvexAuthProvider>
  );
}
