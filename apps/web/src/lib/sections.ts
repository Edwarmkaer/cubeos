// Fuera de la landing, las secciones siguen en desarrollo. Mientras no estén publicadas, proxy.ts
// responde 404 con la página «Sección en construcción» (app/not-found.tsx).
// Se publican con NEXT_PUBLIC_SECTIONS_LIVE=1 (en Vercel: activo en Preview, no en Production).
export const sectionsLive = process.env.NEXT_PUBLIC_SECTIONS_LIVE === "1";
