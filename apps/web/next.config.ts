import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // El flujo empieza por los proyectos (docs/specs/proyectos.md): el Visor y Conectar sueltos ya no existen.
  async redirects() {
    return [
      { source: "/visor", destination: "/proyectos", permanent: false },
      { source: "/conectar", destination: "/proyectos", permanent: false },
      { source: "/construccion", destination: "/proyectos", permanent: false },
      { source: "/kits", destination: "/proyectos", permanent: false },
      { source: "/guia/kits", destination: "/guia/comunidad", permanent: false },
      { source: "/kits/:path*", destination: "/proyectos/:path*", permanent: false },
    ];
  },
};

export default nextConfig;
