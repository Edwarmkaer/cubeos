"use client";

// Cápsula de navegación inferior, la misma en todo el sitio: enlaces de página con iconos. El nombre
// sale al lado del icono del enlace bajo el cursor, el foco o la página actual (en la portada no hay
// ninguna). Basada en "NotchNav" de Jatin Yadav en 21st.dev, ya sin la muesca.
import Link from "next/link";
import { type ComponentType, useRef, useState } from "react";

import { cn } from "@/lib/utils";

export type CapsuleNavItem = { href: string; label: string; icon: ComponentType<{ className?: string; stroke?: number }> };

export function CapsuleNav({
  items,
  activeHref,
  className,
}: {
  items: readonly CapsuleNavItem[];
  activeHref?: string;
  className?: string;
}) {
  const links = useRef<(HTMLAnchorElement | null)[]>([]);
  const [hover, setHover] = useState<number | null>(null);
  const activeIndex = items.findIndex((item) => item.href === activeHref);
  const index = hover ?? (activeIndex >= 0 ? activeIndex : null);
  const focusAt = (i: number) => links.current[(i + items.length) % items.length]?.focus();

  return (
    <nav aria-label="Principal" className={cn("flex justify-center", className)}>
      <div
        onPointerLeave={() => setHover(null)}
        className="rounded-xl border border-foreground/10 bg-secondary/80 text-foreground backdrop-blur-md"
      >
        <ul
          className="flex items-center justify-center gap-1 p-1.5"
          onKeyDown={(e) => {
            const at = links.current.findIndex((l) => l === document.activeElement);
            if (e.key === "ArrowRight") focusAt(at + 1);
            else if (e.key === "ArrowLeft") focusAt(at - 1);
            else if (e.key === "Home") focusAt(0);
            else if (e.key === "End") focusAt(items.length - 1);
            else return;
            e.preventDefault();
          }}
        >
          {items.map((item, i) => {
            const open = index === i;
            const Icon = item.icon;
            return (
              <li key={item.href}>
                <Link
                  ref={(el) => {
                    links.current[i] = el;
                  }}
                  href={item.href}
                  aria-current={i === activeIndex ? "page" : undefined}
                  onPointerEnter={() => setHover(i)}
                  onFocus={() => setHover(i)}
                  onBlur={() => setHover(null)}
                  className={cn(
                    "relative flex items-center rounded-lg px-3 py-2.5 text-[15px] font-medium outline-none transition-colors md:px-3.5",
                    "focus-visible:ring-2 focus-visible:ring-ring",
                    open ? "bg-foreground/[0.06] text-primary" : "text-foreground/70 hover:text-foreground",
                  )}
                >
                  <Icon aria-hidden className="size-5 shrink-0" stroke={1.75} />
                  {/* El nombre siempre está (es el nombre accesible); solo se pliega a ancho cero. */}
                  <span
                    className={cn(
                      "grid transition-[grid-template-columns,margin] duration-300 ease-[cubic-bezier(0.3,1.25,0.5,1)] motion-reduce:duration-0",
                      open ? "ml-2 grid-cols-[1fr]" : "ml-0 grid-cols-[0fr]",
                    )}
                  >
                    <span className="overflow-hidden whitespace-nowrap">{item.label}</span>
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
      </div>
    </nav>
  );
}
