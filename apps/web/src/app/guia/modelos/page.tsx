import { A, C, Doc, H2, Note, P, Table, Ul } from "@/components/guide/doc";

export const metadata = { title: "Modelos 3D · Guía · CubeOS" };

const toc = [
  { id: "subir", title: "Subir tu modelo" },
  { id: "preparar", title: "Preparar el archivo" },
  { id: "visor", title: "El bloque Modelo" },
  { id: "orientacion", title: "Orientación en vivo" },
];

export default function Page() {
  return (
    <Doc slug="modelos" title="Modelos 3D" lead="Tu proyecto puede verse en 3D con el modelo de un proyecto de la comunidad o con tu propio archivo." toc={toc}>
      <H2 id="subir">Subir tu modelo</H2>
      <P>
        Al crear un proyecto desde cero, elige <strong>Subir mi modelo</strong> y escoge un archivo <C>.glb</C> de hasta 25 MB.
        Se guarda en tu cuenta y solo tú puedes verlo.
      </P>

      <H2 id="preparar">Preparar el archivo</H2>
      <Ul>
        <li>
          Formato glTF binario (<C>.glb</C>). Desde Blender: <em>Archivo → Exportar → glTF 2.0</em>, formato «glTF Binary».
        </li>
        <li>Si tienes STL u OBJ, impórtalos en Blender y exporta como arriba.</li>
        <li>Separa las piezas en objetos distintos: así puedes marcarlas, moverlas y ver la vista explosionada.</li>
        <li>Reduce los polígonos si pesa mucho (modificador «Decimate» en Blender): el tablero lo dibuja en tiempo real.</li>
      </Ul>

      <H2 id="visor">El bloque Modelo</H2>
      <P>En el tablero, el modelo se ve en pequeño sin controles. Al ampliar el bloque aparecen:</P>
      <Table
        head={["Control", "Qué hace"]}
        rows={[
          ["Sólido · Líneas · Rayos X", "Cambia el acabado del modelo."],
          ["Explosión", "Separa las piezas para ver cómo encajan."],
          ["Clic y arrastrar", "Marca una pieza y la mueve; la rueda hace zoom."],
          ["Cubo de vistas", "Clic en una cara, arista o esquina para orientar la cámara."],
          ["Reorganizar", "Devuelve las piezas a su sitio."],
        ]}
      />

      <H2 id="orientacion">Orientación en vivo</H2>
      <P>
        Si tu placa envía <C>roll</C>, <C>pitch</C> y <C>yaw</C> en grados, el modelo gira con ellos. También valen con prefijo,
        como <C>imu.roll</C>. Ver <A href="/guia/formato">Formato de datos</A>.
      </P>
      <Note>Si el navegador no tiene WebGL o el archivo no carga, el bloque muestra un cubo que sigue girando con la orientación.</Note>
    </Doc>
  );
}
