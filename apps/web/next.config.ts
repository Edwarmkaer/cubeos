import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // El flujo empieza por los proyectos (docs/specs/proyectos.md): el Visor y Conectar sueltos ya no existen.
  async redirects() {
    return [
      { source: "/visor", destination: "/proyectos", permanent: false },
      { source: "/conectar", destination: "/proyectos", permanent: false },
      { source: "/construccion", destination: "/kits", permanent: false },
    ];
  },
};

export default nextConfig;
