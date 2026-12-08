import { A, C, Code, Doc, H2, Note, P, Table, Ul } from "@/components/guide/doc";
import { BAUD_RATES } from "@/lib/telemetry/profile";

export const metadata = { title: "Formato de datos · Guía · CubeOS" };

const toc = [
  { id: "regla", title: "La regla" },
  { id: "json", title: "JSON (recomendado)" },
  { id: "csv", title: "CSV" },
  { id: "clave-valor", title: "Clave=valor" },
  { id: "nombres", title: "Nombres especiales" },
  { id: "velocidad", title: "Velocidad y frecuencia" },
];

export default function Page() {
  return (
    <Doc slug="formato" title="Formato de datos" lead="Qué debe escribir tu placa por el puerto serie para que CubeOS lo entienda." toc={toc}>
      <H2 id="regla">La regla</H2>
      <P>
        <strong>Una lectura por línea.</strong> Cada línea termina en salto de línea (<C>println</C> en Arduino, <C>print</C> en
        MicroPython). CubeOS detecta solo si es JSON, CSV o clave=valor, y se queda con los números.
      </P>
      <Ul>
        <li>Las líneas vacías y las que empiezan por <C>#</C> se ignoran: úsalas para mensajes de arranque.</li>
        <li>Hasta 64 canales por línea.</li>
      </Ul>
      <Note>
        En la pestaña <strong>Código</strong> de tu proyecto, «Probar formato» te dice qué entiende CubeOS de una línea pegada de tu
        monitor serie.
      </Note>

      <H2 id="json">JSON (recomendado)</H2>
      <P>Cada clave es un canal. Es el formato que genera CubeOS y el más fácil de ampliar.</P>
      <Code title="una línea">{`{"temperature": 21.5, "humidity": 40}`}</Code>
      <P>Los objetos anidados se aplanan con puntos y las listas, con su posición:</P>
      <Code title="anidado">{`{"imu": {"roll": 1.2, "pitch": -3.4}, "acc": [0.01, 0.02, 9.81]}
# canales: imu.roll, imu.pitch, acc.0, acc.1, acc.2`}</Code>
      <P>
        Los textos que son números (<C>&quot;21.5&quot;</C>) cuentan como números, <C>true</C>/<C>false</C> como 1/0 y el resto se
        ignora.
      </P>

      <H2 id="csv">CSV</H2>
      <P>
        Valores separados por coma, punto y coma o tabulador. Si la placa envía primero una línea de nombres, esas son las
        claves; si no, se llaman <C>c1</C>, <C>c2</C>…
      </P>
      <Code title="con cabecera">{`temperature,humidity
21.5,40
21.6,41`}</Code>

      <H2 id="clave-valor">Clave=valor</H2>
      <P>
        Pares <C>clave=valor</C> o <C>clave: valor</C> separados por espacios o comas. Cómodo para depurar, pero JSON es más
        robusto.
      </P>
      <Code>{`temp=21.5 hum=40`}</Code>

      <H2 id="nombres">Nombres especiales</H2>
      <Table
        head={["Canales", "Qué hacen"]}
        rows={[
          [<C key="a">roll, pitch, yaw</C>, "En grados: giran el modelo 3D. Valen con prefijo (imu.roll)."],
          [<C key="b">temperature, humidity, pressure, alt, voltage…</C>, "Reciben etiqueta y unidad automáticas (Temperatura, °C)."],
        ]}
      />

      <H2 id="velocidad">Velocidad y frecuencia</H2>
      <P>
        La velocidad del puerto (baudios) debe ser la misma en tu placa y en el proyecto. CubeOS admite{" "}
        {BAUD_RATES.join(", ")}; por defecto, 115200.
      </P>
      <P>
        Entre 2 y 20 lecturas por segundo es lo cómodo para ver los datos: más rápido no se aprecia y llena el monitor. Ver{" "}
        <A href="/guia/firmware">Firmware de ejemplo</A>.
      </P>
    </Doc>
  );
}
