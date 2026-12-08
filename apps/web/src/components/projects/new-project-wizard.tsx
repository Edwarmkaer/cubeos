"use client";

import { IconBox, IconCpu, IconPackage, IconPlus, IconUpload, IconX } from "@tabler/icons-react";
import { useMutation } from "convex/react";
import { AnimatePresence, motion } from "motion/react";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useRef, useState } from "react";

import { RequireAuth } from "@/components/auth/require-auth";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { KITS, kitBySlug } from "@/lib/kits";
import type { Kit } from "@/lib/kits";
import { BAUD_RATES, guessField } from "@/lib/telemetry/profile";
import { cn } from "@/lib/utils";
import { api } from "@convex/_generated/api";
import type { Id } from "@convex/_generated/dataModel";

type Channel = { key: string; label: string; unit: string; digits: number };

/** Atajos del catálogo de canales: nombres estándar con su etiqueta y unidad. */
const PRESETS: { label: string; keys: string[] }[] = [
  { label: "Temperatura", keys: ["temperature"] },
  { label: "Humedad", keys: ["humidity"] },
  { label: "Presión", keys: ["pressure"] },
  { label: "Altitud", keys: ["alt"] },
  { label: "Voltaje", keys: ["voltage"] },
  { label: "Orientación", keys: ["roll", "pitch", "yaw"] },
  { label: "GPS", keys: ["lat", "lon"] },
];

const STEPS = ["Punto de partida", "Representación", "Datos"] as const;
const UPLOAD_MAX_MB = 25;

type Start = "kit" | "scratch";
type Model = { kind: "none" } | { kind: "upload"; file: File };

function Option({
  icon: Icon,
  title,
  detail,
  selected,
  soon,
  onSelect,
}: {
  icon: typeof IconBox;
  title: string;
  detail: string;
  selected?: boolean;
  soon?: boolean;
  onSelect?: () => void;
}) {
  return (
    <button
      type="button"
      role="radio"
      aria-checked={!!selected}
      aria-disabled={soon}
      onClick={soon ? undefined : onSelect}
      className={cn(
        "relative flex flex-col items-start rounded-xl p-5 text-left outline-none transition-colors focus-visible:ring-2 focus-visible:ring-ring/40",
        selected ? "bg-secondary ring-1 ring-[#b497cf]/40 ring-inset" : "bg-background",
        soon ? "cursor-not-allowed opacity-50" : !selected && "hover:bg-secondary",
      )}
    >
      <Icon className="size-7 text-muted-foreground" stroke={1.5} />
      <span className="mt-6 font-medium">{title}</span>
      <span className="mt-1 text-sm text-muted-foreground">{detail}</span>
      {soon && <span className="absolute top-4 right-4 rounded-full bg-foreground/[0.06] px-2 py-0.5 text-xs text-muted-foreground">Pronto</span>}
    </button>
  );
}

function ChannelRow({ channel, onChange, onRemove }: { channel: Channel; onChange: (c: Channel) => void; onRemove: () => void }) {
  return (
    <div className="grid grid-cols-[minmax(0,1.2fr)_minmax(0,1.4fr)_5rem_2rem] items-center gap-2">
      <Input
        value={channel.key}
        placeholder="clave"
        aria-label="Clave del canal"
        className="h-9 font-mono"
        onChange={(e) => onChange({ ...channel, key: e.target.value.replace(/\s/g, "") })}
        onBlur={() => {
          if (!channel.key || channel.label) return;
          const g = guessField(channel.key);
          onChange({ ...channel, label: g.label, unit: channel.unit || g.unit, digits: g.digits });
        }}
      />
      <Input value={channel.label} placeholder="Etiqueta" aria-label="Etiqueta" className="h-9" onChange={(e) => onChange({ ...channel, label: e.target.value })} />
      <Input value={channel.unit} placeholder="Unidad" aria-label="Unidad" className="h-9" onChange={(e) => onChange({ ...channel, unit: e.target.value })} />
      <Button variant="ghost" size="icon" onClick={onRemove} aria-label="Quitar canal">
        <IconX className="size-4" />
      </Button>
    </div>
  );
}

function Wizard() {
  const router = useRouter();
  const create = useMutation(api.projects.create);
  const uploadUrl = useMutation(api.projects.generateUploadUrl);
  // `?kit=slug` (desde la ficha de un kit) empieza ya con el kit elegido.
  const preset = kitBySlug(useSearchParams().get("kit") ?? "");
  const [step, setStep] = useState(preset ? 2 : 0);
  const [start, setStart] = useState<Start>(preset ? "kit" : "scratch");
  const [kit, setKit] = useState<Kit | null>(preset ?? null);
  const [model, setModel] = useState<Model>({ kind: "none" });
  const [name, setName] = useState(preset?.name ?? "");
  const [channels, setChannels] = useState<Channel[]>(preset?.channels ?? []);
  const [baudRate, setBaudRate] = useState(preset?.baudRate ?? 115200);
  const fileInput = useRef<HTMLInputElement>(null);

  const chooseKit = (k: Kit) => {
    setKit(k);
    setName((n) => n || k.name);
    setChannels(k.channels);
    setBaudRate(k.baudRate);
    setStep(2);
  };
  const chooseFile = (file: File | undefined) => {
    if (!file) return;
    if (!/\.glb$/i.test(file.name)) return setError("El modelo debe ser un archivo .glb");
    if (file.size > UPLOAD_MAX_MB * 1024 * 1024) return setError(`El modelo pasa de ${UPLOAD_MAX_MB} MB`);
    setError(null);
    setModel({ kind: "upload", file });
    setStep(2);
  };
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const has = (key: string) => channels.some((c) => c.key === key);
  const addKeys = (keys: string[]) =>
    setChannels((cs) => [
      ...cs,
      ...keys.filter((k) => !cs.some((c) => c.key === k)).map((k) => {
        const g = guessField(k);
        return { key: k, label: g.label, unit: g.unit, digits: g.digits };
      }),
    ]);

  const submit = async () => {
    setBusy(true);
    setError(null);
    try {
      let projectModel: { kind: "none" } | { kind: "kit"; kitSlug: string } | { kind: "upload"; storageId: Id<"_storage"> } = { kind: "none" };
      if (start === "kit" && kit) projectModel = { kind: "kit", kitSlug: kit.slug };
      else if (model.kind === "upload") {
        const res = await fetch(await uploadUrl(), { method: "POST", headers: { "Content-Type": "model/gltf-binary" }, body: model.file });
        if (!res.ok) throw new Error("No se pudo subir el modelo");
        const { storageId } = (await res.json()) as { storageId: Id<"_storage"> };
        projectModel = { kind: "upload", storageId };
      }
      const id = await create({
        name,
        model: projectModel,
        channels: channels.filter((c) => c.key.trim()),
        connection: { protocol: "usb", baudRate },
      });
      router.push(`/p/${id}`);
    } catch (e) {
      setError(e instanceof Error ? e.message.replace(/^.*ConvexError: /, "").split("\n")[0] : "No se pudo crear el proyecto");
      setBusy(false);
    }
  };

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div className="mx-auto flex w-full max-w-3xl min-h-0 flex-1 flex-col">
        <ol className="flex gap-1.5" aria-label="Pasos">
          {STEPS.map((s, i) => (
            <li key={s} className="flex-1">
              <div className={cn("h-1 rounded-full transition-colors", i <= step ? "bg-[#b497cf]" : "bg-foreground/10")} />
              <p className={cn("mt-2 text-xs", i === step ? "text-foreground" : "text-muted-foreground")}>
                {i + 1} · {s}
              </p>
            </li>
          ))}
        </ol>

        <div className="mt-10 min-h-0 flex-1 overflow-y-auto [scrollbar-width:none]">
          <AnimatePresence mode="wait" initial={false}>
            <motion.div key={step} initial={{ opacity: 0, x: 12 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -12 }} transition={{ duration: 0.18 }}>
              {step === 0 && (
                <>
                  <h1 className="text-2xl font-medium">¿Cómo empiezas?</h1>
                  <div role="radiogroup" className="mt-6 grid gap-1.5 sm:grid-cols-2">
                    <Option
                      icon={IconPackage}
                      title="De la comunidad"
                      detail="Parte de un proyecto publicado: modelo, armado y canales listos."
                      selected={start === "kit"}
                      onSelect={() => {
                        setStart("kit");
                        setStep(1);
                      }}
                    />
                    <Option
                      icon={IconCpu}
                      title="Desde cero"
                      detail="Tu propia placa o robot, con o sin modelo 3D."
                      selected={start === "scratch"}
                      onSelect={() => {
                        setStart("scratch");
                        setKit(null);
                        setStep(1);
                      }}
                    />
                  </div>
                </>
              )}
              {step === 1 && start === "kit" && (
                <>
                  <h1 className="text-2xl font-medium">Elige un proyecto de la comunidad</h1>
                  <p className="mt-1 text-muted-foreground">Trae su modelo 3D, sus canales y, si lo tiene, el armado paso a paso.</p>
                  <div role="radiogroup" className="mt-6 grid gap-1.5 sm:grid-cols-3">
                    {KITS.map((k) => (
                      <Option
                        key={k.slug}
                        icon={IconPackage}
                        title={k.name}
                        detail={`${k.difficulty} · ${k.steps ? `${k.steps} pasos de armado` : "sin armado"}`}
                        selected={kit?.slug === k.slug}
                        onSelect={() => chooseKit(k)}
                      />
                    ))}
                  </div>
                </>
              )}
              {step === 1 && start === "scratch" && (
                <>
                  <h1 className="text-2xl font-medium">¿Cómo se verá en 3D?</h1>
                  <p className="mt-1 text-muted-foreground">Puedes cambiarlo después.</p>
                  <div role="radiogroup" className="mt-6 grid gap-1.5 sm:grid-cols-3">
                    <Option
                      icon={IconUpload}
                      title="Subir mi modelo"
                      detail={model.kind === "upload" ? model.file.name : `Un archivo .glb de hasta ${UPLOAD_MAX_MB} MB.`}
                      selected={model.kind === "upload"}
                      onSelect={() => fileInput.current?.click()}
                    />
                    <Option icon={IconCpu} title="Placa genérica" detail="ESP32, Arduino, Pico…" soon />
                    <Option
                      icon={IconBox}
                      title="Sin modelo"
                      detail="El tablero no tendrá bloque 3D."
                      selected={model.kind === "none"}
                      onSelect={() => {
                        setModel({ kind: "none" });
                        setStep(2);
                      }}
                    />
                  </div>
                  <input
                    ref={fileInput}
                    type="file"
                    accept=".glb,model/gltf-binary"
                    className="hidden"
                    onChange={(e) => {
                      chooseFile(e.target.files?.[0]);
                      e.target.value = "";
                    }}
                  />
                  {error && <p className="mt-4 text-sm text-destructive">{error}</p>}
                </>
              )}
              {step === 2 && (
                <form
                  id="datos"
                  onSubmit={(e) => {
                    e.preventDefault();
                    void submit();
                  }}
                >
                  <h1 className="text-2xl font-medium">Tu proyecto</h1>
                  {kit && start === "kit" && <p className="mt-1 text-muted-foreground">A partir de {kit.name}. Sus canales ya están puestos.</p>}
                  <label className="mt-6 grid gap-1.5 text-sm">
                    <span className="text-muted-foreground">Nombre</span>
                    <Input value={name} onChange={(e) => setName(e.target.value)} placeholder="Estación meteorológica" required maxLength={60} autoFocus className="h-10 text-base" />
                  </label>

                  <div className="mt-8">
                    <p className="text-sm">Qué datos enviará tu placa</p>
                    <p className="mt-0.5 text-sm text-muted-foreground">Opcional. Si los defines, el tablero y el código de ejemplo salen con tus nombres; si no, se detectan al conectar.</p>
                    <div className="mt-3 flex flex-wrap gap-1.5">
                      {PRESETS.map((p) => {
                        const on = p.keys.every(has);
                        return (
                          <button
                            key={p.label}
                            type="button"
                            disabled={on}
                            onClick={() => addKeys(p.keys)}
                            className="flex h-8 items-center gap-1 rounded-full bg-foreground/[0.05] px-3 text-sm transition-colors hover:bg-foreground/[0.09] disabled:opacity-40"
                          >
                            <IconPlus className="size-3.5" stroke={2} />
                            {p.label}
                          </button>
                        );
                      })}
                    </div>
                    {channels.length > 0 && (
                      <div className="mt-4 grid gap-1.5">
                        {channels.map((c, i) => (
                          <ChannelRow
                            key={i}
                            channel={c}
                            onChange={(next) => setChannels((cs) => cs.map((x, j) => (j === i ? next : x)))}
                            onRemove={() => setChannels((cs) => cs.filter((_, j) => j !== i))}
                          />
                        ))}
                      </div>
                    )}
                    <Button type="button" variant="ghost" className="mt-2 text-muted-foreground" onClick={() => setChannels((cs) => [...cs, { key: "", label: "", unit: "", digits: 2 }])}>
                      <IconPlus className="size-4" />
                      Otro canal
                    </Button>
                  </div>

                  <div className="mt-8 flex flex-wrap items-end gap-6">
                    <div>
                      <p className="text-sm">Conexión</p>
                      <div className="mt-2 flex rounded-full bg-foreground/[0.04] p-1 text-sm">
                        <span className="rounded-full bg-foreground/[0.08] px-3.5 py-1.5 font-medium">USB</span>
                        <span className="px-3.5 py-1.5 text-muted-foreground/60" title="Pronto">
                          Bluetooth
                        </span>
                      </div>
                    </div>
                    <label className="grid gap-1.5 text-sm">
                      <span>Velocidad (baudios)</span>
                      <select
                        value={baudRate}
                        onChange={(e) => setBaudRate(Number(e.target.value))}
                        className="h-9 rounded-lg border border-input bg-input/30 px-2.5 text-sm outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
                      >
                        {BAUD_RATES.map((b) => (
                          <option key={b} value={b}>
                            {b}
                          </option>
                        ))}
                      </select>
                    </label>
                  </div>
                  {error && <p className="mt-4 text-sm text-destructive">{error}</p>}
                </form>
              )}
            </motion.div>
          </AnimatePresence>
        </div>

        <div className="mt-6 flex items-center justify-between border-t border-foreground/[0.06] pt-4">
          <Button variant="ghost" onClick={() => (step === 0 ? router.push("/proyectos") : setStep(step - 1))} disabled={busy}>
            {step === 0 ? "Cancelar" : "Atrás"}
          </Button>
          {step < 2 ? (
            <Button onClick={() => setStep(step + 1)} disabled={step === 1 && start === "kit" && !kit}>
              Siguiente
            </Button>
          ) : (
            <Button type="submit" form="datos" disabled={busy || !name.trim()}>
              {busy ? (model.kind === "upload" && start === "scratch" ? "Subiendo modelo…" : "Creando…") : "Crear proyecto"}
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}

export function NewProjectWizard() {
  return (
    <RequireAuth>
      <Suspense>
        <Wizard />
      </Suspense>
    </RequireAuth>
  );
}
