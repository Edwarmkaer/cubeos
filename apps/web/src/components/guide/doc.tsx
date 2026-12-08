import { IconArrowLeft, IconArrowRight, IconInfoCircle, IconAlertTriangle } from "@tabler/icons-react";
import Link from "next/link";

import { CopyButton } from "@/components/guide/copy-button";
import { Toc } from "@/components/guide/toc";
import type { TocItem } from "@/components/guide/toc";
import { guideHref, guideNeighbors } from "@/lib/guide-nav";
import { cn } from "@/lib/utils";

/** Página de la Guía: título, entradilla, contenido, anterior/siguiente e índice a la derecha. */
export function Doc({
  slug,
  title,
  lead,
  toc,
  children,
}: {
  slug: string;
  title: string;
  lead: string;
  toc: TocItem[];
  children: React.ReactNode;
}) {
  const { prev, next } = guideNeighbors(slug);
  return (
    <>
      <article className="min-w-0 flex-1 pt-2">
        <div className="max-w-3xl">
          <h1 className="text-4xl font-semibold tracking-[-0.01em]">{title}</h1>
          <p className="mt-3 text-lg leading-8 text-pretty text-muted-foreground">{lead}</p>
          <div className="doc mt-10">{children}</div>
          <nav aria-label="Más páginas" className="mt-16 grid gap-1.5 border-t border-foreground/10 pt-6 sm:grid-cols-2">
            {prev ? (
              <Link href={guideHref(prev.slug)} className="group rounded-xl bg-background p-4 transition-colors hover:bg-secondary">
                <span className="flex items-center gap-1.5 text-xs text-muted-foreground">
                  <IconArrowLeft className="size-3.5" /> Anterior
                </span>
                <span className="mt-1 block font-medium">{prev.title}</span>
              </Link>
            ) : (
              <span />
            )}
            {next && (
              <Link href={guideHref(next.slug)} className="group rounded-xl bg-background p-4 text-right transition-colors hover:bg-secondary">
                <span className="flex items-center justify-end gap-1.5 text-xs text-muted-foreground">
                  Siguiente <IconArrowRight className="size-3.5" />
                </span>
                <span className="mt-1 block font-medium">{next.title}</span>
              </Link>
            )}
          </nav>
        </div>
      </article>
      <Toc items={toc} />
    </>
  );
}

export function H2({ id, children }: { id: string; children: React.ReactNode }) {
  return (
    <h2 id={id} className="group mt-12 mb-4 scroll-mt-6 text-2xl font-semibold first:mt-0">
      <a href={`#${id}`} className="no-underline">
        {children}
        <span className="ml-2 text-muted-foreground/0 transition-colors group-hover:text-muted-foreground/60">#</span>
      </a>
    </h2>
  );
}

export function P({ children }: { children: React.ReactNode }) {
  return <p className="my-4 leading-7 text-foreground/85">{children}</p>;
}

export function Ul({ children }: { children: React.ReactNode }) {
  return <ul className="my-4 grid list-disc gap-2 pl-5 leading-7 text-foreground/85 marker:text-muted-foreground">{children}</ul>;
}

export function C({ children }: { children: React.ReactNode }) {
  return <code className="rounded-md bg-foreground/[0.07] px-1.5 py-0.5 font-mono text-[0.85em]">{children}</code>;
}

export function A({ href, children }: { href: string; children: React.ReactNode }) {
  const external = href.startsWith("http");
  const cls = "font-medium underline decoration-foreground/30 underline-offset-4 transition-colors hover:decoration-foreground";
  return external ? (
    <a href={href} target="_blank" rel="noreferrer" className={cls}>
      {children}
    </a>
  ) : (
    <Link href={href} className={cls}>
      {children}
    </Link>
  );
}

export function Code({ children, title }: { children: string; title?: string }) {
  return (
    <div className="my-5 overflow-hidden rounded-xl bg-background">
      <div className="flex items-center justify-between py-1.5 pr-1.5 pl-4">
        <span className="font-mono text-xs text-muted-foreground">{title ?? ""}</span>
        <CopyButton text={children} />
      </div>
      <pre className="overflow-x-auto px-4 pb-4 font-mono text-[13px] leading-6 [scrollbar-width:thin]">
        {children.split("\n").map((line, i) => (
          <div key={i} className={cn(/^\s*(\/\/|#)/.test(line) && "text-muted-foreground")}>
            {line || " "}
          </div>
        ))}
      </pre>
    </div>
  );
}

export function Note({ kind = "info", children }: { kind?: "info" | "warn"; children: React.ReactNode }) {
  const Icon = kind === "warn" ? IconAlertTriangle : IconInfoCircle;
  return (
    <div className={cn("my-5 flex gap-3 rounded-xl p-4 text-sm leading-6", kind === "warn" ? "bg-amber-300/[0.07]" : "bg-[#b497cf]/[0.08]")}>
      <Icon className={cn("mt-0.5 size-4 shrink-0", kind === "warn" ? "text-amber-300" : "text-[#b497cf]")} />
      <div>{children}</div>
    </div>
  );
}

/** Tabla simple de dos o más columnas. */
export function Table({ head, rows }: { head: string[]; rows: React.ReactNode[][] }) {
  return (
    <div className="my-5 overflow-x-auto rounded-xl bg-background">
      <table className="w-full text-left text-sm">
        <thead>
          <tr className="border-b border-foreground/10 text-muted-foreground">
            {head.map((h) => (
              <th key={h} className="px-4 py-2.5 font-medium">
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((r, i) => (
            <tr key={i} className="border-b border-foreground/[0.05] last:border-0">
              {r.map((c, j) => (
                <td key={j} className="px-4 py-2.5 align-top">
                  {c}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/** Pasos numerados (para procedimientos). */
export function Steps({ items }: { items: { title: string; body: React.ReactNode }[] }) {
  return (
    <ol className="my-6 grid gap-6">
      {items.map((s, i) => (
        <li key={s.title} className="flex gap-4">
          <span className="grid size-7 shrink-0 place-items-center rounded-full bg-foreground/[0.07] font-mono text-xs">{i + 1}</span>
          <div className="min-w-0 pt-0.5">
            <p className="font-medium">{s.title}</p>
            <div className="mt-1 leading-7 text-foreground/85">{s.body}</div>
          </div>
        </li>
      ))}
    </ol>
  );
}
