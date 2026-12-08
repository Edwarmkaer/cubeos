"use client";

import { IconCheck, IconCopy, IconDownload } from "@tabler/icons-react";
import { useMutation } from "convex/react";
import { motion } from "motion/react";
import Link from "next/link";
import { useState } from "react";

import { RequireAuth } from "@/components/auth/require-auth";
import { ProjectLoading, ProjectMissing } from "@/components/projects/project-overview";
import { ProjectNav } from "@/components/projects/project-nav";
import { useProject } from "@/components/projects/use-project";
import type { Project } from "@/components/projects/use-project";
import { Button } from "@/components/ui/button";
import { checkLine, formatName } from "@/lib/projects/check-line";
import { TARGETS, firmware } from "@/lib/projects/firmware";
import type { Target } from "@/lib/projects/firmware";
import { cn } from "@/lib/utils";
import { api } from "@convex/_generated/api";

/** Código con los comentarios atenuados (no hace falta más resaltado para leerlo). */
function Code({ text }: { text: string }) {
  return (
    <pre className="min-h-0 flex-1 overflow-auto rounded-lg bg-well p-4 font-mono text-[13px] leading-6 [scrollbar-width:thin]">
      {text.split("\n").map((line, i) => (
        <div key={i} className={cn(/^\s*(\/\/|#)/.test(line) && "text-muted-foreground")}>
          {line || " "}
        </div>
      ))}
    </pre>
  );
}

function Firmware({ project }: { project: Project }) {
  const setCodeDone = useMutation(api.projects.setCodeDone);
  const [target, setTarget] = useState<Target>("arduino");
  const [copied, setCopied] = useState(false);
  const code = firmware(target, { name: project.name, channels: project.channels, baudRate: project.connection.baudRate });
  const file = TARGETS.find((t) => t.id === target)!.file;
  const done = () => !project.codeDone && void setCodeDone({ id: project._id, done: true });

  const copy = async () => {
    await navigator.clipboard.writeText(code);
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1500);
    done();
  };
  const download = () => {
    const url = URL.createObjectURL(new Blob([code], { type: "text/plain" }));
    const a = Object.assign(document.createElement("a"), { href: url, download: file });
    a.click();
    URL.revokeObjectURL(url);
    done();
  };

  return (
    <section className="flex min-h-[60dvh] flex-col rounded-xl bg-background p-5 lg:min-h-0">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div role="tablist" aria-label="Placa" className="flex rounded-full bg-foreground/[0.04] p-1">
          {TARGETS.map((t) => (
            <button
              key={t.id}
              type="button"
              role="tab"
              aria-selected={target === t.id}
              onClick={() => setTarget(t.id)}
              className={cn(
                "relative rounded-full px-3.5 py-1.5 text-sm font-medium outline-none transition-colors focus-visible:ring-2 focus-visible:ring-ring/40",
                target === t.id ? "text-foreground" : "text-muted-foreground hover:text-foreground",
              )}
            >
              {target === t.id && <motion.span layoutId="code-tab" className="absolute inset-0 rounded-full bg-foreground/[0.08]" transition={{ type: "spring", stiffness: 500, damping: 40 }} />}
              <span className="relative">{t.label}</span>
            </button>
          ))}
        </div>
        <div className="flex gap-1">
          <Button size="sm" variant="ghost" onClick={() => void copy()}>
            {copied ? <IconCheck /> : <IconCopy />}
            {copied ? "Copiado" : "Copiar"}
          </Button>
          <Button size="sm" variant="ghost" onClick={download}>
            <IconDownload />
            {file}
          </Button>
        </div>
      </div>
      <Code text={code} />
      <p className="mt-3 text-xs text-muted-foreground">
        {project.channels.length ? "Una función por canal: cambia cada 0 por la lectura de tu sensor." : "Tu proyecto aún no declara canales: el ejemplo envía uno llamado «valor»."}
      </p>
    </section>
  );
}

function TryLine({ project }: { project: Project }) {
  const [line, setLine] = useState("");
  const declared = project.channels.map((c) => c.key);
  const res = line.trim() ? checkLine(line, declared) : null;

  return (
    <div>
      <p className="font-medium">Probar formato</p>
      <p className="mt-0.5 text-sm text-muted-foreground">Pega una línea de tu monitor serie y mira qué entiende CubeOS.</p>
      <textarea
        value={line}
        onChange={(e) => setLine(e.target.value)}
        rows={2}
        spellCheck={false}
        placeholder={`{"${declared[0] ?? "valor"}": 21.5}`}
        aria-label="Línea del monitor serie"
        className="mt-3 w-full resize-none rounded-lg bg-well px-3 py-2 font-mono text-sm outline-none placeholder:text-muted-foreground/50 focus-visible:ring-2 focus-visible:ring-ring/40"
      />
      <div role="status" className="mt-2 min-h-12 text-sm">
        {res &&
          (res.ok ? (
            <div className="grid gap-1">
              <p>
                <span className="text-emerald-400">Válida</span> · {formatName(res.format)} · {Object.keys(res.values).length} {Object.keys(res.values).length === 1 ? "canal" : "canales"}
              </p>
              {res.known.length > 0 && <p className="text-muted-foreground">Reconocidos: <span className="font-mono text-foreground">{res.known.join(", ")}</span></p>}
              {res.extra.length > 0 && <p className="text-muted-foreground">Nuevos (se pueden añadir al conectar): <span className="font-mono text-foreground">{res.extra.join(", ")}</span></p>}
              {res.missing.length > 0 && <p className="text-muted-foreground">Faltan: <span className="font-mono text-amber-300">{res.missing.join(", ")}</span></p>}
              {res.format !== "json" && <p className="text-muted-foreground">Funciona, pero JSON es lo recomendado: nombra cada valor y admite objetos anidados.</p>}
            </div>
          ) : (
            <p className="text-amber-300">{res.reason}</p>
          ))}
      </div>
    </div>
  );
}

function Loaded({ project }: { project: Project }) {
  const baud = project.connection.baudRate;
  return (
    <>
      <ProjectNav id={project._id} name={project.name} model={project.model} />
      <div className="grid min-h-0 flex-1 gap-1.5 overflow-y-auto [scrollbar-width:none] lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:overflow-visible">
        <section className="flex flex-col gap-8 rounded-xl bg-background p-6 lg:overflow-y-auto lg:[scrollbar-width:none]">
          <div>
            <h1 className="text-2xl font-medium">Código de tu placa</h1>
            <ol className="mt-4 grid gap-3 text-sm">
              <li>
                <span className="font-mono text-[#b497cf]">1</span> · Una lectura por línea, terminada en salto de línea.
              </li>
              <li>
                <span className="font-mono text-[#b497cf]">2</span> · En JSON: <code className="rounded bg-well px-1.5 py-0.5 font-mono text-xs">{`{"${project.channels[0]?.key ?? "temperature"}": 21.5}`}</code>
              </li>
              <li>
                <span className="font-mono text-[#b497cf]">3</span> · A {baud} baudios. <code className="font-mono text-xs">roll</code>, <code className="font-mono text-xs">pitch</code> y <code className="font-mono text-xs">yaw</code> mueven el modelo 3D.
              </li>
            </ol>
            <Link href="/guia/formato" className="mt-4 inline-block text-sm text-muted-foreground underline-offset-4 hover:text-foreground hover:underline">
              Formato completo en la Guía
            </Link>
          </div>
          <TryLine project={project} />
        </section>
        <Firmware project={project} />
      </div>
    </>
  );
}

function Page() {
  const project = useProject();
  if (project === undefined) return <ProjectLoading />;
  if (project === null) return <ProjectMissing />;
  return <Loaded key={project._id} project={project} />;
}

/** Código del proyecto (docs/specs/proyectos.md §4.5). */
export function ProjectCode() {
  return (
    <RequireAuth>
      <Page />
    </RequireAuth>
  );
}
