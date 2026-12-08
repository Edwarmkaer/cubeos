"use client";

import { IconChevronDown } from "@tabler/icons-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";

import { GUIDE, GUIDE_PAGES, guideHref } from "@/lib/guide-nav";
import { cn } from "@/lib/utils";

function Links({ active, onPick }: { active: string; onPick?: () => void }) {
  return (
    <div className="grid gap-6">
      {GUIDE.map((section) => (
        <div key={section.title}>
          <p className="mb-2 px-2.5 text-xs font-medium text-muted-foreground">{section.title}</p>
          <ul className="grid gap-0.5">
            {section.pages.map((page) => {
              const href = guideHref(page.slug);
              return (
                <li key={href}>
                  <Link
                    href={href}
                    onClick={onPick}
                    aria-current={active === href ? "page" : undefined}
                    className={cn(
                      "block rounded-lg px-2.5 py-1.5 text-sm transition-colors",
                      active === href ? "bg-foreground/[0.07] font-medium text-foreground" : "text-muted-foreground hover:text-foreground",
                    )}
                  >
                    {page.title}
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>
      ))}
    </div>
  );
}

/** Índice de la Guía: columna fija en escritorio, desplegable arriba en móvil. */
export function GuideSidebar() {
  const active = usePathname().replace(/\/$/, "") || "/guia";
  const [open, setOpen] = useState(false);
  const current = GUIDE_PAGES.find((p) => guideHref(p.slug) === active);

  return (
    <>
      <nav aria-label="Guía" className="sticky top-0 hidden max-h-dvh w-56 shrink-0 overflow-y-auto pt-2 pb-32 [scrollbar-width:none] lg:block">
        <Links active={active} />
      </nav>
      <div className="lg:hidden">
        <button
          type="button"
          onClick={() => setOpen(!open)}
          aria-expanded={open}
          className="flex w-full items-center justify-between rounded-xl bg-background px-4 py-3 text-sm"
        >
          <span>
            <span className="text-muted-foreground">Guía · </span>
            {current?.title ?? "Índice"}
          </span>
          <IconChevronDown className={cn("size-4 transition-transform", open && "rotate-180")} />
        </button>
        {open && (
          <nav aria-label="Guía" className="mt-1.5 rounded-xl bg-background p-3">
            <Links active={active} onPick={() => setOpen(false)} />
          </nav>
        )}
      </div>
    </>
  );
}
