# Spec: Visor

Estado: propuesta (2026-12-07). Principio: **simple y limpio**. Una sola vista hace todo:
conectar, ver los datos en vivo y ver el modelo.

> Con [proyectos.md](proyectos.md) el Visor pasa a ser el **Tablero** de cada proyecto
> (`/p/[id]/tablero`): la conexión sube a la cabecera del proyecto y los bloques se arman con
> los canales declarados. Lo que sigue describe los bloques y su organización; donde choque
> con proyectos.md, manda proyectos.md.

## 1. Qué es

El Visor muestra en tiempo real lo que mide una placa o un robot. Solo aparece lo que la placa
envía: si solo manda temperatura, solo hay temperatura.

Un Visor tiene dos piezas fijas:

| Pieza | Lado (escritorio) | Qué hace |
| --- | --- | --- |
| **Monitor** | izquierda | Conexión y las líneas crudas tal como llegan (monitor serial). |
| **Modelo** | derecha | Representación 3D de la placa o del robot. |

Nada más en esta primera versión. Sin cabecera, sin logo y sin barra de estado: lo único que
hay fuera de los bloques es la cápsula de navegación.

## 2. Layout

- Escritorio (≥ 768 px): dos bloques del mosaico, el Monitor con 5/12 del ancho y el Modelo
  con 7/12, a toda la altura disponible.
- Móvil: el Modelo arriba (40 % del alto) y el Monitor debajo, con scroll.
- Estilo de bloque: el ya definido (sin borde, `bg-background`, se aclara con el cursor,
  6 px entre bloques).
- Los dos bloques se pueden ampliar (expandir) como hoy.

## 3. Estados

### A. Sin conexión (primera visita)

- **Monitor**: título «Conecta tu placa», una línea de ayuda y tres botones:
  `USB` · `Bluetooth` · `Probar DEMO`. Debajo, el enlace «¿Cómo envío los datos?» a la Guía.
  Si el navegador no soporta Web Serial o Web Bluetooth, el botón aparece desactivado y explica
  por qué (por ejemplo, «Usa Chrome o Edge»).
- **Modelo**: el cubo clásico girando lento y el botón «Cargar modelo (.glb)».

### B. Conectando

El navegador abre su propio selector de dispositivo. El Monitor muestra «Conectando…».

### C. En vivo

- **Monitor** (implementado en `visor/serial-monitor.tsx`, estilo logs de Vercel): barra con el
  estado (`DEMO · 2.0 l/s` o `USB · 115200`), filtro, mostrar u ocultar la hora, pausar, limpiar y
  desconectar. Cada línea lleva su hora en gris y el texto con resaltado (claves en gris, números
  en blanco, cadenas en lavanda). Sigue la última línea; si subes o pausas, aparece «Ir al final».
  Guarda las últimas 500 líneas.
- **Modelo**: si llegan `roll`, `pitch` y `yaw`, el modelo gira con ellos y los tres valores
  van pequeños en la cabecera. No hay un bloque de orientación aparte.

### D. Sin señal

Si no llega nada (ni datos ni heartbeat) durante 3 s, la cabecera muestra «Sin señal hace 5 s»
y los valores se atenúan sin borrarse.

### E. Error

El mensaje va en el Monitor, en una línea y con su acción: «Se perdió el puerto. Reconectar».

## 4. Modelo

- Para el usuario es opcional: sin modelo propio se muestra el cubo.
- Se carga un `.glb` desde el propio bloque y se guarda en el navegador (IndexedDB), sin servidor.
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
- Heartbeat opcional cuando no hay datos que enviar: `{"hb": 1}` cada segundo. Mantiene vivo el
  estado sin crear un canal.
- Unidades: por nombre conocido (`temp` → °C) o editables en la fila.

## 6. Medios de conexión

| Medio | API del navegador | Dificultad | Plan |
| --- | --- | --- | --- |
| USB | Web Serial | ya hecho | v1 |
| Bluetooth LE | Web Bluetooth + Nordic UART Service | media | v1.1 |
| Bluetooth clásico (SPP) | Web Serial sobre RFCOMM (Chrome 117+, emparejado en el sistema) | media, frágil | evaluar |
| Wi-Fi | WebSocket | alta | después |

- **BLE**: el ESP32 expone el servicio Nordic UART y manda las mismas líneas. Funciona en
  Chrome y Edge de escritorio y en Android, no en iPhone ni en Firefox.
- **Wi-Fi**: la web está en HTTPS, así que solo puede abrir `wss://`. La placa tendría que
  servir TLS o salir a un relé, y un relé es un backend (va contra el ADR 0007). Se deja para
  después.

## 7. Organizar bloques (modo edición)

- El visor es un tablero de 12 columnas; 12 filas llenan la pantalla y, si hay más, se desplaza.
  Por defecto: Monitor (5 columnas) y Modelo (7), a toda la altura.
- El botón de organizar, a la derecha de la cápsula, activa la edición: los bloques se arrastran
  enteros (su contenido queda tapado), se redimensionan desde la esquina y se quitan con la X. El
  Monitor no se quita (ahí se conecta la placa); Monitor y Modelo son únicos.
- «+» abre el catálogo: Valor y Gráfica, por cada canal detectado en el perfil (y el Modelo si se
  quitó). El bloque nuevo va al primer hueco libre o debajo de todo, y el tablero baja hasta él.
- Restablecer vuelve al tablero por defecto; Listo sale de la edición.
- Se guarda en el navegador, un tablero por proyecto (`cubeos-visor-board`).
- En móvil no se edita: los bloques se apilan en orden de lectura (filas, luego columnas).

## 8. Fuera de esta versión

- Más tipos de bloque: Medidor, Estado, Mapa. Opciones por bloque (unidad, rango, alerta).
- Varios proyectos y cambiar de uno a otro.
- Exportar e importar la configuración.
- La página `/conectar` desaparece: su contenido pasa a la cabecera y al menú del Monitor.

## 9. Guía

Pasa a tener formato de documentación (estilo GitHub o Vercel docs): índice lateral y una
página por tema (Empezar, Protocolo de datos, USB, Bluetooth, Modelo 3D, Ejemplos ESP32 y
Arduino). Tiene su propio spec.
