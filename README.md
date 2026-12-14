# CubeOS

Plataforma web para administrar proyectos de electrónica y visualizar su telemetría
en un dashboard. Crea un proyecto, configura sus canales, conecta una placa por USB
y organiza un tablero con monitor serial, valores, gráficas y representación 3D opcional.

Proyecto personal de portafolio de Edwar. Sirve para placas, sensores y robots;
cada proyecto puede partir desde cero o de un proyecto de la comunidad.

## Flujo principal

1. **Crear y administrar** proyectos con una cuenta: nombre, canales, conexión y tablero.
2. **Preparar el hardware** con un kit, un modelo `.glb` propio o sin modelo 3D.
   Si el kit trae una guía, el progreso de armado se guarda en el proyecto.
3. **Preparar el código** con firmware de ejemplo para Arduino, ESP32 o MicroPython
   y comprobar una lectura antes de conectar.
4. **Conectar la placa** por Web Serial desde Chrome o Edge de escritorio.
   Se acepta una lectura por línea: JSON, CSV con cabecera o `clave=valor`.
5. **Ver y organizar los datos** en el dashboard del proyecto; su configuración se
   guarda para la próxima sesión.

Las cuentas, los proyectos, los tableros y los modelos subidos se guardan en **Convex**.
La telemetría se procesa y permanece en el navegador: no se almacena en el backend.
El catálogo de proyectos de la comunidad está, por ahora, en `apps/web/src/lib/kits.ts`.

## Estado actual

En `main` ya están integradas las funciones de cuentas, el asistente de proyectos, el tablero por
proyecto, los kits y modelos propios, el firmware generado y la Guía. Ver el
[roadmap](docs/roadmap.md) y el [registro de avances](progress.md).

La publicación de estas secciones depende de `NEXT_PUBLIC_SECTIONS_LIVE=1`.
Sin esa variable, las rutas del flujo de proyectos muestran «Sección en construcción»;
tener código integrado no implica que esté habilitado en un despliegue público.

Pendientes: biblioteca de placas genéricas, Bluetooth, importar/exportar proyectos
y grabación de sesiones. El [PR #31](https://github.com/Edwarmkaer/cubeos/pull/31)
de seguimiento GPS sigue separado del avance integrado.

## Desarrollo

Node.js `22.23.2` (`.node-version`) y pnpm `11.22.0`.

```bash
pnpm install
pnpm dev        # http://127.0.0.1:3000
```

Para trabajar con cuentas y proyectos, configura el backend de Convex:

```bash
cd apps/web
pnpm exec convex dev
```

Configura `NEXT_PUBLIC_CONVEX_URL` con la URL del despliegue de Convex y
`NEXT_PUBLIC_SECTIONS_LIVE=1` en `apps/web/.env.local`. El inicio de sesión con
Google es opcional; su configuración se describe en la [spec de proyectos](docs/specs/proyectos.md#6-cuentas).
La landing puede ejecutarse sin backend; las cuentas y los proyectos lo necesitan.

Verificación desde la raíz: `pnpm lint`, `pnpm typecheck`, `pnpm test`, `pnpm build`.

## Estructura y documentación

- `apps/web` — Next.js App Router, Tailwind, Zustand y React Three Fiber.
  Su [README](apps/web/README.md) describe las rutas actuales.
- `apps/web/convex` — datos de proyectos, autenticación y almacenamiento de archivos.
- [Proyectos](docs/specs/proyectos.md) — flujo de producto y funciones implementadas o pendientes.
- [Tablero](docs/specs/visor.md) — visualización de telemetría y organización de bloques.
- [Decisiones de arquitectura](docs/adr/README.md) — decisiones vigentes y antecedentes.

El frontend se despliega en Vercel, con raíz `apps/web`; Convex se despliega por separado.
La implementación anterior con Go/PostgreSQL se conserva en el tag `legacy/cubeos-v1`
como archivo histórico.
