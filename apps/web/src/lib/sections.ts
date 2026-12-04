import { notFound } from "next/navigation";

// Visor, Armado, Conectar y Guía siguen en desarrollo: mientras esto sea false, sus rutas responden 404
// con la página "Sección en construcción" (app/not-found.tsx). Solo el inicio está publicado.
// Para abrirlas, cambiar a true.
export const sectionsLive: boolean = false;

/** Corta la página con un 404 si las secciones aún no están publicadas. */
export function requireLiveSection() {
  if (!sectionsLive) notFound();
}
