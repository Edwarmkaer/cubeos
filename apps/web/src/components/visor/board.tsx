"use client";

import { Check, LayoutGrid, Plus, RotateCcw } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import ReactGridLayout from "react-grid-layout";
import "react-grid-layout/css/styles.css";

import { Button } from "@/components/ui/button";
import { ChartBlock, ValueBlock, useField } from "@/components/visor/channel-blocks";
import { Tile } from "@/components/visor/tile";
import { useBoardStore } from "@/lib/visor/board-store";
import { COLS, REMOVABLE, ROWS, SIZES, addBlock, readingOrder, removeBlock, withLayout } from "@/lib/visor/layout";
import type { Block, BlockKind, Board as BoardData } from "@/lib/visor/layout";
import { useTelemetryStore } from "@/lib/telemetry/store";
import { cn } from "@/lib/utils";

const GAP = 6;

/** Ancho y alto del área del tablero, para que 12 filas llenen la pantalla. */
function useSize() {
  const ref = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState({ w: 0, h: 0 });
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const ro = new ResizeObserver(([e]) => setSize({ w: e.contentRect.width, h: e.contentRect.height }));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  return { ref, ...size };
}

function BlockTitle({ block, children }: { block: Block; children: (title: string) => React.ReactNode }) {
  const field = useField(block.channel ?? "");
  const base = block.kind === "monitor" ? "Monitor" : block.kind === "model" ? "Modelo" : field.label;
  return <>{children(base)}</>;
}

/**
 * Tablero del visor: bloques en una rejilla de 12 columnas. Fuera de edición es un mosaico fijo
 * (clic amplía un bloque). En edición los bloques se arrastran, se redimensionan desde la esquina,
 * se quitan y se añaden desde el catálogo. El dueño del tablero (el proyecto) lo guarda.
 */
export function Board({
  wide,
  board,
  onChange,
  onReset,
  canAddModel,
  render,
}: {
  wide: boolean;
  board: BoardData;
  onChange: (board: BoardData) => void;
  /** Tablero con el que nació el proyecto, para «Restablecer». */
  onReset: () => void;
  /** Si el proyecto tiene representación 3D (si no, el catálogo no ofrece Modelo). */
  canAddModel: boolean;
  /** Contenido de los bloques fijos (monitor y modelo), que dependen de la vista. */
  render: (block: Block, focused: boolean) => React.ReactNode;
}) {
  const editing = useBoardStore((s) => s.editing);
  const setEditing = useBoardStore((s) => s.setEditing);
  const [focus, setFocus] = useState<string | null>(null);
  const { ref, w, h } = useSize();

  // Al salir del tablero, la edición no se queda abierta para la próxima vez.
  useEffect(() => () => setEditing(false), [setEditing]);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setFocus(null);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);
  // Al añadir un bloque, el tablero baja hasta él (puede quedar fuera de la pantalla).
  const count = board.blocks.length;
  const prevCount = useRef(count);
  useEffect(() => {
    if (count > prevCount.current) {
      const id = board.blocks.at(-1)?.id;
      const el = id ? ref.current?.querySelector(`[data-block="${CSS.escape(id)}"]`) : null;
      window.setTimeout(() => el?.scrollIntoView({ behavior: "smooth", block: "nearest" }), 250);
    }
    prevCount.current = count;
  }, [count, board.blocks, ref]);
  // Ampliado un bloque no se edita; si se borra el bloque ampliado, se vuelve al mosaico.
  const focused = editing || !board.blocks.some((b) => b.id === focus) ? null : focus;

  const tile = (block: Block) => (
    <BlockTitle block={block}>
      {(title) => (
        <Tile
          title={title}
          focused={focused === block.id}
          editing={editing}
          onToggle={() => setFocus((f) => (f === block.id ? null : block.id))}
          onRemove={REMOVABLE(block) ? () => onChange(removeBlock(board, block.id)) : undefined}
        >
          {block.kind === "value" ? (
            <ValueBlock channel={block.channel ?? ""} />
          ) : block.kind === "chart" ? (
            <ChartBlock channel={block.channel ?? ""} />
          ) : (
            render(block, focused === block.id)
          )}
        </Tile>
      )}
    </BlockTitle>
  );

  const rowHeight = Math.max((h - GAP * (ROWS - 1)) / ROWS, 8);
  const sizes = new Map(board.blocks.map((b) => [b.id, SIZES[b.kind]]));
  const layout = board.layout.map((c) => ({ ...c, minW: sizes.get(c.i)?.minW, minH: sizes.get(c.i)?.minH }));

  return (
    <>
      <div
        ref={ref}
        style={{ "--board-h": `${h}px` } as React.CSSProperties}
        className={cn("relative min-h-0 flex-1", focused ? "overflow-hidden" : "overflow-y-auto overflow-x-hidden [scrollbar-width:none]")}
      >
        {wide ? (
          w > 0 && (
            <ReactGridLayout
              width={w}
              layout={layout}
              gridConfig={{ cols: COLS, rowHeight, margin: [GAP, GAP], containerPadding: [0, 0] }}
              dragConfig={{ enabled: editing, cancel: ".tile-remove", threshold: 4 }}
              resizeConfig={{ enabled: editing, handles: ["se"] }}
              onLayoutChange={(next) => {
                if (!editing) return;
                const updated = withLayout(board, next);
                if (JSON.stringify(updated.layout) !== JSON.stringify(board.layout)) onChange(updated);
              }}
              className={cn("visor-board", editing && "is-editing")}
            >
              {board.blocks.map((block) => (
                <div
                  key={block.id}
                  data-block={block.id}
                  className={cn(
                    focused === block.id && "!absolute !top-0 !left-0 z-20 !h-[var(--board-h)] !w-full !transform-none",
                    focused && focused !== block.id && "invisible",
                  )}
                >
                  {tile(block)}
                </div>
              ))}
            </ReactGridLayout>
          )
        ) : (
          // Móvil: los bloques se apilan en orden de lectura; no se edita.
          <div className="flex h-full flex-col gap-1.5">
            {readingOrder(board).map((block) => (
              <div
                key={block.id}
                className={cn(
                  "shrink-0",
                  focused === block.id ? "h-full" : block.kind === "model" ? "h-[50dvh]" : block.kind === "monitor" ? "h-[40dvh]" : "h-36",
                  focused && focused !== block.id && "hidden",
                )}
              >
                {tile(block)}
              </div>
            ))}
          </div>
        )}
      </div>
      {wide && (
        <EditBar
          hasModel={!canAddModel || board.blocks.some((b) => b.kind === "model")}
          onAdd={(kind, channel) => onChange(addBlock(board, kind, channel))}
          onReset={onReset}
        />
      )}
    </>
  );
}

const CATALOG: { kind: BlockKind; label: string }[] = [
  { kind: "value", label: "Valor" },
  { kind: "chart", label: "Gráfica" },
];

/** Botón de organizar (junto a la cápsula) y, en edición, añadir, restablecer y listo. */
function EditBar({
  hasModel,
  onAdd,
  onReset,
}: {
  hasModel: boolean;
  onAdd: (kind: BlockKind, channel?: string) => void;
  onReset: () => void;
}) {
  const fields = useTelemetryStore((s) => s.profiles[s.source].fields);
  const editing = useBoardStore((s) => s.editing);
  const setEditing = useBoardStore((s) => s.setEditing);
  const [open, setOpen] = useState(false);
  const menu = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onDown = (e: PointerEvent) => !menu.current?.contains(e.target as Node) && setOpen(false);
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("pointerdown", onDown);
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("pointerdown", onDown);
      window.removeEventListener("keydown", onKey);
    };
  }, [open]);

  const choose = (kind: BlockKind, channel?: string) => {
    onAdd(kind, channel);
    setOpen(false);
  };

  return (
    <div ref={menu} className="fixed right-6 bottom-4 z-30 md:right-10 md:bottom-6 lg:right-14">
      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: 6, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 6, scale: 0.98 }}
            transition={{ duration: 0.15 }}
            className="absolute right-0 bottom-full mb-2 max-h-[60dvh] w-72 origin-bottom-right overflow-y-auto rounded-xl bg-secondary p-1.5 shadow-2xl shadow-black/40 [scrollbar-width:none]"
            role="menu"
          >
            {!hasModel && (
              <MenuItem onClick={() => choose("model")}>Modelo</MenuItem>
            )}
            {CATALOG.map(({ kind, label }) => (
              <div key={kind} className="py-1">
                <p className="px-2.5 pt-1 pb-1.5 text-xs text-muted-foreground">{label}</p>
                {fields.length ? (
                  fields.map((f) => (
                    <MenuItem key={f.key} onClick={() => choose(kind, f.key)}>
                      <span className="truncate">{f.label}</span>
                      <span className="ml-auto shrink-0 font-mono text-xs text-muted-foreground">{f.key}</span>
                    </MenuItem>
                  ))
                ) : (
                  <p className="px-2.5 pb-1 text-sm text-muted-foreground/60">Aún no hay canales: declara alguno o conecta la placa</p>
                )}
              </div>
            ))}
          </motion.div>
        )}
      </AnimatePresence>
      <div className="flex items-center gap-1 rounded-xl bg-secondary/80 p-1 backdrop-blur">
        {editing ? (
          <>
            <Button variant="ghost" size="icon" onClick={() => setOpen((o) => !o)} aria-label="Añadir bloque" title="Añadir bloque" aria-expanded={open}>
              <Plus />
            </Button>
            <Button variant="ghost" size="icon" onClick={onReset} aria-label="Restablecer" title="Restablecer">
              <RotateCcw />
            </Button>
            <Button
              variant="ghost"
              onClick={() => {
                setOpen(false);
                setEditing(false);
              }}
            >
              <Check />
              Listo
            </Button>
          </>
        ) : (
          <Button variant="ghost" size="icon" onClick={() => setEditing(true)} aria-label="Organizar bloques" title="Organizar bloques">
            <LayoutGrid />
          </Button>
        )}
      </div>
    </div>
  );
}

function MenuItem({ children, onClick }: { children: React.ReactNode; onClick: () => void }) {
  return (
    <button
      type="button"
      role="menuitem"
      onClick={onClick}
      className="flex w-full items-center gap-3 rounded-lg px-2.5 py-1.5 text-left text-sm outline-none transition-colors hover:bg-foreground/[0.06] focus-visible:bg-foreground/[0.06]"
    >
      {children}
    </button>
  );
}
