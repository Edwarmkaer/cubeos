/**
 * Firmware de ejemplo generado con los canales y baudios del proyecto (docs/specs/proyectos.md §4.5).
 * Envía una lectura por línea en JSON; las funciones `leer…` son el sitio donde va cada sensor.
 */

export type Target = "arduino" | "esp32" | "micropython";
export type FirmwareChannel = { key: string; label: string; unit: string; digits: number };

export const TARGETS: { id: Target; label: string; file: string }[] = [
  { id: "arduino", label: "Arduino", file: "cubeos.ino" },
  { id: "esp32", label: "ESP32", file: "cubeos.ino" },
  { id: "micropython", label: "MicroPython", file: "main.py" },
];

const INTERVAL_MS = 500;

/** Canal de ejemplo cuando el proyecto aún no declara ninguno. */
const SAMPLE: FirmwareChannel[] = [{ key: "valor", label: "Valor", unit: "", digits: 2 }];

/** `temperature` → `Temperature`, `imu.roll` → `ImuRoll`: nombre válido para una función. */
export function fnName(key: string): string {
  const words = key.split(/[^A-Za-z0-9]+/).filter(Boolean);
  const name = words.map((w) => w[0].toUpperCase() + w.slice(1)).join("");
  return /^[0-9]/.test(name) ? `C${name}` : name || "Valor";
}

const comment = (c: FirmwareChannel) => `${c.label}${c.unit ? ` (${c.unit})` : ""}`;

function arduino(name: string, channels: FirmwareChannel[], baud: number) {
  const readers = channels.map((c) => `// ${comment(c)}: cambia el 0 por la lectura de tu sensor.\nfloat leer${fnName(c.key)}() {\n  return 0;\n}`).join("\n\n");
  const prints = channels
    .map((c, i) => `  Serial.print(F("${i ? "," : "{"}\\"${c.key}\\":"));\n  Serial.print(leer${fnName(c.key)}(), ${c.digits});`)
    .join("\n");
  return `// ${name} · generado por CubeOS
// Envía una lectura por línea en JSON a ${baud} baudios.

const unsigned long INTERVALO_MS = ${INTERVAL_MS};

${readers}

void setup() {
  Serial.begin(${baud});
}

void loop() {
${prints}
  Serial.println(F("}"));
  delay(INTERVALO_MS);
}
`;
}

function esp32(name: string, channels: FirmwareChannel[], baud: number) {
  const readers = channels.map((c) => `// ${comment(c)}: cambia el 0 por la lectura de tu sensor.\nfloat leer${fnName(c.key)}() {\n  return 0;\n}`).join("\n\n");
  const fmt = channels.map((c) => `\\"${c.key}\\":%.${c.digits}f`).join(",");
  const args = channels.map((c) => `leer${fnName(c.key)}()`).join(", ");
  return `// ${name} · generado por CubeOS
// Envía una lectura por línea en JSON a ${baud} baudios.

const uint32_t INTERVALO_MS = ${INTERVAL_MS};
uint32_t ultima = 0;

${readers}

void setup() {
  Serial.begin(${baud});
}

void loop() {
  if (millis() - ultima < INTERVALO_MS) return;
  ultima = millis();
  char linea[256];
  snprintf(linea, sizeof linea, "{${fmt}}", ${args});
  Serial.println(linea);
}
`;
}

function micropython(name: string, channels: FirmwareChannel[], baud: number) {
  const readers = channels.map((c) => `def leer_${c.key.replace(/\W+/g, "_").toLowerCase()}():\n    # ${comment(c)}: cambia el 0 por la lectura de tu sensor.\n    return 0`).join("\n\n\n");
  const fields = channels.map((c) => `        "${c.key}": round(leer_${c.key.replace(/\W+/g, "_").toLowerCase()}(), ${c.digits}),`).join("\n");
  return `# ${name} · generado por CubeOS
# Envía una lectura por línea en JSON por el USB (la velocidad la fija el puerto; en CubeOS elige ${baud}).
import json
import time

INTERVALO_MS = ${INTERVAL_MS}


${readers}


while True:
    print(json.dumps({
${fields}
    }))
    time.sleep_ms(INTERVALO_MS)
`;
}

export function firmware(target: Target, { name, channels, baudRate }: { name: string; channels: FirmwareChannel[]; baudRate: number }) {
  const list = channels.length ? channels : SAMPLE;
  const safe = name.replace(/[\r\n]+/g, " ");
  return target === "arduino" ? arduino(safe, list, baudRate) : target === "esp32" ? esp32(safe, list, baudRate) : micropython(safe, list, baudRate);
}
