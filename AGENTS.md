# CubeOS — contexto local

Este archivo extiende el `AGENTS.md` del workspace. Incluir únicamente información
específica del proyecto.

## Propósito

CubeOS es el proyecto personal de portafolio de Edwar: una estación de tierra web
sin backend. Lee telemetría de una placa (Web Serial, perfiles configurables) y
guía el armado de un modelo 3D cargado por el usuario. Ya no pertenece a
CHASQUI-II ni a la UNI: no usar esos nombres. Decisión: [ADR 0007](docs/adr/0007-web-only.md).
El estado con backend Go queda en el tag `legacy/cubeos-v1`.

## Stack

- Monorepo pnpm + Turbo con una sola app: `apps/web`.
- Next.js (App Router), Tailwind, Zustand, three + React Three Fiber + drei.
- Despliegue estático en Vercel (raíz del proyecto: `apps/web`).

## Comandos

- Desarrollo: `pnpm dev`
- Verificación: `pnpm lint`, `pnpm typecheck`, `pnpm test`, `pnpm build`

## Mapa del proyecto

- `docs/roadmap.md` — versiones y próximos pasos.
- `docs/adr/` — decisiones.

## Verificación requerida

Para UI web: inspeccionar en navegador (desktop y móvil) antes de dar algo por terminado.

## Reglas del proyecto

- No usar ramas `codex/` ni atribución IA en commits.
- Respuestas al usuario cortas y al grano.
- El navegador integrado no tiene WebGL: verificar 3D con Playwright + Chrome.
- Versionado: subir `version` en `package.json` y `apps/web/package.json` y etiquetar `vX.Y.Z` en cada merge relevante a `main`.
