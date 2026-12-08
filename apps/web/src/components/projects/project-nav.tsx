"use client";

import { IconChevronRight } from "@tabler/icons-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { motion } from "motion/react";

import { assemblyTotal } from "@/lib/projects/progress";
import { cn } from "@/lib/utils";

/** Cabecera de un proyecto: ruta de vuelta a Proyectos, su nombre y las pestañas. */
export function ProjectNav({
  id,
  name,
  model,
  actions,
}: {
  id: string;
  name: string;
  model: { kind: string; kitSlug?: string };
  /** A la derecha de las pestañas (en el Tablero: la conexión). */
  actions?: React.ReactNode;
}) {
  const pathname = usePathname();
  const tabs = [
    { href: `/p/${id}`, label: "Resumen" },
    ...(assemblyTotal(model) > 0 ? [{ href: `/p/${id}/armado`, label: "Armado" }] : []),
    { href: `/p/${id}/codigo`, label: "Código" },
    { href: `/p/${id}/tablero`, label: "Tablero" },
  ];
  const active = [...tabs].reverse().find((t) => pathname === t.href || pathname.startsWith(`${t.href}/`))?.href;

  return (
    <div className="mb-4 flex shrink-0 flex-wrap items-center justify-between gap-3">
      <p className="flex min-w-0 items-center gap-1.5 text-sm">
        <Link href="/proyectos" className="text-muted-foreground transition-colors hover:text-foreground">
          Proyectos
        </Link>
        <IconChevronRight className="size-3.5 shrink-0 text-muted-foreground/60" />
        <span className="truncate font-medium">{name}</span>
      </p>
      <div className="flex flex-wrap items-center gap-2">
      <nav aria-label="Secciones del proyecto" className="flex rounded-full bg-foreground/[0.04] p-1">
        {tabs.map((t) => (
          <Link
            key={t.href}
            href={t.href}
            aria-current={active === t.href ? "page" : undefined}
            className={cn(
              "relative rounded-full px-3.5 py-1.5 text-sm font-medium outline-none transition-colors focus-visible:ring-2 focus-visible:ring-ring/40",
              active === t.href ? "text-foreground" : "text-muted-foreground hover:text-foreground",
            )}
          >
            {active === t.href && (
              <motion.span layoutId="project-tab" className="absolute inset-0 rounded-full bg-foreground/[0.08]" transition={{ type: "spring", stiffness: 500, damping: 40 }} />
            )}
            <span className="relative">{t.label}</span>
          </Link>
        ))}
      </nav>
      {actions}
      </div>
    </div>
  );
}
