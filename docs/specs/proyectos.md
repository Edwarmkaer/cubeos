# Spec — Proyectos

Estado: implementada parcialmente; ver fases y pendientes en §7. Fecha inicial: 2026-12-07.
Revisión: 2026-12-12. Decisión de backend: [ADR 0008](../adr/0008-backend-convex.md).

## 1. Idea

CubeOS es una plataforma para administrar proyectos de electrónica y visualizar su
telemetría en un dashboard. Centraliza el camino completo:

> crear el proyecto → armarlo → escribir su código → conectarlo → ver sus datos.

El proyecto es el punto de partida: reúne la configuración de la placa, sus canales
y el tablero. El modelo 3D y el armado son opcionales; conectar es el paso 4.

## 2. Conceptos

| Concepto | Qué es |
| --- | --- |
| **Proyecto** | Lo que crea el usuario: nombre, representación, canales, conexión, tablero y progreso de armado. Pertenece a una cuenta. |
| **Kit** | Proyecto modelo publicado por CubeOS: modelo 3D, armado paso a paso, canales y firmware de ejemplo. Se usa como punto de partida (p. ej. Microduck). |
| **Representación** | Cómo se ve el proyecto en 3D: modelo de un kit, `.glb` subido, placa genérica de la biblioteca o ninguna. |
| **Canal** | Un dato que envía la placa: clave (`temperature`), etiqueta, unidad y decimales. Opcionales al crear; si no, se detectan al conectar. |
| **Tablero** | Los bloques del proyecto y su organización (ver [visor.md](visor.md) §7). |

## 3. Mapa de la web

| Ruta | Pantalla | Cuenta |
| --- | --- | --- |
| `/` | Landing (como hoy) | no |
| `/proyectos` | Proyectos: arriba los de la comunidad, debajo «Mis proyectos» | no (lo tuyo, sí) |
| `/proyectos/[slug]` y `/[slug]/armado` | Ficha de un proyecto de la comunidad y su armado en lectura | no |
| `/proyectos/nuevo` | Asistente de creación | sí |
| `/p/[id]` | Proyecto: Resumen | sí (dueño) |
| `/p/[id]/armado` | Armado paso a paso | sí |
| `/p/[id]/codigo` | Código: formato y firmware de ejemplo | sí |
| `/p/[id]/tablero` | Tablero (el Visor actual) | sí |
| `/guia` | Documentación (estilo docs) | no |
| `/entrar` | Iniciar sesión (usuario y contraseña; Google opcional) | no |
| `/cuenta` | Nombre, avatar y cerrar sesión | sí |

`/visor`, `/construccion`, `/conectar` y `/kits` redirigen a `/proyectos`.
Las secciones requieren `NEXT_PUBLIC_SECTIONS_LIVE=1` para estar habilitadas en un despliegue.

**Navegación**: la cápsula de abajo pasa a ser *Inicio · Proyectos · Guía · Cuenta*. Los kits dejan
de ser una sección aparte: son los **proyectos de la comunidad**, arriba de `/proyectos` (`/kits`
redirige ahí).
Dentro de un proyecto, una segunda cápsula arriba a la izquierda con su nombre y las
pestañas *Resumen · Armado · Código · Tablero*. Armado no aparece si el proyecto no tiene
modelo; Tablero siempre.

## 4. Pantallas

Estilo: el de hoy. Fondo `bg-well`, bloques sin borde, cápsula, tipografía y paleta actuales.
Nada de tarjetas genéricas con borde y sombra.

### 4.1 Proyectos (`/proyectos`)

Una sola página. Arriba, **De la comunidad**: los proyectos publicados (hoy los kits de
`src/lib/kits.ts`), visibles sin cuenta. Debajo, **Mis proyectos**: los tuyos con «+ Nuevo
proyecto», o una invitación a entrar si no hay sesión.

- **Vacío**: un único bloque centrado. «Aún no tienes proyectos» + botón **Crear proyecto** +
  enlace «o explora los kits». Debajo, los kits destacados en miniatura (render del modelo).
- **Con proyectos**: mosaico de bloques, uno por proyecto: miniatura 3D (o icono de placa),
  nombre, próximo paso («Sigue el armado · 4/12», «Conecta tu placa», «En vivo hace 2 h»).
  El primer bloque del mosaico es «+ Nuevo proyecto».

### 4.2 Asistente de creación (`/proyectos/nuevo`)

Tres pasos en una sola vista, con indicador arriba (1 · 2 · 3) y «Atrás / Siguiente». Cada
paso cabe en pantalla sin desplazamiento.

1. **Punto de partida**
   - **Desde un kit**: rejilla de kits (miniatura, nombre, dificultad, piezas). Elegir uno
     rellena representación, armado, canales y firmware; salta al paso 3.
   - **Desde cero**: sigue al paso 2.
2. **Representación** (solo desde cero)
   - **Subir mi modelo**: arrastrar un `.glb` (vista previa al momento, límite de tamaño).
   - **Placa genérica**: biblioteca de CubeOS (ESP32 DevKit, Arduino Uno/Nano, Raspberry
     Pi Pico…). La biblioteca aún está pendiente; no es una opción disponible hoy.
   - **Sin modelo**: el tablero no tendrá bloque Modelo. Se puede añadir después.
3. **Datos**
   - **Nombre** del proyecto (obligatorio).
   - **Canales** (opcional): lista editable *clave · etiqueta · unidad*, con sugerencias del
     catálogo de canales al escribir (`temp` → Temperatura, °C). Chip «Lo detecto al
     conectar» para saltarlo.
   - **Conexión**: USB (baudios, por defecto 115200). Bluetooth aparece como «Pronto».
   - **Crear** → abre el Resumen del proyecto.

### 4.3 Resumen (`/p/[id]`)

El «onboarding» vive aquí: una lista de pasos con estado y un único botón principal para el
siguiente.

| Paso | Hecho cuando | Botón |
| --- | --- | --- |
| Armado | todos los pasos marcados (o no hay armado) | Continuar armado |
| Código | el usuario copió o descargó el firmware, o lo marcó | Ver código |
| Conectar | llegó la primera lectura válida | Conectar placa |
| Tablero | siempre disponible | Abrir tablero |

A la derecha (o arriba en móvil) la representación 3D girando despacio, o el icono de placa.
Menú «…»: renombrar, cambiar modelo, editar canales, exportar, eliminar.

### 4.4 Armado (`/p/[id]/armado`)

El armado actual (pasos, vista explosionada, piezas resaltadas). Con kit: los pasos del kit.
Con modelo propio: el editor de guía actual (`custom-assembly`). El progreso se guarda en el
proyecto.

### 4.5 Código (`/p/[id]/codigo`)

- **Formato** en tres líneas: una lectura por línea, JSON, a la velocidad elegida; nombres
  reservados `roll/pitch/yaw` (y `lat/lon`). Enlace a la Guía.
- **Firmware de ejemplo** generado con *sus* canales y baudios: pestañas Arduino / ESP32
  (y MicroPython después). Botones copiar y descargar `.ino`.
- **Probar formato**: un campo donde pegar una línea de su monitor serie; responde qué canales
  reconoce o qué está mal.

### 4.6 Tablero (`/p/[id]/tablero`)

El Visor actual, ligado al proyecto:

- **Antes de conectar** el tablero ya está armado: Monitor + Modelo (si hay) + un bloque Valor
  por canal declarado, en estado «esperando datos». Ya no se muestra la pantalla de protocolo
  dentro del Monitor.
- **Conexión en la cabecera del proyecto**: botón «Conectar» con el protocolo del proyecto.
  Estados visibles: *sin conexión · conectando · esperando datos · en vivo · conexión perdida*.
  - Esperando datos más de 5 s: pista («revisa los baudios o que la placa imprima líneas»).
  - Conexión perdida: aviso con **Reconectar**; se conservan datos y tablero.
  - Volver otro día: **Reconectar** usa el puerto ya autorizado (`navigator.serial.getPorts()`),
    sin volver a elegirlo.
- **Canales nuevos**: si llegan claves no declaradas, aviso «Llegaron 2 canales nuevos ·
  Añadir» que los guarda en el proyecto y ofrece crear sus bloques.
- **Modo edición**: como en [visor.md](visor.md) §7, con una barra explícita arriba
  («Editando tablero · arrastra y cambia el tamaño · Listo»). El tablero se guarda en el
  proyecto (Convex), no en el navegador.

### 4.7 Proyectos de la comunidad (`/proyectos`)

Catálogo público integrado en `/proyectos`, con detalle en `/proyectos/[slug]`: modelo
3D, hardware, canales y armado en modo lectura cuando el kit trae guía. Permite crear
un proyecto propio a partir del kit (requiere cuenta). Incluye Microduck, Crazyflie y Hexápodo.
Las rutas antiguas `/kits` y `/kits/[slug]` redirigen a las rutas de proyectos.

## 5. Datos (Convex)

```text
users            Convex Auth (nombre, email, avatar), role: "user" | "admin"
projects         ownerId, name, model, channels[], connection, board, assemblyDone[],
                 codeDone, firstReadingAt?, lastLiveAt?, updatedAt
  model          { kind: "kit", kitSlug } | { kind: "upload", storageId } |
                 { kind: "library", boardSlug } | { kind: "none" }
  channels[]     { key, label, unit, digits }
  connection     { protocol: "usb" | "ble", baudRate }
  board          { blocks[], layout[] }   (el formato de lib/visor/layout.ts)
  assemblyDone   string[]                (ids de pasos)
```

- Índice: `projects.by_owner` (`ownerId`, `updatedAt`). Convex añade `_id` y `_creationTime`.
- Toda función de proyecto comprueba que el usuario es el dueño.
- Los kits están en `src/lib/kits.ts`, no en una tabla de Convex; sus modelos están en
  `public/models`. La biblioteca de placas y la administración de catálogos en Convex
  quedan pendientes.
- Archivos `.glb` en el storage de Convex (subida con URL firmada; límite de 25 MB impuesto por la aplicación).
- La telemetría **no** se guarda en el backend (ADR 0008). Solo `firstReadingAt` y
  `lastLiveAt` para el resumen.
- Los datos locales de hoy (perfiles y tablero en `localStorage`) no se migran: no hay
  usuarios reales todavía.

## 6. Cuentas

- Convex Auth 2.x: **usuario y contraseña**, y Google como opción. GitHub se descartó: el
  público de CubeOS no es solo gente que programa. Tokens en el navegador (`ConvexAuthProvider`).
- Google: crear la app OAuth con la URL de retorno `<NEXT_PUBLIC_CONVEX_SITE_URL>/oauth/google/callback`,
  guardar las claves con `npx convex env set AUTH_GOOGLE_CLIENT_ID …` (y `_SECRET`) y activar el
  botón con `NEXT_PUBLIC_AUTH_GOOGLE=1` en la web. Sin eso, el botón no aparece.
- Orígenes de vuelta permitidos: `convex/auth.ts` (`ORIGINS`).

## 7. Fases

Registro de implementación: las fases 1–4 están integradas en `main` a través de
los PRs #35–#39. La biblioteca de placas sigue pendiente. Las rutas antiguas de las
notas de cada fase reflejan su entrega inicial; las rutas actuales están en §3.

1. **Base** (hecha): Convex en `apps/web/convex`, Convex Auth, `/entrar`, `/cuenta`,
   `/proyectos` (vacío y lista), asistente con «Desde cero» + «Sin modelo» (kits, subida y
   placas aparecen como «Pronto»), Resumen con pasos, nueva cápsula (Inicio · Proyectos ·
   Armado · Guía · Cuenta) y redirecciones de `/visor` y `/conectar`. El Tablero del proyecto
   aún es el Visor de siempre (tablero local, sin datos de ejemplo).
2. **Tablero en el proyecto** (hecha): el Visor pasa a `/p/[id]/tablero`, conexión en la
   cabecera, estados, reconexión con `getPorts()`, canales declarados, aviso de canales
   nuevos, tablero guardado en Convex y `firstReadingAt`/`lastLiveAt` al recibir datos.
3. **Modelos y kits** (hecha, salvo la biblioteca de placas): subir `.glb` (hasta 25 MB, storage
   de Convex), catálogo de kits en `src/lib/kits.ts` (Microduck con armado, Crazyflie y
   Hexápodo), `/kits`, `/kits/[slug]` y `/kits/[slug]/armado` públicos, `/p/[id]/armado` con el
   progreso guardado. `/construccion` redirige a `/kits`. La biblioteca de placas genéricas
   queda en «Pronto»: faltan sus modelos.
4. **Código** (hecha): `/p/[id]/codigo` con firmware generado (Arduino, ESP32 y MicroPython) con
   sus canales y baudios, copiar y descargar (marcan el paso Código) y «Probar formato»; la
   Guía en formato docs.
5. **Después**: Bluetooth (BLE), exportar/importar proyecto, compartir en solo lectura,
   grabar sesiones de telemetría.

## 8. Alcance del producto

- **Proyectos de la comunidad** públicos (`/proyectos`): sirve de escaparate del portafolio y de punto de
  partida para quien no tiene modelo.
- **Biblioteca de placas genéricas**: para quien no tiene modelo pero quiere representación.
- **Probar formato** en Código: evita el «conecto y no pasa nada».
- **Firmware generado con sus canales**: conecta la Guía con el proyecto real.

## 9. Fuera de esta versión

- Telemetría en la nube, históricos y alertas por correo.
- Proyectos compartidos entre varios usuarios.
- Wi-Fi (necesita `wss://` o un relé).
- Los datos de ejemplo (DEMO) quedan apartados del flujo; volverán, si acaso, en la Guía.
