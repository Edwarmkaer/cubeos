"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

import { CapsuleNav } from "@/components/capsule-nav";
import { capsuleNav } from "@/components/station-nav";

export function SiteHeader() {
  const pathname = usePathname();

  // En el inicio solo va el logo, flotando sobre el hero.
  if (pathname === "/") {
    return (
      // Mismo margen arriba y a los lados (y abajo para la cápsula): la escena queda enmarcada.
      <header className="absolute inset-x-0 top-0 z-20 flex px-6 pt-6 md:px-10 md:pt-9 lg:px-14 lg:pt-12">
        {/* El suelo dibuja el logo con su tramado: el texto del enlace es invisible (sigue siendo el
            enlace accesible y clicable) y solo se ve si el suelo no pudo dibujarse. */}
        <Link
          href="/"
          data-floor-logo
          className="font-display text-3xl leading-none font-semibold tracking-[-0.02em] md:text-4xl text-transparent [html[data-floor-text=off]_&]:text-foreground"
        >
          CubeOS
        </Link>
      </header>
    );
  }

  // Fuera del inicio, el fondo y la cápsula son los de la portada; la cápsula queda fija abajo y marca la página actual.
  const capsuleActive = capsuleNav.find((item) => pathname.startsWith(item.href))?.href;

  return (
    <>
      {/* Mismo fondo oscuro que la portada en todas las vistas. */}
      <div aria-hidden className="pointer-events-none fixed inset-0 -z-10 bg-well" />
      <CapsuleNav items={capsuleNav} activeHref={capsuleActive} className="fixed inset-x-0 bottom-4 z-30 md:bottom-6" />
      <header className="relative z-20 flex h-16 shrink-0 items-center px-3 md:px-6 lg:px-10">
        <Link
          href="/"
          className="min-w-0 font-display text-2xl leading-none font-semibold tracking-[-0.02em] md:text-3xl"
        >
          CubeOS
        </Link>
      </header>
    </>
  );
}
