"use client";

import { useTelemetryStore } from "@/lib/telemetry/store";

/** Etiqueta, unidad y decimales del canal según el perfil del proyecto (o el propio nombre). */
export function useField(channel: string) {
  return useTelemetryStore((s) => s.profiles[s.source].fields.find((f) => f.key === channel)) ?? {
    key: channel,
    label: channel,
    unit: "",
    digits: 2,
    visible: true,
  };
}

function useLatest(channel: string) {
  return useTelemetryStore((s) => s.readings.at(-1)?.values[channel]);
}

/** Valor: la última lectura de un canal, grande. */
export function ValueBlock({ channel }: { channel: string }) {
  const field = useField(channel);
  const v = useLatest(channel);
  return (
    <div className="flex min-h-0 flex-1 items-center">
      <p className="font-mono text-4xl tabular-nums">
        {v === undefined ? <span className="text-muted-foreground/50">—</span> : v.toFixed(field.digits)}
        {field.unit && <span className="ml-1.5 text-lg text-muted-foreground">{field.unit}</span>}
      </p>
    </div>
  );
}

/** Gráfica: las últimas lecturas de un canal como una línea, con el valor actual y el rango. */
export function ChartBlock({ channel }: { channel: string }) {
  const field = useField(channel);
  const readings = useTelemetryStore((s) => s.readings);
  const points = readings.flatMap((r) => (channel in r.values ? [r.values[channel]] : []));
  const last = points.at(-1);
  const min = Math.min(...points), max = Math.max(...points);
  const span = max - min || 1;
  const d = points.map((p, i) => `${i ? "L" : "M"}${(i / Math.max(points.length - 1, 1)) * 100},${100 - ((p - min) / span) * 100}`).join(" ");

  return (
    <div className="flex min-h-0 flex-1 flex-col gap-2">
      <p className="font-mono text-xl tabular-nums">
        {last === undefined ? <span className="text-muted-foreground/50">—</span> : last.toFixed(field.digits)}
        {field.unit && <span className="ml-1 text-sm text-muted-foreground">{field.unit}</span>}
      </p>
      <div className="relative min-h-0 flex-1">
        {points.length > 1 && (
          <>
            <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="absolute inset-0 size-full overflow-visible" aria-hidden>
              <path d={d} fill="none" stroke="var(--code-key)" strokeWidth="1.5" vectorEffect="non-scaling-stroke" strokeLinejoin="round" />
            </svg>
            <span className="absolute top-0 right-0 font-mono text-[11px] text-muted-foreground tabular-nums">{max.toFixed(field.digits)}</span>
            <span className="absolute right-0 bottom-0 font-mono text-[11px] text-muted-foreground tabular-nums">{min.toFixed(field.digits)}</span>
          </>
        )}
      </div>
    </div>
  );
}
