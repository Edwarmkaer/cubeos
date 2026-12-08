import Link from "next/link";

// Página de las secciones en desarrollo (y de cualquier ruta que no exista).
export default function NotFound() {
  return (
    <main className="flex flex-1 flex-col items-center justify-center px-6 pb-28 text-center">
      <p className="relative font-display text-7xl leading-none font-semibold tracking-[-0.01em] md:text-8xl">
        <span aria-hidden className="absolute top-0 -left-3 h-full w-[3px] animate-pulse bg-foreground" />
        404
      </p>
      <h1 className="mt-5 font-display text-3xl font-semibold md:text-4xl">Sección en construcción</h1>
      <p className="mt-3 text-base text-muted-foreground">Estoy trabajando en esta sección. Vuelve pronto.</p>
      <Link
        href="/"
        className="mt-8 inline-flex items-center gap-2 rounded-md border border-foreground/25 px-4 py-2 text-sm font-medium transition-colors hover:border-foreground/60"
      >
        ← Volver al inicio
      </Link>
    </main>
  );
}
