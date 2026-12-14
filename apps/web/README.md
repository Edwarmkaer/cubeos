# CubeOS web

Aplicación Next.js App Router de la plataforma para administrar proyectos de electrónica
y visualizar telemetría en un dashboard. El contexto general y la configuración de
desarrollo están en el [README principal](../../README.md).

## Rutas actuales

- `/`: landing.
- `/proyectos`: proyectos de la comunidad y «Mis proyectos».
- `/proyectos/nuevo`: asistente para crear un proyecto.
- `/proyectos/[slug]` y `/proyectos/[slug]/armado`: ficha pública y armado de un kit.
- `/p/[id]`: resumen del proyecto del usuario.
- `/p/[id]/armado`, `/p/[id]/codigo`, `/p/[id]/tablero`: armado, firmware y dashboard.
- `/guia`: documentación de uso.
- `/entrar` y `/cuenta`: acceso y cuenta del usuario.

`/visor`, `/conectar`, `/construccion` y `/kits` redirigen a `/proyectos`.
Los detalles antiguos `/kits/[slug]` redirigen a `/proyectos/[slug]`.
La activación de las secciones depende de `NEXT_PUBLIC_SECTIONS_LIVE=1`;
ver `src/lib/sections.ts` y `src/proxy.ts`.

## Datos y conexión

Convex Auth gestiona las cuentas. Convex guarda proyectos, configuración del tablero,
progreso de armado y modelos subidos. Los kits se definen en `src/lib/kits.ts`.
Web Serial lee la placa directamente en el navegador; las lecturas no se envían a Convex.

Desde la raíz: `pnpm dev`, `pnpm lint`, `pnpm typecheck`, `pnpm test`, `pnpm build`.
Para conectar hardware se necesita Chrome o Edge de escritorio.
