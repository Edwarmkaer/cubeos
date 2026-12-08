"use client";

import { ArrowDown, Clock, Pause, Play, Trash2, Unplug } from "lucide-react";
import { motion } from "motion/react";
import { useEffect, useLayoutEffect, useRef, useState } from "react";

import { Button } from "@/components/ui/button";
import { Toggle } from "@/components/ui/toggle";
import { ConnectPicker } from "@/components/visor/connect-picker";
import { useTelemetryStore } from "@/lib/telemetry/store";
import { cn } from "@/lib/utils";

const MAX_LINES = 500;
type Line = { id: number; t: number; text: string };

/** Guarda las líneas crudas con su hora de llegada (el store solo conserva las últimas 30, sin hora). */
function useLineLog() {
  const [log, setLog] = useState<Line[]>([]);
  const [paused, setPaused] = useState(false);
  const pausedRef = useRef(paused);
  const pending = useRef<Line[]>([]);
  const nextId = useRef(0);

  useEffect(() => {
    pausedRef.current = paused;
    if (!paused && pending.current.length) {
      const flushed = pending.current;
      pending.current = [];
      setLog((l) => [...l, ...flushed].slice(-MAX_LINES));
    }
  }, [paused]);

  useEffect(
    () =>
      useTelemetryStore.subscribe((s, prev) => {
        if (s.lineCount === prev.lineCount) return;
        if (s.lineCount < prev.lineCount) return; // reconexión: empieza de cero en el store
        const fresh = s.lines.slice(-(s.lineCount - prev.lineCount));
        const lines = fresh.map((text) => ({ id: nextId.current++, t: Date.now(), text }));
        if (pausedRef.current) pending.current = [...pending.current, ...lines].slice(-MAX_LINES);
        else setLog((l) => [...l, ...lines].slice(-MAX_LINES));
      }),
    [],
  );

  const clear = () => {
    pending.current = [];
    setLog([]);
  };
  return { log, paused, setPaused, clear, pendingCount: () => pending.current.length };
}

// Resaltado de sintaxis para JSON, CSV y clave=valor, con los colores de un editor de código.
const TOKEN = /("(?:[^"\\]|\\.)*")(\s*:)?|\b(true|false|null)\b|([-+]?(?:\d+\.?\d*|\.\d+)(?:e[-+]?\d+)?)|([A-Za-z_][\w.\-]*)(\s*[=:])|([{}[\],;=:])/gi;
const C = {
  key: "text-[var(--code-key)]",
  number: "text-[var(--code-number)]",
  string: "text-[var(--code-string)]",
  literal: "text-[var(--code-literal)]",
  punct: "text-[var(--code-punct)]",
};
function Highlight({ text }: { text: string }) {
  const parts: React.ReactNode[] = [];
  let last = 0;
  for (const m of text.matchAll(TOKEN)) {
    const i = m.index ?? 0;
    if (i > last) parts.push(text.slice(last, i));
    const [whole, str, colon, literal, num, key, sep, punct] = m;
    if (str && colon) parts.push(<span key={i} className={C.key}>{str}</span>, <span key={`${i}c`} className={C.punct}>{colon}</span>);
    else if (str) parts.push(<span key={i} className={C.string}>{str}</span>);
    else if (literal) parts.push(<span key={i} className={C.literal}>{literal}</span>);
    else if (num) parts.push(<span key={i} className={C.number}>{num}</span>);
    else if (key) parts.push(<span key={i} className={C.key}>{key}</span>, <span key={`${i}s`} className={C.punct}>{sep}</span>);
    else if (punct) parts.push(<span key={i} className={cn(C.punct, /[,;]/.test(punct) && "mr-[0.4em]")}>{punct}</span>);
    else parts.push(whole);
    last = i + whole.length;
  }
  if (last < text.length) parts.push(text.slice(last));
  return <>{parts}</>;
}

const time = (t: number) => {
  const d = new Date(t);
  const p = (n: number, w = 2) => String(n).padStart(w, "0");
  return `${p(d.getHours())}:${p(d.getMinutes())}:${p(d.getSeconds())}.${p(d.getMilliseconds(), 3)}`;
};

/** Monitor serial: las líneas tal como llegan de la placa, una por lectura, con hora, pausa y seguimiento. */
export function SerialMonitor() {
  const status = useTelemetryStore((s) => s.status);
  const disconnect = useTelemetryStore((s) => s.disconnect);

  const { log, paused, setPaused, clear } = useLineLog();
  const [showTime, setShowTime] = useState(true);
  // Seguir: baja solo con cada línea nueva. Si el usuario sube, se desactiva.
  const [follow, setFollow] = useState(true);
  const scroller = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    const el = scroller.current;
    if (el && follow) el.scrollTop = el.scrollHeight;
  }, [log, follow]);

  const live = status === "live";

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      {/* Herramientas en la línea del título del bloque; sin datos no hacen falta. */}
      {(live || log.length > 0) && (
        <div className="absolute top-1.5 right-2 z-10 flex items-center gap-0.5 group-data-[focused]/tile:right-11 group-data-[editing]/tile:hidden">
          <Toggle pressed={follow} onPressedChange={setFollow} aria-label="Seguir las líneas nuevas" title="Seguir las líneas nuevas">
            <ArrowDown />
          </Toggle>
          <Toggle pressed={showTime} onPressedChange={setShowTime} aria-label="Mostrar hora" title="Mostrar hora">
            <Clock />
          </Toggle>
          <Button size="icon" variant="ghost" onClick={() => setPaused(!paused)} aria-label={paused ? "Reanudar" : "Pausar"} title={paused ? "Reanudar" : "Pausar"}>
            {paused ? <Play /> : <Pause />}
          </Button>
          <Button size="icon" variant="ghost" onClick={clear} aria-label="Limpiar" title="Limpiar">
            <Trash2 />
          </Button>
          {live && (
            <Button size="icon" variant="ghost" onClick={() => void disconnect()} aria-label="Desconectar" title="Desconectar">
              <Unplug />
            </Button>
          )}
        </div>
      )}

      <div className="relative min-h-0 flex-1">
        {!live && log.length === 0 ? (
          <ConnectPicker />
        ) : (
          <div
            ref={scroller}
            onScroll={(e) => {
              const el = e.currentTarget;
              if (follow && el.scrollHeight - el.scrollTop - el.clientHeight > 24) setFollow(false);
            }}
            className="h-full overflow-auto overscroll-contain py-2 font-mono text-sm leading-7 [mask-image:linear-gradient(to_bottom,transparent,black_12px,black_calc(100%-12px),transparent)] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
            role="log"
            aria-live="off"
          >
            {log.map((l) => (
              <motion.div
                key={l.id}
                initial={{ opacity: 0, backgroundColor: "rgb(180 151 207 / 0.10)" }}
                animate={{ opacity: 1, backgroundColor: "rgb(180 151 207 / 0)" }}
                transition={{ opacity: { duration: 0.15 }, backgroundColor: { duration: 1.2, ease: "easeOut" } }}
                className="flex w-max min-w-full gap-5 rounded-md px-2 hover:!bg-foreground/[0.04]"
              >
                {showTime && <span className="shrink-0 text-[var(--code-time)] tabular-nums select-none">{time(l.t)}</span>}
                <span className="whitespace-pre">
                  <Highlight text={l.text} />
                </span>
              </motion.div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
