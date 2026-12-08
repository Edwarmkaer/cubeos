import { IconBook2, IconPackage, IconFolders, IconHome, IconUserCircle } from "@tabler/icons-react";

/**
 * Cápsula inferior (docs/specs/proyectos.md §3): los proyectos son el punto de partida y los kits,
 * el escaparate para empezar sin modelo propio.
 */
export const capsuleNav = [
  { href: "/proyectos", label: "Proyectos", icon: IconFolders },
  { href: "/kits", label: "Kits", icon: IconPackage },
  { href: "/guia", label: "Guía", icon: IconBook2 },
] as const;

/** Fuera de la portada la cápsula empieza con Inicio para volver a ella y acaba con la cuenta. */
export const stationCapsuleNav = [
  { href: "/", label: "Inicio", icon: IconHome },
  ...capsuleNav,
  { href: "/cuenta", label: "Cuenta", icon: IconUserCircle },
] as const;

/** Enlace activo de la cápsula para una ruta: un proyecto (`/p/…`) y el asistente cuentan como Proyectos. */
export function capsuleActive(pathname: string) {
  if (pathname.startsWith("/p/")) return "/proyectos";
  if (pathname.startsWith("/entrar")) return "/cuenta";
  return stationCapsuleNav.find((item) => item.href !== "/" && pathname.startsWith(item.href))?.href;
}
