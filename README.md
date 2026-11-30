# CubeOS

Estación de tierra en el navegador: telemetría en vivo de tu placa y armado 3D
paso a paso. Proyecto personal (hardware + web), sin backend.

## Desarrollo

Node.js `22.23.2` (`.node-version`) y pnpm `11.22.0`.

```bash
pnpm install
pnpm dev        # http://127.0.0.1:3000
```

Verificación: `pnpm lint`, `pnpm typecheck`, `pnpm test`, `pnpm build`.

## Uso

- **Inicio**: landing con un hexápodo y un dron en 3D; haz clic en uno y muévelo con las flechas.
- **Conectar**: elige DEMO o USB serial (Chrome/Edge), baudios y formato. Una lectura
  por línea en JSON, CSV o `clave=valor`. Los campos se detectan solos y se editan en el perfil.
- **Visor**: tarjetas generadas desde el perfil, orientación 3D, mapa y grabación a CSV.
- **Armado**: carga un `.glb` y una guía Markdown/JSON; ejemplos en `apps/web/public/examples`.

## Estructura

- `apps/web` — Next.js (App Router), Tailwind, Zustand, React Three Fiber.
- `docs/adr` — decisiones; `docs/roadmap.md` — próximos pasos.

La versión anterior con backend Go/PostgreSQL está en el tag `legacy/cubeos-v1`.
