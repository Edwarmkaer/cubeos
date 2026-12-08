import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

import { sectionsLive } from "@/lib/sections";

/** Secciones sin publicar: 404 con «Sección en construcción» (ver lib/sections.ts). */
export function proxy(request: NextRequest) {
  if (sectionsLive) return NextResponse.next();
  return NextResponse.rewrite(new URL("/_seccion-en-construccion", request.url));
}

export const config = {
  matcher: ["/proyectos/:path*", "/p/:path*", "/kits/:path*", "/guia/:path*", "/entrar", "/cuenta", "/construccion"],
};
