# Decisiones de arquitectura

CubeOS es una plataforma web para administrar proyectos de electrónica y visualizar
su telemetría en dashboards. El modelo de producto vigente se describe en la
[spec de proyectos](../specs/proyectos.md).

## Decisiones vigentes

- [0008 — Backend en Convex](0008-backend-convex.md): cuentas, proyectos y modelos
  en Convex; telemetría local en el navegador. Distingue la decisión del estado implementado.
- [0004 — Next.js App Router](0004-nextjs-app-router.md): frontend en Next.js.
  Sus previsiones sobre un backend separado quedaron sustituidas por 0007 y 0008.
- [0003 — Monorepo](0003-monorepo-multipaquete.md): pnpm + Turbo con una sola app,
  `apps/web`, que incluye las funciones de Convex.

## Antecedentes

- [0001 — Stack frontend](0001-stack-frontend.md): antecedente; Vite fue sustituido por Next.js.
- [0007 — Transición a web](0007-web-only.md): retiró el backend anterior y mantuvo
  la lectura de telemetría en el navegador. La ausencia de backend y la persistencia
  exclusivamente local fueron sustituidas por 0008.

Los apartados históricos registran decisiones de su fecha; no son planes pendientes.
La implementación anterior se conserva en `legacy/cubeos-v1`.
