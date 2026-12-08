import { A, C, Doc, H2, Note, P, Steps, Table } from "@/components/guide/doc";

export const metadata = { title: "Conectar por USB · Guía · CubeOS" };

const toc = [
  { id: "navegador", title: "Navegador" },
  { id: "pasos", title: "Conectar" },
  { id: "estados", title: "Estados" },
  { id: "reconectar", title: "Reconectar" },
];

export default function Page() {
  return (
    <Doc slug="conectar" title="Conectar por USB" lead="La placa habla con el navegador directamente, sin instalar nada." toc={toc}>
      <H2 id="navegador">Navegador</H2>
      <P>
        CubeOS usa Web Serial, que existe en <strong>Chrome</strong> y <strong>Edge</strong> de escritorio (Windows, macOS, Linux y
        ChromeOS). Firefox, Safari y los móviles no lo tienen: allí puedes ver tus proyectos, pero no conectar.
      </P>

      <H2 id="pasos">Conectar</H2>
      <Steps
        items={[
          { title: "Abre el Tablero del proyecto", body: <>La conexión está arriba a la derecha.</> },
          { title: "Pulsa Conectar", body: <>El navegador muestra los puertos disponibles. Elige el de tu placa (suele decir USB, CH340, CP210x o el nombre de la placa).</> },
          { title: "Espera la primera lectura", body: <>El Monitor muestra cada línea. La primera lectura válida completa el paso «Conectar» del resumen.</> },
        ]}
      />
      <Note kind="warn">Si el puerto no aparece o no abre, mira <A href="/guia/problemas">Solución de problemas</A>.</Note>

      <H2 id="estados">Estados</H2>
      <Table
        head={["Estado", "Qué pasa"]}
        rows={[
          ["Sin conexión", "Nada abierto. Pulsa Conectar."],
          ["Conectando", "El navegador espera que elijas el puerto."],
          ["Esperando datos", "El puerto está abierto pero aún no llega una lectura. A los 5 s, el Monitor te da una pista."],
          ["En vivo", "Llegan lecturas: el tablero se actualiza."],
          ["Conexión perdida", "La placa se desconectó o se reinició. Tus datos y el tablero siguen ahí."],
        ]}
      />

      <H2 id="reconectar">Reconectar</H2>
      <P>
        El navegador recuerda los puertos que ya autorizaste en CubeOS. Si se perdió la conexión o vuelves otro día,{" "}
        <strong>Reconectar</strong> usa ese puerto sin volver a elegirlo; «Otro puerto» abre la lista.
      </P>
      <P>
        Al salir del tablero la conexión se cierra. Para cambiar la velocidad, crea el proyecto con la correcta o ajusta tu
        firmware a la del proyecto (<C>Serial.begin</C>).
      </P>
    </Doc>
  );
}
