/** Índice de la Guía (estilo docs): secciones y páginas en orden de lectura. */

export type GuidePage = { slug: string; title: string };
export type GuideSection = { title: string; pages: GuidePage[] };

export const GUIDE: GuideSection[] = [
  {
    title: "Empezar",
    pages: [
      { slug: "", title: "Introducción" },
      { slug: "primeros-pasos", title: "Primeros pasos" },
    ],
  },
  {
    title: "Tu proyecto",
    pages: [
      { slug: "comunidad", title: "Proyectos de la comunidad" },
      { slug: "modelos", title: "Modelos 3D" },
      { slug: "tablero", title: "Tablero" },
    ],
  },
  {
    title: "Tu placa",
    pages: [
      { slug: "formato", title: "Formato de datos" },
      { slug: "firmware", title: "Firmware de ejemplo" },
      { slug: "conectar", title: "Conectar por USB" },
      { slug: "problemas", title: "Solución de problemas" },
    ],
  },
];

export const GUIDE_PAGES = GUIDE.flatMap((s) => s.pages);

export const guideHref = (slug: string) => (slug ? `/guia/${slug}` : "/guia");

/** Página anterior y siguiente en el orden de lectura. */
export function guideNeighbors(slug: string) {
  const i = GUIDE_PAGES.findIndex((p) => p.slug === slug);
  return { prev: i > 0 ? GUIDE_PAGES[i - 1] : null, next: i >= 0 && i < GUIDE_PAGES.length - 1 ? GUIDE_PAGES[i + 1] : null };
}
