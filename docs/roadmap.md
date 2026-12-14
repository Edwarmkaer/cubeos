# Roadmap

CubeOS es una plataforma para administrar proyectos de electrónica y visualizar
telemetría en dashboards. Estado revisado el 2026-12-14.

## Versiones etiquetadas

| Versión | Contenido | Estado |
| --- | --- | --- |
| 0.1.0 | Base solo web: Web Serial, perfiles, Visor, armado cargable | hecho |
| 0.2.0 | Landing con robots 3D, Visor a pantalla completa, cápsula de navegación, limpieza del repo, Vercel | hecho |
| 0.2.1 | Solo la landing publicada; Visor, Armado, Conectar y Guía «en construcción» (`apps/web/src/lib/sections.ts`) | hecho |

## 0.3.0 — Plataforma de proyectos y dashboards

- Cuentas y proyectos con Convex, asistente y Resumen: PR #35.
- Tablero por proyecto, conexión Web Serial, canales y persistencia de la configuración:
  commits del PR #36, integrados a través de la cadena de PRs.
- Kits, modelos `.glb` subidos y progreso de armado: PR #37.
- Firmware generado y prueba del formato: commits del PR #38, incluidos en el PR #39.
- Guía en formato docs: PR #39.
- Comunidad y «Mis proyectos» en `/proyectos`: PR #40.

Las fases 1–4 de la [spec de proyectos](specs/proyectos.md#7-fases) están integradas,
salvo la biblioteca de placas genéricas. La activación de las secciones depende de
`NEXT_PUBLIC_SECTIONS_LIVE=1`; integración no equivale a publicación.
La versión `0.3.0` agrupa este avance y su documentación. Se etiqueta al integrar el PR #41.

## Pendientes separados

- [PR #31 — seguimiento GPS y trayectoria](https://github.com/Edwarmkaer/cubeos/pull/31):
  abierto, con conflictos; requiere adaptarse al flujo de proyectos actual.
- Biblioteca de placas genéricas: faltan modelos.
- Bluetooth, exportar/importar proyectos y grabar sesiones de telemetría.
- Evaluar adaptador WebSocket y catálogo de kits en Convex.

El [registro de avances](../progress.md) conserva los enlaces y el contexto de cada entrega.
