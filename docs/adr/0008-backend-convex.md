# ADR 0008 — Proyectos con backend en Convex

Fecha: 2026-12-07. Estado: aceptada. Sustituye en parte a la [ADR 0007](0007-web-only.md).

## Contexto

CubeOS pasa a organizarse por **proyectos**: cada usuario crea su proyecto (con o sin modelo
3D, desde un kit de CubeOS o desde cero), sigue el armado, escribe su firmware con la Guía,
conecta la placa y usa el tablero. Ver [docs/specs/proyectos.md](../specs/proyectos.md).

Guardar todo en el navegador (ADR 0007) no alcanza: los proyectos y sus modelos se pierden al
cambiar de equipo o borrar datos, y los kits oficiales (modelo, armado, canales, firmware) se
quieren publicar y actualizar sin redesplegar la web.

## Decisión

- Backend en **Convex**: base de datos reactiva, funciones TypeScript en el mismo monorepo
  (`apps/web/convex/`) y almacenamiento de archivos para los `.glb`.
- Autenticación con **Convex Auth** (usuario y contraseña; Google opcional).
- En Convex viven: usuarios, proyectos (canales, conexión, tablero, progreso de armado),
  modelos subidos y, como objetivo posterior, el catálogo de kits.
- La **telemetría sigue entrando y quedándose en el navegador** (Web Serial; después
  Bluetooth). No se envía al backend en esta versión.
- El frontend sigue en Vercel; Convex se despliega con su CLI y la integración de Vercel.

## Consecuencias

- Se mantiene de la ADR 0007: web en Vercel, Web Serial en el navegador, perfiles de datos
  configurables, sin el backend Go de `legacy/cubeos-v1`.
- Cambia: hay cuentas, y los proyectos y modelos se guardan en la nube.
- Nuevas variables de entorno (`CONVEX_DEPLOYMENT`, `NEXT_PUBLIC_CONVEX_URL`, claves de OAuth)
  y un paso de despliegue más.
- Las vistas públicas (landing, kits, Guía) no requieren cuenta; crear proyectos sí.

## Estado implementado (2026-12-12)

- Convex guarda las cuentas, los proyectos, los tableros, el progreso de armado y los
  modelos subidos. La telemetría permanece en el navegador.
- El catálogo de kits todavía vive en `apps/web/src/lib/kits.ts`, con modelos en
  `public/models`. Moverlo a Convex sigue siendo una posibilidad prevista por esta decisión.
- Los kits se presentan como proyectos de la comunidad en `/proyectos`; `/kits` redirige
  allí. Las secciones se habilitan con `NEXT_PUBLIC_SECTIONS_LIVE=1`.

## Opciones consideradas

- Seguir solo en el navegador (IndexedDB + exportar archivos): sin cuentas ni sincronización;
  los kits quedarían fijos en el código.
- Supabase: Postgres + auth + storage, viable; más piezas (SQL, RLS, cliente realtime) para
  el mismo resultado que Convex da con funciones TypeScript y consultas reactivas.
