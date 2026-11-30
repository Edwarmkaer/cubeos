"use client";

import Link from "next/link";
import { useEffect, useState, useSyncExternalStore } from "react";
import { LayoutGroup, MotionConfig } from "motion/react";

import { AppShell } from "@/components/app-shell";
import { CubeLoader } from "@/components/cube-loader";
import PixelBlast from "@/components/vendor/pixel-blast/PixelBlast";
import { AttitudeCube } from "@/components/visor/attitude-cube";
import { OrientationChart } from "@/components/visor/orientation-chart";
import { Sparkline, formatValue } from "@/components/visor/sparkline";
import { TelemetryMap } from "@/components/visor/telemetry-map";
import { Tile } from "@/components/visor/tile";
import type { FieldConfig } from "@/lib/telemetry/profile";
import { useTelemetryStore } from "@/lib/telemetry/store";
import { useSource } from "@/lib/telemetry/use-source";
import { cn } from "@/lib/utils";
import { planGrid } from "@/lib/visor-layout";

const WIDE = "(min-width: 768px)";
function useWide() {
  return useSyncExternalStore(
    (cb) => {
      const mq = window.matchMedia(WIDE);
      mq.addEventListener("change", cb);
      return () => mq.removeEventListener("change", cb);
    },
    () => window.matchMedia(WIDE).matches,
    () => true,
  );
}

function Empty() {
  const status = useTelemetryStore((s) => s.status);
  const error = useTelemetryStore((s) => s.error);
  return (
    <div className="grid h-full place-items-center rounded-xl border border-foreground/10 bg-secondary/80 p-6 text-center">
      <div className="max-w-sm">
        <p className="text-lg font-medium">{status === "live" || status === "connecting" ? "Esperando datos…" : "Sin fuente conectada"}</p>
        <p className="mt-2 text-sm text-muted-foreground">
          {error ?? (status === "live" ? "La placa está conectada pero aún no envía líneas válidas." : "Conecta una placa por USB o usa la DEMO.")}
        </p>
        <Link href="/conectar" className="mt-4 inline-block underline underline-offset-4">
          Ir a Conectar
        </Link>
      </div>
    </div>
  );
}

function MetricBody({ field, value, values, mode }: { field: FieldConfig; value: number; values: number[]; mode: "focus" | "rail" | "grid" }) {
  const reading = (
    <p className={cn("font-mono tracking-tight tabular-nums", mode === "focus" ? "text-6xl" : mode === "rail" ? "text-xl" : "text-2xl")}>
      {formatValue(value, field.digits)}
      {field.unit && <span className={cn("ml-1 text-muted-foreground", mode === "focus" ? "text-2xl" : "text-sm")}>{field.unit}</span>}
    </p>
  );
  if (mode !== "focus") {
    return (
      <>
        {reading}
        <Sparkline className="mt-auto h-10 min-h-0 w-full shrink text-foreground/50" values={values} />
      </>
    );
  }
  const min = Math.min(...values);
  const max = Math.max(...values);
  const avg = values.reduce((a, b) => a + b, 0) / values.length;
  return (
    <>
      <div className="flex flex-wrap items-end gap-x-10 gap-y-3">
        {reading}
        <dl className="flex gap-8 pb-2 font-mono text-sm tabular-nums">
          {[["mín", min], ["máx", max], ["prom", avg]].map(([label, v]) => (
            <div key={label as string}>
              <dt className="text-xs text-muted-foreground">{label}</dt>
              <dd>{formatValue(v as number, field.digits)}</dd>
            </div>
          ))}
        </dl>
      </div>
      <div className="relative mt-6 flex min-h-0 flex-1 border-l border-b border-foreground/10">
        <span className="absolute -top-2 left-2 font-mono text-xs text-muted-foreground">{formatValue(max, field.digits)}</span>
        <span className="absolute bottom-1 left-2 font-mono text-xs text-muted-foreground">{formatValue(min, field.digits)}</span>
        <Sparkline className="h-full min-h-0 w-full text-[var(--chart-roll)]" values={values} />
      </div>
    </>
  );
}

// La pantalla de carga se queda al menos un instante (sin parpadeo) y nunca más que el tope.
const LOADER_MIN_MS = 700;
const LOADER_MAX_MS = 4000;
function useLoading(hasData: boolean) {
  const [minDone, setMinDone] = useState(false);
  const [maxDone, setMaxDone] = useState(false);
  useEffect(() => {
    const a = window.setTimeout(() => setMinDone(true), LOADER_MIN_MS);
    const b = window.setTimeout(() => setMaxDone(true), LOADER_MAX_MS);
    return () => {
      window.clearTimeout(a);
      window.clearTimeout(b);
    };
  }, []);
  return !maxDone && !(minDone && hasData);
}

export function VisorApp() {
  useSource();
  const wide = useWide();
  const [focusRaw, setFocus] = useState<string | null>(null);
  const readings = useTelemetryStore((s) => s.readings);
  const profile = useTelemetryStore((s) => s.profiles[s.source]);
  const latest = readings.at(-1);
  const loading = useLoading(Boolean(latest));

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setFocus(null);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const series = (key: string) => readings.map((r) => r.values[key]).filter((v): v is number => v !== undefined);
  const att = profile.attitude;
  const gps = profile.gps;
  const attValue = att && latest && [att.roll, att.pitch, att.yaw].every((k) => k in latest.values)
    ? { roll: latest.values[att.roll], pitch: latest.values[att.pitch], yaw: latest.values[att.yaw] }
    : null;
  const attHistory = att
    ? readings.filter((r) => att.roll in r.values).map((r) => ({ roll: r.values[att.roll], pitch: r.values[att.pitch] ?? 0, yaw: r.values[att.yaw] ?? 0 }))
    : [];
  const gpsSamples = gps
    ? readings.filter((r) => gps.lat in r.values && gps.lon in r.values).map((r) => ({ gps_lat: r.values[gps.lat], gps_lon: r.values[gps.lon] }))
    : [];
  // Los campos que ya dibujan la orientación o el mapa no se repiten como tarjetas.
  const shown = new Set([...(attValue && att ? [att.roll, att.pitch, att.yaw] : []), ...(gpsSamples.length && gps ? [gps.lat, gps.lon] : [])]);
  const metrics = profile.fields.filter((f) => f.visible && latest && f.key in latest.values && !shown.has(f.key));

  const big = [...(attValue ? ["att"] : []), ...(gpsSamples.length ? ["map"] : [])];
  const metricIds = metrics.map((f) => `f:${f.key}`);
  const focus = focusRaw && [...big, ...metricIds].includes(focusRaw) ? focusRaw : null;
  const plan = planGrid(big, metricIds, focus);
  const toggle = (id: string) => () => setFocus((f) => (f === id ? null : id));
  const modeOf = (id: string) => (focus === id ? "focus" : focus ? "rail" : "grid");

  // En pantallas anchas cada tarjeta se coloca en la rejilla; en móvil van apiladas y la enfocada crece.
  const place = (id: string, mobileHeight: string): { style?: React.CSSProperties; className: string } =>
    wide
      ? { style: { gridColumn: plan.cells[id].column, gridRow: plan.cells[id].row }, className: "" }
      : { className: cn("shrink-0", focus === id ? "h-[70dvh]" : mobileHeight) };

  return (
    <AppShell>
      <h1 className="sr-only">Visor de telemetría</h1>
      {/* Mismo suelo de píxeles que la portada, plano y más tenue para no competir con los datos. */}
      <div aria-hidden className="pointer-events-none fixed inset-0 -z-10 opacity-60">
        <PixelBlast pixelSize={2.5} patternDensity={0.7} glow={0.2} edgeFade={0.3} hoverEffect="none" intro={false} />
      </div>
      {/* Pantalla de carga de la portada: tapa el visor hasta que llegan los primeros datos. */}
      <div
        aria-hidden={!loading}
        className={cn(
          "fixed inset-0 z-40 grid place-items-center bg-well text-[#b497cf] transition-opacity duration-700 ease-out",
          !loading && "pointer-events-none opacity-0",
        )}
      >
        <CubeLoader label="Cargando el visor" />
      </div>
      <div className="min-h-0 flex-1">
        {!latest ? (
          <Empty />
        ) : (
          <MotionConfig reducedMotion="user">
            <LayoutGroup>
              <div
                className={wide ? "grid h-full gap-3" : "flex h-full flex-col gap-3 overflow-y-auto"}
                style={wide ? { gridTemplateColumns: plan.columns, gridTemplateRows: plan.rows } : undefined}
              >
                {attValue && (
                  <Tile title="Orientación" focused={focus === "att"} onToggle={toggle("att")} {...place("att", "h-80")}>
                    <div
                      className={cn(
                        "grid min-h-0 flex-1 grid-cols-1 gap-3",
                        modeOf("att") !== "rail" && "md:grid-cols-[minmax(0,1fr)_minmax(0,1.4fr)]",
                      )}
                    >
                      {modeOf("att") !== "rail" && <AttitudeCube {...attValue} large={focus === "att"} className="hidden md:grid" />}
                      <OrientationChart value={attValue} history={attHistory} compact={modeOf("att") === "rail"} />
                    </div>
                  </Tile>
                )}
                {gpsSamples.length > 0 && (
                  <Tile title="Posición" focused={focus === "map"} stretch={false} onToggle={toggle("map")} {...place("map", "h-80")}>
                    <TelemetryMap sample={gpsSamples.at(-1)!} history={gpsSamples} />
                    {modeOf("map") !== "rail" && (
                      <p className="mt-2 shrink-0 font-mono text-sm text-muted-foreground">
                        {formatValue(gpsSamples.at(-1)!.gps_lat, 5)}°, {formatValue(gpsSamples.at(-1)!.gps_lon, 5)}°
                      </p>
                    )}
                  </Tile>
                )}
                {metrics.map((f) => (
                  <Tile key={f.key} title={f.label} focused={focus === `f:${f.key}`} onToggle={toggle(`f:${f.key}`)} {...place(`f:${f.key}`, "h-36")}>
                    <MetricBody field={f} value={latest.values[f.key]} values={series(f.key)} mode={modeOf(`f:${f.key}`)} />
                  </Tile>
                ))}
              </div>
            </LayoutGroup>
          </MotionConfig>
        )}
      </div>
    </AppShell>
  );
}
