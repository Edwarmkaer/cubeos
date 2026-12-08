"use client";

import { Minimize2, X } from "lucide-react";
import { useRef } from "react";

import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

// Lo que se pulsa dentro del bloque y no debe ampliarlo: controles propios y lienzos que se arrastran.
const INTERACTIVE = "button, a, input, textarea, select, label, [role=slider], [role=radio], [role=tab], [data-no-toggle]";
const DRAG_PX = 5;

/**
 * Bloque del visor: pieza de un mosaico sin borde (entre bloques asoma el fondo).
 * Al pasar el cursor o ampliarse se aclara, como el ítem activo de la cápsula.
 * Con `onToggle`, un clic en cualquier parte del bloque lo amplía (Enter o Espacio con el teclado).
 * No cuenta si se pulsó un control, si se arrastró o si se seleccionó texto. Ampliado, solo se reduce
 * con el botón de achicar (o Escape, en el visor): así interactuar con el contenido no lo cierra.
 * En modo edición el contenido queda tapado (todo el bloque se arrastra) y aparece el botón de quitar.
 */
export function Tile({
  title,
  children,
  focused = false,
  editing = false,
  onToggle,
  onRemove,
  className,
}: {
  title: string;
  children?: React.ReactNode;
  focused?: boolean;
  editing?: boolean;
  onToggle?: () => void;
  onRemove?: () => void;
  className?: string;
}) {
  const down = useRef<{ x: number; y: number } | null>(null);
  const canToggle = onToggle && !editing;

  const onClick = (e: React.MouseEvent) => {
    if (!canToggle || focused) return;
    const start = down.current;
    down.current = null;
    if ((e.target as HTMLElement).closest(INTERACTIVE)) return;
    if (start && Math.hypot(e.clientX - start.x, e.clientY - start.y) > DRAG_PX) return;
    if (window.getSelection()?.toString()) return;
    onToggle();
  };

  return (
    <section
      aria-label={title}
      tabIndex={canToggle ? 0 : undefined}
      data-focused={focused || undefined}
      data-editing={editing || undefined}
      onPointerDown={canToggle ? (e) => (down.current = { x: e.clientX, y: e.clientY }) : undefined}
      onClick={canToggle ? onClick : undefined}
      onKeyDown={
        canToggle
          ? (e) => {
              if (focused || e.target !== e.currentTarget || (e.key !== "Enter" && e.key !== " ")) return;
              e.preventDefault();
              onToggle();
            }
          : undefined
      }
      className={cn(
        "group/tile relative flex size-full min-h-0 min-w-0 flex-col overflow-hidden rounded-xl px-4 py-3 outline-none transition-colors focus-visible:ring-2 focus-visible:ring-ring/40",
        focused || editing ? "bg-secondary" : "bg-background hover:bg-secondary",
        canToggle && !focused && "cursor-zoom-in",
        editing && "cursor-grab select-none ring-1 ring-[#b497cf]/25 ring-inset active:cursor-grabbing",
        className,
      )}
    >
      <div className="flex shrink-0 items-center gap-2">
        <h2 className="truncate text-sm font-medium text-muted-foreground">{title}</h2>
      </div>
      {canToggle && focused && (
        <Button size="icon" variant="ghost" onClick={onToggle} aria-label={`Achicar ${title}`} title="Achicar (Esc)" className="absolute top-1.5 right-2 z-20">
          <Minimize2 />
        </Button>
      )}
      <div className="mt-2 flex min-h-0 flex-1 flex-col">{children}</div>
      {editing && (
        <>
          {/* Tapa el contenido: en edición el bloque se mueve, no se usa. */}
          <div className="absolute inset-0 z-20" aria-hidden />
          {onRemove && (
            <Button
              size="icon"
              variant="ghost"
              onClick={onRemove}
              aria-label={`Quitar ${title}`}
              title="Quitar"
              className="tile-remove absolute top-1.5 right-2 z-30 cursor-pointer"
            >
              <X />
            </Button>
          )}
        </>
      )}
    </section>
  );
}
