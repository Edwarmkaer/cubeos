# CubeOS — contexto local

Este archivo extiende el `AGENTS.md` del workspace. Incluir únicamente información
específica del proyecto.

## Propósito

CubeOS es el proyecto personal de portafolio de Edwar: una web para crear proyectos
de electrónica con telemetría. Cada proyecto tiene representación 3D (kit, modelo
propio o ninguna), armado, código de ejemplo y un tablero que lee la placa por Web
Serial. Proyectos y modelos subidos viven en Convex; los kits siguen en
`apps/web/src/lib/kits.ts` (ver estado de [ADR 0008](docs/adr/0008-backend-convex.md)).
La telemetría se queda en el navegador. Presentarlo como plataforma de proyectos y
dashboards de telemetría, sin atribución institucional ni enfoque satelital.
Antes: [ADR 0007](docs/adr/0007-web-only.md).
El estado con backend Go queda en el tag `legacy/cubeos-v1`.

## Stack

- Monorepo pnpm + Turbo con una sola app: `apps/web`.
- Next.js (App Router), Tailwind, Zustand, three + React Three Fiber + drei.
- Backend: Convex (datos, archivos y Convex Auth) en `apps/web/convex/`.
- Despliegue estático en Vercel (raíz del proyecto: `apps/web`).

## Comandos

- Desarrollo: `pnpm dev`
- Verificación: `pnpm lint`, `pnpm typecheck`, `pnpm test`, `pnpm build`

## Mapa del proyecto

- `docs/roadmap.md` — versiones y próximos pasos.
- `docs/adr/` — decisiones.
- `docs/specs/` — specs de producto (`proyectos.md` es el flujo principal).

## Verificación requerida

Para UI web: inspeccionar en navegador (desktop y móvil) antes de dar algo por terminado.

## Reglas del proyecto

- No usar ramas `codex/` ni atribución IA en commits.
- Respuestas al usuario cortas y al grano.
- El navegador integrado no tiene WebGL: verificar 3D con Playwright + Chrome.
- Versionado: subir `version` en `package.json` y `apps/web/package.json` y etiquetar `vX.Y.Z` en cada merge relevante a `main`.
