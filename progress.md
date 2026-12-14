# Avances de CubeOS

## 2026-12-12 — Documentación de la plataforma

Entrega: [PR #41](https://github.com/Edwarmkaer/cubeos/pull/41), rama
`docs/plataforma-telemetria`. Merge autorizado el 2026-12-14; versión preparada: `0.3.0`.

- Revisión de `main` en `3a8e197`, coincidente con GitHub y sin cambios locales pendientes
  antes de esta actualización. El avance funcional ya estaba subido e integrado.
- README y documentación alineados con la administración de proyectos y los dashboards
  de telemetría; se distinguen el código integrado, la activación de secciones y los pendientes.
- Introducción de la Guía, descripción de la web y palabras de la landing alineadas con
  el mismo concepto; cambios de redacción, sin rediseñar la interfaz.
- Sin cambios en comportamiento, arquitectura, dependencias ni despliegues en esta entrega.
- Se mantiene la ruta del archivo de ejemplo de armado para conservar sus enlaces y
  la asociación con el modelo; su contenido presenta un módulo de sensores genérico.

## Verificación de esta entrega

- `pnpm test`: 79 pruebas pasan en la verificación del 2026-12-14.
- `pnpm lint`, `pnpm typecheck` y `pnpm build`: correctos. El build avisa que no
  encuentra métricas de fallback para Big Shoulders; no impide compilar.
- Descripción pública del repositorio actualizada al concepto de plataforma.
- Enlaces locales de Markdown y `git diff --check`: correctos.
- Guía y landing inspeccionadas con Playwright + Chrome en escritorio (1440 × 1000)
  y móvil (390 × 844), sin errores de página ni desbordamiento horizontal.

## Avance integrado el 2026-12-08

- [PR #35](https://github.com/Edwarmkaer/cubeos/pull/35): cuentas y proyectos en Convex.
- [PR #36](https://github.com/Edwarmkaer/cubeos/pull/36): tablero ligado al proyecto;
  cerrado, con sus commits incluidos indirectamente en `main`.
- [PR #37](https://github.com/Edwarmkaer/cubeos/pull/37): kits, modelos subidos y armado.
- [PR #38](https://github.com/Edwarmkaer/cubeos/pull/38): firmware generado y validación;
  cerrado, con sus commits incluidos indirectamente en `main`.
- [PR #39](https://github.com/Edwarmkaer/cubeos/pull/39): Guía en formato de documentación.
- [PR #40](https://github.com/Edwarmkaer/cubeos/pull/40): comunidad y «Mis proyectos»
  reunidos en `/proyectos`.

## Próximos incrementos

- Revisar la adaptación del [PR #31](https://github.com/Edwarmkaer/cubeos/pull/31)
  de seguimiento GPS al flujo actual: sigue abierto y tiene conflictos con `main`
  en la revisión del 2026-12-12. No se incorpora a esta entrega documental.
- Preparar la biblioteca de placas genéricas; Bluetooth, importar/exportar proyectos
  y grabación de sesiones siguen pendientes.
- Versión `0.3.0` preparada en ambos manifiestos para registrar el avance integrado
  del 2026-12-08 y su documentación; crear el tag sobre el merge del PR #41.
- Antes de publicar las secciones, verificar su configuración y el flujo completo
  con Convex y una placa real. Este PR no activa secciones ni realiza despliegues.
