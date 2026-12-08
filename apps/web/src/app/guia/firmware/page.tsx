import { A, C, Code, Doc, H2, Note, P } from "@/components/guide/doc";
import { firmware } from "@/lib/projects/firmware";

export const metadata = { title: "Firmware de ejemplo · Guía · CubeOS" };

const toc = [
  { id: "tu-proyecto", title: "Con tu proyecto" },
  { id: "arduino", title: "Arduino" },
  { id: "esp32", title: "ESP32" },
  { id: "micropython", title: "MicroPython" },
  { id: "sensor", title: "Leer un sensor de verdad" },
];

const sample = {
  name: "Estación meteorológica",
  baudRate: 115200,
  channels: [
    { key: "temperature", label: "Temperatura", unit: "°C", digits: 1 },
    { key: "humidity", label: "Humedad", unit: "%", digits: 0 },
  ],
};

export default function Page() {
  return (
    <Doc slug="firmware" title="Firmware de ejemplo" lead="Código mínimo que envía tus canales en el formato de CubeOS." toc={toc}>
      <H2 id="tu-proyecto">Con tu proyecto</H2>
      <P>
        En la pestaña <strong>Código</strong> de cada proyecto, CubeOS genera este mismo código con tus canales y tu velocidad,
        listo para copiar o descargar. Aquí tienes el de una estación con temperatura y humedad.
      </P>

      <H2 id="arduino">Arduino</H2>
      <P>Uno, Nano, Mega y compatibles. Ábrelo en el IDE de Arduino y súbelo.</P>
      <Code title="cubeos.ino">{firmware("arduino", sample)}</Code>

      <H2 id="esp32">ESP32</H2>
      <P>Arma la línea completa con <C>snprintf</C> y la envía de una vez, sin bloquear el <C>loop</C>.</P>
      <Code title="cubeos.ino">{firmware("esp32", sample)}</Code>

      <H2 id="micropython">MicroPython</H2>
      <P>Raspberry Pi Pico, ESP32 con MicroPython y similares. Guárdalo como <C>main.py</C> en la placa.</P>
      <Code title="main.py">{firmware("micropython", sample)}</Code>

      <H2 id="sensor">Leer un sensor de verdad</H2>
      <P>
        Cambia el <C>return 0</C> de cada función por la lectura de tu sensor. Por ejemplo, con un DHT22 y la librería{" "}
        <A href="https://github.com/adafruit/DHT-sensor-library">DHT de Adafruit</A>:
      </P>
      <Code title="Arduino">{`#include <DHT.h>
DHT dht(2, DHT22); // pin 2

// en setup(): dht.begin();

float leerTemperature() {
  return dht.readTemperature();
}

float leerHumidity() {
  return dht.readHumidity();
}`}</Code>
      <Note kind="warn">
        Cierra el monitor serie del IDE antes de conectar desde CubeOS: el puerto solo puede abrirlo un programa a la vez.
      </Note>
    </Doc>
  );
}
