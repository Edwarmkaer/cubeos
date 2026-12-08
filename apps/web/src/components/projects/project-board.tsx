"use client";

import { IconPlugConnected, IconPlugConnectedX, IconRefresh, IconUsb } from "@tabler/icons-react";
import { useMutation } from "convex/react";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";

import { RequireAuth } from "@/components/auth/require-auth";
import { ProjectLoading, ProjectMissing } from "@/components/projects/project-overview";
import { ProjectNav } from "@/components/projects/project-nav";
import { useProject } from "@/components/projects/use-project";
import type { Project } from "@/components/projects/use-project";
import { Button } from "@/components/ui/button";
import { VisorApp } from "@/components/visor/visor-app";
import { WAIT_HINT_MS, linkState, newChannels } from "@/lib/projects/connection";
import type { LinkState } from "@/lib/projects/connection";
import { modelUrl } from "@/lib/projects/model";
import { emptyProfile, mergeKeys } from "@/lib/telemetry/profile";
import { knownPort, serialSupported } from "@/lib/telemetry/serial";
import { useTelemetryStore } from "@/lib/telemetry/store";
import { addBlock, initialBoard } from "@/lib/visor/layout";
import type { Board } from "@/lib/visor/layout";
import { cn } from "@/lib/utils";
import { api } from "@convex/_generated/api";
import type { Doc } from "@convex/_generated/dataModel";

const SAVE_DELAY_MS = 600;
const LIVE_PING_MS = 60_000;

/** El perfil de telemetría sale del proyecto: sus canales y baudios. */
function useProjectProfile(project: Doc<"projects">) {
  const key = `${project._id}:${project.connection.baudRate}:${project.channels.map((c) => c.key).join(",")}`;
  useEffect(() => {
    const s = useTelemetryStore.getState();
    const base = mergeKeys({ ...emptyProfile(project.name), baudRate: project.connection.baudRate }, project.channels.map((c) => c.key));
    const declared = new Map(project.channels.map((c) => [c.key, c]));
    // Las claves que ya llegaron en esta sesión se conservan (siguen siendo «nuevas»).
    const arrived = s.source === "serial" ? s.profiles.serial.fields.filter((f) => !declared.has(f.key)) : [];
    s.setProfile("serial", {
      ...base,
      fields: [...base.fields.map((f) => ({ ...f, ...declared.get(f.key), visible: true })), ...arrived],
    });
    if (s.source !== "serial") void s.select("serial");
    // eslint-disable-next-line react-hooks/exhaustive-deps -- el perfil se rehace solo si cambian canales o baudios
  }, [key]);
  // Al salir del tablero se cierra la conexión: es de este proyecto.
  useEffect(() => () => void useTelemetryStore.getState().disconnect(), []);
}

/** Tablero local con guardado diferido en Convex (el usuario es el único que lo edita). */
function useProjectBoard(project: Doc<"projects">) {
  const save = useMutation(api.projects.saveBoard);
  const [board, setBoard] = useState<Board>(project.board);
  const timer = useRef<number | undefined>(undefined);
  const pending = useRef<Board | null>(null);

  useEffect(() => {
    const flush = () => {
      if (pending.current) void save({ id: project._id, board: pending.current });
      pending.current = null;
    };
    window.addEventListener("pagehide", flush);
    return () => {
      window.removeEventListener("pagehide", flush);
      window.clearTimeout(timer.current);
      flush();
    };
  }, [project._id, save]);

  const update = (next: Board) => {
    setBoard(next);
    pending.current = next;
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => {
      if (pending.current) void save({ id: project._id, board: pending.current });
      pending.current = null;
    }, SAVE_DELAY_MS);
  };
  const reset = () =>
    update(initialBoard({ hasModel: project.model.kind !== "none", channels: project.channels.map((c) => c.key) }));
  return { board, update, reset };
}

const noop = () => () => {};

function useLinkState(): LinkState {
  const status = useTelemetryStore((s) => s.status);
  const connectedAt = useTelemetryStore((s) => s.connectedAt);
  const lastReadingAt = useTelemetryStore((s) => s.readings.at(-1)?.t);
  const supported = useSyncExternalStore(noop, serialSupported, () => true);
  return linkState({ supported, status, connectedAt, lastReadingAt });
}

/** Marca el proyecto como «en vivo» con la primera lectura y luego cada minuto. */
function useMarkLive(project: Doc<"projects">, state: LinkState) {
  const markLive = useMutation(api.projects.markLive);
  useEffect(() => {
    if (state !== "live") return;
    void markLive({ id: project._id });
    const t = window.setInterval(() => void markLive({ id: project._id }), LIVE_PING_MS);
    return () => window.clearInterval(t);
  }, [state, project._id, markLive]);
}

const LABEL: Record<LinkState, string> = {
  unsupported: "Sin Web Serial",
  idle: "Sin conexión",
  connecting: "Conectando",
  waiting: "Esperando datos",
  live: "En vivo",
  lost: "Conexión perdida",
};

/** Conexión del proyecto en la cabecera: estado y la acción que toca. */
function Connection({ state, baudRate }: { state: LinkState; baudRate: number }) {
  const connect = useTelemetryStore((s) => s.connect);
  const disconnect = useTelemetryStore((s) => s.disconnect);
  const [remembered, setRemembered] = useState(false);
  useEffect(() => {
    if (state === "idle" || state === "lost") void knownPort().then((p) => setRemembered(!!p));
  }, [state]);

  const dot = state === "live" ? "bg-emerald-400" : state === "waiting" || state === "connecting" ? "bg-amber-300 animate-pulse" : state === "lost" ? "bg-red-400" : "bg-muted-foreground/40";

  return (
    <div className="flex items-center gap-1 rounded-full bg-foreground/[0.04] p-1 pl-3.5" data-link={state}>
      <span className={cn("size-2 shrink-0 rounded-full", dot)} aria-hidden />
      <span className="mr-1.5 ml-1 text-sm whitespace-nowrap" role="status">
        {LABEL[state]}
        {(state === "waiting" || state === "live") && <span className="ml-1.5 text-muted-foreground tabular-nums">· {baudRate}</span>}
      </span>
      {(state === "idle" || state === "lost") && remembered && (
        <Button size="sm" className="rounded-full" onClick={() => void connect("serial", { reuse: true })}>
          <IconRefresh />
          Reconectar
        </Button>
      )}
      {(state === "idle" || state === "lost") && (
        <Button
          size="sm"
          variant={remembered ? "ghost" : "default"}
          className="rounded-full"
          onClick={() => void connect("serial")}
          title={remembered ? "Elegir otro puerto" : undefined}
        >
          <IconUsb />
          {remembered ? "Otro puerto" : "Conectar"}
        </Button>
      )}
      {(state === "waiting" || state === "live") && (
        <Button size="sm" variant="ghost" className="rounded-full" onClick={() => void disconnect()}>
          <IconPlugConnectedX />
          Desconectar
        </Button>
      )}
    </div>
  );
}

/** true cuando la conexión lleva más de WAIT_HINT_MS esperando datos. */
function useLate(waiting: boolean) {
  const since = useTelemetryStore((s) => s.connectedAt);
  const [now, setNow] = useState(0);
  useEffect(() => {
    if (!waiting || since === null) return;
    const t = window.setTimeout(() => setNow(Date.now()), Math.max(since + WAIT_HINT_MS - Date.now(), 0));
    return () => window.clearTimeout(t);
  }, [waiting, since]);
  return waiting && since !== null && now - since >= WAIT_HINT_MS;
}

/** Lo que muestra el Monitor antes de la primera línea, según el estado de la conexión. */
function MonitorEmpty({ state, baudRate }: { state: LinkState; baudRate: number }) {
  const error = useTelemetryStore((s) => s.error);
  const lines = useTelemetryStore((s) => s.lineCount);
  const late = useLate(state === "waiting");

  const text: Record<LinkState, [string, string]> = {
    unsupported: ["Tu navegador no puede conectar por USB", "Abre CubeOS en Chrome o Edge de escritorio."],
    idle: ["Conecta tu placa", "Usa «Conectar» arriba. Aquí verás cada línea que envíe."],
    connecting: ["Conectando…", "Elige el puerto de tu placa en la ventana del navegador."],
    waiting: [
      "Esperando datos",
      late
        ? lines > 0
          ? "Llegan líneas pero ninguna es una lectura válida. Revisa el formato en la pestaña Código."
          : `Nada todavía. Revisa que la placa use ${baudRate} baudios y que imprima una línea por lectura.`
        : "La placa está conectada.",
    ],
    live: ["", ""],
    lost: ["Conexión perdida", error ?? "La placa se desconectó. Tus datos y el tablero siguen aquí."],
  };
  const [title, detail] = text[state];
  return (
    <div className="grid h-full place-items-center p-6 text-center">
      <div className="max-w-xs">
        <IconPlugConnected className="mx-auto mb-3 size-6 text-muted-foreground/60" />
        <p className="font-medium">{title}</p>
        <p className="mt-1 text-sm text-muted-foreground">{detail}</p>
      </div>
    </div>
  );
}

/** «Llegaron N canales nuevos · Añadir»: los guarda en el proyecto y les crea un bloque Valor. */
function NewChannels({ project, board, onBoard }: { project: Doc<"projects">; board: Board; onBoard: (b: Board) => void }) {
  const addChannels = useMutation(api.projects.addChannels);
  const fields = useTelemetryStore((s) => s.profiles.serial.fields);
  const [dismissed, setDismissed] = useState<string[]>([]);
  const fresh = newChannels(project.channels.map((c) => c.key), fields.map((f) => f.key)).filter((k) => !dismissed.includes(k));
  if (!fresh.length) return null;

  const add = () => {
    const chosen = fields.filter((f) => fresh.includes(f.key));
    void addChannels({ id: project._id, channels: chosen.map(({ key, label, unit, digits }) => ({ key, label, unit, digits })) });
    onBoard(fresh.reduce((b, key) => addBlock(b, "value", key), board));
  };
  return (
    <div role="status" className="mb-3 flex shrink-0 flex-wrap items-center gap-x-3 gap-y-1 rounded-xl bg-[#b497cf]/10 px-4 py-2 text-sm">
      <span>
        {fresh.length === 1 ? "Llegó un canal nuevo" : `Llegaron ${fresh.length} canales nuevos`}:{" "}
        <span className="font-mono text-muted-foreground">{fresh.join(", ")}</span>
      </span>
      <span className="ml-auto flex gap-1">
        <Button size="sm" variant="ghost" onClick={() => setDismissed((d) => [...d, ...fresh])}>
          Ahora no
        </Button>
        <Button size="sm" onClick={add}>
          Añadir
        </Button>
      </span>
    </div>
  );
}

function Loaded({ project }: { project: Project }) {
  useProjectProfile(project);
  const { board, update, reset } = useProjectBoard(project);
  const state = useLinkState();
  useMarkLive(project, state);
  const baud = project.connection.baudRate;

  return (
    <VisorApp
      header={
        <ProjectNav
          id={project._id}
          name={project.name}
          model={project.model}
          actions={<Connection state={state} baudRate={baud} />}
        />
      }
      notice={<NewChannels project={project} board={board} onBoard={update} />}
      board={board}
      onBoard={update}
      onReset={reset}
      modelUrl={modelUrl(project.model, project.modelFileUrl)}
      empty={<MonitorEmpty state={state} baudRate={baud} />}
    />
  );
}

function Page() {
  const project = useProject();
  if (project === undefined) return <ProjectLoading />;
  if (project === null) return <ProjectMissing />;
  return <Loaded key={project._id} project={project} />;
}

/** Tablero del proyecto (docs/specs/proyectos.md §4.6). */
export function ProjectBoard() {
  return (
    <RequireAuth>
      <Page />
    </RequireAuth>
  );
}
