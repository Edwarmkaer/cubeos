import { CapsuleNav } from "@/components/capsule-nav";
import { capsuleNav } from "@/components/station-nav";

/** Cápsula de la portada: la misma que en las demás páginas, sin página activa. */
export function LandingNav() {
  return <CapsuleNav items={capsuleNav} className="absolute inset-x-0 bottom-6 z-20 md:bottom-9 lg:bottom-12" />;
}
