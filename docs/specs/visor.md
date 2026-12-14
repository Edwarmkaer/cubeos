# Spec: Tablero de telemetría

Estado: referencia de bloques del tablero; adaptada al flujo de proyectos el 2026-12-12.
Principio: **simple y limpio**. El dashboard reúne los datos en vivo y el modelo opcional;
la conexión se administra desde la cabecera del proyecto.

> Con [proyectos.md](proyectos.md) el Visor pasa a ser el **Tablero** de cada proyecto
> (`/p/[id]/tablero`): la conexión sube a la cabecera del proyecto y los bloques se arman con
> los canales declarados. Lo que sigue describe los bloques y su organización; donde choque
> con proyectos.md, manda proyectos.md.

## 1. Qué es

El Visor muestra en tiempo real lo que mide una placa o un robot. Solo aparece lo que la placa
envía: si solo manda temperatura, solo hay temperatura.

Los bloques principales del tablero son:

| Pieza | Lado (escritorio) | Qué hace |
| --- | --- | --- |
| **Monitor** | izquierda | Las líneas crudas tal como llegan (monitor serial). |
| **Modelo** | derecha | Representación 3D opcional de la placa o del robot. |

El tablero inicial también incluye un bloque Valor por canal declarado. La cabecera
del proyecto contiene su navegación y la conexión. Ver [proyectos.md §4.6](proyectos.md#46-tablero-pidtablero).

## 2. Layout

- Escritorio (≥ 768 px): valores declarados arriba, hasta cuatro por fila. Debajo,
  Monitor con 5/12 del ancho y Modelo con 7/12; sin modelo, el Monitor ocupa todo el ancho.
- Móvil: bloques apilados según su fila y columna, con scroll.
- Estilo de bloque: el ya definido (sin borde, `bg-background`, se aclara con el cursor,
  6 px entre bloques).
- Los dos bloques se pueden ampliar (expandir) como hoy.

## 3. Estados

### A. Sin conexión

- La cabecera ofrece conectar por USB con los baudios del proyecto. Bluetooth sigue pendiente;
  la DEMO no forma parte del flujo actual de proyectos.
- Monitor y valores esperan las primeras lecturas. El Modelo aparece si el proyecto
  tiene representación; sin modelo, no se crea ese bloque.

### B. Conectando

El navegador abre su selector de dispositivo. La cabecera muestra el estado de conexión;
la reconexión puede reutilizar el puerto autorizado.

### C. En vivo

- **Monitor** (implementado en `visor/serial-monitor.tsx`, estilo logs de Vercel): barra con el
  estado USB, mostrar u ocultar la hora, pausar, limpiar y
  desconectar. Cada línea lleva su hora en gris y el texto con resaltado (claves en gris, números
  en blanco, cadenas en lavanda). Sigue la última línea; si subes o pausas, aparece «Ir al final».
  Guarda las últimas 500 líneas.
- **Modelo**: si llegan `roll`, `pitch` y `yaw`, el modelo gira con ellos y los tres valores
  van pequeños en la cabecera. No hay un bloque de orientación aparte.

### D. Esperando datos

Si el puerto está conectado pero aún no llegó una lectura válida, se muestra «Esperando datos».
Tras 5 s aparece una pista para revisar baudios o formato. No hay un timeout automático
de falta de señal después de recibir datos en la implementación actual.

### E. Error

Se muestra «Conexión perdida» y se ofrece reconectar desde la cabecera. Los datos recibidos
y la configuración del tablero se conservan.

## 4. Modelo

- Para el usuario es opcional: el proyecto puede usar un kit, un `.glb` propio o ningún modelo.
- Los `.glb` propios se suben al storage de Convex (hasta 25 MB). Los modelos de los kits
  vienen de `public/models`; la biblioteca de placas genéricas sigue pendiente.
- Al ampliar el bloque aparecen los controles del visor 3D (vistas, explosión, piezas). Ver
  `RobotViewer` (sesión visor).

## 5. Protocolo de datos (se documenta en la Guía)

Es el mismo para todos los medios: **una lectura por línea de texto** terminada en `\n`.

```json
{"temp": 21.3, "hum": 45}
```

- Formatos aceptados: JSON (recomendado), CSV con cabecera y `clave=valor`. Ya los entiende
  `parse.ts`.
- Nombres reservados: `roll`, `pitch` y `yaw` mueven el modelo; `lat` y `lon` habilitan el mapa
  (más adelante).
- No hay un mensaje heartbeat reservado: las claves numéricas se interpretan como canales.
- Unidades: por nombre conocido (`temp` → °C) o editables en la fila.

## 6. Medios de conexión

| Medio | API del navegador | Dificultad | Plan |
| --- | --- | --- | --- |
| USB | Web Serial | ya hecho | v1 |
| Bluetooth LE | Web Bluetooth + Nordic UART Service | media | v1.1 |
| Bluetooth clásico (SPP) | Web Serial sobre RFCOMM (Chrome 117+, emparejado en el sistema) | media, frágil | evaluar |
| Wi-Fi | WebSocket | alta | después |

- **BLE**: propuesta de adaptador con Nordic UART y el mismo formato de líneas;
  todavía no implementada. Su compatibilidad se verificará antes de habilitarla.
- **Wi-Fi**: queda para después. La web en HTTPS necesita `wss://`; aún no hay adaptador
  ni relé de telemetría. Convex guarda la configuración del proyecto, no las lecturas
  ([ADR 0008](../adr/0008-backend-convex.md)).

## 7. Organizar bloques (modo edición)

- El visor es un tablero de 12 columnas; 12 filas llenan la pantalla y, si hay más, se desplaza.
  El tablero inicial depende de los canales y de si el proyecto tiene modelo (ver §2).
- El botón de organizar, a la derecha de la cápsula, activa la edición: los bloques se arrastran
  enteros (su contenido queda tapado), se redimensionan desde la esquina y se quitan con la X. El
  Monitor no se quita; Monitor y Modelo son únicos.
- «+» abre el catálogo: Valor y Gráfica, por cada canal detectado en el perfil (y el Modelo si se
  quitó). El bloque nuevo va al primer hueco libre o debajo de todo, y el tablero baja hasta él.
- Restablecer vuelve al tablero por defecto; Listo sale de la edición.
- La configuración se guarda en el proyecto en Convex. El antiguo tablero local
  (`cubeos-visor-board`) corresponde al flujo anterior.
- En móvil no se edita: los bloques se apilan en orden de lectura (filas, luego columnas).

## 8. Fuera de esta versión

- Más tipos de bloque: Medidor, Estado, Mapa. Opciones por bloque (unidad, rango, alerta).
- Exportar e importar la configuración.
- Bluetooth y grabación de sesiones; seguimiento GPS pendiente en el PR #31.

## 9. Guía

La Guía ya tiene índice lateral y páginas por tema: primeros pasos, comunidad, formato,
conexión USB, firmware, modelos, tablero y resolución de problemas. Forma parte del
flujo documentado en [proyectos.md](proyectos.md).
