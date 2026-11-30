"use client";

import { motion } from "motion/react";
import { Maximize2, Minimize2 } from "lucide-react";

import { cn } from "@/lib/utils";

/**
 * Tarjeta del visor con el mismo acabado que la cápsula de la portada.
 * Al pulsarla se amplía; `stretch` hace clicable toda la tarjeta (no en el mapa, que se arrastra).
 */
export function Tile({
  title,
  children,
  focused = false,
  stretch = true,
  onToggle,
  className,
  style,
}: {
  title: string;
  children?: React.ReactNode;
  focused?: boolean;
  stretch?: boolean;
  onToggle?: () => void;
  className?: string;
  style?: React.CSSProperties;
}) {
  const Icon = focused ? Minimize2 : Maximize2;
  return (
    <motion.section
      layout
      transition={{ type: "spring", bounce: 0.12, duration: 0.45 }}
      style={style}
      className={cn(
        "relative flex min-h-0 min-w-0 flex-col overflow-hidden rounded-xl border bg-secondary/80 px-4 py-3 backdrop-blur-md transition-colors",
        focused ? "border-foreground/20" : "border-foreground/10 hover:border-foreground/20",
        className,
      )}
    >
      <motion.div layout="position" className="flex shrink-0 items-center gap-2">
        <h2 className="text-sm font-medium text-muted-foreground">{title}</h2>
        {onToggle && (
          <button
            type="button"
            onClick={onToggle}
            aria-pressed={focused}
            aria-label={focused ? `Reducir ${title}` : `Ampliar ${title}`}
            className={cn(
              "ml-auto grid size-6 place-items-center rounded-md text-muted-foreground outline-none transition-colors hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring",
              stretch && "after:absolute after:inset-0 after:rounded-xl after:content-['']",
            )}
          >
            <Icon className="size-3.5" />
          </button>
        )}
      </motion.div>
      <motion.div layout className={cn("mt-2 flex min-h-0 flex-1 flex-col", stretch && onToggle && "pointer-events-none")}>
        {children}
      </motion.div>
    </motion.section>
  );
}
