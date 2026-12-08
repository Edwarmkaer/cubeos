"use client";

import { useConvexAuth } from "convex/react";
import { usePathname, useRouter } from "next/navigation";
import { useEffect } from "react";

import { NoBackend, hasBackend } from "@/components/convex-client-provider";
import { CubeLoader } from "@/components/cube-loader";

/** Las vistas de proyectos piden sesión: sin ella, a /entrar y de vuelta aquí al terminar. */
export function RequireAuth({ children }: { children: React.ReactNode }) {
  return hasBackend ? <Guard>{children}</Guard> : <NoBackend />;
}

function Guard({ children }: { children: React.ReactNode }) {
  const { isLoading, isAuthenticated } = useConvexAuth();
  const router = useRouter();
  const pathname = usePathname();

  useEffect(() => {
    if (!isLoading && !isAuthenticated) router.replace(`/entrar?next=${encodeURIComponent(pathname)}`);
  }, [isLoading, isAuthenticated, router, pathname]);

  if (!isAuthenticated) {
    return (
      <div className="grid flex-1 place-items-center text-[#b497cf]">
        <CubeLoader label="Cargando" />
      </div>
    );
  }
  return <>{children}</>;
}
